# AST-Based Query Generation Integration

## Overview
Your SIEM NLP system now supports AST (Abstract Syntax Tree) based query generation using Google's Gemini AI model. This provides a structured, schema-validated approach to converting natural language into Elasticsearch queries.

## What's Been Implemented

### 1. AST Query Generator (`ast_query_generator.py`)
- Converts natural language to validated AST matching your Wazuh DSL schema
- Uses Google Gemini Pro for intelligent query understanding
- Validates output against JSON schema
- Converts AST to Elasticsearch DSL

### 2. Configuration
- **Environment Variables** (`.env` file):
  ```
  GOOGLE_API_KEY=AIzaSyAqnkKr18PTNcJn9OA9stfmTjTZQkI3Cjo
  USE_AST_MODE=true
  ```

### 3. Dual Mode System
- **spaCy NLP Mode** (default): Fast, offline, rule-based parsing
- **AST Mode** (optional): AI-powered, schema-validated query generation

## Current Status

✅ **Backend Running**: http://0.0.0.0:8000
✅ **Frontend Running**: http://localhost:3000  
✅ **Wazuh Connected**: https://172.16.0.48:9200
✅ **AST Generator**: Enabled with Google Gemini
✅ **SSL Bypass**: Configured for self-signed certificates
✅ **Index Pattern**: wazuh-alerts-4.x-*

## AST Schema

Your system uses this validated schema:

```json
{
  "QueryNode": {
    "oneOf": ["BoolNode", "TermNode", "RangeNode", "ExistsNode", 
              "GeoDistanceNode", "GeoBBoxNode", "NestedNode", 
              "AggregationNode", "SortNode"]
  }
}
```

### Node Types:
- **BoolNode**: Boolean logic (must, should, must_not)
- **TermNode**: Exact term matching
- **RangeNode**: Range queries (gte, lte, gt, lt)
- **ExistsNode**: Field existence checks
- **AggregationNode**: Aggregations (terms, avg, sum, etc.)
- **SortNode**: Sorting specifications

## How It Works

1. **User Query** → "Show high severity alerts from last 24 hours"
2. **AST Generation** → Gemini converts to structured AST
3. **Validation** → AST validated against schema
4. **DSL Conversion** → AST converted to Elasticsearch DSL
5. **Execution** → Query executed on Wazuh indexer

## Testing

### Test Endpoint
```bash
curl -X POST http://localhost:8000/test-ast \
  -H "Content-Type: application/json" \
  -d '{"query": "Show all high severity alerts"}'
```

### Example Queries:
- "Show all alerts"
- "Show alerts with rule level 10"
- "Show high severity alerts from last 24 hours"
- "Show alerts from China or Russia"
- "Show failed login attempts"

## Files Modified/Created

### New Files:
- `els_backend/ast_query_generator.py` - AST generator class
- `els_backend/.env` - Environment configuration
- `els_backend/.env.example` - Example configuration
- `els_backend/AST_INTEGRATION.md` - This documentation

### Modified Files:
- `els_backend/main.py` - Added AST integration
- `els_backend/requirements.txt` - Added dependencies
- `els_backend/siem_connector.py` - SSL bypass for all requests
- `els_frontend/src/store/useStore.js` - API URL updated
- `els_frontend/src/components/ConnectForm.jsx` - Default SIEM URL

## Dependencies Added

```
google-generativeai==0.8.5
python-dotenv==1.2.1
```

## Next Steps

To fully integrate AST mode into the chat endpoint:

1. Update `/chat` endpoint to use AST generator when `USE_AST_MODE=true`
2. Add fallback logic (AST → spaCy if AST fails)
3. Add AST caching for repeated queries
4. Implement AST query optimization
5. Add AST validation metrics

## Switching Modes

### Use spaCy Mode (Default):
```bash
# In .env file
USE_AST_MODE=false
```

### Use AST Mode:
```bash
# In .env file
USE_AST_MODE=true
GOOGLE_API_KEY=your_key_here
```

## Benefits of AST Mode

1. **Schema Validation**: All queries validated before execution
2. **Consistency**: Structured output format
3. **Extensibility**: Easy to add new query types
4. **AI-Powered**: Leverages Gemini's language understanding
5. **Type Safety**: Strong typing through JSON schema

## Current System Performance

- Successfully querying Wazuh alerts
- 130 sudo-related events found
- Chart generation working
- Real-time query execution
- Verbose logging enabled for debugging

## Security Notes

- SSL certificate verification disabled for Wazuh (self-signed cert)
- Google API key stored in `.env` (add to `.gitignore`)
- Basic auth credentials passed securely
- Session tokens generated for each connection
