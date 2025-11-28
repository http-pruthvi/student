const { OpenAIEmbeddings } = require('@langchain/openai');
const NodeCache = require('node-cache');

class EmbeddingService {
  constructor() {
    this.hasOpenAI = !!process.env.OPENAI_API_KEY;
    this.hasLlama = !!process.env.LLAMA_API_URL;
    
    if (this.hasOpenAI) {
      this.embeddings = new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: process.env.EMBEDDING_MODEL || 'text-embedding-ada-002',
        batchSize: 512, // Process embeddings in batches
        stripNewLines: true
      });
      console.log('✅ Using OpenAI embeddings');
    } else if (this.hasLlama) {
      console.log('🦙 Using Llama for embeddings (mock implementation)');
      this.embeddings = null;
    } else {
      console.warn('⚠️  No embedding service available, using mock embeddings');
      this.embeddings = null;
    }

    // Cache embeddings for 24 hours
    this.cache = new NodeCache({ 
      stdTTL: 86400, // 24 hours
      checkperiod: 3600 // Check for expired keys every hour
    });

    this.maxRetries = 3;
    this.retryDelay = 1000; // 1 second
  }

  /**
   * Generate embedding for a single text
   * @param {string} text - Text to embed
   * @returns {Promise<Array>} - Embedding vector
   */
  async generateEmbedding(text) {
    if (!text || typeof text !== 'string') {
      throw new Error('Text must be a non-empty string');
    }

    // Generate cache key
    const cacheKey = `embedding:${Buffer.from(text).toString('base64')}`;
    
    // Check cache first
    const cachedEmbedding = this.cache.get(cacheKey);
    if (cachedEmbedding) {
      return cachedEmbedding;
    }

    try {
      let embedding;
      
      if (this.hasOpenAI) {
        embedding = await this.embeddings.embedQuery(text);
      } else {
        // Generate mock embedding (random vector for development)
        embedding = this.generateMockEmbedding(text);
      }
      
      // Cache the result
      this.cache.set(cacheKey, embedding);
      
      return embedding;
    } catch (error) {
      console.error('Error generating embedding:', error);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  /**
   * Generate embeddings for multiple texts with retry logic
   * @param {Array<string>} texts - Array of texts to embed
   * @returns {Promise<Array>} - Array of embedding vectors
   */
  async generateEmbeddings(texts) {
    if (!Array.isArray(texts) || texts.length === 0) {
      throw new Error('Texts must be a non-empty array');
    }

    const results = [];
    const uncachedTexts = [];
    const uncachedIndices = [];

    // Check cache for each text
    for (let i = 0; i < texts.length; i++) {
      const text = texts[i];
      const cacheKey = `embedding:${Buffer.from(text).toString('base64')}`;
      const cachedEmbedding = this.cache.get(cacheKey);
      
      if (cachedEmbedding) {
        results[i] = cachedEmbedding;
      } else {
        uncachedTexts.push(text);
        uncachedIndices.push(i);
      }
    }

    // Generate embeddings for uncached texts
    if (uncachedTexts.length > 0) {
      try {
        let newEmbeddings;
        
        if (this.hasOpenAI) {
          newEmbeddings = await this.generateEmbeddingsWithRetry(uncachedTexts);
        } else {
          newEmbeddings = uncachedTexts.map(text => this.generateMockEmbedding(text));
        }
        
        // Cache and assign new embeddings
        for (let i = 0; i < newEmbeddings.length; i++) {
          const text = uncachedTexts[i];
          const embedding = newEmbeddings[i];
          const originalIndex = uncachedIndices[i];
          
          // Cache the result
          const cacheKey = `embedding:${Buffer.from(text).toString('base64')}`;
          this.cache.set(cacheKey, embedding);
          
          results[originalIndex] = embedding;
        }
      } catch (error) {
        console.error('Error generating batch embeddings:', error);
        throw error;
      }
    }

    return results;
  }

  /**
   * Generate embeddings with retry logic
   * @param {Array<string>} texts - Texts to embed
   * @returns {Promise<Array>} - Embedding vectors
   */
  async generateEmbeddingsWithRetry(texts) {
    let lastError;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return await this.embeddings.embedDocuments(texts);
      } catch (error) {
        lastError = error;
        console.warn(`Embedding attempt ${attempt} failed:`, error.message);

        if (attempt < this.maxRetries) {
          // Exponential backoff
          const delay = this.retryDelay * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(`Failed to generate embeddings after ${this.maxRetries} attempts: ${lastError.message}`);
  }

  /**
   * Generate embeddings for document chunks
   * @param {Array<Object>} chunks - Array of document chunks with content and metadata
   * @returns {Promise<Array>} - Array of chunks with embeddings
   */
  async embedDocumentChunks(chunks) {
    if (!Array.isArray(chunks) || chunks.length === 0) {
      throw new Error('Chunks must be a non-empty array');
    }

    console.log(`Generating embeddings for ${chunks.length} chunks...`);

    try {
      // Extract text content from chunks
      const texts = chunks.map(chunk => chunk.content);
      
      // Generate embeddings
      const embeddings = await this.generateEmbeddings(texts);
      
      // Combine chunks with their embeddings
      const embeddedChunks = chunks.map((chunk, index) => ({
        ...chunk,
        embedding: embeddings[index],
        embeddingModel: this.embeddings.modelName,
        embeddedAt: new Date().toISOString()
      }));

      console.log(`Successfully generated embeddings for ${embeddedChunks.length} chunks`);
      return embeddedChunks;

    } catch (error) {
      console.error('Error embedding document chunks:', error);
      throw error;
    }
  }

  /**
   * Generate mock embedding for development
   * @param {string} text - Text to embed
   * @returns {Array<number>} - Mock embedding vector
   */
  generateMockEmbedding(text) {
    // Create a deterministic but pseudo-random embedding based on text content
    const dimension = 1536; // Same as OpenAI's text-embedding-ada-002
    const embedding = new Array(dimension);
    
    // Use text hash as seed for consistent embeddings
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    // Generate pseudo-random values based on hash
    for (let i = 0; i < dimension; i++) {
      // Simple linear congruential generator
      hash = (hash * 1664525 + 1013904223) % Math.pow(2, 32);
      embedding[i] = (hash / Math.pow(2, 32)) * 2 - 1; // Normalize to [-1, 1]
    }
    
    // Normalize the vector
    const norm = Math.sqrt(embedding.reduce((sum, val) => sum + val * val, 0));
    return embedding.map(val => val / norm);
  }

  /**
   * Calculate cosine similarity between two vectors
   * @param {Array<number>} vectorA - First vector
   * @param {Array<number>} vectorB - Second vector
   * @returns {number} - Cosine similarity score
   */
  calculateCosineSimilarity(vectorA, vectorB) {
    if (!vectorA || !vectorB || vectorA.length !== vectorB.length) {
      throw new Error('Vectors must be non-empty arrays of the same length');
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < vectorA.length; i++) {
      dotProduct += vectorA[i] * vectorB[i];
      normA += vectorA[i] * vectorA[i];
      normB += vectorB[i] * vectorB[i];
    }

    normA = Math.sqrt(normA);
    normB = Math.sqrt(normB);

    if (normA === 0 || normB === 0) {
      return 0;
    }

    return dotProduct / (normA * normB);
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getCacheStats() {
    return {
      keys: this.cache.keys().length,
      hits: this.cache.getStats().hits,
      misses: this.cache.getStats().misses,
      hitRate: this.cache.getStats().hits / (this.cache.getStats().hits + this.cache.getStats().misses) || 0
    };
  }

  /**
   * Clear embedding cache
   */
  clearCache() {
    this.cache.flushAll();
  }

  /**
   * Health check for embedding service
   * @returns {Promise<Object>} - Health status
   */
  async healthCheck() {
    try {
      // Test with a simple embedding
      const testEmbedding = await this.generateEmbedding('test');
      
      return {
        status: 'healthy',
        model: this.hasOpenAI ? this.embeddings.modelName : 'mock-text-embedding-ada-002',
        openaiAvailable: this.hasOpenAI,
        embeddingDimension: testEmbedding.length,
        cache: this.getCacheStats(),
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

module.exports = EmbeddingService;