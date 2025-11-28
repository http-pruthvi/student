const AuthService = require('../services/authService');

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'Access denied. No token provided.',
        code: 'NO_TOKEN'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    try {
      const { user, decoded } = await AuthService.verifyToken(token);
      
      // Add user info to request object
      req.user = user;
      req.tokenPayload = decoded;
      
      next();
    } catch (error) {
      return res.status(401).json({
        error: 'Invalid or expired token.',
        code: 'INVALID_TOKEN'
      });
    }
  } catch (error) {
    console.error('Authentication middleware error:', error);
    return res.status(500).json({
      error: 'Internal server error during authentication.',
      code: 'AUTH_ERROR'
    });
  }
};

// Optional authentication middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      req.user = null;
      req.tokenPayload = null;
      return next();
    }

    const token = authHeader.substring(7);

    try {
      const { user, decoded } = await AuthService.verifyToken(token);
      req.user = user;
      req.tokenPayload = decoded;
    } catch (error) {
      // Ignore token errors for optional auth
      req.user = null;
      req.tokenPayload = null;
    }
    
    next();
  } catch (error) {
    console.error('Optional authentication middleware error:', error);
    req.user = null;
    req.tokenPayload = null;
    next();
  }
};

// Role-based authorization middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Access denied. Authentication required.',
        code: 'AUTH_REQUIRED'
      });
    }

    // For now, we don't have roles in the user model
    // This is a placeholder for future role-based access control
    if (roles.length > 0) {
      const userRole = req.user.role || 'user';
      
      if (!roles.includes(userRole)) {
        return res.status(403).json({
          error: 'Access denied. Insufficient permissions.',
          code: 'INSUFFICIENT_PERMISSIONS'
        });
      }
    }

    next();
  };
};

// Rate limiting middleware for authentication endpoints
const authRateLimit = (maxAttempts = 5, windowMs = 15 * 60 * 1000) => {
  const attempts = new Map();

  return (req, res, next) => {
    const key = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    // Clean up old entries
    for (const [ip, data] of attempts.entries()) {
      if (now - data.firstAttempt > windowMs) {
        attempts.delete(ip);
      }
    }

    const userAttempts = attempts.get(key);
    
    if (!userAttempts) {
      attempts.set(key, {
        count: 1,
        firstAttempt: now
      });
      return next();
    }

    if (now - userAttempts.firstAttempt > windowMs) {
      // Reset window
      attempts.set(key, {
        count: 1,
        firstAttempt: now
      });
      return next();
    }

    if (userAttempts.count >= maxAttempts) {
      return res.status(429).json({
        error: 'Too many authentication attempts. Please try again later.',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: Math.ceil((windowMs - (now - userAttempts.firstAttempt)) / 1000)
      });
    }

    userAttempts.count++;
    next();
  };
};

// Middleware to validate refresh token
const validateRefreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return res.status(400).json({
        error: 'Refresh token is required.',
        code: 'MISSING_REFRESH_TOKEN'
      });
    }

    req.refreshToken = refreshToken;
    next();
  } catch (error) {
    console.error('Refresh token validation error:', error);
    return res.status(500).json({
      error: 'Internal server error during token validation.',
      code: 'TOKEN_VALIDATION_ERROR'
    });
  }
};

// Middleware to check if user is verified (for email verification)
const requireVerified = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required.',
      code: 'AUTH_REQUIRED'
    });
  }

  if (!req.user.isVerified) {
    return res.status(403).json({
      error: 'Email verification required.',
      code: 'EMAIL_VERIFICATION_REQUIRED'
    });
  }

  next();
};

// Middleware to extract user ID from token for logout
const extractUserFromToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      
      try {
        const { user } = await AuthService.verifyToken(token);
        req.user = user;
      } catch (error) {
        // Token might be expired, but we still want to allow logout
        // Try to decode without verification to get user ID
        const jwt = require('jsonwebtoken');
        try {
          const decoded = jwt.decode(token);
          if (decoded && decoded.id) {
            req.userId = decoded.id;
          }
        } catch (decodeError) {
          // Ignore decode errors
        }
      }
    }
    
    next();
  } catch (error) {
    console.error('Token extraction error:', error);
    next(); // Continue even if extraction fails
  }
};

module.exports = {
  authenticate,
  optionalAuth,
  authorize,
  authRateLimit,
  validateRefreshToken,
  requireVerified,
  extractUserFromToken
};