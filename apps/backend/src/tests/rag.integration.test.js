const RAGService = require('../services/ragService');
const fs = require('fs').promises;
const path = require('path');

// Integration tests - these require actual API keys and services
// Skip by default, run with INTEGRATION_TESTS=true
const runIntegrationTests = process.env.INTEGRATION_TESTS === 'true';

describe('RAG Service Integration Tests', () => {
  let ragService;
  const testDataPath = path.join(__dirname, '../../../data/test');

  beforeAll(async () => {
    if (!runIntegrationTests) {
      console.log('Skipping integration tests. Set INTEGRATION_TESTS=true to run.');
      return;
    }

    // Ensure test data directory exists
    try {
      await fs.mkdir(testDataPath, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    ragService = new RAGService();
  });

  beforeEach(() => {
    if (!runIntegrationTests) {
      pending('Integration tests skipped');
    }
  });

  describe('Full RAG Pipeline', () => {
    it('should initialize all services', async () => {
      // This test requires valid API keys
      if (!process.env.OPENAI_API_KEY || !process.env.PINECONE_API_KEY) {
        pending('API keys required for integration test');
      }

      const result = await ragService.initialize();
      expect(result).toBe(true);
      expect(ragService.initialized).toBe(true);
    }, 30000);

    it('should create sample NEP content and ingest it', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      // Create test content
      const testContent = `
National Education Policy 2020 - Test Content

Holistic Education:
The NEP 2020 emphasizes holistic education that develops all capacities of human beings - intellectual, aesthetic, social, physical, emotional, and moral in an integrated manner.

Multidisciplinary Approach:
The policy promotes multidisciplinary education where students can choose subjects across streams, breaking the rigid boundaries between arts, science, and commerce.

Skill Development:
Students will be exposed to vocational education from Grade 6, with internships starting from Grade 6. This includes coding, digital literacy, and 21st-century skills.

Assessment Reform:
The assessment system will be competency-based, promoting learning and development, testing higher-order skills like analysis, critical thinking, and conceptual clarity.
`;

      const testFilePath = path.join(testDataPath, 'nep2020_test.txt');
      await fs.writeFile(testFilePath, testContent);

      const result = await ragService.ingestNEP2020Documents(testDataPath);

      expect(result.documentsProcessed).toBeGreaterThan(0);
      expect(result.chunksCreated).toBeGreaterThan(0);
      expect(result.chunksStored).toBeGreaterThan(0);

      // Clean up
      await fs.unlink(testFilePath);
    }, 60000);

    it('should perform similarity search on ingested content', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      const query = 'What is holistic education in NEP 2020?';
      const results = await ragService.similaritySearch(query, 3);

      expect(Array.isArray(results)).toBe(true);
      
      if (results.length > 0) {
        expect(results[0]).toHaveProperty('content');
        expect(results[0]).toHaveProperty('score');
        expect(results[0]).toHaveProperty('metadata');
        expect(results[0].score).toBeGreaterThan(0);
        expect(results[0].score).toBeLessThanOrEqual(1);
      }
    }, 30000);

    it('should retrieve context for queries', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      const query = 'What are the key features of NEP 2020?';
      const context = await ragService.retrieveContext(query, 3, 0.5);

      expect(context).toHaveProperty('context');
      expect(context).toHaveProperty('chunksUsed');
      expect(context).toHaveProperty('sources');
      expect(context).toHaveProperty('averageScore');
      expect(context).toHaveProperty('query', query);
      expect(context).toHaveProperty('retrievedAt');
    }, 30000);

    it('should generate augmented responses', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      const query = 'How does NEP 2020 promote skill development?';
      const response = await ragService.generateAugmentedResponse(query, {
        maxChunks: 3,
        minScore: 0.5,
        includeContext: true,
        includeSources: true
      });

      expect(response).toHaveProperty('query', query);
      expect(response).toHaveProperty('hasContext');
      expect(response).toHaveProperty('prompt');
      expect(response).toHaveProperty('timestamp');

      if (response.hasContext) {
        expect(response).toHaveProperty('sources');
        expect(response).toHaveProperty('chunksUsed');
        expect(response).toHaveProperty('averageScore');
      }
    }, 30000);
  });

  describe('Service Health and Statistics', () => {
    it('should provide health check information', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      const health = await ragService.healthCheck();

      expect(health).toHaveProperty('status');
      expect(health).toHaveProperty('vectorDB');
      expect(health).toHaveProperty('embeddings');
      expect(health).toHaveProperty('timestamp');

      if (health.status === 'healthy') {
        expect(health.vectorDB.status).toBe('healthy');
        expect(health.embeddings.status).toBe('healthy');
      }
    }, 15000);

    it('should provide service statistics', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      const stats = await ragService.getStats();

      expect(stats).toHaveProperty('initialized');
      expect(stats).toHaveProperty('vectorDatabase');
      expect(stats).toHaveProperty('embeddings');
      expect(stats).toHaveProperty('timestamp');

      if (stats.initialized) {
        expect(stats.vectorDatabase).toHaveProperty('status');
        expect(stats.embeddings).toHaveProperty('keys');
      }
    }, 15000);
  });

  describe('Error Handling', () => {
    it('should handle invalid queries gracefully', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      // Test with empty query
      await expect(ragService.similaritySearch('')).rejects.toThrow();

      // Test with null query
      await expect(ragService.similaritySearch(null)).rejects.toThrow();
    });

    it('should handle queries with no relevant context', async () => {
      if (!ragService.initialized) {
        await ragService.initialize();
      }

      const query = 'What is the weather like on Mars?';
      const response = await ragService.generateAugmentedResponse(query, {
        minScore: 0.9 // Very high threshold
      });

      expect(response.hasContext).toBe(false);
      expect(response.response).toContain('don\'t have specific information');
    }, 30000);
  });

  afterAll(async () => {
    if (!runIntegrationTests) {
      return;
    }

    // Clean up test data directory
    try {
      const files = await fs.readdir(testDataPath);
      for (const file of files) {
        await fs.unlink(path.join(testDataPath, file));
      }
      await fs.rmdir(testDataPath);
    } catch (error) {
      // Directory might not exist or be empty
    }
  });
});