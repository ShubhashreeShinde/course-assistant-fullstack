const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Returns the logged-in user, or null. The database is checked on every request
// so blocking, role changes and password resets take effect immediately.
async function currentUser(req) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return null;
  let payload;
  try {
    payload = jwt.verify(header.slice(7), process.env.JWT_SECRET);
  } catch {
    return null;
  }
  const user = await User.findById(payload.userId);
  if (!user || user.blocked || (payload.v || 0) !== (user.tokenVersion || 0)) return null;
  return user;
}

function attach(req, user) {
  req.userId = String(user._id);
  req.userRole = user.role;
}

async function authMiddleware(req, res, next) {
  try {
    const user = await currentUser(req);
    if (!user) return res.status(401).json({ error: "Please log in again" });
    attach(req, user);
    next();
  } catch (err) {
    next(err);
  }
}

// Never rejects: an anonymous visitor just has no req.userId.
async function optionalAuth(req, res, next) {
  try {
    const user = await currentUser(req);
    if (user) attach(req, user);
    next();
  } catch (err) {
    next(err);
  }
}

// These must run after authMiddleware.
const requireRole = (roles, message) => (req, res, next) =>
  roles.includes(req.userRole) ? next() : res.status(403).json({ error: message });

module.exports = authMiddleware;
module.exports.optionalAuth = optionalAuth;
module.exports.facultyOnly = requireRole(["faculty", "admin"], "Faculty or admin access required");
module.exports.adminOnly = requireRole(["admin"], "Admin access required");
