import { many, one, run, now, id, audit } from './db.js';

const DEFAULT_CATEGORY = 'gcat_general';

function present(row) {
  if (!row) return null;
  return {
    ...row,
    status: row.status || 'published',
    sort_order: Number(row.sort_order || 0),
    category_id: row.category_id || DEFAULT_CATEGORY
  };
}

function presentCategory(row) {
  if (!row) return null;
  return { ...row, sort_order: Number(row.sort_order || 0) };
}

async function nextSort() {
  const row = await one('SELECT COALESCE(MAX(sort_order), 0) AS max FROM gallery_items');
  return Number(row?.max || 0) + 1;
}

async function nextCategorySort() {
  const row = await one('SELECT COALESCE(MAX(sort_order), 0) AS max FROM gallery_categories');
  return Number(row?.max || 0) + 1;
}

async function resolveCategory(categoryId) {
  const wanted = String(categoryId || '').trim() || DEFAULT_CATEGORY;
  const row = await one('SELECT id FROM gallery_categories WHERE id = ?', [wanted]);
  return row?.id || DEFAULT_CATEGORY;
}

const ITEM_SELECT = `
  SELECT gallery_items.*,
         gallery_categories.name_ar AS category_name_ar,
         gallery_categories.name_en AS category_name_en
  FROM gallery_items
  LEFT JOIN gallery_categories ON gallery_categories.id = gallery_items.category_id
`;

export async function ensureGalleryCategories() {
  const defaults = [
    ['gcat_planting', 'التشجير', 'Planting', 1],
    ['gcat_water', 'المياه', 'Water', 2],
    ['gcat_community', 'المجتمع', 'Community', 3],
    ['gcat_events', 'الفعاليات', 'Events', 4],
    ['gcat_projects', 'المشاريع', 'Projects', 5],
    ['gcat_general', 'عام', 'General', 6]
  ];
  for (const [categoryId, nameAr, nameEn, sortOrder] of defaults) {
    await run(
      `INSERT INTO gallery_categories (id, name_ar, name_en, sort_order)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (id) DO NOTHING`,
      [categoryId, nameAr, nameEn, sortOrder]
    );
  }
  await run(`UPDATE gallery_items SET category_id = ? WHERE category_id IS NULL`, [DEFAULT_CATEGORY]);
}

export function registerGallery(app, { authRequired, requireRoles, ok, fail, upload }) {
  app.get('/api/public/gallery/categories', async (_req, res) => {
    ok(res, (await many(
      `SELECT gallery_categories.*
       FROM gallery_categories
       WHERE EXISTS (
         SELECT 1 FROM gallery_items
         WHERE gallery_items.category_id = gallery_categories.id
           AND COALESCE(gallery_items.status, 'published') = 'published'
       )
       ORDER BY gallery_categories.sort_order ASC, gallery_categories.name_en ASC`
    )).map(presentCategory));
  });

  app.get('/api/public/gallery', async (_req, res) => {
    ok(res, (await many(
      `${ITEM_SELECT}
       WHERE COALESCE(gallery_items.status, 'published') = 'published'
       ORDER BY gallery_items.sort_order ASC, gallery_items.created_at DESC`
    )).map(present));
  });

  app.get('/api/admin/gallery/categories', authRequired, requireRoles('super_admin'), async (_req, res) => {
    ok(res, (await many('SELECT * FROM gallery_categories ORDER BY sort_order ASC, name_en ASC')).map(presentCategory));
  });

  app.post('/api/admin/gallery/categories', authRequired, requireRoles('super_admin'), async (req, res) => {
    const nameAr = String(req.body?.name_ar || '').trim();
    const nameEn = String(req.body?.name_en || '').trim();
    if (!nameAr || !nameEn) return fail(res, 400, 'Arabic and English category names are required');
    const categoryId = id('gcat');
    await run(
      `INSERT INTO gallery_categories (id, name_ar, name_en, sort_order, created_at) VALUES (?, ?, ?, ?, ?)`,
      [categoryId, nameAr, nameEn, await nextCategorySort(), now()]
    );
    await audit({ actorId: req.user.id, action: 'gallery.category_created', entity: 'gallery_category', entityId: categoryId });
    ok(res, presentCategory(await one('SELECT * FROM gallery_categories WHERE id = ?', [categoryId])));
  });

  app.patch('/api/admin/gallery/categories/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM gallery_categories WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Gallery category not found');
    const nameAr = String(req.body?.name_ar ?? current.name_ar).trim();
    const nameEn = String(req.body?.name_en ?? current.name_en).trim();
    if (!nameAr || !nameEn) return fail(res, 400, 'Arabic and English category names are required');
    await run(
      `UPDATE gallery_categories SET name_ar = ?, name_en = ? WHERE id = ?`,
      [nameAr, nameEn, current.id]
    );
    await audit({ actorId: req.user.id, action: 'gallery.category_updated', entity: 'gallery_category', entityId: current.id });
    ok(res, presentCategory(await one('SELECT * FROM gallery_categories WHERE id = ?', [current.id])));
  });

  app.delete('/api/admin/gallery/categories/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM gallery_categories WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Gallery category not found');
    const remaining = await one('SELECT COUNT(*)::int AS n FROM gallery_categories');
    if (Number(remaining?.n || 0) <= 1) return fail(res, 400, 'Keep at least one gallery category');
    const fallback = current.id === DEFAULT_CATEGORY
      ? await one('SELECT id FROM gallery_categories WHERE id <> ? ORDER BY sort_order ASC LIMIT 1', [current.id])
      : await one('SELECT id FROM gallery_categories WHERE id = ?', [DEFAULT_CATEGORY])
        || await one('SELECT id FROM gallery_categories WHERE id <> ? ORDER BY sort_order ASC LIMIT 1', [current.id]);
    await run('UPDATE gallery_items SET category_id = ? WHERE category_id = ?', [fallback.id, current.id]);
    await run('DELETE FROM gallery_categories WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'gallery.category_deleted', entity: 'gallery_category', entityId: current.id });
    ok(res, { id: current.id });
  });

  app.get('/api/admin/gallery', authRequired, requireRoles('super_admin'), async (_req, res) => {
    ok(res, (await many(`${ITEM_SELECT} ORDER BY gallery_items.sort_order ASC, gallery_items.created_at DESC`)).map(present));
  });

  app.post('/api/admin/gallery', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const imagePath = String(b.image_path || '').trim();
    if (!imagePath) return fail(res, 400, 'Image is required');
    const itemId = id('gal');
    await run(
      `INSERT INTO gallery_items (id, title_ar, title_en, caption_ar, caption_en, image_path, category_id, sort_order, status, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        itemId,
        b.title_ar || '',
        b.title_en || '',
        b.caption_ar || '',
        b.caption_en || '',
        imagePath,
        await resolveCategory(b.category_id),
        Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : await nextSort(),
        b.status === 'draft' ? 'draft' : 'published',
        req.user.id,
        now(),
        now()
      ]
    );
    await audit({ actorId: req.user.id, action: 'gallery.created', entity: 'gallery_item', entityId: itemId });
    ok(res, present(await one(`${ITEM_SELECT} WHERE gallery_items.id = ?`, [itemId])));
  });

  app.patch('/api/admin/gallery/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM gallery_items WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Gallery item not found');
    const b = req.body || {};
    const status = ['draft', 'published'].includes(b.status) ? b.status : (current.status || 'published');
    const categoryId = b.category_id == null ? (current.category_id || DEFAULT_CATEGORY) : await resolveCategory(b.category_id);
    await run(
      `UPDATE gallery_items SET title_ar = COALESCE(?, title_ar), title_en = COALESCE(?, title_en),
              caption_ar = COALESCE(?, caption_ar), caption_en = COALESCE(?, caption_en),
              image_path = COALESCE(?, image_path), category_id = ?, sort_order = COALESCE(?, sort_order),
              status = ?, updated_at = ?
       WHERE id = ?`,
      [
        b.title_ar ?? null,
        b.title_en ?? null,
        b.caption_ar ?? null,
        b.caption_en ?? null,
        b.image_path ?? null,
        categoryId,
        b.sort_order == null ? null : Number(b.sort_order),
        status,
        now(),
        current.id
      ]
    );
    await audit({ actorId: req.user.id, action: 'gallery.updated', entity: 'gallery_item', entityId: current.id });
    ok(res, present(await one(`${ITEM_SELECT} WHERE gallery_items.id = ?`, [current.id])));
  });

  app.delete('/api/admin/gallery/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM gallery_items WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Gallery item not found');
    await run('DELETE FROM gallery_items WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'gallery.deleted', entity: 'gallery_item', entityId: current.id });
    ok(res, { id: current.id });
  });

  if (upload) {
    app.post('/api/admin/gallery/upload', authRequired, requireRoles('super_admin'), upload.single('file'), async (req, res) => {
      if (!req.file) return fail(res, 400, 'Image is required');
      ok(res, { url: `/uploads/cms/${req.file.filename}` });
    });

    app.post('/api/admin/gallery/media', authRequired, requireRoles('super_admin'), upload.single('file'), async (req, res) => {
      if (!req.file) return fail(res, 400, 'Image is required');
      const url = `/uploads/cms/${req.file.filename}`;
      const itemId = id('gal');
      const fallback = String(req.file.originalname || 'Gallery image').replace(/\.[^.]+$/, '');
      const titleEn = String(req.body?.title_en || '').trim() || fallback;
      const titleAr = String(req.body?.title_ar || '').trim() || titleEn;
      await run(
        `INSERT INTO gallery_items (id, title_ar, title_en, caption_ar, caption_en, image_path, category_id, sort_order, status, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          itemId,
          titleAr,
          titleEn,
          String(req.body?.caption_ar || '').trim(),
          String(req.body?.caption_en || '').trim(),
          url,
          await resolveCategory(req.body?.category_id),
          await nextSort(),
          req.body?.status === 'draft' ? 'draft' : 'published',
          req.user.id,
          now(),
          now()
        ]
      );
      await audit({ actorId: req.user.id, action: 'gallery.uploaded', entity: 'gallery_item', entityId: itemId });
      ok(res, present(await one(`${ITEM_SELECT} WHERE gallery_items.id = ?`, [itemId])));
    });
  }
}
