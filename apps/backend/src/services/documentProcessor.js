const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const cheerio = require('cheerio');
const { RecursiveCharacterTextSplitter } = require('langchain/text_splitter');
const { encoding_for_model } = require('tiktoken');

class DocumentProcessor {
  constructor() {
    this.textSplitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
      separators: ['\n\n', '\n', '. ', ' ', '']
    });
    
    this.encoding = encoding_for_model('gpt-3.5-turbo');
    this.maxTokensPerChunk = 800; // Leave room for metadata
  }

  /**
   * Process a single document file
   * @param {string} filePath - Path to the document file
   * @param {Object} metadata - Additional metadata for the document
   * @returns {Promise<Array>} - Array of processed chunks
   */
  async processDocument(filePath, metadata = {}) {
    try {
      const fileExtension = path.extname(filePath).toLowerCase();
      let text = '';

      // Extract text based on file type
      switch (fileExtension) {
        case '.pdf':
          text = await this.extractFromPDF(filePath);
          break;
        case '.docx':
          text = await this.extractFromDocx(filePath);
          break;
        case '.txt':
          text = await this.extractFromText(filePath);
          break;
        case '.html':
        case '.htm':
          text = await this.extractFromHTML(filePath);
          break;
        default:
          throw new Error(`Unsupported file type: ${fileExtension}`);
      }

      // Clean and preprocess text
      const cleanedText = this.cleanText(text);
      
      // Split into chunks
      const chunks = await this.splitIntoChunks(cleanedText);
      
      // Add metadata to each chunk
      const processedChunks = chunks.map((chunk, index) => ({
        content: chunk,
        metadata: {
          ...metadata,
          source: filePath,
          chunkIndex: index,
          totalChunks: chunks.length,
          tokenCount: this.countTokens(chunk),
          processedAt: new Date().toISOString()
        }
      }));

      console.log(`Processed ${filePath}: ${processedChunks.length} chunks`);
      return processedChunks;

    } catch (error) {
      console.error(`Error processing document ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * Extract text from PDF file
   * @param {string} filePath - Path to PDF file
   * @returns {Promise<string>} - Extracted text
   */
  async extractFromPDF(filePath) {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  /**
   * Extract text from DOCX file
   * @param {string} filePath - Path to DOCX file
   * @returns {Promise<string>} - Extracted text
   */
  async extractFromDocx(filePath) {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value;
  }

  /**
   * Extract text from plain text file
   * @param {string} filePath - Path to text file
   * @returns {Promise<string>} - File content
   */
  async extractFromText(filePath) {
    return await fs.readFile(filePath, 'utf-8');
  }

  /**
   * Extract text from HTML file
   * @param {string} filePath - Path to HTML file
   * @returns {Promise<string>} - Extracted text
   */
  async extractFromHTML(filePath) {
    const html = await fs.readFile(filePath, 'utf-8');
    const $ = cheerio.load(html);
    
    // Remove script and style elements
    $('script, style').remove();
    
    // Extract text content
    return $.text();
  }

  /**
   * Clean and normalize text
   * @param {string} text - Raw text
   * @returns {string} - Cleaned text
   */
  cleanText(text) {
    if (!text) return '';

    return text
      // Normalize whitespace
      .replace(/\s+/g, ' ')
      // Remove excessive line breaks
      .replace(/\n{3,}/g, '\n\n')
      // Remove special characters that might interfere
      .replace(/[^\w\s\.\,\!\?\;\:\-\(\)\[\]\{\}\"\']/g, ' ')
      // Trim and normalize
      .trim();
  }

  /**
   * Split text into chunks
   * @param {string} text - Text to split
   * @returns {Promise<Array>} - Array of text chunks
   */
  async splitIntoChunks(text) {
    const chunks = await this.textSplitter.splitText(text);
    
    // Filter out very small chunks and ensure token limits
    return chunks
      .filter(chunk => chunk.trim().length > 50) // Minimum chunk size
      .map(chunk => {
        const tokenCount = this.countTokens(chunk);
        if (tokenCount > this.maxTokensPerChunk) {
          // Truncate if too long
          return this.truncateToTokenLimit(chunk, this.maxTokensPerChunk);
        }
        return chunk;
      });
  }

  /**
   * Count tokens in text
   * @param {string} text - Text to count tokens for
   * @returns {number} - Token count
   */
  countTokens(text) {
    try {
      return this.encoding.encode(text).length;
    } catch (error) {
      // Fallback to approximate count
      return Math.ceil(text.length / 4);
    }
  }

  /**
   * Truncate text to token limit
   * @param {string} text - Text to truncate
   * @param {number} maxTokens - Maximum tokens
   * @returns {string} - Truncated text
   */
  truncateToTokenLimit(text, maxTokens) {
    try {
      const tokens = this.encoding.encode(text);
      if (tokens.length <= maxTokens) {
        return text;
      }
      
      const truncatedTokens = tokens.slice(0, maxTokens);
      return this.encoding.decode(truncatedTokens);
    } catch (error) {
      // Fallback to character-based truncation
      const approxChars = maxTokens * 4;
      return text.substring(0, approxChars);
    }
  }

  /**
   * Process multiple documents in a directory
   * @param {string} directoryPath - Path to directory containing documents
   * @param {Object} commonMetadata - Common metadata for all documents
   * @returns {Promise<Array>} - Array of all processed chunks
   */
  async processDirectory(directoryPath, commonMetadata = {}) {
    try {
      const files = await fs.readdir(directoryPath);
      const allChunks = [];

      for (const file of files) {
        const filePath = path.join(directoryPath, file);
        const stats = await fs.stat(filePath);

        if (stats.isFile()) {
          try {
            const chunks = await this.processDocument(filePath, {
              ...commonMetadata,
              filename: file
            });
            allChunks.push(...chunks);
          } catch (error) {
            console.warn(`Skipping file ${file}: ${error.message}`);
          }
        }
      }

      console.log(`Processed directory ${directoryPath}: ${allChunks.length} total chunks`);
      return allChunks;

    } catch (error) {
      console.error(`Error processing directory ${directoryPath}:`, error);
      throw error;
    }
  }

  /**
   * Process NEP 2020 specific content
   * @param {string} content - NEP 2020 text content
   * @param {Object} metadata - Document metadata
   * @returns {Promise<Array>} - Processed chunks with NEP-specific metadata
   */
  async processNEP2020Content(content, metadata = {}) {
    const cleanedContent = this.cleanText(content);
    const chunks = await this.splitIntoChunks(cleanedContent);

    return chunks.map((chunk, index) => ({
      content: chunk,
      metadata: {
        ...metadata,
        source: 'NEP2020',
        category: 'education_policy',
        chunkIndex: index,
        totalChunks: chunks.length,
        tokenCount: this.countTokens(chunk),
        processedAt: new Date().toISOString(),
        // NEP-specific metadata
        policyType: metadata.policyType || 'general',
        educationLevel: metadata.educationLevel || 'all',
        subject: metadata.subject || 'general'
      }
    }));
  }

  /**
   * Extract key topics from text for better categorization
   * @param {string} text - Text to analyze
   * @returns {Array} - Array of identified topics
   */
  extractTopics(text) {
    const nepTopics = [
      'holistic education', 'multidisciplinary', 'skill development',
      'vocational training', 'higher education', 'school education',
      'teacher training', 'assessment', 'curriculum', 'digital education',
      'inclusive education', 'early childhood', 'foundational literacy',
      'critical thinking', 'creativity', 'research', 'innovation'
    ];

    const foundTopics = [];
    const lowerText = text.toLowerCase();

    nepTopics.forEach(topic => {
      if (lowerText.includes(topic)) {
        foundTopics.push(topic);
      }
    });

    return foundTopics;
  }
}

module.exports = DocumentProcessor;