const router = require('express').Router();
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const { area = '', status = '', hours = '168' } = req.query;
    const allowed = ['', 'power_on', 'outage', 'low_voltage'];
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status filter.' });
    const age = hours === 'all' ? null : Math.min(Math.max(Number(hours) || 168, 1), 720);
    const result = await db.query(
      `SELECT r.id,r.city,r.neighborhood,r.status,r.estimated_duration,r.notes,r.is_verified,r.reported_at,
       u.full_name AS reporter,COUNT(c.id)::int AS confirmation_count
       FROM outage_reports r JOIN users u ON u.id=r.user_id
       LEFT JOIN report_confirmations c ON c.report_id=r.id
       WHERE r.is_removed=FALSE AND ($1='' OR (r.city || ' ' || r.neighborhood) ILIKE '%' || $1 || '%')
       AND ($2='' OR r.status=$2) AND ($3::int IS NULL OR r.reported_at >= NOW() - ($3 || ' hours')::interval)
       GROUP BY r.id,u.full_name ORDER BY r.reported_at DESC LIMIT 100`,
      [area.trim(), status, age]
    );
    res.json({ success: true, reports: result.rows });
  } catch (error) { next(error); }
});

router.post('/', authenticate, async (req, res, next) => {
  try {
    const { city, neighborhood, status, estimatedDuration = '', notes = '' } = req.body;
    if (!city?.trim() || !neighborhood?.trim() || !['power_on','outage','low_voltage'].includes(status)) {
      return res.status(400).json({ success: false, message: 'City, neighbourhood and a valid power status are required.' });
    }
    const result = await db.query(
      `INSERT INTO outage_reports(user_id,city,neighborhood,status,estimated_duration,notes)
       VALUES($1,$2,$3,$4,$5,$6) RETURNING id,city,neighborhood,status,estimated_duration,notes,reported_at`,
      [req.user.id, city.trim(), neighborhood.trim(), status, estimatedDuration.trim(), notes.trim()]
    );
    res.status(201).json({ success: true, report: result.rows[0] });
  } catch (error) { next(error); }
});

router.post('/:id/confirm', authenticate, async (req, res, next) => {
  try {
    const reportId = Number(req.params.id);
    if (!Number.isSafeInteger(reportId) || reportId < 1) return res.status(400).json({ success: false, message: 'Invalid report ID.' });
    const report = await db.query('SELECT id FROM outage_reports WHERE id=$1 AND is_removed=FALSE', [reportId]);
    if (!report.rowCount) return res.status(404).json({ success: false, message: 'Report not found.' });

    // The unique constraint on (report_id, user_id) makes repeated clicks safe:
    // one account can confirm a report only once.
    await db.query(
      'INSERT INTO report_confirmations(report_id,user_id) VALUES($1,$2) ON CONFLICT(report_id,user_id) DO NOTHING',
      [reportId, req.user.id]
    );
    res.json({ success: true, message: 'Report confirmed.' });
  } catch (error) { next(error); }
});

module.exports = router;