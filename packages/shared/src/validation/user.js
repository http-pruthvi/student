const Joi = require('joi');

// User validation schemas
const userSchema = Joi.object({
  id: Joi.string().uuid().required(),
  email: Joi.string().email().required(),
  name: Joi.string().min(1).required(),
  age: Joi.number().integer().min(13).max(100).optional(),
  preferredLanguage: Joi.string().default('en'),
  academicLevel: Joi.string().optional(),
  createdAt: Joi.date().required(),
  updatedAt: Joi.date().required(),
});

const userProfileSchema = Joi.object({
  id: Joi.string().uuid().required(),
  userId: Joi.string().uuid().required(),
  subjects: Joi.array().items(Joi.string().trim().min(1).max(100)).max(20),
  interests: Joi.array().items(Joi.string().trim().min(1).max(100)).max(20),
  careerAspirations: Joi.array().items(Joi.string().trim().min(1).max(200)).max(10),
  academicPerformance: Joi.object({
    gpa: Joi.number().min(0).max(10).optional(),
    grade: Joi.string().valid('A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F').optional(),
    percentage: Joi.number().min(0).max(100).optional(),
    achievements: Joi.array().items(Joi.string().trim().max(200)).max(10).optional(),
    certifications: Joi.array().items(Joi.string().trim().max(200)).max(20).optional()
  }).optional(),
  createdAt: Joi.date().required(),
  updatedAt: Joi.date().required(),
});

const skillDataSchema = Joi.object({
  id: Joi.string().uuid().required(),
  userId: Joi.string().uuid().required(),
  skillName: Joi.string().required(),
  level: Joi.number().integer().min(1).max(5).required(),
  verified: Joi.boolean().default(false),
  lastAssessed: Joi.date().required(),
  createdAt: Joi.date().required(),
});

const goalDataSchema = Joi.object({
  id: Joi.string().uuid().required(),
  userId: Joi.string().uuid().required(),
  title: Joi.string().required(),
  description: Joi.string().optional(),
  targetDate: Joi.date().optional(),
  progress: Joi.number().integer().min(0).max(100).default(0),
  status: Joi.string().valid('active', 'completed', 'paused', 'cancelled').default('active'),
  createdAt: Joi.date().required(),
  updatedAt: Joi.date().required(),
});

// Request validation schemas
const createUserSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  name: Joi.string().min(1).required(),
  age: Joi.number().integer().min(13).max(100).optional(),
  preferredLanguage: Joi.string().default('en'),
});

const updateUserProfileSchema = Joi.object({
  subjects: Joi.array().items(Joi.string().trim().min(1).max(100)).max(20).optional(),
  interests: Joi.array().items(Joi.string().trim().min(1).max(100)).max(20).optional(),
  careerAspirations: Joi.array().items(Joi.string().trim().min(1).max(200)).max(10).optional(),
  academicPerformance: Joi.object({
    gpa: Joi.number().min(0).max(10).optional(),
    grade: Joi.string().valid('A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F').optional(),
    percentage: Joi.number().min(0).max(100).optional(),
    achievements: Joi.array().items(Joi.string().trim().max(200)).max(10).optional(),
    certifications: Joi.array().items(Joi.string().trim().max(200)).max(20).optional()
  }).optional(),
});

const updateBasicInfoSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).optional(),
  age: Joi.number().integer().min(13).max(100).optional(),
  preferredLanguage: Joi.string().valid('en', 'hi', 'bn', 'ta', 'te', 'mr', 'kn', 'gu', 'ml', 'pa').optional(),
  academicLevel: Joi.string().trim().max(100).optional(),
});

const skillSchema = Joi.object({
  skillName: Joi.string().trim().min(1).max(100).required(),
  level: Joi.number().integer().min(1).max(5).required(),
  verified: Joi.boolean().optional(),
});

const updateSkillSchema = Joi.object({
  level: Joi.number().integer().min(1).max(5).optional(),
  verified: Joi.boolean().optional(),
});

const goalSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required(),
  description: Joi.string().trim().max(1000).optional(),
  targetDate: Joi.date().greater('now').optional(),
  progress: Joi.number().integer().min(0).max(100).optional(),
  status: Joi.string().valid('active', 'completed', 'paused', 'cancelled').optional(),
  milestones: Joi.array().items(Joi.object({
    title: Joi.string().trim().min(1).max(200).required(),
    completed: Joi.boolean().default(false),
    completedAt: Joi.date().optional()
  })).max(20).optional(),
});

const updateGoalSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).optional(),
  description: Joi.string().trim().max(1000).optional(),
  targetDate: Joi.date().greater('now').optional(),
  progress: Joi.number().integer().min(0).max(100).optional(),
  status: Joi.string().valid('active', 'completed', 'paused', 'cancelled').optional(),
  milestones: Joi.array().items(Joi.object({
    title: Joi.string().trim().min(1).max(200).required(),
    completed: Joi.boolean().default(false),
    completedAt: Joi.date().optional()
  })).max(20).optional(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(1).required(),
});

// Validation helper functions
const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePassword = (password) => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

const validateName = (name) => {
  return name && name.trim().length >= 2;
};

const validateAge = (age) => {
  return age >= 13 && age <= 100;
};

// Data sanitization functions
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return str.trim().replace(/\s+/g, ' ');
};

const sanitizeArray = (arr) => {
  if (!Array.isArray(arr)) return arr;
  return arr.map(item => typeof item === 'string' ? sanitizeString(item) : item).filter(Boolean);
};

const sanitizeProfileData = (data) => {
  const sanitized = { ...data };
  
  if (sanitized.subjects) sanitized.subjects = sanitizeArray(sanitized.subjects);
  if (sanitized.interests) sanitized.interests = sanitizeArray(sanitized.interests);
  if (sanitized.careerAspirations) sanitized.careerAspirations = sanitizeArray(sanitized.careerAspirations);
  
  if (sanitized.academicPerformance) {
    const perf = sanitized.academicPerformance;
    if (perf.achievements) perf.achievements = sanitizeArray(perf.achievements);
    if (perf.certifications) perf.certifications = sanitizeArray(perf.certifications);
  }
  
  return sanitized;
};

const sanitizeBasicInfo = (data) => {
  const sanitized = { ...data };
  if (sanitized.name) sanitized.name = sanitizeString(sanitized.name);
  if (sanitized.academicLevel) sanitized.academicLevel = sanitizeString(sanitized.academicLevel);
  return sanitized;
};

const sanitizeSkillData = (data) => {
  const sanitized = { ...data };
  if (sanitized.skillName) sanitized.skillName = sanitizeString(sanitized.skillName);
  return sanitized;
};

const sanitizeGoalData = (data) => {
  const sanitized = { ...data };
  if (sanitized.title) sanitized.title = sanitizeString(sanitized.title);
  if (sanitized.description) sanitized.description = sanitizeString(sanitized.description);
  
  if (sanitized.milestones && Array.isArray(sanitized.milestones)) {
    sanitized.milestones = sanitized.milestones.map(milestone => ({
      ...milestone,
      title: sanitizeString(milestone.title)
    }));
  }
  
  return sanitized;
};

module.exports = {
  userValidation: {
    userSchema,
    userProfileSchema,
    skillDataSchema,
    goalDataSchema,
    createUserSchema,
    updateUserProfileSchema,
    updateBasicInfoSchema,
    skillSchema,
    updateSkillSchema,
    goalSchema,
    updateGoalSchema,
    loginSchema,
  },
  validateEmail,
  validatePassword,
  validateName,
  validateAge,
  sanitizeString,
  sanitizeArray,
  sanitizeProfileData,
  sanitizeBasicInfo,
  sanitizeSkillData,
  sanitizeGoalData,
};