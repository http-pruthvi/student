const { validateQuery, validateText, validateCacheKey } = require('../utils/validation');

describe('Validation Utils', () => {
  describe('validateQuery', () => {
    test('should validate valid query', () => {
      const validData = {
        query: 'What career should I choose?',
        context: {
          category: 'career',
          model: 'gpt-3.5-turbo',
          maxTokens: 500,
          temperature: 0.7
        }
      };

      const result = validateQuery(validData);

      expect(result.isValid).toBe(true);
      expect(result.data).toEqual(validData);
    });

    test('should validate query without context', () => {
      const validData = {
        query: 'What career should I choose?'
      };

      const result = validateQuery(validData);

      expect(result.isValid).toBe(true);
      expect(result.data.query).toBe(validData.query);
      expect(result.data.context).toEqual({});
    });

    test('should reject empty query', () => {
      const invalidData = {
        query: '',
        context: {}
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'query',
        message: 'Query cannot be empty'
      });
    });

    test('should reject missing query', () => {
      const invalidData = {
        context: {}
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'query',
        message: 'Query is required'
      });
    });

    test('should reject query that is too long', () => {
      const invalidData = {
        query: 'a'.repeat(2001)
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'query',
        message: 'Query cannot exceed 2000 characters'
      });
    });

    test('should reject invalid model', () => {
      const invalidData = {
        query: 'Valid query',
        context: {
          model: 'invalid-model'
        }
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => 
        error.field === 'context.model' && 
        error.message.includes('must be one of')
      )).toBe(true);
    });

    test('should reject invalid maxTokens', () => {
      const invalidData = {
        query: 'Valid query',
        context: {
          maxTokens: 5000 // Too high
        }
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => 
        error.field === 'context.maxTokens'
      )).toBe(true);
    });

    test('should reject invalid temperature', () => {
      const invalidData = {
        query: 'Valid query',
        context: {
          temperature: 3.0 // Too high
        }
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => 
        error.field === 'context.temperature'
      )).toBe(true);
    });

    test('should reject invalid category', () => {
      const invalidData = {
        query: 'Valid query',
        context: {
          category: 'invalid-category'
        }
      };

      const result = validateQuery(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => 
        error.field === 'context.category' && 
        error.message.includes('must be one of')
      )).toBe(true);
    });

    test('should accept valid categories', () => {
      const validCategories = ['career', 'education', 'skills', 'general'];

      validCategories.forEach(category => {
        const data = {
          query: 'Valid query',
          context: { category }
        };

        const result = validateQuery(data);
        expect(result.isValid).toBe(true);
      });
    });

    test('should accept valid models', () => {
      const validModels = ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo-preview'];

      validModels.forEach(model => {
        const data = {
          query: 'Valid query',
          context: { model }
        };

        const result = validateQuery(data);
        expect(result.isValid).toBe(true);
      });
    });
  });

  describe('validateText', () => {
    test('should validate valid text', () => {
      const validText = 'This is a valid text input';
      const result = validateText(validText);

      expect(result.isValid).toBe(true);
    });

    test('should reject empty text', () => {
      const result = validateText('');

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('not allowed to be empty');
    });

    test('should reject null text', () => {
      const result = validateText(null);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('string');
    });

    test('should reject text that is too long', () => {
      const longText = 'a'.repeat(5001);
      const result = validateText(longText);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('5000');
    });

    test('should accept text at maximum length', () => {
      const maxText = 'a'.repeat(5000);
      const result = validateText(maxText);

      expect(result.isValid).toBe(true);
    });
  });

  describe('validateCacheKey', () => {
    test('should validate valid cache key', () => {
      const validKey = 'ai_query:valid_cache_key_123';
      const result = validateCacheKey(validKey);

      expect(result).toBe(true);
    });

    test('should reject empty cache key', () => {
      const result = validateCacheKey('');

      expect(result).toBe(false);
    });

    test('should reject null cache key', () => {
      const result = validateCacheKey(null);

      expect(result).toBe(false);
    });

    test('should reject non-string cache key', () => {
      const result = validateCacheKey(123);

      expect(result).toBe(false);
    });

    test('should reject cache key that is too long', () => {
      const longKey = 'a'.repeat(251);
      const result = validateCacheKey(longKey);

      expect(result).toBe(false);
    });

    test('should accept cache key at maximum length', () => {
      const maxKey = 'a'.repeat(250);
      const result = validateCacheKey(maxKey);

      expect(result).toBe(true);
    });
  });
});