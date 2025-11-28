const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const { connectMongoDB, connectRedis } = require('./config/database');
const User = require('./models/User');
const UserProfile = require('./models/UserProfile');
const Skill = require('./models/Skill');
const Goal = require('./models/Goal');
const CareerRecommendation = require('./models/CareerRecommendation');
const Scholarship = require('./models/Scholarship');
const Resource = require('./models/Resource');
const Chat = require('./models/Chat');
const Message = require('./models/Message');
const Opportunity = require('./models/Opportunity');
const Document = require('./models/Document');
const DeveloperTool = require('./models/DeveloperTool');
const MentalWellness = require('./models/MentalWellness');
const routes = require('./routes');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? process.env.FRONTEND_URL 
    : ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// API routes
app.use('/api', routes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize database connections and start server
const startServer = async () => {
  try {
    // Connect to databases
    await connectMongoDB();
    await connectRedis();
    
    // Initialize database tables (skip in mock mode)
    try {
      await User.createTable();
      await UserProfile.createTable();
      await Skill.createTable();
      await Goal.createTable();
      await CareerRecommendation.createTable();
      await Scholarship.createTable();
      await Resource.createTable();
      await Chat.createTable();
      await Message.createTable();
      await Opportunity.createTable();
      await Document.createTable();
      await DeveloperTool.createTable();
      await MentalWellness.createTable();
    } catch (error) {
      console.log('⚠️  Database table creation skipped (using mock database)');
    }
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Backend server running on port ${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV}`);
      console.log(`🔗 API URL: http://localhost:${PORT}/api`);
      console.log(`🏥 Health check: http://localhost:${PORT}/health`);
      console.log(`🎯 Ready for frontend connection!`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

startServer();