const CareerRecommendation = require('../models/CareerRecommendation');
const { pgPool } = require('../config/database');

// Mock the database pool
jest.mock('../config/database', () => ({
  pgPool: {
    query: jest.fn()
  }
}));

describe('CareerRecommendation Model', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createTable', () => {
    it('should create career_recommendations table successfully', async () => {
      pgPool.query.mockResolvedValue({ rows: [] });

      await CareerRecommendation.createTable();

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('CREATE TABLE IF NOT EXISTS career_recommendations')
      );
    });

    it('should handle table creation errors', async () => {
      const error = new Error('Table creation failed');
      pgPool.query.mockRejectedValue(error);

      await expect(CareerRecommendation.createTable()).rejects.toThrow('Table creation failed');
    });
  });

  describe('create', () => {
    it('should create a new career recommendation', async () => {
      const mockRecommendationData = {
        userId: 'user-123',
        careerId: 'software-engineer',
        careerTitle: 'Software Engineer',
        matchScore: 0.85,
        matchReasons: ['Strong programming skills', 'Relevant education'],
        skillGaps: [{ skill: 'React', gap: 2 }],
        confidence: 0.8,
        reasoning: 'Good match based on profile analysis'
      };

      const mockDbResult = {
        rows: [{
          id: 'rec-123',
          user_id: 'user-123',
          career_id: 'software-engineer',
          career_title: 'Software Engineer',
          match_score: 0.85,
          match_reasons: ['Strong programming skills', 'Relevant education'],
          skill_gaps: [{ skill: 'React', gap: 2 }],
          confidence: 0.8,
          reasoning: 'Good match based on profile analysis',
          created_at: new Date(),
          updated_at: new Date()
        }]
      };

      pgPool.query.mockResolvedValue(mockDbResult);

      const result = await CareerRecommendation.create(mockRecommendationData);

      expect(result).toBeInstanceOf(CareerRecommendation);
      expect(result.userId).toBe('user-123');
      expect(result.careerId).toBe('software-engineer');
      expect(result.matchScore).toBe(0.85);

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO career_recommendations'),
        expect.arrayContaining([
          'user-123',
          'software-engineer',
          'Software Engineer',
          0.85,
          JSON.stringify(['Strong programming skills', 'Relevant education']),
          JSON.stringify([{ skill: 'React', gap: 2 }]),
          0.8,
          'Good match based on profile analysis'
        ])
      );
    });

    it('should handle creation errors', async () => {
      const error = new Error('Database error');
      pgPool.query.mockRejectedValue(error);

      const mockData = {
        userId: 'user-123',
        careerId: 'software-engineer',
        careerTitle: 'Software Engineer',
        matchScore: 0.85
      };

      await expect(CareerRecommendation.create(mockData)).rejects.toThrow('Database error');
    });
  });

  describe('createBatch', () => {
    it('should create multiple recommendations in batch', async () => {
      const mockRecommendations = [
        {
          userId: 'user-123',
          careerId: 'software-engineer',
          careerTitle: 'Software Engineer',
          matchScore: 0.85,
          matchReasons: ['Good skills'],
          skillGaps: [],
          confidence: 0.8,
          reasoning: 'Analysis 1'
        },
        {
          userId: 'user-123',
          careerId: 'data-scientist',
          careerTitle: 'Data Scientist',
          matchScore: 0.75,
          matchReasons: ['Math background'],
          skillGaps: [{ skill: 'Python', gap: 1 }],
          confidence: 0.7,
          reasoning: 'Analysis 2'
        }
      ];

      const mockDbResult = {
        rows: [
          {
            id: 'rec-1',
            user_id: 'user-123',
            career_id: 'software-engineer',
            career_title: 'Software Engineer',
            match_score: 0.85,
            match_reasons: ['Good skills'],
            skill_gaps: [],
            confidence: 0.8,
            reasoning: 'Analysis 1',
            created_at: new Date(),
            updated_at: new Date()
          },
          {
            id: 'rec-2',
            user_id: 'user-123',
            career_id: 'data-scientist',
            career_title: 'Data Scientist',
            match_score: 0.75,
            match_reasons: ['Math background'],
            skill_gaps: [{ skill: 'Python', gap: 1 }],
            confidence: 0.7,
            reasoning: 'Analysis 2',
            created_at: new Date(),
            updated_at: new Date()
          }
        ]
      };

      pgPool.query.mockResolvedValue(mockDbResult);

      const results = await CareerRecommendation.createBatch(mockRecommendations);

      expect(results).toHaveLength(2);
      expect(results[0]).toBeInstanceOf(CareerRecommendation);
      expect(results[1]).toBeInstanceOf(CareerRecommendation);

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO career_recommendations'),
        expect.arrayContaining([
          'user-123', 'software-engineer', 'Software Engineer', 0.85,
          'user-123', 'data-scientist', 'Data Scientist', 0.75
        ])
      );
    });

    it('should return empty array for empty input', async () => {
      const results = await CareerRecommendation.createBatch([]);
      expect(results).toEqual([]);
      expect(pgPool.query).not.toHaveBeenCalled();
    });

    it('should return empty array for null input', async () => {
      const results = await CareerRecommendation.createBatch(null);
      expect(results).toEqual([]);
      expect(pgPool.query).not.toHaveBeenCalled();
    });
  });

  describe('findByUserId', () => {
    it('should find recommendations by user ID', async () => {
      const mockDbResult = {
        rows: [
          {
            id: 'rec-1',
            user_id: 'user-123',
            career_id: 'software-engineer',
            career_title: 'Software Engineer',
            match_score: 0.85,
            match_reasons: ['Good skills'],
            skill_gaps: [],
            confidence: 0.8,
            reasoning: 'Analysis',
            created_at: new Date(),
            updated_at: new Date()
          }
        ]
      };

      pgPool.query.mockResolvedValue(mockDbResult);

      const results = await CareerRecommendation.findByUserId('user-123', 5);

      expect(results).toHaveLength(1);
      expect(results[0]).toBeInstanceOf(CareerRecommendation);
      expect(results[0].userId).toBe('user-123');

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM career_recommendations'),
        ['user-123', 5]
      );
    });

    it('should use default limit when not provided', async () => {
      pgPool.query.mockResolvedValue({ rows: [] });

      await CareerRecommendation.findByUserId('user-123');

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT $2'),
        ['user-123', 10]
      );
    });
  });

  describe('findById', () => {
    it('should find recommendation by ID', async () => {
      const mockDbResult = {
        rows: [{
          id: 'rec-123',
          user_id: 'user-123',
          career_id: 'software-engineer',
          career_title: 'Software Engineer',
          match_score: 0.85,
          match_reasons: ['Good skills'],
          skill_gaps: [],
          confidence: 0.8,
          reasoning: 'Analysis',
          created_at: new Date(),
          updated_at: new Date()
        }]
      };

      pgPool.query.mockResolvedValue(mockDbResult);

      const result = await CareerRecommendation.findById('rec-123');

      expect(result).toBeInstanceOf(CareerRecommendation);
      expect(result.id).toBe('rec-123');

      expect(pgPool.query).toHaveBeenCalledWith(
        'SELECT * FROM career_recommendations WHERE id = $1',
        ['rec-123']
      );
    });

    it('should return null when recommendation not found', async () => {
      pgPool.query.mockResolvedValue({ rows: [] });

      const result = await CareerRecommendation.findById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('findLatestByUserId', () => {
    it('should find latest recommendations within time window', async () => {
      const mockDbResult = {
        rows: [{
          id: 'rec-123',
          user_id: 'user-123',
          career_id: 'software-engineer',
          career_title: 'Software Engineer',
          match_score: 0.85,
          match_reasons: ['Good skills'],
          skill_gaps: [],
          confidence: 0.8,
          reasoning: 'Analysis',
          created_at: new Date(),
          updated_at: new Date()
        }]
      };

      pgPool.query.mockResolvedValue(mockDbResult);

      const results = await CareerRecommendation.findLatestByUserId('user-123', 12);

      expect(results).toHaveLength(1);
      expect(results[0]).toBeInstanceOf(CareerRecommendation);

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining("NOW() - INTERVAL '12 hours'"),
        ['user-123']
      );
    });

    it('should use default time window when not provided', async () => {
      pgPool.query.mockResolvedValue({ rows: [] });

      await CareerRecommendation.findLatestByUserId('user-123');

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining("NOW() - INTERVAL '24 hours'"),
        ['user-123']
      );
    });
  });

  describe('updateFeedback', () => {
    it('should update recommendation feedback', async () => {
      const mockRecommendation = new CareerRecommendation({
        id: 'rec-123',
        user_id: 'user-123',
        career_id: 'software-engineer',
        career_title: 'Software Engineer',
        match_score: 0.85
      });

      const mockDbResult = {
        rows: [{
          id: 'rec-123',
          user_id: 'user-123',
          career_id: 'software-engineer',
          career_title: 'Software Engineer',
          match_score: 0.85,
          feedback: { rating: 5, helpful: true, comments: 'Great!' },
          updated_at: new Date()
        }]
      };

      pgPool.query.mockResolvedValue(mockDbResult);

      const feedback = { rating: 5, helpful: true, comments: 'Great!' };
      const result = await mockRecommendation.updateFeedback(feedback);

      expect(result).toBeInstanceOf(CareerRecommendation);
      expect(result.feedback).toEqual(feedback);

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE career_recommendations'),
        [JSON.stringify(feedback), 'rec-123']
      );
    });
  });

  describe('getUserStats', () => {
    it('should return user statistics', async () => {
      const mockStats = {
        total_recommendations: '10',
        average_match_score: '0.75',
        best_match_score: '0.95',
        unique_careers_recommended: '5',
        recommendations_with_feedback: '3'
      };

      pgPool.query.mockResolvedValue({ rows: [mockStats] });

      const result = await CareerRecommendation.getUserStats('user-123');

      expect(result).toEqual(mockStats);
      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('COUNT(*) as total_recommendations'),
        ['user-123']
      );
    });
  });

  describe('getGlobalStats', () => {
    it('should return global statistics', async () => {
      const mockStats = {
        total_recommendations: '100',
        unique_users: '25',
        unique_careers: '8',
        average_match_score: '0.72',
        recommendations_with_feedback: '30'
      };

      pgPool.query.mockResolvedValue({ rows: [mockStats] });

      const result = await CareerRecommendation.getGlobalStats();

      expect(result).toEqual(mockStats);
      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('COUNT(*) as total_recommendations')
      );
    });
  });

  describe('cleanupOldRecommendations', () => {
    it('should cleanup old recommendations keeping specified count', async () => {
      pgPool.query.mockResolvedValue({ rowCount: 5 });

      const deletedCount = await CareerRecommendation.cleanupOldRecommendations('user-123', 20);

      expect(deletedCount).toBe(5);
      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('DELETE FROM career_recommendations'),
        ['user-123', 20]
      );
    });

    it('should use default keep count when not provided', async () => {
      pgPool.query.mockResolvedValue({ rowCount: 0 });

      await CareerRecommendation.cleanupOldRecommendations('user-123');

      expect(pgPool.query).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT $2'),
        ['user-123', 50]
      );
    });
  });

  describe('delete', () => {
    it('should delete recommendation', async () => {
      const mockRecommendation = new CareerRecommendation({
        id: 'rec-123',
        user_id: 'user-123'
      });

      pgPool.query.mockResolvedValue({ rowCount: 1 });

      const result = await mockRecommendation.delete();

      expect(result).toBe(true);
      expect(pgPool.query).toHaveBeenCalledWith(
        'DELETE FROM career_recommendations WHERE id = $1',
        ['rec-123']
      );
    });
  });

  describe('toJSON', () => {
    it('should convert recommendation to JSON format', () => {
      const mockData = {
        id: 'rec-123',
        user_id: 'user-123',
        career_id: 'software-engineer',
        career_title: 'Software Engineer',
        match_score: '0.85',
        match_reasons: ['Good skills'],
        skill_gaps: [{ skill: 'React', gap: 2 }],
        confidence: '0.8',
        reasoning: 'Analysis',
        feedback: { rating: 5 },
        created_at: new Date('2023-01-01'),
        updated_at: new Date('2023-01-02')
      };

      const recommendation = new CareerRecommendation(mockData);
      const json = recommendation.toJSON();

      expect(json).toEqual({
        id: 'rec-123',
        userId: 'user-123',
        careerId: 'software-engineer',
        careerTitle: 'Software Engineer',
        matchScore: 0.85,
        matchReasons: ['Good skills'],
        skillGaps: [{ skill: 'React', gap: 2 }],
        confidence: 0.8,
        reasoning: 'Analysis',
        feedback: { rating: 5 },
        createdAt: new Date('2023-01-01'),
        updatedAt: new Date('2023-01-02')
      });
    });

    it('should handle null confidence value', () => {
      const mockData = {
        id: 'rec-123',
        user_id: 'user-123',
        career_id: 'software-engineer',
        career_title: 'Software Engineer',
        match_score: '0.85',
        confidence: null
      };

      const recommendation = new CareerRecommendation(mockData);
      const json = recommendation.toJSON();

      expect(json.confidence).toBeNull();
    });
  });
});