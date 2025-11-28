const NodeCache = require('node-cache');

// Create cache for rate limiting with 1 hour TTL
const rateLimitCache = new NodeCache({ stdTTL: 3600 });

/**
 * Simple rate limiting middleware
 * @param {Object} options - Rate limit options
 * @returns {Function} - Express middleware
 */
function rateLimit(options = {}) {
  const {
    windowMs = 15 * 60 * 1000, // 15 minutes
    max = 100, // Maximum requests per window
    message = 'Too many requests, please try again later',
    keyGenerator = (req) => req.ip || req.connection.remoteAddress
  } = options;

  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = Date.now();
    const windowStart = now - windowMs;
    
    // Get existing requests for this key
    let requests = rateLimitCache.get(key) || [];
    
    // Filter out old requests outside the window
    requests = requests.filter(timestamp => timestamp > windowStart);
    
    // Check if limit exceeded
    if (requests.length >= max) {
      return res.status(429).json(
        typeof message === 'object' ? message : { error: message }
      );
    }
    
    // Add current request
    requests.push(now);
    
    // Update cache
    rateLimitCache.set(key, requests, Math.ceil(windowMs / 1000));
    
    // Add rate limit headers
    res.set({
      'X-RateLimit-Limit': max,
      'X-RateLimit-Remaining': Math.max(0, max - requests.length),
      'X-RateLimit-Reset': new Date(now + windowMs).toISOString()
    });
    
    next();
  };
}

// Predefined rate limits for different operations
const rateLimits = {
  // Standard API calls
  standard: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
    message: 'Too many requests, please try again later'
  }),

  // Authentication operations
  auth: rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: 'Too many authentication attempts, please try again later'
  }),

  // AI query operations
  aiQuery: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10,
    message: 'Too many AI queries, please wait before making more requests'
  }),

  // Content creation operations
  createContent: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 20,
    message: 'Too many content creation requests, please slow down'
  }),

  // Content update operations
  updateContent: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30,
    message: 'Too many content update requests, please slow down'
  }),

  // Content deletion operations
  deleteContent: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 10,
    message: 'Too many deletion requests, please slow down'
  }),

  // File upload operations
  fileUpload: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5,
    message: 'Too many file upload requests, please wait before uploading more files'
  }),

  // Search operations
  search: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30,
    message: 'Too many search requests, please slow down'
  }),

  // Admin-only operations
  adminOnly: rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 50,
    message: 'Too many admin requests, please slow down'
  })
};

module.exports = rateLimit;
module.exports.standard = rateLimits.standard;
module.exports.auth = rateLimits.auth;
module.exports.aiQuery = rateLimits.aiQuery;
module.exports.createContent = rateLimits.createContent;
module.exports.updateContent = rateLimits.updateContent;
module.exports.deleteContent = rateLimits.deleteContent;
module.exports.fileUpload = rateLimits.fileUpload;
module.exports.search = rateLimits.search;
module.exports.adminOnly = rateLimits.adminOnly;