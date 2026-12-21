const router = require('express').Router();
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

router.get('/', async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id,title,category,content,created_at FROM tips WHERE ($1 = \'\' OR category=$1 OR title ILIKE \'%\' || $1 || \'%\') ORDER BY created_at DESC',
      [String(req.query.search || '').trim()]
    );
    res.json({ success: true, tips: result.rows });
  } catch (error) { next(error); }
});

router.get('/bookmarks', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT t.id,t.title,t.category,t.content FROM tips t
       JOIN tip_bookmarks b ON b.tip_id=t.id WHERE b.user_id=$1 ORDER BY b.created_at DESC`,
      [req.user.id]
    );
    res.json({ success: true, bookmarks: result.rows });
  } catch (error) { next(error); }
});

router.post('/:id/bookmark', authenticate, async (req, res, next) => {
  try {
    const tipId = Number(req.params.id);
    if (!Number.isSafeInteger(tipId) || tipId < 1) return res.status(400).json({ success: false, message: 'Invalid tip ID.' });
    const tip = await db.query('SELECT id FROM tips WHERE id=$1', [tipId]);
    if (!tip.rowCount) return res.status(404).json({ success: false, message: 'Tip not found.' });
    await db.query('INSERT INTO tip_bookmarks(tip_id,user_id) VALUES($1,$2) ON CONFLICT(tip_id,user_id) DO NOTHING', [tipId, req.user.id]);
    res.json({ success: true, message: 'Tip bookmarked.' });
  } catch (error) { next(error); }
});

router.delete('/:id/bookmark', authenticate, async (req, res, next) => {
  try {
    await db.query('DELETE FROM tip_bookmarks WHERE tip_id=$1 AND user_id=$2', [Number(req.params.id), req.user.id]);
    res.json({ success: true, message: 'Bookmark removed.' });
  } catch (error) { next(error); }
});

module.exports = router;