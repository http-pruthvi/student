const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');

class UserProfileService {
  // Get complete user profile with all related data
  static async getCompleteProfile(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const profile = await UserProfile.findByUserId(userId);
      const skills = await Skill.findByUserId(userId);
      const goals = await Goal.findByUserId(userId);

      return {
        user: user.toJSON(),
        profile: profile ? profile.toJSON() : null,
        skills: skills.map(skill => skill.toJSON()),
        goals: goals.map(goal => goal.toJSON())
      };
    } catch (error) {
      throw error;
    }
  }

  // Create or update user profile
  static async createOrUpdateProfile(userId, profileData) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      let profile = await UserProfile.findByUserId(userId);
      
      if (profile) {
        // Update existing profile
        profile = await profile.update(profileData);
      } else {
        // Create new profile
        profile = await UserProfile.create(userId, profileData);
      }

      return profile.toJSON();
    } catch (error) {
      throw error;
    }
  }

  // Update basic user information
  static async updateBasicInfo(userId, updateData) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const updatedUser = await user.update(updateData);
      return updatedUser.toJSON();
    } catch (error) {
      throw error;
    }
  }

  // Add or update skill
  static async addOrUpdateSkill(userId, skillData) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Check if skill already exists
      const existingSkills = await Skill.findByUserId(userId);
      const existingSkill = existingSkills.find(skill => 
        skill.skillName.toLowerCase() === skillData.skillName.toLowerCase()
      );

      let skill;
      if (existingSkill) {
        // Update existing skill
        skill = await existingSkill.update({
          level: skillData.level,
          verified: skillData.verified || existingSkill.verified
        });
      } else {
        // Create new skill
        skill = await Skill.create({
          userId,
          ...skillData
        });
      }

      return skill.toJSON();
    } catch (error) {
      throw error;
    }
  }

  // Get user skills
  static async getUserSkills(userId) {
    try {
      const skills = await Skill.findByUserId(userId);
      return skills.map(skill => skill.toJSON());
    } catch (error) {
      throw error;
    }
  }

  // Delete skill
  static async deleteSkill(userId, skillId) {
    try {
      const skill = await Skill.findById(skillId);
      if (!skill) {
        throw new Error('Skill not found');
      }

      if (skill.userId !== userId) {
        throw new Error('Unauthorized to delete this skill');
      }

      await skill.delete();
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Add goal
  static async addGoal(userId, goalData) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      const goal = await Goal.create({
        userId,
        ...goalData
      });

      return goal.toJSON();
    } catch (error) {
      throw error;
    }
  }

  // Update goal
  static async updateGoal(userId, goalId, updateData) {
    try {
      const goal = await Goal.findById(goalId);
      if (!goal) {
        throw new Error('Goal not found');
      }

      if (goal.userId !== userId) {
        throw new Error('Unauthorized to update this goal');
      }

      const updatedGoal = await goal.update(updateData);
      return updatedGoal.toJSON();
    } catch (error) {
      throw error;
    }
  }

  // Get user goals
  static async getUserGoals(userId, status = null) {
    try {
      const goals = await Goal.findByUserId(userId, status);
      return goals.map(goal => goal.toJSON());
    } catch (error) {
      throw error;
    }
  }

  // Delete goal
  static async deleteGoal(userId, goalId) {
    try {
      const goal = await Goal.findById(goalId);
      if (!goal) {
        throw new Error('Goal not found');
      }

      if (goal.userId !== userId) {
        throw new Error('Unauthorized to delete this goal');
      }

      await goal.delete();
      return true;
    } catch (error) {
      throw error;
    }
  }

  // Delete user profile and all related data
  static async deleteUserProfile(userId) {
    try {
      const user = await User.findById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Delete profile (skills and goals will be cascade deleted due to foreign key constraints)
      const profile = await UserProfile.findByUserId(userId);
      if (profile) {
        await profile.delete();
      }

      return true;
    } catch (error) {
      throw error;
    }
  }

  // Get profile completion percentage
  static async getProfileCompletion(userId) {
    try {
      const completeProfile = await this.getCompleteProfile(userId);
      const { user, profile, skills, goals } = completeProfile;

      let completionScore = 0;
      const maxScore = 100;

      // Basic user info (30 points)
      if (user.name) completionScore += 5;
      if (user.email) completionScore += 5;
      if (user.age) completionScore += 5;
      if (user.preferredLanguage) completionScore += 5;
      if (user.academicLevel) completionScore += 10;

      // Profile info (40 points)
      if (profile) {
        if (profile.subjects && profile.subjects.length > 0) completionScore += 10;
        if (profile.interests && profile.interests.length > 0) completionScore += 10;
        if (profile.careerAspirations && profile.careerAspirations.length > 0) completionScore += 10;
        if (profile.academicPerformance && Object.keys(profile.academicPerformance).length > 0) completionScore += 10;
      }

      // Skills (20 points)
      if (skills && skills.length > 0) completionScore += 20;

      // Goals (10 points)
      if (goals && goals.length > 0) completionScore += 10;

      return Math.min(completionScore, maxScore);
    } catch (error) {
      throw error;
    }
  }
}

module.exports = UserProfileService;