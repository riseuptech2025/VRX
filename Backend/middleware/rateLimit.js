const { RateLimiterMemory } = require('rate-limiter-flexible');

const rateLimiter = new RateLimiterMemory({
  points: 10,
  duration: 15 * 60
});

const authRateLimit = (req, res, next) => {
  const key = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || req.socket?.remoteAddress || 'unknown';
  rateLimiter.consume(key)
    .then(() => next())
    .catch(() => {
      res.status(429).json({
        success: false,
        message: 'Too many requests. Please try again later.'
      });
    });
};

module.exports = { authRateLimit };
