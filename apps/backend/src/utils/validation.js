const Joi = require('joi');

/**
 * Validate AI query input
 * @param {Object} data - Query data to validate
 * @returns {Object} - Validation result
 */
function validateQuery(data) {
  const schema = Joi.object({
    query: Joi.string()
      .min(1)
      .max(2000)
      .required()
      .messages({
        'string.empty': 'Query cannot be empty',
        'string.min': 'Query must be at least 1 character long',
        'string.max': 'Query cannot exceed 2000 characters',
        'any.required': 'Query is required'
      }),
    
    context: Joi.object({
      model: Joi.string().valid('gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo-preview').optional(),
      maxTokens: Joi.number().integer().min(10).max(4000).optional(),
      temperature: Joi.number().min(0).max(2).optional(),
      language: Joi.string().optional(),
      category: Joi.string().valid('career', 'education', 'skills', 'general').optional()
    }).optional().default({})
  });

  const { error, value } = schema.validate(data, { abortEarly: false });

  if (error) {
    return {
      isValid: false,
      errors: error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }))
    };
  }

  return {
    isValid: true,
    data: value
  };
}

/**
 * Validate text input for preprocessing
 * @param {string} text - Text to validate
 * @returns {Object} - Validation result
 */
function validateText(text) {
  const schema = Joi.string()
    .min(1)
    .max(5000)
    .required();

  const { error } = schema.validate(text);

  if (error) {
    return {
      isValid: false,
      error: error.details[0].message
    };
  }

  return {
    isValid: true
  };
}

/**
 * Validate cache key
 * @param {string} key - Cache key to validate
 * @returns {boolean} - Is valid
 */
function validateCacheKey(key) {
  return typeof key === 'string' && key.length > 0 && key.length <= 250;
}

module.exports = {
  validateQuery,
  validateText,
  validateCacheKey
};