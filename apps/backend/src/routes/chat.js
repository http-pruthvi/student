const express = require('express');
const ChatController = require('../controllers/chatController');
const { authenticate } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const router = express.Router();
const chatController = new ChatController();

// Rate limiting for chat endpoints
const chatRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Limit each IP to 30 requests per windowMs
  message: {
    success: false,
    error: 'Too many chat requests, please try again later'
  }
});

// Apply rate limiting to all chat routes
router.use(chatRateLimit);

/**
 * @route POST /api/chat
 * @desc Create a new chat
 * @access Private
 */
router.post('/', authenticate, chatController.createChat.bind(chatController));

/**
 * @route GET /api/chat
 * @desc Get all chats for the current user
 * @access Private
 */
router.get('/', authenticate, chatController.getUserChats.bind(chatController));

/**
 * @route GET /api/chat/:id
 * @desc Get a specific chat by ID with its messages
 * @access Private
 */
router.get('/:id', authenticate, chatController.getChatById.bind(chatController));

/**
 * @route POST /api/chat/message
 * @desc Send a message in a chat and get AI response
 * @access Private
 */
router.post('/message', authenticate, chatController.sendMessage.bind(chatController));

/**
 * @route PUT /api/chat/:id
 * @desc Update chat details (title)
 * @access Private
 */
router.put('/:id', authenticate, chatController.updateChat.bind(chatController));

/**
 * @route DELETE /api/chat/:id
 * @desc Delete a chat
 * @access Private
 */
router.delete('/:id', authenticate, chatController.deleteChat.bind(chatController));

module.exports = router;