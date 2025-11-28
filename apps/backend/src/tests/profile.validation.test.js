const { userValidation, sanitizeProfileData, sanitizeBasicInfo, sanitizeSkillData, sanitizeGoalData } = require('@cea/shared/src/validation/user');

describe('Profile Validation Tests', () => {
  describe('Basic Info Validation', () => {
    it('should validate correct basic info', () => {
      const validData = {
        name: 'John Doe',
        age: 20,
        preferredLanguage: 'en',
        academicLevel: 'undergraduate'
      };

      const { error } = userValidation.updateBasicInfoSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject invalid age', () => {
      const invalidData = {
        name: 'John Doe',
        age: 150 // Invalid age
      };

      const { error } = userValidation.updateBasicInfoSchema.validate(invalidData);
      expect(error).toBeDefined();
    });

    it('should reject invalid language', () => {
      const invalidData = {
        preferredLanguage: 'invalid_lang'
      };

      const { error } = userValidation.updateBasicInfoSchema.validate(invalidData);
      expect(error).toBeDefined();
    });
  });

  describe('Profile Data Validation', () => {
    it('should validate correct profile data', () => {
      const validData = {
        subjects: ['Mathematics', 'Computer Science'],
        interests: ['Programming', 'Data Science'],
        careerAspirations: ['Software Engineer'],
        academicPerformance: {
          gpa: 8.5,
          grade: 'A',
          achievements: ['Dean\'s List'],
          certifications: ['AWS Certified']
        }
      };

      const { error } = userValidation.updateUserProfileSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject too many subjects', () => {
      const invalidData = {
        subjects: Array(25).fill('Subject') // Too many subjects
      };

      const { error } = userValidation.updateUserProfileSchema.validate(invalidData);
      expect(error).toBeDefined();
    });

    it('should reject invalid GPA', () => {
      const invalidData = {
        academicPerformance: {
          gpa: 15 // Invalid GPA
        }
      };

      const { error } = userValidation.updateUserProfileSchema.validate(invalidData);
      expect(error).toBeDefined();
    });
  });

  describe('Skill Validation', () => {
    it('should validate correct skill data', () => {
      const validData = {
        skillName: 'JavaScript',
        level: 4,
        verified: false
      };

      const { error } = userValidation.skillSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject invalid skill level', () => {
      const invalidData = {
        skillName: 'JavaScript',
        level: 6 // Invalid level
      };

      const { error } = userValidation.skillSchema.validate(invalidData);
      expect(error).toBeDefined();
    });

    it('should reject empty skill name', () => {
      const invalidData = {
        skillName: '',
        level: 3
      };

      const { error } = userValidation.skillSchema.validate(invalidData);
      expect(error).toBeDefined();
    });
  });

  describe('Goal Validation', () => {
    it('should validate correct goal data', () => {
      const validData = {
        title: 'Learn React',
        description: 'Master React.js framework',
        targetDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        progress: 50,
        status: 'active',
        milestones: [
          { title: 'Complete tutorial', completed: false }
        ]
      };

      const { error } = userValidation.goalSchema.validate(validData);
      expect(error).toBeUndefined();
    });

    it('should reject empty title', () => {
      const invalidData = {
        title: '',
        progress: 0
      };

      const { error } = userValidation.goalSchema.validate(invalidData);
      expect(error).toBeDefined();
    });

    it('should reject invalid progress', () => {
      const invalidData = {
        title: 'Valid Title',
        progress: 150 // Invalid progress
      };

      const { error } = userValidation.goalSchema.validate(invalidData);
      expect(error).toBeDefined();
    });

    it('should reject past target date', () => {
      const invalidData = {
        title: 'Valid Title',
        targetDate: new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
      };

      const { error } = userValidation.goalSchema.validate(invalidData);
      expect(error).toBeDefined();
    });
  });

  describe('Data Sanitization', () => {
    it('should sanitize profile data', () => {
      const dirtyData = {
        subjects: ['  Mathematics  ', 'Computer Science', ''],
        interests: ['Programming   ', '  Data Science'],
        careerAspirations: ['Software Engineer  '],
        academicPerformance: {
          achievements: ['  Dean\'s List  ', ''],
          certifications: ['AWS Certified   ']
        }
      };

      const sanitized = sanitizeProfileData(dirtyData);
      
      expect(sanitized.subjects).toEqual(['Mathematics', 'Computer Science']);
      expect(sanitized.interests).toEqual(['Programming', 'Data Science']);
      expect(sanitized.careerAspirations).toEqual(['Software Engineer']);
      expect(sanitized.academicPerformance.achievements).toEqual(['Dean\'s List']);
      expect(sanitized.academicPerformance.certifications).toEqual(['AWS Certified']);
    });

    it('should sanitize basic info', () => {
      const dirtyData = {
        name: '  John Doe  ',
        academicLevel: '  undergraduate  '
      };

      const sanitized = sanitizeBasicInfo(dirtyData);
      
      expect(sanitized.name).toBe('John Doe');
      expect(sanitized.academicLevel).toBe('undergraduate');
    });

    it('should sanitize skill data', () => {
      const dirtyData = {
        skillName: '  JavaScript  ',
        level: 4
      };

      const sanitized = sanitizeSkillData(dirtyData);
      
      expect(sanitized.skillName).toBe('JavaScript');
      expect(sanitized.level).toBe(4);
    });

    it('should sanitize goal data', () => {
      const dirtyData = {
        title: '  Learn React  ',
        description: '  Master React.js framework  ',
        milestones: [
          { title: '  Complete tutorial  ', completed: false }
        ]
      };

      const sanitized = sanitizeGoalData(dirtyData);
      
      expect(sanitized.title).toBe('Learn React');
      expect(sanitized.description).toBe('Master React.js framework');
      expect(sanitized.milestones[0].title).toBe('Complete tutorial');
    });
  });
});