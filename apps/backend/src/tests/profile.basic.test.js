const { pgPool } = require('../config/database');
const User = require('../models/User');
const UserProfile = require('../models/UserProfile');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');
const UserProfileService = require('../services/userProfileService');

describe('Profile Management Basic Tests', () => {
  let testUser;

  beforeAll(async () => {
    // Initialize database tables
    await User.createTable();
    await UserProfile.createTable();
    await Skill.createTable();
    await Goal.createTable();
  });

  beforeEach(async () => {
    // Clean up database
    await pgPool.query('DELETE FROM goals');
    await pgPool.query('DELETE FROM skills');
    await pgPool.query('DELETE FROM user_profiles');
    await pgPool.query('DELETE FROM users');

    // Create test user
    testUser = await User.create({
      email: 'test@example.com',
      name: 'Test User',
      password: 'TestPassword123!',
      age: 20,
      preferredLanguage: 'en',
      academicLevel: 'undergraduate'
    });
  });

  afterAll(async () => {
    // Clean up database
    await pgPool.query('DELETE FROM goals');
    await pgPool.query('DELETE FROM skills');
    await pgPool.query('DELETE FROM user_profiles');
    await pgPool.query('DELETE FROM users');
    await pgPool.end();
  });

  describe('UserProfile Model', () => {
    it('should create a user profile', async () => {
      const profileData = {
        subjects: ['Mathematics', 'Computer Science'],
        interests: ['Programming', 'Data Science'],
        careerAspirations: ['Software Engineer'],
        academicPerformance: { gpa: 8.5 }
      };

      const profile = await UserProfile.create(testUser.id, profileData);
      
      expect(profile).toBeDefined();
      expect(profile.userId).toBe(testUser.id);
      expect(profile.subjects).toEqual(['Mathematics', 'Computer Science']);
      expect(profile.interests).toEqual(['Programming', 'Data Science']);
    });

    it('should find profile by user ID', async () => {
      const profileData = {
        subjects: ['Physics'],
        interests: ['Research']
      };

      await UserProfile.create(testUser.id, profileData);
      const foundProfile = await UserProfile.findByUserId(testUser.id);
      
      expect(foundProfile).toBeDefined();
      expect(foundProfile.subjects).toEqual(['Physics']);
    });

    it('should update profile', async () => {
      const profile = await UserProfile.create(testUser.id, {
        subjects: ['Math']
      });

      const updatedProfile = await profile.update({
        subjects: ['Math', 'Physics'],
        interests: ['Science']
      });

      expect(updatedProfile.subjects).toEqual(['Math', 'Physics']);
      expect(updatedProfile.interests).toEqual(['Science']);
    });
  });

  describe('Skill Model', () => {
    it('should create a skill', async () => {
      const skillData = {
        userId: testUser.id,
        skillName: 'JavaScript',
        level: 4,
        verified: false
      };

      const skill = await Skill.create(skillData);
      
      expect(skill).toBeDefined();
      expect(skill.skillName).toBe('JavaScript');
      expect(skill.level).toBe(4);
      expect(skill.verified).toBe(false);
    });

    it('should find skills by user ID', async () => {
      await Skill.create({
        userId: testUser.id,
        skillName: 'Python',
        level: 5
      });

      await Skill.create({
        userId: testUser.id,
        skillName: 'Java',
        level: 3
      });

      const skills = await Skill.findByUserId(testUser.id);
      expect(skills).toHaveLength(2);
      expect(skills[0].skillName).toBe('Java'); // Ordered by skill_name
      expect(skills[1].skillName).toBe('Python');
    });
  });

  describe('Goal Model', () => {
    it('should create a goal', async () => {
      const goalData = {
        userId: testUser.id,
        title: 'Learn React',
        description: 'Master React.js framework',
        progress: 0,
        status: 'active'
      };

      const goal = await Goal.create(goalData);
      
      expect(goal).toBeDefined();
      expect(goal.title).toBe('Learn React');
      expect(goal.progress).toBe(0);
      expect(goal.status).toBe('active');
    });

    it('should find goals by user ID', async () => {
      await Goal.create({
        userId: testUser.id,
        title: 'Goal 1',
        status: 'active'
      });

      await Goal.create({
        userId: testUser.id,
        title: 'Goal 2',
        status: 'completed'
      });

      const allGoals = await Goal.findByUserId(testUser.id);
      expect(allGoals).toHaveLength(2);

      const activeGoals = await Goal.findByUserId(testUser.id, 'active');
      expect(activeGoals).toHaveLength(1);
      expect(activeGoals[0].status).toBe('active');
    });
  });

  describe('UserProfileService', () => {
    it('should get complete profile', async () => {
      // Create profile data
      await UserProfile.create(testUser.id, {
        subjects: ['Math'],
        interests: ['Science']
      });

      await Skill.create({
        userId: testUser.id,
        skillName: 'Python',
        level: 4
      });

      await Goal.create({
        userId: testUser.id,
        title: 'Learn AI'
      });

      const completeProfile = await UserProfileService.getCompleteProfile(testUser.id);
      
      expect(completeProfile.user).toBeDefined();
      expect(completeProfile.profile).toBeDefined();
      expect(completeProfile.skills).toHaveLength(1);
      expect(completeProfile.goals).toHaveLength(1);
    });

    it('should calculate profile completion', async () => {
      // Basic user info should give some completion
      let completion = await UserProfileService.getProfileCompletion(testUser.id);
      expect(completion).toBeGreaterThan(0);

      // Add profile data
      await UserProfile.create(testUser.id, {
        subjects: ['Math'],
        interests: ['Science'],
        careerAspirations: ['Engineer'],
        academicPerformance: { gpa: 8.0 }
      });

      // Add skills
      await Skill.create({
        userId: testUser.id,
        skillName: 'Python',
        level: 4
      });

      // Add goals
      await Goal.create({
        userId: testUser.id,
        title: 'Learn AI'
      });

      const newCompletion = await UserProfileService.getProfileCompletion(testUser.id);
      expect(newCompletion).toBeGreaterThan(completion);
      expect(newCompletion).toBeLessThanOrEqual(100);
    });
  });
});