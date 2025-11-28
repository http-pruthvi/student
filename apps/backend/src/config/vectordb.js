const { Pinecone } = require('@pinecone-database/pinecone');

class VectorDBConfig {
  constructor() {
    this.pinecone = null;
    this.index = null;
    this.indexName = process.env.PINECONE_INDEX_NAME || 'nep2020-knowledge';
    this.dimension = 1536; // OpenAI embedding dimension
    this.metric = 'cosine';
  }

  /**
   * Initialize Pinecone connection
   */
  async initialize() {
    try {
      if (!process.env.PINECONE_API_KEY) {
        console.warn('⚠️  PINECONE_API_KEY not provided, using mock vector database');
        return this.initializeMockDB();
      }

      console.log('🔗 Connecting to Pinecone...');

      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY
      });

      // Get or create index
      await this.ensureIndex();
      
      this.index = this.pinecone.index(this.indexName);
      
      console.log(`Vector database initialized with index: ${this.indexName}`);
      return true;
    } catch (error) {
      console.error('Failed to initialize vector database:', error);
      throw error;
    }
  }

  /**
   * Ensure index exists, create if not
   */
  async ensureIndex() {
    try {
      const indexList = await this.pinecone.listIndexes();
      const indexExists = indexList.indexes?.some(idx => idx.name === this.indexName);

      if (!indexExists) {
        console.log(`Creating new index: ${this.indexName}`);
        await this.pinecone.createIndex({
          name: this.indexName,
          dimension: this.dimension,
          metric: this.metric,
          spec: {
            serverless: {
              cloud: 'aws',
              region: 'us-east-1'
            }
          }
        });

        // Wait for index to be ready
        await this.waitForIndexReady();
      }
    } catch (error) {
      console.error('Error ensuring index exists:', error);
      throw error;
    }
  }

  /**
   * Wait for index to be ready
   */
  async waitForIndexReady() {
    const maxAttempts = 30;
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const indexStats = await this.pinecone.describeIndex(this.indexName);
        if (indexStats.status?.ready) {
          console.log(`Index ${this.indexName} is ready`);
          return;
        }
      } catch (error) {
        console.log(`Waiting for index to be ready... (${attempts + 1}/${maxAttempts})`);
      }

      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
    }

    throw new Error(`Index ${this.indexName} did not become ready within timeout`);
  }

  /**
   * Get index instance
   */
  getIndex() {
    if (!this.index) {
      throw new Error('Vector database not initialized. Call initialize() first.');
    }
    return this.index;
  }

  /**
   * Initialize mock vector database for development
   */
  async initializeMockDB() {
    this.mockVectors = new Map();
    this.index = {
      upsert: async (vectors) => {
        vectors.forEach(vector => {
          this.mockVectors.set(vector.id, vector);
        });
        return { upsertedCount: vectors.length };
      },
      query: async (options) => {
        // Simple mock similarity search
        const results = Array.from(this.mockVectors.values())
          .map(vector => ({
            id: vector.id,
            score: Math.random() * 0.5 + 0.5, // Mock similarity score
            metadata: vector.metadata
          }))
          .sort((a, b) => b.score - a.score)
          .slice(0, options.topK || 5);
        
        return { matches: results };
      },
      describeIndexStats: async () => ({
        totalVectorCount: this.mockVectors.size,
        dimension: this.dimension
      })
    };
    
    console.log('✅ Mock vector database initialized');
    return true;
  }

  /**
   * Health check for vector database
   */
  async healthCheck() {
    try {
      if (!this.index) {
        return { status: 'not_initialized' };
      }

      const stats = await this.index.describeIndexStats();
      return {
        status: 'healthy',
        indexName: this.indexName,
        totalVectors: stats.totalVectorCount,
        dimension: stats.dimension,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = VectorDBConfig;