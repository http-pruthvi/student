// Shared utilities and constants for Career Education Advisor

const { userValidation } = require('./validation/user');
const { apiValidation } = require('./validation/api');
const { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } = require('./constants/languages');
const { SKILL_CATEGORIES, COMMON_SKILLS, SKILL_LEVELS } = require('./constants/skills');

module.exports = {
  // Validation schemas
  userValidation,
  apiValidation,
  
  // Constants
  SUPPORTED_LANGUAGES,
  DEFAULT_LANGUAGE,
  SKILL_CATEGORIES,
  COMMON_SKILLS,
  SKILL_LEVELS,
};