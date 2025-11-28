# Career Education Advisor & Learning Hub

AI-powered career guidance and educational resources platform aligned with NEP 2020 guidelines.

## Project Structure

This is a monorepo containing:

- `apps/frontend` - Next.js React application
- `apps/backend` - Express.js API server
- `packages/shared` - Shared types and utilities

## Prerequisites

- Node.js 18+ and npm 9+
- Docker and Docker Compose
- Git

## Quick Start

1. **Clone and setup**
   ```bash
   git clone <repository-url>
   cd career-education-advisor
   npm install
   ```

2. **Environment setup**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start development environment**
   ```bash
   # Start databases
   npm run docker:up
   
   # Start applications
   npm run dev
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - Health check: http://localhost:3001/health

## Development

### Database Setup

The project uses three databases:
- **PostgreSQL** - User data, profiles, progress
- **MongoDB** - Content, analytics, community posts
- **Redis** - Caching and sessions

Start databases with Docker:
```bash
npm run docker:up
```

### Running Services

```bash
# All services
npm run dev

# Individual services
npm run dev:frontend
npm run dev:backend
```

### Building

```bash
# Build all packages
npm run build

# Build specific workspace
npm run build --workspace=@cea/frontend
npm run build --workspace=@cea/backend
npm run build --workspace=@cea/shared
```

### Testing

```bash
# Run all tests
npm run test

# Run tests for specific workspace
npm run test --workspace=@cea/backend
```

## Docker Deployment

```bash
# Build and start all services
npm run docker:build
npm run docker:up

# Stop services
npm run docker:down
```

## Environment Variables

Key environment variables (see `.env.example` for complete list):

- `POSTGRES_URL` - PostgreSQL connection string
- `MONGODB_URL` - MongoDB connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - JWT signing secret
- `OPENAI_API_KEY` - OpenAI API key for AI features
- `NEXT_PUBLIC_API_URL` - Backend API URL for frontend

## Architecture

### Frontend (Next.js)
- React 18 with App Router
- TailwindCSS for styling
- JavaScript (ES6+)
- Shared utilities from `@cea/shared`

### Backend (Express.js)
- RESTful API with Express
- JWT authentication
- PostgreSQL for relational data
- MongoDB for document storage
- Redis for caching

### Shared Package
- Common JavaScript utilities
- Validation schemas with Joi
- Constants and enums
- Helper functions

## Database Schema

### PostgreSQL Tables
- `users` - User accounts and basic info
- `user_profiles` - Extended profile data
- `user_skills` - Skill assessments
- `user_goals` - Learning goals
- `recommendations` - AI recommendations
- `user_progress` - Course progress tracking

### MongoDB Collections
- `courses` - Learning courses and modules
- `learning_resources` - Educational content
- `analytics_events` - User interaction tracking
- `community_posts` - Forum discussions
- `system_logs` - Application logs

## API Endpoints

### Authentication
- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `POST /auth/refresh` - Token refresh
- `GET /auth/profile` - Get user profile

### Health Check
- `GET /health` - Service health status

## Contributing

1. Create a feature branch
2. Make changes in appropriate workspace
3. Add tests for new functionality
4. Run linting and tests
5. Submit pull request

## License

This project is licensed under the MIT License.