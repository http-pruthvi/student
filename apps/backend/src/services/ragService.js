const VectorDBConfig = require('../config/vectordb');
const DocumentProcessor = require('./documentProcessor');
const EmbeddingService = require('./embeddingService');
const path = require('path');
const fs = require('fs').promises;

class RAGService {
  constructor() {
    this.vectorDB = new VectorDBConfig();
    this.documentProcessor = new DocumentProcessor();
    this.embeddingService = new EmbeddingService();
    this.initialized = false;
    this.nepContentPath = path.join(__dirname, '../../data/nep2020');
  }

  /**
   * Initialize the RAG service
   */
  async initialize() {
    try {
      console.log('Initializing RAG service...');
      
      // Try to initialize vector database, but don't fail if it's not available
      try {
        await this.vectorDB.initialize();
      } catch (error) {
        console.warn('Vector database not available, using mock RAG service');
        this.vectorDB = null;
      }
      
      // Ensure NEP 2020 content directory exists
      await this.ensureNEPContentDirectory();
      
      this.initialized = true;
      console.log('RAG service initialized successfully');
      
      return true;
    } catch (error) {
      console.warn('RAG service initialization failed, using mock responses:', error.message);
      this.initialized = false;
      return false;
    }
  }

  /**
   * Ensure NEP 2020 content directory exists
   */
  async ensureNEPContentDirectory() {
    try {
      await fs.access(this.nepContentPath);
    } catch (error) {
      // Directory doesn't exist, create it
      await fs.mkdir(this.nepContentPath, { recursive: true });
      console.log(`Created NEP 2020 content directory: ${this.nepContentPath}`);
    }
  }

  /**
   * Ingest NEP 2020 documents into the vector database
   * @param {string} contentPath - Path to NEP 2020 content (optional)
   * @returns {Promise<Object>} - Ingestion results
   */
  async ingestNEP2020Documents(contentPath = null) {
    if (!this.initialized) {
      await this.initialize();
    }

    const sourcePath = contentPath || this.nepContentPath;
    
    try {
      console.log(`Starting NEP 2020 document ingestion from: ${sourcePath}`);
      
      // Check if directory has content
      const files = await fs.readdir(sourcePath);
      if (files.length === 0) {
        console.warn('No NEP 2020 documents found. Creating sample content...');
        await this.createSampleNEPContent();
      }

      // Process all documents in the directory
      const chunks = await this.documentProcessor.processDirectory(sourcePath, {
        source: 'NEP2020',
        category: 'education_policy',
        version: '2020',
        language: 'english'
      });

      if (chunks.length === 0) {
        throw new Error('No processable chunks found in NEP 2020 documents');
      }

      // Generate embeddings for all chunks
      const embeddedChunks = await this.embeddingService.embedDocumentChunks(chunks);

      // Store in vector database
      const storedCount = await this.storeEmbeddedChunks(embeddedChunks);

      const result = {
        documentsProcessed: files.length,
        chunksCreated: chunks.length,
        chunksStored: storedCount,
        timestamp: new Date().toISOString()
      };

      console.log('NEP 2020 ingestion completed:', result);
      return result;

    } catch (error) {
      console.error('Error ingesting NEP 2020 documents:', error);
      throw error;
    }
  }

  /**
   * Store embedded chunks in vector database
   * @param {Array} embeddedChunks - Chunks with embeddings
   * @returns {Promise<number>} - Number of chunks stored
   */
  async storeEmbeddedChunks(embeddedChunks) {
    const index = this.vectorDB.getIndex();
    const batchSize = 100; // Pinecone batch limit
    let storedCount = 0;

    try {
      for (let i = 0; i < embeddedChunks.length; i += batchSize) {
        const batch = embeddedChunks.slice(i, i + batchSize);
        
        const vectors = batch.map((chunk, batchIndex) => ({
          id: `nep2020_${Date.now()}_${i + batchIndex}`,
          values: chunk.embedding,
          metadata: {
            content: chunk.content,
            source: chunk.metadata.source,
            category: chunk.metadata.category,
            chunkIndex: chunk.metadata.chunkIndex,
            tokenCount: chunk.metadata.tokenCount,
            processedAt: chunk.metadata.processedAt,
            filename: chunk.metadata.filename || 'unknown'
          }
        }));

        await index.upsert(vectors);
        storedCount += vectors.length;
        
        console.log(`Stored batch ${Math.floor(i / batchSize) + 1}: ${vectors.length} vectors`);
      }

      return storedCount;
    } catch (error) {
      console.error('Error storing embedded chunks:', error);
      throw error;
    }
  }

  /**
   * Perform similarity search for a query
   * @param {string} query - Search query
   * @param {number} topK - Number of results to return
   * @param {Object} filter - Optional metadata filter
   * @returns {Promise<Array>} - Similar chunks with scores
   */
  async similaritySearch(query, topK = 5, filter = {}) {
    if (!this.initialized) {
      await this.initialize();
    }

    try {
      // Generate embedding for the query
      const queryEmbedding = await this.embeddingService.generateEmbedding(query);
      
      // Search in vector database
      const index = this.vectorDB.getIndex();
      const searchRequest = {
        vector: queryEmbedding,
        topK: topK,
        includeMetadata: true,
        includeValues: false
      };

      // Add filter if provided
      if (Object.keys(filter).length > 0) {
        searchRequest.filter = filter;
      }

      const searchResults = await index.query(searchRequest);
      
      // Format results
      const formattedResults = searchResults.matches.map(match => ({
        content: match.metadata.content,
        score: match.score,
        metadata: {
          source: match.metadata.source,
          category: match.metadata.category,
          filename: match.metadata.filename,
          chunkIndex: match.metadata.chunkIndex,
          tokenCount: match.metadata.tokenCount
        },
        id: match.id
      }));

      console.log(`Similarity search completed: ${formattedResults.length} results for query: "${query}"`);
      return formattedResults;

    } catch (error) {
      console.error('Error performing similarity search:', error);
      throw error;
    }
  }

  /**
   * Retrieve relevant context for LLM query
   * @param {string} query - User query
   * @param {number} maxChunks - Maximum chunks to retrieve
   * @param {number} minScore - Minimum similarity score
   * @returns {Promise<Object>} - Context and metadata
   */
  async retrieveContext(query, maxChunks = 5, minScore = 0.7) {
    try {
      const searchResults = await this.similaritySearch(query, maxChunks * 2); // Get more to filter
      
      // Filter by minimum score
      const relevantChunks = searchResults.filter(result => result.score >= minScore);
      
      // Take top results
      const topChunks = relevantChunks.slice(0, maxChunks);
      
      // Combine content for context
      const context = topChunks.map(chunk => chunk.content).join('\n\n');
      
      // Prepare metadata
      const sources = [...new Set(topChunks.map(chunk => chunk.metadata.filename))];
      const avgScore = topChunks.reduce((sum, chunk) => sum + chunk.score, 0) / topChunks.length;
      
      return {
        context: context,
        chunksUsed: topChunks.length,
        sources: sources,
        averageScore: avgScore,
        query: query,
        retrievedAt: new Date().toISOString(),
        chunks: topChunks // Include individual chunks for debugging
      };

    } catch (error) {
      console.error('Error retrieving context:', error);
      throw error;
    }
  }

  /**
   * Generate augmented response using retrieved context
   * @param {string} query - User query
   * @param {Object} options - Generation options
   * @returns {Promise<Object>} - Generated response with context
   */
  async generateAugmentedResponse(query, options = {}) {
    const {
      maxChunks = 5,
      minScore = 0.7,
      includeContext = false,
      includeSources = true
    } = options;

    try {
      // Retrieve relevant context
      const contextData = await this.retrieveContext(query, maxChunks, minScore);
      
      if (contextData.chunksUsed === 0) {
        return {
          response: "I don't have specific information about that topic in the NEP 2020 guidelines. Could you please rephrase your question or ask about a different aspect of education policy?",
          hasContext: false,
          query: query,
          timestamp: new Date().toISOString()
        };
      }

      // Prepare context-augmented prompt
      const augmentedPrompt = this.buildContextPrompt(query, contextData.context);
      
      // This would integrate with the AI service for actual LLM generation
      // For now, return the context and prompt structure
      const response = {
        query: query,
        context: includeContext ? contextData.context : undefined,
        sources: includeSources ? contextData.sources : undefined,
        chunksUsed: contextData.chunksUsed,
        averageScore: contextData.averageScore,
        prompt: augmentedPrompt,
        hasContext: true,
        timestamp: new Date().toISOString()
      };

      return response;

    } catch (error) {
      console.error('Error generating augmented response:', error);
      throw error;
    }
  }

  /**
   * Build context-augmented prompt for LLM
   * @param {string} query - User query
   * @param {string} context - Retrieved context
   * @returns {string} - Formatted prompt
   */
  buildContextPrompt(query, context) {
    return `You are an AI assistant specializing in India's National Education Policy (NEP) 2020. Use the following context from NEP 2020 documents to answer the user's question accurately and comprehensively.

Context from NEP 2020:
${context}

User Question: ${query}

Instructions:
1. Base your answer primarily on the provided NEP 2020 context
2. If the context doesn't fully address the question, clearly state what information is available
3. Provide specific references to NEP 2020 principles and recommendations when applicable
4. Keep your response focused, accurate, and helpful
5. If asked about career guidance, relate it to NEP 2020's vision for holistic and multidisciplinary education

Answer:`;
  }

  /**
   * Create sample NEP 2020 content for testing
   */
  async createSampleNEPContent() {
    const sampleContent = `
National Education Policy 2020

1. Vision and Principles

The National Education Policy 2020 envisions an education system rooted in Indian ethos that contributes directly to transforming India into a vibrant knowledge society and global knowledge superpower by making both school and college education more holistic, flexible, multidisciplinary, suited to 21st century needs, and aimed at bringing out the unique capabilities of each student.

2. Foundational Stage (Ages 3-8)

The foundational stage will comprise five years of flexible, multilevel, play-based, activity-based, and discovery-based learning. This includes three years of pre-primary education and Grades 1 and 2. The curriculum and pedagogy will be structured around play, discovery, and activity-based learning.

3. Preparatory Stage (Ages 8-11)

The preparatory stage will comprise three years of education building on the play, discovery, and activity-based pedagogical and curricular style of the foundational stage, and will also begin to incorporate some light textbooks as well as aspects of more formal but interactive classroom learning.

4. Middle Stage (Ages 11-14)

The middle stage will comprise three years of education building on the preparatory stage. The curriculum will be more subject-oriented, providing greater depth, but will be designed to be multidisciplinary in nature.

5. Secondary Stage (Ages 14-18)

The secondary stage will comprise of four years in two phases: a secondary phase of two years followed by a higher secondary phase of two years. Students will have greater choice of subjects and, more importantly, flexibility to design their own paths of study.

6. Multidisciplinary Education

The Policy emphasizes that rigid separations between curricular and extra-curricular activities, between arts and sciences, between vocational and academic streams, and between formal and informal education will be removed to ensure the unity of all knowledge.

7. Skill Development and Vocational Education

Students will be exposed to several important skills including coding, knowledge of digital tools, physical education, mental health and well-being, environmental education, and value-based education.

8. Assessment Reforms

The assessment system will be competency-based, promote learning and development for our students, and test higher-order skills, such as analysis, critical thinking, and conceptual clarity.

9. Teacher Education and Professional Development

By 2030, the minimum degree qualification for teaching will be a 4-year integrated B.Ed. degree. A common National Professional Standards for Teachers (NPST) will be developed by the National Council for Teacher Education by 2022.

10. Higher Education

Higher education must aim to develop good, thoughtful, well-rounded, and creative individuals. It must enable an individual to study one or more specialized areas of interest at a deep level, and also develop character, ethical and Constitutional values, intellectual curiosity, scientific temper, creativity, spirit of service, and 21st century capabilities across a range of disciplines.
`;

    const filePath = path.join(this.nepContentPath, 'nep2020_overview.txt');
    await fs.writeFile(filePath, sampleContent.trim());
    console.log(`Created sample NEP 2020 content at: ${filePath}`);
  }

  /**
   * Health check for RAG service
   * @returns {Promise<Object>} - Health status
   */
  async healthCheck() {
    try {
      const vectorDBHealth = await this.vectorDB.healthCheck();
      const embeddingHealth = await this.embeddingService.healthCheck();
      
      return {
        status: this.initialized ? 'healthy' : 'not_initialized',
        vectorDB: vectorDBHealth,
        embeddings: embeddingHealth,
        nepContentPath: this.nepContentPath,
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

  /**
   * Get RAG service statistics
   * @returns {Promise<Object>} - Service statistics
   */
  async getStats() {
    try {
      const vectorDBHealth = await this.vectorDB.healthCheck();
      const embeddingStats = this.embeddingService.getCacheStats();
      
      return {
        initialized: this.initialized,
        vectorDatabase: {
          status: vectorDBHealth.status,
          totalVectors: vectorDBHealth.totalVectors || 0,
          indexName: vectorDBHealth.indexName
        },
        embeddings: embeddingStats,
        nepContentPath: this.nepContentPath,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = RAGService;