const jwt = require('jsonwebtoken');

// In-memory token blacklist (production: use Redis)
const tokenBlacklist = new Set();

const addTokenToBlacklist = (token) => {
  if (token) tokenBlacklist.add(token);
};

const isBlacklisted = (token) => token && tokenBlacklist.has(token);

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to access this route'
      });
    }

    if (isBlacklisted(token)) {
      return res.status(401).json({
        success: false,
        message: 'Token has been revoked'
      });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: 'Token expired or invalid'
      });
    }
  } catch (error) {
    next(error);
  }
};

module.exports = { protect, addTokenToBlacklist, isBlacklisted };