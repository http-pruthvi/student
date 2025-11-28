// Mock dependencies first
jest.mock('../config/vectordb');
jest.mock('../services/documentProcessor');
jest.mock('../services/embeddingService');
jest.mock('fs', () => ({
  promises: {
    access: jest.fn(),
    mkdir: jest.fn(),
    readdir: jest.fn(),
    writeFile: jest.fn()
  }
}));

// Mock problematic dependencies
jest.mock('pdf-parse', () => jest.fn());
jest.mock('mammoth', () => ({
  extractRawText: jest.fn()
}));
jest.mock('cheerio', () => ({
  load: jest.fn()
}));
jest.mock('langchain/text_splitter', () => ({
  RecursiveCharacterTextSplitter: jest.fn()
}));
jest.mock('tiktoken', () => ({
  encoding_for_model: jest.fn()
}));

// Now import after mocking
const RAGService = require('../services/ragService');
const VectorDBConfig = require('../config/vectordb');
const DocumentProcessor = require('../services/documentProcessor');
const EmbeddingService = require('../services/embeddingService');
const fs = require('fs').promises;
const path = require('path');

describe('RAGService', () => {
  let ragService;
  let mockVectorDB;
  let mockDocumentProcessor;
  let mockEmbeddingService;
  let mockIndex;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Mock vector database
    mockIndex = {
      upsert: jest.fn(),
      query: jest.fn(),
      describeIndexStats: jest.fn()
    };

    mockVectorDB = {
      initialize: jest.fn().mockResolvedValue(true),
      getIndex: jest.fn().mockReturnValue(mockIndex),
      healthCheck: jest.fn().mockResolvedValue({
        status: 'healthy',
        indexName: 'test-index',
        totalVectors: 100
      })
    };

    // Mock document processor
    mockDocumentProcessor = {
      processDirectory: jest.fn(),
      processDocument: jest.fn()
    };

    // Mock embedding service
    mockEmbeddingService = {
      embedDocumentChunks: jest.fn(),
      generateEmbedding: jest.fn(),
      healthCheck: jest.fn().mockResolvedValue({
        status: 'healthy',
        model: 'text-embedding-ada-002'
      }),
      getCacheStats: jest.fn().mockReturnValue({
        keys: 10,
        hits: 50,
        misses: 10,
        hitRate: 0.83
      })
    };

    // Mock constructors
    VectorDBConfig.mockImplementation(() => mockVectorDB);
    DocumentProcessor.mockImplementation(() => mockDocumentProcessor);
    EmbeddingService.mockImplementation(() => mockEmbeddingService);

    ragService = new RAGService();
  });

  describe('initialization', () => {
    it('should initialize successfully', async () => {
      fs.access.mockResolvedValue();

      const result = await ragService.initialize();

      expect(result).toBe(true);
      expect(mockVectorDB.initialize).toHaveBeenCalled();
      expect(ragService.initialized).toBe(true);
    });

    it('should create NEP content directory if it does not exist', async () => {
      fs.access.mockRejectedValue(new Error('Directory not found'));
      fs.mkdir.mockResolvedValue();

      await ragService.initialize();

      expect(fs.mkdir).toHaveBeenCalledWith(
        expect.stringContaining('nep2020'),
        { recursive: true }
      );
    });

    it('should handle initialization errors', async () => {
      mockVectorDB.initialize.mockRejectedValue(new Error('DB connection failed'));

      await expect(ragService.initialize()).rejects.toThrow('DB connection failed');
      expect(ragService.initialized).toBe(false);
    });
  });

  describe('NEP 2020 document ingestion', () => {
    beforeEach(() => {
      ragService.initialized = true;
    });

    it('should ingest documents successfully', async () => {
      const mockChunks = [
        {
          content: 'NEP 2020 content chunk 1',
          metadata: { source: 'NEP2020', chunkIndex: 0 }
        },
        {
          content: 'NEP 2020 content chunk 2',
          metadata: { source: 'NEP2020', chunkIndex: 1 }
        }
      ];

      const mockEmbeddedChunks = mockChunks.map(chunk => ({
        ...chunk,
        embedding: new Array(1536).fill(0.1)
      }));

      fs.readdir.mockResolvedValue(['nep2020_doc.pdf']);
      mockDocumentProcessor.processDirectory.mockResolvedValue(mockChunks);
      mockEmbeddingService.embedDocumentChunks.mockResolvedValue(mockEmbeddedChunks);
      mockIndex.upsert.mockResolvedValue();

      const result = await ragService.ingestNEP2020Documents();

      expect(result).toEqual({
        documentsProcessed: 1,
        chunksCreated: 2,
        chunksStored: 2,
        timestamp: expect.any(String)
      });

      expect(mockDocumentProcessor.processDirectory).toHaveBeenCalled();
      expect(mockEmbeddingService.embedDocumentChunks).toHaveBeenCalledWith(mockChunks);
      expect(mockIndex.upsert).toHaveBeenCalled();
    });

    it('should create sample content when no documents found', async () => {
      fs.readdir.mockResolvedValue([]);
      fs.writeFile.mockResolvedValue();

      const mockChunks = [{
        content: 'Sample NEP content',
        metadata: { source: 'NEP2020' }
      }];

      mockDocumentProcessor.processDirectory.mockResolvedValue(mockChunks);
      mockEmbeddingService.embedDocumentChunks.mockResolvedValue([{
        ...mockChunks[0],
        embedding: new Array(1536).fill(0.1)
      }]);

      await ragService.ingestNEP2020Documents();

      expect(fs.writeFile).toHaveBeenCalledWith(
        expect.stringContaining('nep2020_overview.txt'),
        expect.stringContaining('National Education Policy 2020')
      );
    });

    it('should handle ingestion errors', async () => {
      fs.readdir.mockResolvedValue(['doc.pdf']);
      mockDocumentProcessor.processDirectory.mockRejectedValue(new Error('Processing failed'));

      await expect(ragService.ingestNEP2020Documents()).rejects.toThrow('Processing failed');
    });
  });

  describe('similarity search', () => {
    beforeEach(() => {
      ragService.initialized = true;
    });

    it('should perform similarity search successfully', async () => {
      const query = 'What is holistic education?';
      const queryEmbedding = new Array(1536).fill(0.2);
      
      const mockSearchResults = {
        matches: [
          {
            id: 'chunk_1',
            score: 0.85,
            metadata: {
              content: 'Holistic education in NEP 2020...',
              source: 'NEP2020',
              category: 'education_policy',
              filename: 'nep_overview.pdf',
              chunkIndex: 0,
              tokenCount: 150
            }
          },
          {
            id: 'chunk_2',
            score: 0.78,
            metadata: {
              content: 'Multidisciplinary approach...',
              source: 'NEP2020',
              category: 'education_policy',
              filename: 'nep_overview.pdf',
              chunkIndex: 1,
              tokenCount: 120
            }
          }
        ]
      };

      mockEmbeddingService.generateEmbedding.mockResolvedValue(queryEmbedding);
      mockIndex.query.mockResolvedValue(mockSearchResults);

      const results = await ragService.similaritySearch(query, 5);

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        content: 'Holistic education in NEP 2020...',
        score: 0.85,
        metadata: {
          source: 'NEP2020',
          category: 'education_policy',
          filename: 'nep_overview.pdf',
          chunkIndex: 0,
          tokenCount: 150
        },
        id: 'chunk_1'
      });

      expect(mockEmbeddingService.generateEmbedding).toHaveBeenCalledWith(query);
      expect(mockIndex.query).toHaveBeenCalledWith({
        vector: queryEmbedding,
        topK: 5,
        includeMetadata: true,
        includeValues: false
      });
    });

    it('should apply filters when provided', async () => {
      const query = 'test query';
      const filter = { category: 'education_policy' };
      
      mockEmbeddingService.generateEmbedding.mockResolvedValue(new Array(1536).fill(0.1));
      mockIndex.query.mockResolvedValue({ matches: [] });

      await ragService.similaritySearch(query, 5, filter);

      expect(mockIndex.query).toHaveBeenCalledWith({
        vector: expect.any(Array),
        topK: 5,
        includeMetadata: true,
        includeValues: false,
        filter: filter
      });
    });

    it('should handle search errors', async () => {
      mockEmbeddingService.generateEmbedding.mockRejectedValue(new Error('Embedding failed'));

      await expect(ragService.similaritySearch('test query')).rejects.toThrow('Embedding failed');
    });
  });

  describe('context retrieval', () => {
    beforeEach(() => {
      ragService.initialized = true;
    });

    it('should retrieve relevant context successfully', async () => {
      const query = 'What is NEP 2020?';
      const mockSearchResults = [
        {
          content: 'NEP 2020 is a comprehensive policy...',
          score: 0.85,
          metadata: { filename: 'nep_overview.pdf' }
        },
        {
          content: 'The policy focuses on holistic education...',
          score: 0.78,
          metadata: { filename: 'nep_overview.pdf' }
        }
      ];

      jest.spyOn(ragService, 'similaritySearch').mockResolvedValue(mockSearchResults);

      const result = await ragService.retrieveContext(query, 5, 0.7);

      expect(result).toEqual({
        context: 'NEP 2020 is a comprehensive policy...\n\nThe policy focuses on holistic education...',
        chunksUsed: 2,
        sources: ['nep_overview.pdf'],
        averageScore: 0.815,
        query: query,
        retrievedAt: expect.any(String),
        chunks: mockSearchResults
      });
    });

    it('should filter results by minimum score', async () => {
      const mockSearchResults = [
        { content: 'High score content', score: 0.85, metadata: { filename: 'doc1.pdf' } },
        { content: 'Low score content', score: 0.5, metadata: { filename: 'doc2.pdf' } }
      ];

      jest.spyOn(ragService, 'similaritySearch').mockResolvedValue(mockSearchResults);

      const result = await ragService.retrieveContext('test query', 5, 0.7);

      expect(result.chunksUsed).toBe(1);
      expect(result.context).toBe('High score content');
    });
  });

  describe('augmented response generation', () => {
    beforeEach(() => {
      ragService.initialized = true;
    });

    it('should generate augmented response with context', async () => {
      const query = 'What is holistic education?';
      const mockContextData = {
        context: 'Holistic education in NEP 2020 focuses on...',
        chunksUsed: 2,
        sources: ['nep_overview.pdf'],
        averageScore: 0.8
      };

      jest.spyOn(ragService, 'retrieveContext').mockResolvedValue(mockContextData);

      const result = await ragService.generateAugmentedResponse(query);

      expect(result).toEqual({
        query: query,
        sources: ['nep_overview.pdf'],
        chunksUsed: 2,
        averageScore: 0.8,
        prompt: expect.stringContaining('You are an AI assistant specializing in India\'s National Education Policy'),
        hasContext: true,
        timestamp: expect.any(String)
      });
    });

    it('should handle queries with no relevant context', async () => {
      const mockContextData = {
        context: '',
        chunksUsed: 0,
        sources: [],
        averageScore: 0
      };

      jest.spyOn(ragService, 'retrieveContext').mockResolvedValue(mockContextData);

      const result = await ragService.generateAugmentedResponse('irrelevant query');

      expect(result.hasContext).toBe(false);
      expect(result.response).toContain('I don\'t have specific information');
    });
  });

  describe('health check', () => {
    it('should return healthy status when all services are working', async () => {
      ragService.initialized = true;

      const result = await ragService.healthCheck();

      expect(result).toEqual({
        status: 'healthy',
        vectorDB: {
          status: 'healthy',
          indexName: 'test-index',
          totalVectors: 100
        },
        embeddings: {
          status: 'healthy',
          model: 'text-embedding-ada-002'
        },
        nepContentPath: expect.stringContaining('nep2020'),
        timestamp: expect.any(String)
      });
    });

    it('should return not_initialized status when not initialized', async () => {
      ragService.initialized = false;

      const result = await ragService.healthCheck();

      expect(result.status).toBe('not_initialized');
    });

    it('should handle health check errors', async () => {
      ragService.initialized = true;
      mockVectorDB.healthCheck.mockRejectedValue(new Error('Health check failed'));

      const result = await ragService.healthCheck();

      expect(result.status).toBe('unhealthy');
      expect(result.error).toBe('Health check failed');
    });
  });

  describe('statistics', () => {
    it('should return service statistics', async () => {
      ragService.initialized = true;

      const result = await ragService.getStats();

      expect(result).toEqual({
        initialized: true,
        vectorDatabase: {
          status: 'healthy',
          totalVectors: 100,
          indexName: 'test-index'
        },
        embeddings: {
          keys: 10,
          hits: 50,
          misses: 10,
          hitRate: 0.83
        },
        nepContentPath: expect.stringContaining('nep2020'),
        timestamp: expect.any(String)
      });
    });

    it('should handle statistics errors', async () => {
      mockVectorDB.healthCheck.mockRejectedValue(new Error('Stats failed'));

      const result = await ragService.getStats();

      expect(result.error).toBe('Stats failed');
    });
  });

  describe('context prompt building', () => {
    it('should build proper context prompt', () => {
      const query = 'What is multidisciplinary education?';
      const context = 'NEP 2020 emphasizes multidisciplinary education...';

      const prompt = ragService.buildContextPrompt(query, context);

      expect(prompt).toContain('You are an AI assistant specializing in India\'s National Education Policy');
      expect(prompt).toContain(context);
      expect(prompt).toContain(query);
      expect(prompt).toContain('Base your answer primarily on the provided NEP 2020 context');
    });
  });
});