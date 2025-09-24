# Enterprise REST API Boilerplate

A production-ready RESTful API boilerplate built with Node.js, Express, and MongoDB, featuring comprehensive authentication, advanced security, enterprise-grade architecture, and full-stack developer experience.

## 🚀 Features

### 🔐 Advanced Authentication & Security
- **JWT Authentication**: Access tokens with refresh token rotation
- **Multi-Factor Authentication**: TOTP-based 2FA support
- **Role-Based Access Control**: Granular permissions system
- **Account Lockout**: Progressive lockout for brute force protection
- **Password Policies**: Strength validation and history tracking
- **Session Management**: Secure session handling with timeouts
- **CSRF Protection**: Cross-site request forgery prevention
- **Rate Limiting**: Configurable rate limits with Redis backing
- **API Key Authentication**: For external service integration

### 👥 Comprehensive User Management
- **User Registration**: Email verification workflow
- **Password Reset**: Secure token-based password recovery
- **Profile Management**: Complete user profile with preferences
- **Email Verification**: Automated verification system
- **Account Status**: Active, inactive, suspended states
- **Audit Logging**: Complete user action tracking
- **Bulk Operations**: Admin bulk user management
- **Data Export**: GDPR-compliant data export functionality

### 🏗️ Enterprise Architecture
- **Layered Architecture**: Controllers, services, repositories pattern
- **Dependency Injection**: Clean architecture with IoC container
- **Middleware Pipeline**: Extensible request processing pipeline
- **Error Handling**: Centralized error handling with custom error types
- **Input Validation**: Comprehensive validation with detailed error messages
- **Data Serialization**: Consistent API response formatting
- **Background Jobs**: Queue-based job processing with Redis
- **Caching Strategy**: Multi-level caching (memory, Redis, CDN)

### 📊 Monitoring & Observability
- **Structured Logging**: JSON logging with correlation IDs
- **Health Checks**: Comprehensive system health monitoring
- **Metrics Collection**: Performance metrics with Prometheus
- **Distributed Tracing**: Request tracing across services
- **Error Tracking**: Automated error reporting and alerting
- **Performance Monitoring**: Response times, throughput, error rates
- **Database Monitoring**: Query performance and connection pooling

### 🧪 Testing & Quality Assurance
- **Unit Tests**: Comprehensive unit test coverage
- **Integration Tests**: API endpoint testing with test database
- **E2E Tests**: Full user journey testing
- **Load Testing**: Performance testing with Artillery
- **Security Testing**: Automated security vulnerability scanning
- **Code Quality**: ESLint, Prettier, and automated code review
- **Test Data Management**: Factory pattern for test data generation

### 📚 Documentation & Developer Experience
- **OpenAPI/Swagger**: Interactive API documentation
- **API Versioning**: Backward-compatible API versioning
- **Request/Response Examples**: Comprehensive examples for all endpoints
- **Error Documentation**: Detailed error response documentation
- **Postman Collection**: Pre-built API testing collection
- **Development Scripts**: Automated setup and development workflows
- **Environment Management**: Multi-environment configuration

### 🐳 DevOps & Deployment
- **Docker Support**: Multi-stage Docker builds for development and production
- **Kubernetes Manifests**: Complete K8s deployment configuration
- **CI/CD Pipelines**: GitHub Actions with automated testing and deployment
- **Environment Configuration**: 12-factor app configuration management
- **Database Migrations**: Automated schema migrations with rollback
- **Backup & Recovery**: Automated database backups and recovery procedures
- **Log Aggregation**: Centralized logging with ELK stack integration

### 🔧 Developer Tools
- **Hot Reload**: Development server with automatic restart
- **API Testing**: Integrated API testing with Newman
- **Database Seeding**: Automated test data generation
- **Code Generation**: Automated CRUD endpoint generation
- **Debugging Tools**: Enhanced debugging with source maps
- **Performance Profiling**: Built-in performance monitoring tools

## Technologies Used

- **Runtime**: Node.js 16+
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Validation**: Joi
- **Testing**: Jest & Supertest
- **Documentation**: Swagger/OpenAPI
- **Container**: Docker

## Quick Start

### Prerequisites
- Node.js 16+
- MongoDB
- Docker (optional)

### Installation

```bash
git clone https://github.com/hamisionesmus/project3.git
cd project3
npm install
```

### Environment Setup
Create a `.env` file:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/api_boilerplate
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d
```

### Running the Application

```bash
# Development
npm run dev

# Production
npm start

# With Docker
docker-compose up
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token

### Users
- `GET /api/users` - Get all users (Admin only)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Posts (Example Resource)
- `GET /api/posts` - Get all posts
- `POST /api/posts` - Create new post
- `GET /api/posts/:id` - Get post by ID
- `PUT /api/posts/:id` - Update post
- `DELETE /api/posts/:id` - Delete post

## Project Structure

```
project3/
├── src/
│   ├── controllers/     # Route controllers
│   ├── models/         # Mongoose models
│   ├── routes/         # API routes
│   ├── middleware/     # Custom middleware
│   ├── utils/          # Utility functions
│   ├── config/         # Configuration files
│   └── app.js          # Express app setup
├── tests/              # Test files
├── docs/               # Documentation
├── docker/             # Docker files
├── package.json
├── server.js           # Server entry point
└── README.md
```

## Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## API Documentation

Access the Swagger documentation at `http://localhost:3000/api-docs`

## Deployment

### Docker Deployment
```bash
docker build -t api-boilerplate .
docker run -p 3000:3000 api-boilerplate
```

### Environment Variables for Production
```env
NODE_ENV=production
PORT=3000
MONGODB_URI=mongodb://production-db:27017/api_boilerplate
JWT_SECRET=your_production_secret
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Support

For questions or support, please open an issue on GitHub or contact the maintainers.