# SIEM NLP Backend API

FastAPI-based backend server that provides natural language processing capabilities for SIEM query generation. The server converts plain English queries into Elasticsearch DSL queries and manages connections to various SIEM platforms.

## Technical Architecture

### Core Components

**Natural Language Processing Engine**
The NLP engine uses spaCy for advanced linguistic analysis, converting natural language queries into structured data that can be mapped to SIEM fields and operations. The engine performs tokenization, part-of-speech tagging, named entity recognition, and dependency parsing to understand query intent.

**Query Generation System**
The query generator takes parsed natural language and converts it into optimized Elasticsearch DSL queries. It handles field mapping, operator selection, time range processing, and query optimization for performance.

**SIEM Connection Manager**
Manages secure connections to various SIEM platforms including Elasticsearch, Wazuh, and OpenSearch. Handles authentication, connection pooling, retry logic, and error recovery.

**Chart Generation Engine**
Automatically analyzes log data and generates appropriate visualizations based on data characteristics. Creates timeline charts, distribution charts, and metric displays from query results.

### API Architecture

The backend exposes a RESTful API with the following core endpoints:

**Connection Management**
- `POST /connect` - Establishes authenticated connection to SIEM
- `GET /health` - System health and status monitoring

**Query Processing**
- `POST /chat` - Processes natural language queries and generates DSL
- `POST /fetch-logs` - Executes queries and retrieves log data
- `POST /fetch-sample` - Retrieves sample data for query validation

**Data Export**
- `POST /report` - Generates comprehensive security reports
- Export endpoints support CSV and JSON formats

## Railway Deployment

### Deployment Process

Railway automatically detects Python applications and handles the deployment process:

1. **Dependency Installation**: Installs packages from requirements.txt
2. **spaCy Model Download**: Downloads English language model automatically
3. **Port Configuration**: Uses Railway's PORT environment variable
4. **Health Monitoring**: Monitors application health and performance

### Environment Configuration

```bash
# Automatically set by Railway
PORT=8000                    # Application port
PYTHONPATH=/app             # Python module path

# Optional custom configuration
SIEM_TIMEOUT=30             # SIEM connection timeout in seconds
MAX_QUERY_SIZE=10000        # Maximum query result size
LOG_LEVEL=INFO              # Application logging level
CORS_ORIGINS=https://your-frontend.vercel.app
```

### Scaling Configuration

Railway provides automatic scaling based on:
- CPU utilization thresholds
- Memory usage patterns
- Request volume and response times
- Custom scaling rules and triggers

## Local Development

### Development Environment Setup

```bash
# Clone repository
git clone <backend-repository-url>
cd siem-nlp-backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Download required spaCy model
python -m spacy download en_core_web_sm

# Start development server with hot reload
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Development Tools

```bash
# API documentation (auto-generated)
http://localhost:8000/docs

# Interactive API testing
http://localhost:8000/redoc

# Health check endpoint
curl http://localhost:8000/health
```

## Natural Language Processing Capabilities

### Security Term Recognition

The NLP engine recognizes and processes security-specific terminology:

**Authentication and Access Control**
- Terms: sudo, pam, ssh, authentication, login, failed, password
- Mapping: Searches rule.description field for authentication events
- Context: Understands failed login attempts, privilege escalation

**Web Application Security**
- Terms: sql, injection, xss, csrf, sqli
- Mapping: Identifies web attack patterns in security logs
- Context: SQL injection detection, cross-site scripting attempts

**Malware and Threat Detection**
- Terms: malware, virus, trojan, ransomware, rootkit
- Mapping: Correlates with threat intelligence and detection rules
- Context: Malware family identification and threat classification

**Network Security Events**
- Terms: ddos, dos, scan, brute, bruteforce
- Mapping: Network-based attack detection and analysis
- Context: Traffic analysis, attack pattern recognition

### Severity Level Processing

The system maps natural language severity terms to numerical rule levels:

```python
# Severity mappings
"critical" -> rule.level >= 12    # Critical security events
"high"     -> rule.level 8-11     # High priority alerts
"medium"   -> rule.level 5-7      # Medium priority events
"low"      -> rule.level 1-4      # Low priority notifications
"info"     -> rule.level < 3      # Informational events
```

### Time Expression Processing

Advanced temporal query processing supports:
- Relative expressions: "last 24 hours", "past week", "yesterday"
- Absolute dates: "January 15, 2024", "2024-01-15"
- Time ranges: "between 9am and 5pm", "during business hours"
- Duration queries: "events lasting more than 1 hour"

## SIEM Integration Details

### Connection Management

**Authentication Methods**
- Basic Authentication: Username and password credentials
- API Key Authentication: Single API key for service authentication
- Bearer Token: JWT or similar token-based authentication

**Connection Pooling**
- Maintains persistent connections to SIEM systems
- Automatic connection recovery and retry logic
- Connection health monitoring and validation
- Timeout handling for unresponsive systems

### Query Execution

**DSL Generation Process**
1. Parse natural language using spaCy NLP engine
2. Extract entities, relationships, and temporal expressions
3. Map linguistic elements to SIEM schema fields
4. Generate optimized Elasticsearch DSL query
5. Validate query syntax and performance characteristics

**Query Optimization**
- Index pattern detection and optimization
- Query size limiting for performance
- Aggregation optimization for large datasets
- Field existence validation before query execution

### Data Processing

**Result Formatting**
- Converts Elasticsearch responses to structured JSON
- Handles nested field extraction and flattening
- Processes aggregation results for visualization
- Manages pagination for large result sets

**Chart Data Generation**
- Analyzes log data structure automatically
- Generates appropriate chart types based on data characteristics
- Creates time-series data for temporal analysis
- Processes categorical data for distribution charts

## Performance Optimization

### Memory Management
- Efficient spaCy model loading and caching
- Connection pool management to prevent memory leaks
- Query result streaming for large datasets
- Garbage collection optimization for long-running processes

### Response Time Optimization
- Async request processing with FastAPI
- Concurrent SIEM query execution
- Response caching for repeated queries
- Connection reuse for multiple operations

### Scalability Considerations
- Stateless application design for horizontal scaling
- Database connection pooling for concurrent users
- Memory-efficient NLP processing
- Load balancing support for high availability

## Security Implementation

### Data Protection
- Secure credential handling with encryption in transit
- Session token generation and validation
- Input sanitization and validation
- SQL injection prevention in generated queries

### Network Security
- HTTPS enforcement for all API communications
- CORS configuration for cross-origin request security
- Rate limiting for API endpoint protection
- Request size limiting for DoS prevention

### Authentication Security
- Secure session token generation using UUID4
- Token expiration and cleanup mechanisms
- Multi-factor authentication support preparation
- Audit logging for security events

## Monitoring and Observability

### Application Metrics
- Request processing time and throughput
- SIEM connection health and response times
- NLP processing performance metrics
- Memory and CPU utilization tracking

### Error Handling and Logging
- Structured logging with configurable levels
- Error categorization and reporting
- Performance bottleneck identification
- Security event audit trails

### Health Monitoring
- Endpoint health checks for system monitoring
- SIEM connectivity validation
- NLP engine status verification
- Resource utilization monitoring

## Deployment Configuration

### Railway-Specific Configuration
- Automatic Python environment detection
- Dependency installation from requirements.txt
- Environment variable injection from Railway dashboard
- Automatic HTTPS certificate provisioning

### Production Considerations
- Environment-specific configuration management
- Database connection string security
- Logging configuration for production environments
- Performance monitoring and alerting setup

## API Documentation

### Interactive Documentation
- Swagger UI available at `/docs` endpoint
- ReDoc documentation at `/redoc` endpoint
- OpenAPI specification for API integration
- Request/response schema validation

### Authentication Flow
1. Client sends connection request with SIEM credentials
2. Server validates credentials and establishes SIEM connection
3. Server generates session token and returns to client
4. Client includes session token in subsequent requests
5. Server validates token and processes requests

### Error Handling
- Standardized error response format
- HTTP status code compliance
- Detailed error messages for debugging
- Security-conscious error information disclosure

## Support and Maintenance

### Troubleshooting Guide
- Common deployment issues and solutions
- SIEM connection troubleshooting procedures
- Performance optimization recommendations
- Security configuration best practices

### Update Procedures
- Dependency update and security patch management
- spaCy model updates and language improvements
- API versioning and backward compatibility
- Database schema migration procedures# els_backend
# els_backend
# els_backend
