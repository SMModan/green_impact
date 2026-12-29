import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CMS_DEFAULTS, ensureGalleryNav, mergeCms } from '../../client/src/cmsDefaults.js';
import { audit, id, many, now, one, run, UPLOAD_DIR } from './db.js';

const CMS_ID = 'site';
let cache = null;

function etagFor(payload, updatedAt) {
  return `"${crypto.createHash('sha1').update(`${updatedAt || ''}:${JSON.stringify(payload).length}`).digest('hex')}"`;
}

function parsePayload(value) {
  if (!value) return {};
  if (typeof value === 'string') {
    try { return JSON.parse(value); } catch { return {}; }
  }
  return value;
}

export async function ensureCms() {
  const row = await one('SELECT id FROM cms_site WHERE id = ?', [CMS_ID]);
  if (!row) {
    await run(
      'INSERT INTO cms_site (id, payload, updated_at) VALUES (?, ?::jsonb, ?)',
      [CMS_ID, JSON.stringify(CMS_DEFAULTS), now()]
    );
  }
  cache = null;
}

export async function loadCms() {
  if (cache) return cache;
  const row = await one('SELECT payload, updated_at, updated_by FROM cms_site WHERE id = ?', [CMS_ID]);
  const payload = ensureGalleryNav(mergeCms(CMS_DEFAULTS, parsePayload(row?.payload)));
  cache = {
    payload,
    updated_at: row?.updated_at || now(),
    updated_by: row?.updated_by || null,
    etag: etagFor(payload, row?.updated_at)
  };
  return cache;
}

async function saveCms(payload, userId) {
  const merged = ensureGalleryNav(mergeCms(CMS_DEFAULTS, payload || {}));
  const stamp = now();
  await run(
    `INSERT INTO cms_site (id, payload, updated_at, updated_by)
     VALUES (?, ?::jsonb, ?, ?)
     ON CONFLICT (id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
    [CMS_ID, JSON.stringify(merged), stamp, userId || null]
  );
  cache = null;
  return loadCms();
}

export function registerCms(app, { authRequired, requireRoles, upload }) {
  app.get('/api/public/cms', async (req, res) => {
    const cms = await loadCms();
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.setHeader('ETag', cms.etag);
    if (req.headers['if-none-match'] === cms.etag) return res.status(304).end();
    res.json({ ok: true, data: { payload: cms.payload, updated_at: cms.updated_at } });
  });

  app.get('/api/admin/cms', authRequired, requireRoles('super_admin'), async (_req, res) => {
    const cms = await loadCms();
    const media = await many('SELECT * FROM cms_media ORDER BY created_at DESC LIMIT 80');
    res.json({ ok: true, data: { payload: cms.payload, updated_at: cms.updated_at, media } });
  });

  app.put('/api/admin/cms', authRequired, requireRoles('super_admin'), async (req, res) => {
    const cms = await saveCms(req.body?.payload || req.body, req.user.id);
    await audit({ actorId: req.user.id, action: 'cms.update', entity: 'cms', entityId: CMS_ID });
    res.json({ ok: true, data: { payload: cms.payload, updated_at: cms.updated_at } });
  });

  app.post('/api/admin/cms/reset', authRequired, requireRoles('super_admin'), async (req, res) => {
    const cms = await saveCms(CMS_DEFAULTS, req.user.id);
    await audit({ actorId: req.user.id, action: 'cms.reset', entity: 'cms', entityId: CMS_ID });
    res.json({ ok: true, data: { payload: cms.payload, updated_at: cms.updated_at } });
  });

  app.post('/api/admin/cms/media', authRequired, requireRoles('super_admin'), upload.single('file'), async (req, res) => {
    if (!req.file) return res.status(400).json({ ok: false, error: 'File is required' });
    const mediaId = id('cms');
    const url = `/uploads/cms/${req.file.filename}`;
    await run(
      'INSERT INTO cms_media (id, filename, url, mime, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [mediaId, req.file.originalname || req.file.filename, url, req.file.mimetype, req.file.size, now()]
    );
    await audit({ actorId: req.user.id, action: 'cms.media', entity: 'cms_media', entityId: mediaId });
    res.json({ ok: true, data: await one('SELECT * FROM cms_media WHERE id = ?', [mediaId]) });
  });
}

export function cmsUploadOptions() {
  const dir = path.join(UPLOAD_DIR, 'cms');
  fs.mkdirSync(dir, { recursive: true });
  return { dir };
}
