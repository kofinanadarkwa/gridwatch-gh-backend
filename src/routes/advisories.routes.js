const router = require('express').Router();
const db = require('../config/db');

router.get('/', async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id,title,content,category,created_at FROM advisories WHERE is_published=TRUE ORDER BY created_at DESC'
    );
    res.json({ success: true, advisories: result.rows });
  } catch (error) { next(error); }
});

module.exports = router;