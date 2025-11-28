const Joi = require('joi');

// Generic API Response validation schemas
const apiResponseSchema = Joi.object({
  success: Joi.boolean().required(),
  message: Joi.string().optional(),
  data: Joi.any().optional(),
  error: Joi.string().optional(),
});

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  total: Joi.number().integer().min(0).required(),
  totalPages: Joi.number().integer().min(0).required(),
});

const paginatedResponseSchema = Joi.object({
  success: Joi.boolean().required(),
  data: Joi.array().required(),
  pagination: paginationSchema.required(),
});

// Auth validation schemas
const authTokenSchema = Joi.object({
  accessToken: Joi.string().required(),
  refreshToken: Joi.string().required(),
  expiresIn: Joi.number().required(),
});

const authResponseSchema = Joi.object({
  success: Joi.boolean().required(),
  data: Joi.object({
    user: Joi.any().required(),
    tokens: authTokenSchema.required(),
  }).required(),
});

// Error validation schemas
const apiErrorSchema = Joi.object({
  success: Joi.boolean().valid(false).required(),
  error: Joi.string().required(),
  code: Joi.string().optional(),
  details: Joi.any().optional(),
});

module.exports = {
  apiValidation: {
    apiResponseSchema,
    paginationSchema,
    paginatedResponseSchema,
    authTokenSchema,
    authResponseSchema,
    apiErrorSchema,
  },
};