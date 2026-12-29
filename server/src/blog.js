import { many, one, run, now, id, audit } from './db.js';

function slugify(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `post-${Date.now()}`;
}

function parseBlocks(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return []; }
  }
  return [];
}

function blocksFromBody(row) {
  const blocks = parseBlocks(row.blocks_json);
  if (blocks.length) return blocks;
  const next = [];
  if (row.image_path) next.push({ id: 'cover', type: 'image', image: row.image_path, title: { ar: '', en: '' }, body: { ar: '', en: '' } });
  if (row.body_ar || row.body_en) next.push({ id: 'body', type: 'text', title: { ar: '', en: '' }, body: { ar: row.body_ar || '', en: row.body_en || '' } });
  return next;
}

function bodyFromBlocks(blocks, fallback = {}) {
  const text = (blocks || []).find((block) => block.type === 'text' || block.type === 'quote');
  return {
    body_ar: text?.body?.ar || fallback.body_ar || '',
    body_en: text?.body?.en || fallback.body_en || ''
  };
}

function present(row) {
  if (!row) return null;
  const blocks = blocksFromBody(row);
  return {
    ...row,
    status: row.status || 'published',
    blocks
  };
}

export function registerBlog(app, { authRequired, requireRoles, ok, fail, upload }) {
  app.get('/api/public/blog', async (_req, res) => {
    ok(res, (await many(`SELECT * FROM news_items WHERE COALESCE(status, 'published') = 'published' ORDER BY published_at DESC NULLS LAST`)).map(present));
  });

  app.get('/api/public/blog/:slug', async (req, res) => {
    const row = await one(`SELECT * FROM news_items WHERE slug = ? AND COALESCE(status, 'published') = 'published'`, [req.params.slug]);
    if (!row) return fail(res, 404, 'Post not found');
    ok(res, present(row));
  });

  app.get('/api/admin/blog', authRequired, requireRoles('super_admin'), async (_req, res) => {
    ok(res, (await many('SELECT * FROM news_items ORDER BY COALESCE(published_at, updated_at) DESC NULLS LAST')).map(present));
  });

  app.get('/api/admin/blog/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const row = await one('SELECT * FROM news_items WHERE id = ?', [req.params.id]);
    if (!row) return fail(res, 404, 'Post not found');
    ok(res, present(row));
  });

  app.post('/api/admin/blog', authRequired, requireRoles('super_admin'), async (req, res) => {
    const b = req.body || {};
    const titleAr = String(b.title_ar || '').trim();
    const titleEn = String(b.title_en || '').trim();
    if (!titleAr || !titleEn) return fail(res, 400, 'Arabic and English titles are required');
    const postId = id('news');
    let slug = slugify(b.slug || titleEn);
    if (await one('SELECT id FROM news_items WHERE slug = ?', [slug])) slug = `${slug}-${postId.slice(-4)}`;
    const status = b.status === 'draft' ? 'draft' : 'published';
    const blocks = parseBlocks(b.blocks);
    const bodies = bodyFromBlocks(blocks, b);
    await run(
      `INSERT INTO news_items (id, slug, title_ar, title_en, body_ar, body_en, image_path, blocks_json, status, published_at, created_by, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?::jsonb, ?, ?, ?, ?)`,
      [postId, slug, titleAr, titleEn, bodies.body_ar, bodies.body_en, b.image_path || null, JSON.stringify(blocks), status, status === 'published' ? now() : null, req.user.id, now()]
    );
    await audit({ actorId: req.user.id, action: 'blog.created', entity: 'news_item', entityId: postId });
    ok(res, present(await one('SELECT * FROM news_items WHERE id = ?', [postId])));
  });

  app.patch('/api/admin/blog/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM news_items WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Post not found');
    const b = req.body || {};
    const status = ['draft', 'published'].includes(b.status) ? b.status : (current.status || 'published');
    const publishedAt = status === 'published' ? (current.published_at || now()) : current.published_at;
    const blocks = b.blocks != null ? parseBlocks(b.blocks) : parseBlocks(current.blocks_json);
    const bodies = bodyFromBlocks(blocks, { body_ar: b.body_ar ?? current.body_ar, body_en: b.body_en ?? current.body_en });
    await run(
      `UPDATE news_items SET slug = COALESCE(?, slug), title_ar = COALESCE(?, title_ar), title_en = COALESCE(?, title_en),
              body_ar = ?, body_en = ?, image_path = COALESCE(?, image_path), blocks_json = ?::jsonb,
              status = ?, published_at = ?, updated_at = ?
       WHERE id = ?`,
      [b.slug ? slugify(b.slug) : null, b.title_ar || null, b.title_en || null, bodies.body_ar, bodies.body_en, b.image_path ?? null, JSON.stringify(blocks), status, publishedAt, now(), current.id]
    );
    await audit({ actorId: req.user.id, action: 'blog.updated', entity: 'news_item', entityId: current.id });
    ok(res, present(await one('SELECT * FROM news_items WHERE id = ?', [current.id])));
  });

  app.delete('/api/admin/blog/:id', authRequired, requireRoles('super_admin'), async (req, res) => {
    const current = await one('SELECT * FROM news_items WHERE id = ?', [req.params.id]);
    if (!current) return fail(res, 404, 'Post not found');
    await run('DELETE FROM news_items WHERE id = ?', [current.id]);
    await audit({ actorId: req.user.id, action: 'blog.deleted', entity: 'news_item', entityId: current.id });
    ok(res, { id: current.id });
  });

  if (upload) {
    app.post('/api/admin/blog/media', authRequired, requireRoles('super_admin'), upload.single('file'), async (req, res) => {
      if (!req.file) return fail(res, 400, 'Image is required');
      ok(res, { url: `/uploads/cms/${req.file.filename}` });
    });
  }
}
