/**
 * Simple role-based session authentication.
 *
 * Login logic stores:
 *   req.session.user = { userId, role }
 *
 * Dashboards use vanilla JS pages served by Express and call our JSON routes.
 */

function requireAuth(req, res, next) {
  if (req.session && req.session.user) {
    // Normalize session user data for downstream route handlers.
    req.user = {
      userId: req.session.user.userId,
      role: req.session.user.role,
    };
    return next();
  }

  return res.status(401).json({ error: "Unauthorized. Please log in." });
}

function requireRole(roles) {
  const allowed = Array.isArray(roles) ? roles : [roles];

  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({ error: "Unauthorized. Please log in." });
    }

    if (!allowed.includes(req.session.user.role)) {
      return res.status(403).json({ error: "Forbidden. Insufficient role permissions." });
    }

    // Keep requireAuth behavior consistent for the route handler.
    req.user = {
      userId: req.session.user.userId,
      role: req.session.user.role,
    };

    return next();
  };
}

module.exports = { requireAuth, requireRole };

