const router = require('express').Router();
const db = require('../config/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

// Every route in this file is restricted before its handler runs. Do not add
// public endpoints here; published advisories have their own public route.
router.use(authenticate, requireAdmin);

router.get('/metrics', async (req, res, next) => {
  try {
    const result = await db.query(`
      SELECT
        (SELECT COUNT(*)::int FROM outage_reports WHERE is_removed=FALSE) AS total_reports,
        (SELECT COUNT(DISTINCT city || '|' || neighborhood)::int FROM outage_reports WHERE status='outage' AND is_removed=FALSE AND reported_at > NOW()-INTERVAL '24 hours') AS active_outage_areas,
        (SELECT COUNT(*)::int FROM users) AS registered_users
    `);
    res.json({ success: true, metrics: result.rows[0] });
  } catch (error) { next(error); }
});


router.get('/reports', async (req, res, next) => {
  try {
    // Moderators need removed reports too, so they can review the full history
    // and restore a report if it was taken down by mistake.
    const result = await db.query(`
      SELECT r.id,r.city,r.neighborhood,r.status,r.estimated_duration,r.notes,
        r.is_verified,r.is_removed,r.reported_at,u.full_name AS reporter,
        COUNT(c.id)::int AS confirmation_count
      FROM outage_reports r
      JOIN users u ON u.id=r.user_id
      LEFT JOIN report_confirmations c ON c.report_id=r.id
      GROUP BY r.id,u.full_name
      ORDER BY r.reported_at DESC
      LIMIT 200
    `);
    res.json({ success: true, reports: result.rows });
  } catch (error) { next(error); }
});

router.patch('/reports/:id', async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isSafeInteger(reportId) || reportId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid report ID.' });
    }

    const { isVerified, isRemoved } = req.body;
    if (typeof isVerified !== 'boolean' && typeof isRemoved !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Provide isVerified or isRemoved as a boolean.' });
    }

    const result = await db.query(
      `UPDATE outage_reports SET
       is_verified=COALESCE($1,is_verified),is_removed=COALESCE($2,is_removed)
       WHERE id=$3 RETURNING id,is_verified,is_removed`,
      [typeof isVerified === 'boolean' ? isVerified : null, typeof isRemoved === 'boolean' ? isRemoved : null, reportId]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Report not found.' });
    res.json({ success: true, report: result.rows[0] });
  } catch (error) { next(error); }
});

router.get('/advisories', async (req, res, next) => {
  try {
    // Admins need both published and draft notices so they can manage every advisory.
    const result = await db.query(
      'SELECT id,title,content,category,is_published,created_at,updated_at FROM advisories ORDER BY created_at DESC'
    );
    res.json({ success: true, advisories: result.rows });
  } catch (error) { next(error); }
});

router.post('/advisories', async (req, res, next) => {
  try {
    const { title, content, category = 'safety', isPublished = true } = req.body;
    if (!title?.trim() || !content?.trim()) return res.status(400).json({ success: false, message: 'Title and content are required.' });
    const result = await db.query(
      'INSERT INTO advisories(title,content,category,is_published,author_id) VALUES($1,$2,$3,$4,$5) RETURNING *',
      [title.trim(), content.trim(), category, Boolean(isPublished), req.user.id]
    );
    res.status(201).json({ success: true, advisory: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/advisories/:id', async (req, res, next) => {
  try {
    const advisoryId = Number(req.params.id);
    if (!Number.isSafeInteger(advisoryId) || advisoryId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid advisory ID.' });
    }

    const { title, content, category, isPublished } = req.body;
    const result = await db.query(
      `UPDATE advisories SET title=COALESCE($1,title),content=COALESCE($2,content),
       category=COALESCE($3,category),is_published=COALESCE($4,is_published),updated_at=NOW()
       WHERE id=$5 RETURNING *`,
      [title ?? null, content ?? null, category ?? null, typeof isPublished === 'boolean' ? isPublished : null, advisoryId]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Advisory not found.' });
    res.json({ success: true, advisory: result.rows[0] });
  } catch (error) { next(error); }
});

module.exports = router;