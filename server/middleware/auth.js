const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'university_ticketing_system_secret_key_2026';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error: 'تأیید هویت الزامی است',
      message: 'توکن دسترسی معتبر یافت نشد'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({
        error: 'توکن نامعتبر است',
        message: 'توکن منقضی یا نامعتبر شده است'
      });
    }

    req.user = decoded;
    next();
  });
}

function requireRole(allowedRoles) {
  const rolesArray = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'تأیید هویت الزامی است',
        message: 'کاربر احراز هویت نشده است'
      });
    }

    if (!rolesArray.includes(req.user.role)) {
      return res.status(403).json({
        error: 'عدم دسترسی',
        message: 'شما دسترسی لازم برای انجام این عملیات را ندارید'
      });
    }

    next();
  };
}

module.exports = {
  authenticateToken,
  requireRole,
  JWT_SECRET
};
