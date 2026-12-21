const jwt = require('jsonwebtoken');

// Verify the bearer token once here; protected routes can then use req.user
// without handling token parsing or signature checks themselves.
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Please log in to continue.' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Your session is invalid or has expired. Please log in again.' });
  }
}

// Authentication alone is not enough for moderation: only accounts whose
// role was assigned by an administrator may pass this second check.
function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ success: false, message: 'Administrator access is required.' });
  next();
}

module.exports = { authenticate, requireAdmin };