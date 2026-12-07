const jwt = require('jsonwebtoken');

const requireAdmin = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: '未登入或 token 無效' });
  }

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: '伺服器未設定 JWT_SECRET' });
    }
    const payload = jwt.verify(token, secret);
    if (payload.role !== 'admin') {
      return res.status(403).json({ message: '無權限' });
    }
    req.admin = payload;
    return next();
  } catch (_error) {
    return res.status(401).json({ message: '未登入或 token 無效' });
  }
};

module.exports = requireAdmin;
