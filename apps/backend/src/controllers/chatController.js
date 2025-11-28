const Chat = require('../models/Chat');
const Message = require('../models/Message');
const AIService = require('../services/aiService');
const Document = require('../models/Document');
const fs = require('fs').promises;
const path = require('path');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');

class ChatController {
  constructor() {
    this.aiService = new AIService();
  }

  /**
   * Create a new chat
   */
  async createChat(req, res) {
    try {
      const { title } = req.body;
      const userId = req.user.id;

      // Create chat
      const chatData = {
        user_id: userId,
        title: title || 'New Chat'
      };

      const chat = await Chat.create(chatData);

      res.status(201).json({
        success: true,
        data: chat.toJSON()
      });
    } catch (error) {
      console.error('Create Chat Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get all chats for a user
   */
  async getUserChats(req, res) {
    try {
      const userId = req.user.id;

      const chats = await Chat.findByUserId(userId);

      res.json({
        success: true,
        data: chats.map(chat => chat.toJSON())
      });
    } catch (error) {
      console.error('Get User Chats Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get chat by ID
   */
  async getChatById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      // Verify chat belongs to user
      const chat = await Chat.findById(id);
      if (!chat) {
        return res.status(404).json({
          success: false,
          error: 'Chat not found'
        });
      }

      if (chat.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      // Get messages for this chat
      const messages = await Message.findByChatId(id);

      res.json({
        success: true,
        data: {
          chat: chat.toJSON(),
          messages: messages.map(message => message.toJSON())
        }
      });
    } catch (error) {
      console.error('Get Chat Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Send a message and get AI response
   */
  async sendMessage(req, res) {
    try {
      const { chatId, content, documentId } = req.body;
      const userId = req.user.id;

      // Verify chat belongs to user
      const chat = await Chat.findById(chatId);
      if (!chat) {
        return res.status(404).json({
          success: false,
          error: 'Chat not found'
        });
      }

      if (chat.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      // Save user message
      const userMessage = await Message.create({
        chat_id: chatId,
        user_id: userId,
        content: content,
        role: 'user'
      });

      // Prepare context for AI
      let context = {};

      // If documentId is provided, get document content
      if (documentId) {
        try {
          const document = await Document.findById(documentId);
          if (document && document.user_id === userId) {
            // Read document content
            const filePath = path.join(__dirname, '../../uploads', document.file_path);
            let documentContent = '';

            if (document.file_type === 'application/pdf') {
              const dataBuffer = await fs.readFile(filePath);
              const pdfData = await pdf(dataBuffer);
              documentContent = pdfData.text;
            } else if (document.file_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
              const result = await mammoth.extractRawText({ path: filePath });
              documentContent = result.value;
            } else if (document.file_type === 'text/plain') {
              documentContent = await fs.readFile(filePath, 'utf-8');
            }

            context.documentContent = documentContent.substring(0, 5000); // Limit to 5000 chars
            context.documentTitle = document.title;
          }
        } catch (docError) {
          console.warn('Failed to load document context:', docError);
        }
      }

      // Get AI response
      const aiResponse = await this.aiService.processQuery(content, {
        userProfile: req.user,
        ...context
      });

      // Save AI message
      const aiMessage = await Message.create({
        chat_id: chatId,
        user_id: userId,
        content: aiResponse.response,
        role: 'assistant'
      });

      res.json({
        success: true,
        data: {
          userMessage: userMessage.toJSON(),
          aiMessage: aiMessage.toJSON()
        }
      });
    } catch (error) {
      console.error('Send Message Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update chat title
   */
  async updateChat(req, res) {
    try {
      const { id } = req.params;
      const { title } = req.body;
      const userId = req.user.id;

      // Verify chat belongs to user
      const chat = await Chat.findById(id);
      if (!chat) {
        return res.status(404).json({
          success: false,
          error: 'Chat not found'
        });
      }

      if (chat.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      // Update chat
      const updatedChat = await Chat.update(id, { title });

      res.json({
        success: true,
        data: updatedChat.toJSON()
      });
    } catch (error) {
      console.error('Update Chat Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Delete chat
   */
  async deleteChat(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      // Verify chat belongs to user
      const chat = await Chat.findById(id);
      if (!chat) {
        return res.status(404).json({
          success: false,
          error: 'Chat not found'
        });
      }

      if (chat.user_id !== userId) {
        return res.status(403).json({
          success: false,
          error: 'Access denied'
        });
      }

      // Delete chat (messages will be deleted via CASCADE)
      await Chat.delete(id);

      res.json({
        success: true,
        message: 'Chat deleted successfully'
      });
    } catch (error) {
      console.error('Delete Chat Error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = ChatController;