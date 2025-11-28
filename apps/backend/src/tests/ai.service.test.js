const AIService = require('../services/aiService');

// Mock OpenAI
jest.mock('openai', () => {
  return jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: jest.fn()
      }
    }
  }));
});

// Mock RAG Service
jest.mock('../services/ragService', () => {
  return jest.fn().mockImplementation(() => ({
    initialize: jest.fn().mockResolvedValue(true),
    generateAugmentedResponse: jest.fn(),
    healthCheck: jest.fn().mockResolvedValue({ status: 'healthy' }),
    getStats: jest.fn().mockResolvedValue({ initialized: true })
  }));
});

// Mock environment variables
process.env.OPENAI_API_KEY = 'test-api-key';
process.env.OPENAI_MODEL = 'gpt-3.5-turbo';
process.env.OPENAI_MAX_TOKENS = '1000';
process.env.OPENAI_TEMPERATURE = '0.7';

describe('AIService', () => {
  let aiService;
  let mockOpenAI;

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Create new instance
    aiService = new AIService();
    mockOpenAI = aiService.openai;
    
    // Clear cache
    aiService.clearCache();
  });

  describe('preprocessText', () => {
    test('should sanitize and clean text input', () => {
      const input = '  <script>alert("xss")</script>  Hello World!  ';
      const result = aiService.preprocessText(input);
      
      expect(result).toBe('Hello World!');
      expect(result).not.toContain('<script>');
    });

    test('should handle HTML entities', () => {
      const input = 'What is 2 > 1 & 3 < 4?';
      const result = aiService.preprocessText(input);
      
      // After double escaping, we get &amp;gt; etc.
      expect(result).toContain('&amp;gt;');
      expect(result).toContain('&amp;lt;');
      expect(result).toContain('&amp;amp;');
    });

    test('should truncate long text', () => {
      const longText = 'a'.repeat(3000);
      const result = aiService.preprocessText(longText);
      
      expect(result.length).toBeLessThanOrEqual(2003); // 2000 + '...'
      expect(result.endsWith('...')).toBe(true);
    });

    test('should throw error for invalid input', () => {
      expect(() => aiService.preprocessText('')).toThrow('Invalid input');
      expect(() => aiService.preprocessText(null)).toThrow('Invalid input');
      expect(() => aiService.preprocessText(123)).toThrow('Invalid input');
    });

    test('should throw error for empty text after sanitization', () => {
      expect(() => aiService.preprocessText('   ')).toThrow('Input text is empty after sanitization');
      expect(() => aiService.preprocessText('<script></script>')).toThrow('Input text is empty after sanitization');
    });
  });

  describe('generateCacheKey', () => {
    test('should generate consistent cache keys', () => {
      const query = 'What career should I choose?';
      const context = { category: 'career' };
      
      const key1 = aiService.generateCacheKey(query, context);
      const key2 = aiService.generateCacheKey(query, context);
      
      expect(key1).toBe(key2);
      expect(key1).toMatch(/^ai_query:/);
    });

    test('should generate different keys for different inputs', () => {
      const key1 = aiService.generateCacheKey('query1', {});
      const key2 = aiService.generateCacheKey('query2', {});
      
      expect(key1).not.toBe(key2);
    });
  });

  describe('buildSystemPrompt', () => {
    test('should build basic system prompt', () => {
      const prompt = aiService.buildSystemPrompt();
      
      expect(prompt).toContain('AI career advisor');
      expect(prompt).toContain('NEP 2020');
      expect(prompt).toContain('Indian students');
    });

    test('should include user profile context', () => {
      const options = {
        userProfile: {
          academicLevel: 'Class 12',
          subjects: ['Physics', 'Mathematics'],
          careerAspirations: ['Engineering'],
          skills: [{ name: 'Programming' }],
          preferredLanguage: 'Hindi'
        }
      };
      
      const prompt = aiService.buildSystemPrompt(options);
      
      expect(prompt).toContain('Class 12');
      expect(prompt).toContain('Physics, Mathematics');
      expect(prompt).toContain('Engineering');
      expect(prompt).toContain('Programming');
      expect(prompt).toContain('Hindi');
    });
  });

  describe('processQuery', () => {
    test('should process query successfully', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'Based on your interests in engineering, I recommend...'
          }
        }],
        model: 'gpt-3.5-turbo',
        usage: {
          prompt_tokens: 50,
          completion_tokens: 100,
          total_tokens: 150
        }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const result = await aiService.processQuery('What career should I choose?');

      expect(result).toHaveProperty('query');
      expect(result).toHaveProperty('response');
      expect(result).toHaveProperty('model');
      expect(result).toHaveProperty('usage');
      expect(result).toHaveProperty('cached', false);
      expect(result).toHaveProperty('timestamp');
      expect(result.response).toBe('Based on your interests in engineering, I recommend...');
    });

    test('should return cached response on second call', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'Cached response'
          }
        }],
        model: 'gpt-3.5-turbo',
        usage: { prompt_tokens: 50, completion_tokens: 100, total_tokens: 150 }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const query = 'What career should I choose?';
      
      // First call
      const result1 = await aiService.processQuery(query);
      expect(result1.cached).toBe(false);
      
      // Second call should be cached
      const result2 = await aiService.processQuery(query);
      expect(result2.cached).toBe(true);
      expect(mockOpenAI.chat.completions.create).toHaveBeenCalledTimes(1);
    });

    test('should handle OpenAI API errors', async () => {
      const error = new Error('API Error');
      error.code = 'rate_limit_exceeded';
      
      mockOpenAI.chat.completions.create.mockRejectedValue(error);

      await expect(aiService.processQuery('test query'))
        .rejects.toThrow('Too many requests');
    });

    test('should handle insufficient quota error', async () => {
      const error = new Error('Quota exceeded');
      error.code = 'insufficient_quota';
      
      mockOpenAI.chat.completions.create.mockRejectedValue(error);

      await expect(aiService.processQuery('test query'))
        .rejects.toThrow('AI service quota exceeded');
    });

    test('should handle invalid API key error', async () => {
      const error = new Error('Invalid API key');
      error.code = 'invalid_api_key';
      
      mockOpenAI.chat.completions.create.mockRejectedValue(error);

      await expect(aiService.processQuery('test query'))
        .rejects.toThrow('AI service configuration error');
    });

    test('should handle empty response from OpenAI', async () => {
      const mockResponse = {
        choices: [],
        model: 'gpt-3.5-turbo',
        usage: { prompt_tokens: 50, completion_tokens: 0, total_tokens: 50 }
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      await expect(aiService.processQuery('test query'))
        .rejects.toThrow('No response received from AI service');
    });
  });

  describe('getCacheStats', () => {
    test('should return cache statistics', () => {
      const stats = aiService.getCacheStats();
      
      expect(stats).toHaveProperty('keys');
      expect(stats).toHaveProperty('hits');
      expect(stats).toHaveProperty('misses');
      expect(stats).toHaveProperty('hitRate');
      expect(typeof stats.keys).toBe('number');
      expect(typeof stats.hitRate).toBe('number');
    });
  });

  describe('clearCache', () => {
    test('should clear cache successfully', () => {
      // Add something to cache first
      aiService.cache.set('test-key', 'test-value');
      expect(aiService.cache.keys().length).toBe(1);
      
      // Clear cache
      aiService.clearCache();
      expect(aiService.cache.keys().length).toBe(0);
    });
  });

  describe('healthCheck', () => {
    test('should return healthy status', async () => {
      const mockResponse = {
        choices: [{
          message: {
            content: 'Hello'
          }
        }],
        model: 'gpt-3.5-turbo'
      };

      mockOpenAI.chat.completions.create.mockResolvedValue(mockResponse);

      const health = await aiService.healthCheck();

      expect(health.status).toBe('healthy');
      expect(health).toHaveProperty('model');
      expect(health).toHaveProperty('timestamp');
      expect(health).toHaveProperty('cache');
    });

    test('should return unhealthy status on error', async () => {
      mockOpenAI.chat.completions.create.mockRejectedValue(new Error('API Error'));

      const health = await aiService.healthCheck();

      expect(health.status).toBe('unhealthy');
      expect(health).toHaveProperty('error');
      expect(health).toHaveProperty('timestamp');
    });
  });
});