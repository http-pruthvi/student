const OpenAI = require('openai');
const NodeCache = require('node-cache');
const validator = require('validator');
const { JSDOM } = require('jsdom');
const DOMPurify = require('dompurify');
const RAGService = require('./ragService');

// Initialize DOMPurify with JSDOM
const window = new JSDOM('').window;
const purify = DOMPurify(window);

class AIService {
  constructor() {
    // Check for local Llama installation first, then OpenAI
    this.hasLlama = !!process.env.LLAMA_API_URL || this.detectLocalLlama();
    this.hasOpenAI = !!process.env.OPENAI_API_KEY;

    if (this.hasLlama) {
      console.log('🦙 Using local Llama for AI responses');
      this.llamaUrl = process.env.LLAMA_API_URL || 'http://localhost:11434';
      this.openai = null;
    } else if (this.hasOpenAI) {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    } else {
      console.warn('⚠️  No AI service available, using mock AI responses');
      this.openai = null;
    }

    // Initialize RAG service
    this.ragService = new RAGService();
    this.ragInitialized = false;

    // Initialize cache with 1 hour TTL
    this.cache = new NodeCache({
      stdTTL: 3600, // 1 hour
      checkperiod: 600 // Check for expired keys every 10 minutes
    });

    // Default model configuration
    this.defaultModel = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
    this.maxTokens = parseInt(process.env.OPENAI_MAX_TOKENS) || 1000;
    this.temperature = parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7;

    // Initialize RAG service in background
    this.initializeRAG();
  }

  /**
   * Initialize RAG service
   */
  async initializeRAG() {
    try {
      await this.ragService.initialize();
      this.ragInitialized = true;
      console.log('RAG service initialized successfully');
    } catch (error) {
      console.warn('RAG service initialization failed:', error.message);
      this.ragInitialized = false;
    }
  }

  /**
   * Preprocess and sanitize user input
   * @param {string} text - Raw user input
   * @returns {string} - Sanitized and preprocessed text
   */
  preprocessText(text) {
    if (!text || typeof text !== 'string') {
      throw new Error('Invalid input: text must be a non-empty string');
    }

    // Basic sanitization
    let sanitized = text.trim();

    // Remove HTML tags and potentially harmful content
    sanitized = purify.sanitize(sanitized, {
      ALLOWED_TAGS: [],
      ALLOWED_ATTR: []
    });

    // Escape special characters
    sanitized = validator.escape(sanitized);

    // Limit length to prevent abuse
    const maxLength = 2000;
    if (sanitized.length > maxLength) {
      sanitized = sanitized.substring(0, maxLength) + '...';
    }

    // Remove excessive whitespace
    sanitized = sanitized.replace(/\s+/g, ' ').trim();

    if (!sanitized) {
      throw new Error('Input text is empty after sanitization');
    }

    return sanitized;
  }

  /**
   * Generate cache key for query
   * @param {string} query - User query
   * @param {Object} context - Additional context
   * @returns {string} - Cache key
   */
  generateCacheKey(query, context = {}) {
    const contextStr = JSON.stringify(context);
    return `ai_query:${Buffer.from(query + contextStr).toString('base64')}`;
  }

  /**
   * Check if query is related to education policy
   * @param {string} query - User query
   * @returns {boolean} - Whether query is education policy related
   */
  isEducationPolicyQuery(query) {
    const policyKeywords = ['nep', 'education policy', 'curriculum', 'pedagogy', 'assessment', 'national education'];
    const lowerQuery = query.toLowerCase();
    return policyKeywords.some(keyword => lowerQuery.includes(keyword));
  }

  /**
   * Process user query with LLM and RAG
   * @param {string} query - User query
   * @param {Object} options - Query options
   * @returns {Promise<Object>} - AI response
   */
  async processQuery(query, options = {}) {
    try {
      // Preprocess and sanitize input
      const sanitizedQuery = this.preprocessText(query);

      // Generate cache key
      const cacheKey = this.generateCacheKey(sanitizedQuery, options);

      // Check cache first
      const cachedResponse = this.cache.get(cacheKey);
      if (cachedResponse) {
        return {
          ...cachedResponse,
          cached: true,
          timestamp: new Date().toISOString()
        };
      }

      let systemPrompt;
      let ragContext = null;

      // Try to use RAG for context if available and relevant
      if (this.ragInitialized && this.isEducationPolicyQuery(sanitizedQuery)) {
        try {
          const ragResponse = await this.ragService.generateAugmentedResponse(sanitizedQuery, {
            maxChunks: 3,
            minScore: 0.7,
            includeContext: true,
            includeSources: true
          });

          if (ragResponse.hasContext) {
            ragContext = {
              text: ragResponse.context,
              sources: ragResponse.sources
            };
            systemPrompt = ragResponse.prompt;
          }
        } catch (error) {
          console.warn('RAG query failed, falling back to standard response:', error.message);
        }
      }

      // Build system prompt if not set by RAG
      if (!systemPrompt) {
        systemPrompt = this.buildSystemPrompt(options.userProfile);
      }

      // Prepare messages for LLM
      const messages = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: sanitizedQuery }
      ];

      let response;
      let model;

      // Call appropriate AI service
      if (this.hasLlama) {
        const llamaResponse = await this.callLlamaAPI(messages, options);
        response = llamaResponse.response;
        model = llamaResponse.model || 'llama3.2';
      } else if (this.hasOpenAI) {
        const completion = await this.openai.chat.completions.create({
          model: options.model || this.defaultModel,
          messages: messages,
          max_tokens: options.maxTokens || this.maxTokens,
          temperature: options.temperature || this.temperature,
        });
        response = completion.choices[0].message.content;
        model = completion.model;
      } else {
        // Fallback to mock response
        response = this.generateMockResponse(sanitizedQuery, options);
        model = 'mock-gpt-3.5-turbo';
      }

      const result = {
        response,
        model,
        cached: false,
        timestamp: new Date().toISOString(),
        ragContext: ragContext ? {
          used: true,
          sources: ragContext.sources || []
        } : { used: false }
      };

      // Cache the response
      this.cache.set(cacheKey, result);

      return result;

    } catch (error) {
      console.error('AI Service Error:', error);
      throw error;
    }
  }

  /**
   * Build system prompt based on user profile
   * @param {Object} userProfile - User profile data
   * @returns {string} - System prompt
   */
  buildSystemPrompt(userProfile = null) {
    let prompt = `You are an AI-powered Career & Education Advisor for Indian students, aligned with NEP 2020 guidelines. 
You provide personalized guidance on:
- Career planning and exploration
- Educational pathways and course recommendations
- Skill development strategies
- Scholarship and funding opportunities
- Industry trends and job market insights

Always provide practical, actionable advice tailored to the Indian education system and job market.`;

    if (userProfile) {
      prompt += `\n\nUser Profile:`;
      if (userProfile.academicLevel) prompt += `\n- Academic Level: ${userProfile.academicLevel}`;
      if (userProfile.subjects) prompt += `\n- Subjects: ${userProfile.subjects.join(', ')}`;
      if (userProfile.careerAspirations) prompt += `\n- Career Aspirations: ${userProfile.careerAspirations}`;
      if (userProfile.skills) prompt += `\n- Skills: ${userProfile.skills.join(', ')}`;
    }

    return prompt;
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
   * Clear cache
   */
  clearCache() {
    this.cache.flushAll();
  }

  /**
   * Detect local Llama installation
   * @returns {boolean} - Whether Llama is available locally
   */
  detectLocalLlama() {
    // Return true to prefer local model as requested by user
    return true;
  }

  /**
   * Call local Llama API
   * @param {Array} messages - Chat messages
   * @param {Object} options - Request options
   * @returns {Promise<Object>} - Llama response
   */
  async callLlamaAPI(messages, options = {}) {
    try {
      // Convert OpenAI format to Llama format
      const prompt = this.convertMessagesToLlamaPrompt(messages);
      const model = process.env.LLAMA_MODEL || 'llama3.2'; // Allow env var override

      console.log(`🦙 Calling Local AI (${model}) at ${this.llamaUrl}...`);

      const response = await fetch(`${this.llamaUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: model,
          prompt: prompt,
          stream: false,
          options: {
            temperature: options.temperature || this.temperature,
            top_p: 0.9,
            max_tokens: options.maxTokens || this.maxTokens,
          }
        })
      });

      if (!response.ok) {
        // Try /api/chat endpoint if /api/generate fails (some Ollama versions prefer chat)
        console.log('🦙 /api/generate failed, trying /api/chat...');
        const chatResponse = await fetch(`${this.llamaUrl}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: model,
            messages: messages, // Send messages directly
            stream: false,
            options: {
              temperature: options.temperature || this.temperature,
            }
          })
        });

        if (!chatResponse.ok) {
          throw new Error(`Llama API error: ${chatResponse.status} ${chatResponse.statusText}`);
        }

        const chatData = await chatResponse.json();
        return {
          response: chatData.message.content,
          model: chatData.model,
          prompt_eval_count: chatData.prompt_eval_count,
          eval_count: chatData.eval_count
        };
      }

      const data = await response.json();
      return {
        response: data.response,
        model: data.model,
        prompt_eval_count: data.prompt_eval_count,
        eval_count: data.eval_count
      };
    } catch (error) {
      console.error('Llama API call failed:', error);
      // Fallback to mock response
      return {
        response: this.generateMockResponse(messages[messages.length - 1]?.content || '', options),
        model: 'llama-fallback-mock',
        prompt_eval_count: 0,
        eval_count: 0
      };
    }
  }

  /**
   * Convert OpenAI chat messages to Llama prompt format
   * @param {Array} messages - OpenAI format messages
   * @returns {string} - Llama prompt
   */
  convertMessagesToLlamaPrompt(messages) {
    let prompt = '';

    for (const message of messages) {
      if (message.role === 'system') {
        prompt += `System: ${message.content}\n\n`;
      } else if (message.role === 'user') {
        prompt += `Human: ${message.content}\n\n`;
      } else if (message.role === 'assistant') {
        prompt += `Assistant: ${message.content}\n\n`;
      }
    }

    prompt += 'Assistant: ';
    return prompt;
  }

  /**
   * Generate mock AI response for development
   * @param {string} query - User query
   * @param {Object} options - Query options
   * @returns {string} - Mock response
   */
  generateMockResponse(query, options = {}) {
    const lowerQuery = query.toLowerCase();

    // Career guidance responses
    if (lowerQuery.includes('career') || lowerQuery.includes('job')) {
      return `Based on your query about career guidance, here are some recommendations:

1. **Explore Your Interests**: Consider your passions and natural abilities when choosing a career path.

2. **Skill Development**: Focus on developing both technical and soft skills relevant to your field of interest.

3. **Industry Research**: Research growing industries in India such as:
   - Information Technology and Software Development
   - Healthcare and Biotechnology
   - Renewable Energy and Sustainability
   - Digital Marketing and E-commerce
   - Data Science and Artificial Intelligence

4. **Educational Pathways**: Consider various educational options including traditional degrees, online courses, and vocational training.

5. **Networking**: Connect with professionals in your field of interest through LinkedIn, industry events, and mentorship programs.

Remember, career planning is a continuous process. Stay adaptable and keep learning!`;
    }

    // Course recommendations
    if (lowerQuery.includes('course') || lowerQuery.includes('study') || lowerQuery.includes('learn')) {
      return `Here are some course recommendations based on current market trends:

**Technical Courses:**
- Python Programming and Data Science
- Web Development (React, Node.js)
- Digital Marketing and SEO
- Cloud Computing (AWS, Azure)
- Cybersecurity Fundamentals

**Soft Skills:**
- Communication and Presentation Skills
- Leadership and Team Management
- Critical Thinking and Problem Solving
- Time Management and Productivity

**Emerging Fields:**
- Artificial Intelligence and Machine Learning
- Blockchain Technology
- Internet of Things (IoT)
- Sustainable Development and Green Technology

Consider starting with free resources like Coursera, edX, or YouTube tutorials before investing in paid courses.`;
    }

    // Skills assessment
    if (lowerQuery.includes('skill') || lowerQuery.includes('assessment')) {
      return `Here's a framework for skill assessment and development:

**Technical Skills Assessment:**
1. Identify your current technical competencies
2. Compare with industry requirements
3. Create a learning roadmap for skill gaps

**Soft Skills Evaluation:**
- Communication effectiveness
- Problem-solving ability
- Teamwork and collaboration
- Adaptability and learning agility

**Recommended Actions:**
1. Take online skill assessments
2. Seek feedback from peers and mentors
3. Practice through real projects
4. Join professional communities
5. Attend workshops and webinars

Remember: Skills development is a lifelong journey. Focus on continuous improvement!`;
    }

    // Default response
    return `Thank you for your question. As an AI career advisor, I'm here to help you with:

- Career guidance and planning
- Educational pathway recommendations
- Skill development strategies
- Industry insights and trends
- Course and certification suggestions

Please feel free to ask more specific questions about your career interests, educational goals, or skill development needs. I'm here to provide personalized guidance based on the latest industry trends and NEP 2020 guidelines.

How can I assist you further with your career journey?`;
  }

  /**
   * Health check for AI service
   * @returns {Promise<Object>} - Health status
   */
  async healthCheck() {
    try {
      if (this.hasLlama) {
        // Test Llama connection
        try {
          const response = await fetch(`${this.llamaUrl}/api/tags`);
          if (!response.ok) {
            throw new Error('Llama API not responding');
          }
        } catch (error) {
          console.warn('Llama health check failed:', error.message);
        }
      } else if (this.hasOpenAI) {
        // Test with a simple query
        await this.openai.chat.completions.create({
          model: this.defaultModel,
          messages: [{ role: 'user', content: 'Hello' }],
          max_tokens: 10
        });
      }

      // Get RAG service health if available
      let ragHealth = null;
      if (this.ragInitialized) {
        try {
          ragHealth = await this.ragService.healthCheck();
        } catch (error) {
          ragHealth = { status: 'unhealthy', error: error.message };
        }
      }

      return {
        status: 'healthy',
        model: this.hasLlama ? 'llama3.2' : (this.hasOpenAI ? this.defaultModel : 'mock-gpt-3.5-turbo'),
        llamaAvailable: this.hasLlama,
        openaiAvailable: this.hasOpenAI,
        ragService: {
          initialized: this.ragInitialized,
          health: ragHealth
        },
        timestamp: new Date().toISOString(),
        cache: this.getCacheStats()
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        error: error.message,
        ragService: {
          initialized: this.ragInitialized,
          health: null
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Initialize or reinitialize RAG service
   * @returns {Promise<boolean>} - Success status
   */
  async reinitializeRAG() {
    try {
      await this.ragService.initialize();
      this.ragInitialized = true;
      return true;
    } catch (error) {
      console.error('RAG reinitialization failed:', error);
      this.ragInitialized = false;
      return false;
    }
  }

  /**
   * Ingest NEP 2020 documents into RAG system
   * @param {string} contentPath - Optional path to content
   * @returns {Promise<Object>} - Ingestion results
   */
  async ingestNEPDocuments(contentPath = null) {
    if (!this.ragInitialized) {
      throw new Error('RAG service not initialized');
    }

    return await this.ragService.ingestNEP2020Documents(contentPath);
  }

  /**
   * Get RAG service statistics
   * @returns {Promise<Object>} - RAG statistics
   */
  async getRAGStats() {
    if (!this.ragInitialized) {
      return { initialized: false };
    }

    return await this.ragService.getStats();
  }
}

module.exports = AIService;