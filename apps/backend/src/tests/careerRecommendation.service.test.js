const CareerRecommendationService = require('../services/careerRecommendationService');
const UserProfile = require('../models/UserProfile');
const Skill = require('../models/Skill');
const Goal = require('../models/Goal');

// Mock the database models
jest.mock('../models/UserProfile');
jest.mock('../models/Skill');
jest.mock('../models/Goal');

describe('CareerRecommendationService', () => {
  let service;
  let mockUserId;

  beforeEach(() => {
    service = new CareerRecommendationService();
    mockUserId = 'test-user-id-123';
    
    // Clear all mocks
    jest.clearAllMocks();
  });

  describe('analyzeUserProfile', () => {
    it('should correctly analyze user profile with skills and interests', () => {
      const mockProfile = {
        interests: ['Technology', 'Programming', 'Problem-solving'],
        subjects: ['Computer Science', 'Mathematics'],
        careerAspirations: ['Software Engineer', 'Data Scientist'],
        academicPerformance: { level: 'bachelor', grade: 85 }
      };

      const mockSkills = [
        { skillName: 'JavaScript', level: 4, verified: true },
        { skillName: 'Python', level: 3, verified: false },
        { skillName: 'Problem-solving', level: 5, verified: true },
        { skillName: 'Communication', level: 2, verified: false }
      ];

      const mockGoals = [
        { title: 'Learn React', status: 'active' },
        { title: 'Get certified in AWS', status: 'active' }
      ];

      const analysis = service.analyzeUserProfile(mockProfile, mockSkills, mockGoals);

      expect(analysis).toHaveProperty('skillsMap');
      expect(analysis).toHaveProperty('interests');
      expect(analysis).toHaveProperty('subjects');
      expect(analysis).toHaveProperty('aspirations');
      expect(analysis).toHaveProperty('averageSkillLevel');
      expect(analysis).toHaveProperty('strengths');
      expect(analysis).toHaveProperty('improvementAreas');

      // Check skills map
      expect(analysis.skillsMap['javascript']).toEqual({ level: 4, verified: true });
      expect(analysis.skillsMap['python']).toEqual({ level: 3, verified: false });

      // Check average skill level
      expect(analysis.averageSkillLevel).toBe(3.5); // (4+3+5+2)/4

      // Check strengths (level 4-5)
      expect(analysis.strengths).toContain('javascript');
      expect(analysis.strengths).toContain('problem-solving');

      // Check improvement areas (level 1-2)
      expect(analysis.improvementAreas).toContain('communication');

      // Check total skills
      expect(analysis.totalSkills).toBe(4);
    });

    it('should handle empty skills array', () => {
      const mockProfile = {
        interests: ['Technology'],
        subjects: ['Computer Science'],
        careerAspirations: ['Software Engineer'],
        academicPerformance: {}
      };

      const analysis = service.analyzeUserProfile(mockProfile, [], []);

      expect(analysis.averageSkillLevel).toBe(0);
      expect(analysis.totalSkills).toBe(0);
      expect(analysis.strengths).toEqual([]);
      expect(analysis.improvementAreas).toEqual([]);
    });
  });

  describe('calculateSkillsMatchScore', () => {
    it('should calculate high score for matching required skills', () => {
      const userSkills = {
        'programming': { level: 4, verified: true },
        'javascript': { level: 5, verified: true },
        'problem-solving': { level: 4, verified: false }
      };

      const career = {
        requiredSkills: ['programming', 'problem-solving'],
        preferredSkills: ['javascript', 'react']
      };

      const score = service.calculateSkillsMatchScore(userSkills, career);

      expect(score).toBeGreaterThan(0.7); // Should be high due to matching required skills
    });

    it('should calculate lower score for missing required skills', () => {
      const userSkills = {
        'javascript': { level: 3, verified: false }
      };

      const career = {
        requiredSkills: ['programming', 'problem-solving', 'algorithms'],
        preferredSkills: ['javascript']
      };

      const score = service.calculateSkillsMatchScore(userSkills, career);

      expect(score).toBeLessThan(0.5); // Should be lower due to missing required skills
    });

    it('should return 0 for career with no skills defined', () => {
      const userSkills = {
        'programming': { level: 4, verified: true }
      };

      const career = {
        requiredSkills: [],
        preferredSkills: []
      };

      const score = service.calculateSkillsMatchScore(userSkills, career);

      expect(score).toBe(0);
    });
  });

  describe('calculateInterestsMatchScore', () => {
    it('should calculate high score for matching interests', () => {
      const userInterests = ['technology', 'programming', 'computers'];

      const career = {
        title: 'Software Engineer',
        category: 'Technology'
      };

      const score = service.calculateInterestsMatchScore(userInterests, career);

      expect(score).toBeGreaterThan(0); // Should have some match
    });

    it('should return 0 for empty interests', () => {
      const userInterests = [];

      const career = {
        title: 'Software Engineer',
        category: 'Technology'
      };

      const score = service.calculateInterestsMatchScore(userInterests, career);

      expect(score).toBe(0);
    });
  });

  describe('calculateSubjectsMatchScore', () => {
    it('should calculate score for matching subjects', () => {
      const userSubjects = ['computer-science', 'mathematics'];

      const career = {
        subjects: ['computer-science', 'mathematics', 'physics']
      };

      const score = service.calculateSubjectsMatchScore(userSubjects, career);

      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThanOrEqual(1);
    });

    it('should return 0 for no matching subjects', () => {
      const userSubjects = ['history', 'literature'];

      const career = {
        subjects: ['computer-science', 'mathematics']
      };

      const score = service.calculateSubjectsMatchScore(userSubjects, career);

      expect(score).toBe(0);
    });
  });

  describe('calculateSkillGaps', () => {
    it('should identify skill gaps correctly', () => {
      const userSkills = {
        'programming': { level: 2, verified: false },
        'javascript': { level: 4, verified: true }
      };

      const career = {
        requiredSkills: ['programming', 'problem-solving', 'algorithms'],
        preferredSkills: ['javascript', 'react', 'nodejs']
      };

      const skillGaps = service.calculateSkillGaps(userSkills, career);

      // Should identify missing required skills
      const missingRequired = skillGaps.filter(gap => 
        gap.type === 'required' && gap.currentLevel === 0
      );
      expect(missingRequired.length).toBe(2); // problem-solving, algorithms

      // Should identify low-level required skills
      const lowRequired = skillGaps.filter(gap => 
        gap.type === 'required' && gap.currentLevel > 0 && gap.currentLevel < gap.requiredLevel
      );
      expect(lowRequired.length).toBe(1); // programming (level 2 < 4)

      // Should identify missing preferred skills
      const missingPreferred = skillGaps.filter(gap => 
        gap.type === 'preferred' && gap.currentLevel === 0
      );
      expect(missingPreferred.length).toBe(2); // react, nodejs

      // Should be sorted by priority and gap size
      expect(skillGaps[0].priority).toBe('high');
    });

    it('should return empty array for perfect skill match', () => {
      const userSkills = {
        'programming': { level: 5, verified: true },
        'problem-solving': { level: 4, verified: true },
        'javascript': { level: 4, verified: true }
      };

      const career = {
        requiredSkills: ['programming', 'problem-solving'],
        preferredSkills: ['javascript']
      };

      const skillGaps = service.calculateSkillGaps(userSkills, career);

      expect(skillGaps).toEqual([]);
    });
  });

  describe('generateRecommendations', () => {
    beforeEach(() => {
      // Mock UserProfile.findByUserId
      UserProfile.findByUserId.mockResolvedValue({
        interests: ['technology', 'programming'],
        subjects: ['computer-science', 'mathematics'],
        careerAspirations: ['software-engineer'],
        academicPerformance: { level: 'bachelor', grade: 85 }
      });

      // Mock Skill.findByUserId
      Skill.findByUserId.mockResolvedValue([
        { skillName: 'Programming', level: 4, verified: true },
        { skillName: 'JavaScript', level: 3, verified: false },
        { skillName: 'Problem-solving', level: 5, verified: true }
      ]);

      // Mock Goal.findByUserId
      Goal.findByUserId.mockResolvedValue([
        { title: 'Learn React', status: 'active' }
      ]);
    });

    it('should generate recommendations successfully', async () => {
      const result = await service.generateRecommendations(mockUserId);

      expect(result).toHaveProperty('userId', mockUserId);
      expect(result).toHaveProperty('profileAnalysis');
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('totalCareersAnalyzed');
      expect(result).toHaveProperty('generatedAt');

      expect(Array.isArray(result.recommendations)).toBe(true);
      expect(result.recommendations.length).toBeGreaterThan(0);

      // Check recommendation structure
      const firstRec = result.recommendations[0];
      expect(firstRec).toHaveProperty('careerId');
      expect(firstRec).toHaveProperty('career');
      expect(firstRec).toHaveProperty('score');
      expect(firstRec).toHaveProperty('matchReasons');
      expect(firstRec).toHaveProperty('skillGaps');

      // Recommendations should be sorted by score (highest first)
      for (let i = 1; i < result.recommendations.length; i++) {
        expect(result.recommendations[i-1].score).toBeGreaterThanOrEqual(
          result.recommendations[i].score
        );
      }
    });

    it('should throw error when user profile not found', async () => {
      UserProfile.findByUserId.mockResolvedValue(null);

      await expect(service.generateRecommendations(mockUserId))
        .rejects.toThrow('User profile not found');
    });

    it('should handle database errors gracefully', async () => {
      UserProfile.findByUserId.mockRejectedValue(new Error('Database error'));

      await expect(service.generateRecommendations(mockUserId))
        .rejects.toThrow('Database error');
    });
  });

  describe('getCareerDetails', () => {
    it('should return career details for valid career ID', () => {
      const careerDetails = service.getCareerDetails('software-engineer');

      expect(careerDetails).toBeDefined();
      expect(careerDetails.title).toBe('Software Engineer');
      expect(careerDetails.category).toBe('Technology');
      expect(careerDetails).toHaveProperty('requiredSkills');
      expect(careerDetails).toHaveProperty('preferredSkills');
    });

    it('should return null for invalid career ID', () => {
      const careerDetails = service.getCareerDetails('invalid-career-id');

      expect(careerDetails).toBeNull();
    });
  });

  describe('getCareersByCategory', () => {
    it('should return careers for valid category', () => {
      const careers = service.getCareersByCategory('Technology');

      expect(Array.isArray(careers)).toBe(true);
      expect(careers.length).toBeGreaterThan(0);
      
      careers.forEach(career => {
        expect(career.category).toBe('Technology');
        expect(career).toHaveProperty('careerId');
      });
    });

    it('should return empty array for invalid category', () => {
      const careers = service.getCareersByCategory('InvalidCategory');

      expect(Array.isArray(careers)).toBe(true);
      expect(careers.length).toBe(0);
    });

    it('should be case insensitive', () => {
      const careers1 = service.getCareersByCategory('technology');
      const careers2 = service.getCareersByCategory('TECHNOLOGY');
      const careers3 = service.getCareersByCategory('Technology');

      expect(careers1.length).toBe(careers2.length);
      expect(careers2.length).toBe(careers3.length);
    });
  });

  describe('getStats', () => {
    it('should return statistics about the recommendation engine', () => {
      const stats = service.getStats();

      expect(stats).toHaveProperty('totalCareers');
      expect(stats).toHaveProperty('categories');
      expect(stats).toHaveProperty('categoryBreakdown');
      expect(stats).toHaveProperty('averageRequiredSkills');
      expect(stats).toHaveProperty('averagePreferredSkills');

      expect(typeof stats.totalCareers).toBe('number');
      expect(typeof stats.categories).toBe('number');
      expect(typeof stats.categoryBreakdown).toBe('object');
      expect(typeof stats.averageRequiredSkills).toBe('number');
      expect(typeof stats.averagePreferredSkills).toBe('number');

      expect(stats.totalCareers).toBeGreaterThan(0);
      expect(stats.categories).toBeGreaterThan(0);
    });
  });

  describe('generateMatchReasons', () => {
    it('should generate meaningful match reasons', () => {
      const profileAnalysis = {
        skillsMap: {
          'programming': { level: 4, verified: true },
          'javascript': { level: 3, verified: false }
        },
        interests: ['technology', 'programming'],
        subjects: ['computer-science'],
        aspirations: ['software-engineer']
      };

      const career = {
        title: 'Software Engineer',
        category: 'Technology',
        requiredSkills: ['programming', 'problem-solving'],
        preferredSkills: ['javascript'],
        subjects: ['computer-science', 'mathematics'],
        growthProspects: 'high',
        demandLevel: 'very-high'
      };

      const reasons = service.generateMatchReasons(profileAnalysis, career, 0.8);

      expect(Array.isArray(reasons)).toBe(true);
      expect(reasons.length).toBeGreaterThan(0);

      // Should mention matching skills
      const skillReason = reasons.find(reason => reason.includes('required skills'));
      expect(skillReason).toBeDefined();

      // Should mention growth prospects
      const growthReason = reasons.find(reason => reason.includes('growth prospects'));
      expect(growthReason).toBeDefined();

      // Should mention demand level
      const demandReason = reasons.find(reason => reason.includes('demand'));
      expect(demandReason).toBeDefined();
    });
  });
});