const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { redisClient } = require('../config/database');
const { validateEmail, validatePassword } = require('@cea/shared/src/validation/user');

class AuthService {
  // Register new user
  static async register(userData) {
    const { email, password, name, age, preferredLanguage, academicLevel } = userData;

    // Validate input
    if (!validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    if (!validatePassword(password)) {
      throw new Error('Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character');
    }

    if (!name || name.trim().length < 2) {
      throw new Error('Name must be at least 2 characters long');
    }

    if (age && (age < 13 || age > 100)) {
      throw new Error('Age must be between 13 and 100');
    }

    try {
      // Create user
      const user = await User.create({
        email: email.trim(),
        password: password,
        name: name.trim(),
        age: age || null,
        preferredLanguage: preferredLanguage || 'en',
        academicLevel: academicLevel || null
      });

      // Generate tokens
      const accessToken = user.generateToken();
      const refreshToken = user.generateRefreshToken();

      // Store refresh token in Redis
      await AuthService.storeRefreshToken(user.id, refreshToken);

      return {
        user: user.toJSON(),
        accessToken,
        refreshToken
      };
    } catch (error) {
      throw error;
    }
  }

  // Login user
  static async login(email, password) {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    try {
      // Find user
      const user = await User.findByEmail(email);
      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Verify password
      const isValidPassword = await user.verifyPassword(password);
      if (!isValidPassword) {
        throw new Error('Invalid email or password');
      }

      // Generate tokens
      const accessToken = user.generateToken();
      const refreshToken = user.generateRefreshToken();

      // Store refresh token in Redis
      await AuthService.storeRefreshToken(user.id, refreshToken);

      return {
        user: user.toJSON(),
        accessToken,
        refreshToken
      };
    } catch (error) {
      throw error;
    }
  }

  // OAuth login/register
  static async oauthLogin(oauthData) {
    const { email, name, provider, providerId, age, preferredLanguage } = oauthData;

    if (!email || !name || !provider || !providerId) {
      throw new Error('Missing required OAuth data');
    }

    try {
      // Try to find existing user by OAuth
      let user = await User.findByOAuth(provider, providerId);

      if (!user) {
        // Try to find by email
        user = await User.findByEmail(email);
        
        if (user) {
          throw new Error('User with this email already exists. Please login with your password or link your OAuth account.');
        }

        // Create new user
        user = await User.createWithOAuth({
          email: email.trim(),
          name: name.trim(),
          provider,
          providerId,
          age: age || null,
          preferredLanguage: preferredLanguage || 'en'
        });
      }

      // Generate tokens
      const accessToken = user.generateToken();
      const refreshToken = user.generateRefreshToken();

      // Store refresh token in Redis
      await AuthService.storeRefreshToken(user.id, refreshToken);

      return {
        user: user.toJSON(),
        accessToken,
        refreshToken
      };
    } catch (error) {
      throw error;
    }
  }

  // Refresh access token
  static async refreshToken(refreshToken) {
    if (!refreshToken) {
      throw new Error('Refresh token is required');
    }

    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
      
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }

      // Check if refresh token exists in Redis
      const storedToken = await AuthService.getRefreshToken(decoded.id);
      if (!storedToken || storedToken !== refreshToken) {
        throw new Error('Invalid or expired refresh token');
      }

      // Find user
      const user = await User.findById(decoded.id);
      if (!user) {
        throw new Error('User not found');
      }

      // Generate new tokens
      const newAccessToken = user.generateToken();
      const newRefreshToken = user.generateRefreshToken();

      // Replace refresh token in Redis
      await AuthService.storeRefreshToken(user.id, newRefreshToken);

      return {
        user: user.toJSON(),
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      };
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        throw new Error('Invalid or expired refresh token');
      }
      throw error;
    }
  }

  // Logout user
  static async logout(userId, refreshToken) {
    try {
      // Remove refresh token from Redis
      if (refreshToken) {
        await AuthService.removeRefreshToken(userId);
      }
      
      return { message: 'Logged out successfully' };
    } catch (error) {
      throw error;
    }
  }

  // Verify access token
  static async verifyToken(token) {
    if (!token) {
      throw new Error('Token is required');
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      // Find user to ensure they still exist
      const user = await User.findById(decoded.id);
      if (!user) {
        throw new Error('User not found');
      }

      return {
        user: user.toJSON(),
        decoded
      };
    } catch (error) {
      if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        throw new Error('Invalid or expired token');
      }
      throw error;
    }
  }

  // Store refresh token in Redis
  static async storeRefreshToken(userId, refreshToken) {
    try {
      if (redisClient.isOpen) {
        const key = `refresh_token:${userId}`;
        const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
        
        // Convert expiry to seconds
        const expirySeconds = expiresIn.includes('d') 
          ? parseInt(expiresIn) * 24 * 60 * 60 
          : parseInt(expiresIn);

        await redisClient.setEx(key, expirySeconds, refreshToken);
      }
    } catch (error) {
      console.warn('Failed to store refresh token in Redis:', error.message);
      // Continue without Redis in development
      if (process.env.NODE_ENV === 'production') {
        throw error;
      }
    }
  }

  // Get refresh token from Redis
  static async getRefreshToken(userId) {
    try {
      if (redisClient.isOpen) {
        const key = `refresh_token:${userId}`;
        return await redisClient.get(key);
      }
      return null;
    } catch (error) {
      console.warn('Failed to get refresh token from Redis:', error.message);
      return null;
    }
  }

  // Remove refresh token from Redis
  static async removeRefreshToken(userId) {
    try {
      if (redisClient.isOpen) {
        const key = `refresh_token:${userId}`;
        await redisClient.del(key);
      }
    } catch (error) {
      console.warn('Failed to remove refresh token from Redis:', error.message);
      // Continue without Redis in development
      if (process.env.NODE_ENV === 'production') {
        throw error;
      }
    }
  }

  // Change password
  static async changePassword(userId, currentPassword, newPassword) {
    if (!currentPassword || !newPassword) {
      throw new Error('Current password and new password are required');
    }

    if (!validatePassword(newPassword)) {
      throw new Error('New password must be at least 8 characters long and contain uppercase, lowercase, number, and special character');
    }

    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isValidPassword = await user.verifyPassword(currentPassword);
      if (!isValidPassword) {
        throw new Error('Current password is incorrect');
      }

      // Update password
      await user.updatePassword(newPassword);

      // Invalidate all refresh tokens for this user
      await AuthService.removeRefreshToken(userId);

      return { message: 'Password changed successfully' };
    } catch (error) {
      throw error;
    }
  }

  // Request password reset (placeholder for email integration)
  static async requestPasswordReset(email) {
    if (!validateEmail(email)) {
      throw new Error('Invalid email format');
    }

    try {
      const user = await User.findByEmail(email);
      if (!user) {
        // Don't reveal if user exists or not
        return { message: 'If an account with this email exists, a password reset link has been sent.' };
      }

      // TODO: Implement email service integration
      // For now, just return success message
      console.log(`Password reset requested for user: ${user.email}`);
      
      return { message: 'If an account with this email exists, a password reset link has been sent.' };
    } catch (error) {
      throw error;
    }
  }
}

module.exports = AuthService;