const router = require('express').Router();
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT u.id,u.full_name,u.email,p.city,p.neighborhood,p.backup_setup,p.backup_notes
       FROM users u LEFT JOIN profiles p ON p.user_id=u.id WHERE u.id=$1`,
      [req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Profile not found.' });
    res.json({ success: true, profile: result.rows[0] });
  } catch (error) { next(error); }
});

router.put('/', authenticate, async (req, res, next) => {
  const { fullName, city, neighborhood, backupSetup, backupNotes } = req.body;
  const validBackupSetups = ['inverter', 'solar', 'power_bank', 'generator', 'none', 'other'];

  if (backupSetup !== undefined && !validBackupSetups.includes(backupSetup)) {
    return res.status(400).json({ success: false, message: 'Choose a valid backup setup.' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    if (typeof fullName === 'string' && fullName.trim()) {
      await client.query(
        'UPDATE users SET full_name=$1,updated_at=NOW() WHERE id=$2',
        [fullName.trim(), req.user.id]
      );
    }

    // A profile edit may change only one field. NULL means "leave the saved
    // value alone", while an empty string lets the user clear a text field.
    await client.query(
      `UPDATE profiles SET
       city=COALESCE($1,city),
       neighborhood=COALESCE($2,neighborhood),
       backup_setup=COALESCE($3,backup_setup),
       backup_notes=COALESCE($4,backup_notes),
       updated_at=NOW()
       WHERE user_id=$5`,
      [
        city === undefined ? null : city.trim(),
        neighborhood === undefined ? null : neighborhood.trim(),
        backupSetup ?? null,
        backupNotes === undefined ? null : backupNotes.trim(),
        req.user.id
      ]
    );

    await client.query('COMMIT');

    const result = await db.query(
      `SELECT u.id,u.full_name,u.email,p.city,p.neighborhood,p.backup_setup,p.backup_notes
       FROM users u JOIN profiles p ON p.user_id=u.id WHERE u.id=$1`,
      [req.user.id]
    );
    res.json({ success: true, profile: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
});


// Account deletion is permanent. Foreign-key cascades remove the user's profile,
// reports, confirmations and bookmarks; authored public content keeps its history
// where the schema uses ON DELETE SET NULL.
router.delete('/account', authenticate, async (req, res, next) => {
  if (req.user.role === 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Administrator accounts cannot be deleted from the profile page. Contact the project owner to arrange an admin handover first.'
    });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');
    const deleted = await client.query(
      "DELETE FROM users WHERE id=$1 AND role='user' RETURNING id",
      [req.user.id]
    );
    if (!deleted.rowCount) {
      await client.query('ROLLBACK');
      return res.status(404).json({ success: false, message: 'Account not found or no longer available.' });
    }
    await client.query('COMMIT');
    res.json({ success: true, message: 'Your account and associated personal data have been deleted.' });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
});

module.exports = router;