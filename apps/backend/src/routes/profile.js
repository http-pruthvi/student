const express = require('express');
const router = express.Router();
const UserProfileService = require('../services/userProfileService');
const { userValidation, sanitizeProfileData, sanitizeBasicInfo, sanitizeSkillData, sanitizeGoalData } = require('@cea/shared/src/validation/user');
const { authenticate } = require('../middleware/auth');

// Validation middleware
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    req.validatedData = value;
    next();
  };
};

// Get complete user profile
router.get('/', authenticate, async (req, res) => {
  try {
    const profile = await UserProfileService.getCompleteProfile(req.user.id);
    res.json({
      success: true,
      data: profile
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve profile'
    });
  }
});

// Update basic user information
router.put('/basic', authenticate, validateRequest(userValidation.updateBasicInfoSchema), async (req, res) => {
  try {
    const sanitizedData = sanitizeBasicInfo(req.validatedData);
    const updatedUser = await UserProfileService.updateBasicInfo(req.user.id, sanitizedData);
    
    res.json({
      success: true,
      message: 'Basic information updated successfully',
      data: updatedUser
    });
  } catch (error) {
    console.error('Update basic info error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update basic information'
    });
  }
});

// Create or update user profile
router.put('/', authenticate, validateRequest(userValidation.updateUserProfileSchema), async (req, res) => {
  try {
    const sanitizedData = sanitizeProfileData(req.validatedData);
    const profile = await UserProfileService.createOrUpdateProfile(req.user.id, sanitizedData);
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: profile
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update profile'
    });
  }
});

// Get profile completion percentage
router.get('/completion', authenticate, async (req, res) => {
  try {
    const completion = await UserProfileService.getProfileCompletion(req.user.id);
    res.json({
      success: true,
      data: { completion }
    });
  } catch (error) {
    console.error('Get profile completion error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get profile completion'
    });
  }
});

// Skills endpoints
router.get('/skills', authenticate, async (req, res) => {
  try {
    const skills = await UserProfileService.getUserSkills(req.user.id);
    res.json({
      success: true,
      data: skills
    });
  } catch (error) {
    console.error('Get skills error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve skills'
    });
  }
});

router.post('/skills', authenticate, validateRequest(userValidation.skillSchema), async (req, res) => {
  try {
    const sanitizedData = sanitizeSkillData(req.validatedData);
    const skill = await UserProfileService.addOrUpdateSkill(req.user.id, sanitizedData);
    
    res.status(201).json({
      success: true,
      message: 'Skill added successfully',
      data: skill
    });
  } catch (error) {
    console.error('Add skill error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add skill'
    });
  }
});

router.delete('/skills/:skillId', authenticate, async (req, res) => {
  try {
    const { skillId } = req.params;
    await UserProfileService.deleteSkill(req.user.id, skillId);
    
    res.json({
      success: true,
      message: 'Skill deleted successfully'
    });
  } catch (error) {
    console.error('Delete skill error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete skill'
    });
  }
});

// Goals endpoints
router.get('/goals', authenticate, async (req, res) => {
  try {
    const { status } = req.query;
    const goals = await UserProfileService.getUserGoals(req.user.id, status);
    res.json({
      success: true,
      data: goals
    });
  } catch (error) {
    console.error('Get goals error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to retrieve goals'
    });
  }
});

router.post('/goals', authenticate, validateRequest(userValidation.goalSchema), async (req, res) => {
  try {
    const sanitizedData = sanitizeGoalData(req.validatedData);
    const goal = await UserProfileService.addGoal(req.user.id, sanitizedData);
    
    res.status(201).json({
      success: true,
      message: 'Goal added successfully',
      data: goal
    });
  } catch (error) {
    console.error('Add goal error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to add goal'
    });
  }
});

router.put('/goals/:goalId', authenticate, validateRequest(userValidation.updateGoalSchema), async (req, res) => {
  try {
    const { goalId } = req.params;
    const sanitizedData = sanitizeGoalData(req.validatedData);
    const goal = await UserProfileService.updateGoal(req.user.id, goalId, sanitizedData);
    
    res.json({
      success: true,
      message: 'Goal updated successfully',
      data: goal
    });
  } catch (error) {
    console.error('Update goal error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update goal'
    });
  }
});

router.delete('/goals/:goalId', authenticate, async (req, res) => {
  try {
    const { goalId } = req.params;
    await UserProfileService.deleteGoal(req.user.id, goalId);
    
    res.json({
      success: true,
      message: 'Goal deleted successfully'
    });
  } catch (error) {
    console.error('Delete goal error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete goal'
    });
  }
});

// Delete entire user profile
router.delete('/', authenticate, async (req, res) => {
  try {
    await UserProfileService.deleteUserProfile(req.user.id);
    
    res.json({
      success: true,
      message: 'Profile deleted successfully'
    });
  } catch (error) {
    console.error('Delete profile error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete profile'
    });
  }
});

module.exports = router;