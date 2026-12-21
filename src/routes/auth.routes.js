const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const rateLimit = require('express-rate-limit');

const adminRegistrationLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many admin registration attempts. Please try again later.' }
});
const { authenticate } = require('../middleware/auth');

function makeToken(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
}

router.post('/register', async (req, res, next) => {
  try {
    const { fullName, email, password, city = '', neighborhood = '', backupSetup = 'none' } = req.body;
    const validBackupSetups = ['inverter', 'solar', 'power_bank', 'generator', 'none', 'other'];
    if (!fullName?.trim() || !email?.trim() || !password) return res.status(400).json({ success: false, message: 'Full name, email and password are required.' });
    if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    if (!validBackupSetups.includes(backupSetup)) return res.status(400).json({ success: false, message: 'Choose a valid backup setup.' });

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rowCount) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });

    // Passwords are stored as slow hashes, never as readable text.
    const passwordHash = await bcrypt.hash(password, 12);
    const client = await db.pool.connect();
    try {
      // The account and its profile belong together. A transaction prevents
      // an account being left behind if profile creation fails.
      await client.query('BEGIN');
      const inserted = await client.query(
        'INSERT INTO users(full_name,email,password_hash) VALUES($1,$2,$3) RETURNING id,full_name,email,role',
        [fullName.trim(), normalizedEmail, passwordHash]
      );
      const user = inserted.rows[0];
      await client.query(
        'INSERT INTO profiles(user_id,city,neighborhood,backup_setup) VALUES($1,$2,$3,$4)',
        [user.id, city.trim(), neighborhood.trim(), backupSetup]
      );
      await client.query('COMMIT');
      res.status(201).json({ success: true, token: makeToken(user), user });
    } catch (error) {
      await client.query('ROLLBACK'); throw error;
    } finally { client.release(); }
  } catch (error) { next(error); }
});

// The first administrator can be created without a shared code. A transaction-scoped
// advisory lock serializes setup attempts, so two visitors cannot both claim first-admin access.
router.post('/register-admin', adminRegistrationLimit, async (req, res, next) => {
  const { fullName, email, password, city = '', neighborhood = '', backupSetup = 'none' } = req.body;
  const validBackupSetups = ['inverter', 'solar', 'power_bank', 'generator', 'none', 'other'];

  if (!fullName?.trim() || !email?.trim() || !password) {
    return res.status(400).json({ success: false, message: 'Full name, email and password are required.' });
  }
  if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
  if (!validBackupSetups.includes(backupSetup)) return res.status(400).json({ success: false, message: 'Choose a valid backup setup.' });

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 12);
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      // Every registration attempt takes the same lock before checking for an admin.
      await client.query('SELECT pg_advisory_xact_lock($1)', [73190421]);
      const existingAdmin = await client.query("SELECT id FROM users WHERE role = 'admin' LIMIT 1");
      if (existingAdmin.rowCount) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          success: false,
          message: 'The first administrator account has already been created. Please log in or contact the project owner.'
        });
      }
      const existingUser = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
      if (existingUser.rowCount) {
        await client.query('ROLLBACK');
        return res.status(409).json({ success: false, message: 'An account with this email already exists. Try logging in instead.' });
      }
      const inserted = await client.query(
        "INSERT INTO users(full_name,email,password_hash,role) VALUES($1,$2,$3,'admin') RETURNING id,full_name,email,role",
        [fullName.trim(), normalizedEmail, passwordHash]
      );
      const user = inserted.rows[0];
      await client.query(
        'INSERT INTO profiles(user_id,city,neighborhood,backup_setup) VALUES($1,$2,$3,$4)',
        [user.id, city.trim(), neighborhood.trim(), backupSetup]
      );
      await client.query('COMMIT');
      return res.status(201).json({ success: true, token: makeToken(user), user });
    } catch (error) {
      await client.query('ROLLBACK');
      if (error.code === '23505') return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password are required.' });
    const result = await db.query(
      'SELECT id,full_name,email,password_hash,role FROM users WHERE email=$1',
      [email.trim().toLowerCase()]
    );
    const user = result.rows[0];
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found. Please register to join GridWatch GH.'
      });
    }
    if (!(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({
        success: false,
        message: 'Incorrect password. Please try again.'
      });
    }
    delete user.password_hash;
    res.json({ success: true, token: makeToken(user), user });
  } catch (error) { next(error); }
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT u.id,u.full_name,u.email,u.role,p.city,p.neighborhood,p.backup_setup,p.backup_notes
       FROM users u LEFT JOIN profiles p ON p.user_id=u.id WHERE u.id=$1`,
      [req.user.id]
    );
    if (!result.rowCount) return res.status(404).json({ success: false, message: 'Account not found.' });
    res.json({ success: true, user: result.rows[0] });
  } catch (error) { next(error); }
});

module.exports = router;