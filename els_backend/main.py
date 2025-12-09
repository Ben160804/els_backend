from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any, List
import uuid
from datetime import datetime
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

from nlp_parser_clean import NLPParser
from schema_service import SchemaService
from query_generator import QueryGenerator
from context_manager import ContextManager
from siem_connector import SIEMConnector
from response_formatter import ResponseFormatter
from enhanced_chart_generator import EnhancedChartGenerator
from ast_query_generator import ASTQueryGenerator
from report_generator import ReportGenerator

app = FastAPI(title="SIEM NL Query Middleware", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173", 
        "https://*.vercel.app",
        "https://vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency containers
nlp_parser = NLPParser()
context_manager = ContextManager()
response_formatter = ResponseFormatter()
chart_generator = EnhancedChartGenerator()
report_generator = ReportGenerator()

# AST Query Generator (optional, requires Google API key)
USE_AST_MODE = os.getenv("USE_AST_MODE", "false").lower() == "true"
ast_generator = None
if USE_AST_MODE:
    try:
        ast_generator = ASTQueryGenerator()
        print("✅ AST Query Generator enabled (using Google Gemini)")
    except Exception as e:
        print(f"⚠️ AST mode disabled: {e}")
        USE_AST_MODE = False
else:
    print("ℹ️ Using spaCy NLP mode (set USE_AST_MODE=true to enable AST)")

# Helper functions
async def _generate_chart_data(dsl: Dict[str, Any], connector) -> List[Dict[str, Any]]:
    """Generate chart data from aggregation results"""
    try:
        # Execute the query to get aggregation results
        results = await connector.execute_query(dsl)
        
        chart_data = []
        
        # Check for time-based aggregations
        if "aggs" in dsl and "over_time" in dsl["aggs"]:
            buckets = results.get("aggregations", {}).get("over_time", {}).get("buckets", [])
            if buckets:
                chart_data.append({
                    "type": "line",
                    "title": "Events Over Time",
                    "data": [
                        {
                            "x": bucket["key_as_string"][:10] if "key_as_string" in bucket else bucket["key"],
                            "y": bucket["doc_count"]
                        }
                        for bucket in buckets
                    ]
                })
        
        # Check for terms aggregations (top items)
        for agg_name, agg_data in results.get("aggregations", {}).items():
            if "buckets" in agg_data and agg_name != "over_time":
                buckets = agg_data["buckets"][:10]  # Top 10
                if buckets:
                    chart_data.append({
                        "type": "bar",
                        "title": f"Top {agg_name.replace('_', ' ').title()}",
                        "data": [
                            {
                                "x": bucket["key"],
                                "y": bucket["doc_count"]
                            }
                            for bucket in buckets
                        ]
                    })
        
        # Add total count metric
        total_hits = results.get("hits", {}).get("total", {})
        if isinstance(total_hits, dict):
            total_count = total_hits.get("value", 0)
        else:
            total_count = total_hits
        
        if total_count > 0:
            chart_data.append({
                "type": "metric",
                "title": "Total Events",
                "value": total_count
            })
        
        return chart_data
        
    except Exception as e:
        print(f"Error generating chart data: {e}")
        return []

# Models
class ConnectRequest(BaseModel):
    wazuh_url: str
    auth_type: str = Field(..., pattern="^(basic|api_key|token)$")
    credentials: Dict[str, str]

class ConnectResponse(BaseModel):
    session_token: str
    allowed_actions: List[str]
    index_whitelist: List[str]

class ChatRequest(BaseModel):
    session_token: Optional[str] = None
    nl_query: str

class ChatResponse(BaseModel):
    dsl: Dict[str, Any]
    human_readable: str
    clarification: Optional[str] = None
    estimated_count: Optional[int] = None
    suggestions: List[str]
    chart_data: Optional[List[Dict[str, Any]]] = None

class FetchSampleRequest(BaseModel):
    session_token: str
    dsl: Dict[str, Any]
    limit: int = 100

class FetchLogsRequest(BaseModel):
    session_token: str
    dsl: Dict[str, Any]
    limit: int = 1000
    mode: str = Field("paginated", pattern="^(paginated|download)$")

class ReportRequest(BaseModel):
    session_token: str
    report_request: Dict[str, Any]

class ReportResponse(BaseModel):
    summary_text: str
    tables: List[Dict[str, Any]]
    chart_data: List[Dict[str, Any]]

class ClarifyRequest(BaseModel):
    session_token: str
    nl_query: str

class ClarifyResponse(BaseModel):
    options: List[Dict[str, Any]]

# Endpoints
@app.post("/connect", response_model=ConnectResponse)
async def connect(req: ConnectRequest):
    """Establish connection to Wazuh/Elastic SIEM"""
    try:
        print(f"\n{'='*60}")
        print(f"🔍 [VERBOSE] /connect endpoint called")
        print(f"🔍 [VERBOSE] Request URL: {req.wazuh_url}")
        print(f"🔍 [VERBOSE] Auth type: {req.auth_type}")
        print(f"🔍 [VERBOSE] Credentials keys: {list(req.credentials.keys())}")
        print(f"{'='*60}\n")
        
        # Create SIEM connector
        connector = SIEMConnector(
            url=req.wazuh_url,
            auth_type=req.auth_type,
            credentials=req.credentials
        )
        
        print(f"🔍 [VERBOSE] SIEMConnector created, testing connection...")
        
        # Test connection
        connection_result = await connector.test_connection()
        print(f"🔍 [VERBOSE] Connection test result: {connection_result}")
        
        if not connection_result:
            print(f"❌ [VERBOSE] Connection test failed, returning 401")
            raise HTTPException(status_code=401, detail="Authentication failed - cannot connect to SIEM")
        
        print(f"✅ Successfully connected to: {req.wazuh_url}")
        
        # Fetch schema and available indices
        schema_service = SchemaService(connector)
        await schema_service.load_schema()
        
        print(f"📊 Available indices: {schema_service.available_indices[:5]}")
        print(f"🎯 Using index pattern: {getattr(schema_service, 'best_index_pattern', '*')}")
        
        # Generate session token
        session_token = str(uuid.uuid4())
        
        print(f"🔑 Generated session token: {session_token}")
        
        # Store session
        context_manager.create_session(
            session_token,
            connector,
            schema_service
        )
        
        return ConnectResponse(
            session_token=session_token,
            allowed_actions=["query", "aggregate", "search", "export"],
            index_whitelist=schema_service.get_available_indices()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/chat", response_model=ChatResponse)
async def chat(req: ChatRequest):
    """Process natural language query and generate DSL"""
    try:
        # Check if we have a session token (connected mode) or not (builder mode)
        if req.session_token:
            # Connected mode - get session
            session = context_manager.get_session(req.session_token)
            if not session:
                raise HTTPException(status_code=401, detail="Invalid session token")
            
            connector = session["connector"]
            schema_service = session["schema_service"]
        else:
            # Builder mode - create a basic schema service without SIEM connection
            connector = None
            schema_service = SchemaService(None)  # No connector for builder mode
        
        # Choose parsing mode: AST or spaCy NLP
        if USE_AST_MODE and ast_generator:
            print(f"🤖 [AST MODE] Using Gemini AI for query generation")
            
            # Generate AST from natural language
            ast = await ast_generator.generate_ast(req.nl_query)
            
            # Convert AST to Elasticsearch DSL
            dsl_result = ast_generator.ast_to_elasticsearch_dsl(ast)
            
            # Check if it's an aggregation query
            if isinstance(dsl_result, dict) and "aggs" in dsl_result:
                # Aggregation query
                validated_dsl = {
                    "query": dsl_result.get("query", {"match_all": {}}),
                    "aggs": dsl_result["aggs"],
                    "size": 0  # Don't return documents for aggregations
                }
            else:
                # Regular search query
                validated_dsl = {
                    "query": dsl_result,
                    "size": 100,
                    "sort": [{"timestamp": {"order": "desc"}}]
                }
            
            # Create a parsed object for compatibility
            parsed = {
                "intent": "search",
                "filters": [],
                "time_range": None,
                "original_query": req.nl_query,
                "mode": "AST"
            }
            
            print(f"✅ [AST MODE] Generated query using Gemini")
            
        else:
            print(f"🧠 [NLP MODE] Using spaCy for query generation")
            
            # Parse NL query with spaCy
            parsed = await nlp_parser.parse(req.nl_query, schema_service)
            
            # Check ambiguity
            if parsed.get("ambiguity_score", 0) > 0.7:
                return ChatResponse(
                    dsl={},
                    human_readable="",
                    clarification=parsed.get("clarification_prompt"),
                    estimated_count=None,
                    suggestions=parsed.get("suggestions", [])
                )
            
            # Generate DSL
            query_gen = QueryGenerator(schema_service)
            dsl = query_gen.generate(parsed)
            
            # Validate DSL
            validated_dsl = query_gen.validate_dsl(dsl)
            
            # Optimize for performance
            validated_dsl = query_gen.optimize_query_performance(validated_dsl)
        
        print(f"🔍 Generated query for: '{req.nl_query}'")
        print(f"📝 Filters found: {len(parsed.get('filters', []))}")
        print(f"⚡ Using index: {getattr(schema_service, 'best_index_pattern', '*')}")
        
        # Debug: Check if geolocation query, let's see what fields actually exist
        if any(f.get('field') == 'GeoLocation.country_name' for f in parsed.get('filters', [])):
            print("🌍 Geolocation query detected - checking actual data...")
        
        # Don't fetch estimated count to avoid any data access until user requests it
        estimated_count = None
        print(f"⚠️ Skipping estimated count to avoid data fetching until user requests it")
        
        # Generate human-readable interpretation and suggestions
        query_gen = QueryGenerator(schema_service)
        
        if USE_AST_MODE and ast_generator:
            human_readable = f"🤖 AI-Generated Query: {req.nl_query}\n\nQuery will search Wazuh alerts matching your criteria."
            suggestions = ["Try: 'Show high severity alerts'", "Try: 'Show failed logins'", "Try: 'Show alerts from last hour'"]
        else:
            human_readable = query_gen.explain_dsl(validated_dsl, parsed)
            suggestions = query_gen.generate_suggestions(parsed, schema_service)
        
        # Store in context (only in connected mode)
        if req.session_token:
            context_manager.update_context(req.session_token, {
                "last_query": req.nl_query,
                "last_dsl": validated_dsl,
                "last_parsed": parsed
            })
        
        # Don't generate chart data automatically - only generate DSL query
        chart_data = None
        print(f"🔍 Query generated successfully, estimated_count={estimated_count}")
        print(f"⚠️ Chart generation will be done only after user fetches logs")
        
        return ChatResponse(
            dsl=validated_dsl,
            human_readable=human_readable,
            clarification=None,
            estimated_count=estimated_count,
            suggestions=suggestions,
            chart_data=chart_data
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/fetch-sample")
async def fetch_sample(req: FetchSampleRequest):
    """Fetch sample rows from query"""
    try:
        session = context_manager.get_session(req.session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        connector = session["connector"]
        schema_service = session["schema_service"]
        
        # Validate DSL
        query_gen = QueryGenerator(schema_service)
        validated_dsl = query_gen.validate_dsl(req.dsl)
        
        # Limit sample size
        validated_dsl["size"] = min(req.limit, 100)
        
        # Execute query with detected best index pattern (universal)
        index_pattern = getattr(schema_service, 'best_index_pattern', '*')
        results = await connector.execute_query(validated_dsl, index_pattern)
        
        # Format as table
        table = response_formatter.format_table(results)
        
        # Generate chart data from sample data
        chart_data = None
        if table and len(table) > 0:
            try:
                print(f"📊 Generating charts from {len(table)} sample logs...")
                # Create a simple parsed query for chart generation
                parsed_for_charts = {"filters": [], "aggregations": []}
                chart_data = await chart_generator.generate_enhanced_charts(validated_dsl, connector, parsed_for_charts)
                print(f"📊 Generated {len(chart_data) if chart_data else 0} charts from sample")
            except Exception as e:
                print(f"❌ Chart generation from sample failed: {e}")
        
        return {
            "data": table, 
            "total": results.get("hits", {}).get("total", {}).get("value", 0),
            "chart_data": chart_data
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/fetch-logs")
async def fetch_logs(req: FetchLogsRequest):
    """Fetch logs with pagination or download"""
    try:
        session = context_manager.get_session(req.session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        connector = session["connector"]
        schema_service = session["schema_service"]
        
        # Validate DSL
        query_gen = QueryGenerator(schema_service)
        validated_dsl = query_gen.validate_dsl(req.dsl)
        
        # Limit log fetch
        validated_dsl["size"] = min(req.limit, 10000)
        
        # Execute query with detected best index pattern (universal)
        index_pattern = getattr(schema_service, 'best_index_pattern', '*')
        results = await connector.execute_query(validated_dsl, index_pattern)
        
        if req.mode == "download":
            # Format as CSV
            csv_data = response_formatter.format_csv(results)
            return {"format": "csv", "data": csv_data}
        else:
            # Format as JSON table
            table = response_formatter.format_table(results)
            
            # Generate chart data now that we have actual log data
            chart_data = None
            if table and len(table) > 0:
                try:
                    print(f"📊 Generating charts from {len(table)} fetched logs...")
                    # Create a simple parsed query for chart generation
                    parsed_for_charts = {"filters": [], "aggregations": []}
                    chart_data = await chart_generator.generate_enhanced_charts(validated_dsl, connector, parsed_for_charts)
                    print(f"📊 Generated {len(chart_data) if chart_data else 0} charts from logs")
                except Exception as e:
                    print(f"❌ Chart generation from logs failed: {e}")
            
            # Auto-generate report for significant queries (optional)
            report = None
            if len(table) > 10:  # Only generate report if we have meaningful data
                try:
                    print(f"📊 Auto-generating report from {len(table)} logs...")
                    report = report_generator.generate_report(table, "Auto-generated from query")
                    print(f"📊 Report generated with {len(report.get('key_findings', []))} key findings")
                except Exception as e:
                    print(f"⚠️ Report generation failed: {e}")
            
            return {
                "data": table,
                "total": results.get("hits", {}).get("total", {}).get("value", 0),
                "page_size": validated_dsl["size"],
                "chart_data": chart_data,
                "report": report  # Include auto-generated report
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/report", response_model=ReportResponse)
async def report(req: ReportRequest):
    """Generate comprehensive report"""
    try:
        session = context_manager.get_session(req.session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        connector = session["connector"]
        schema_service = session["schema_service"]
        
        # Parse report request
        report_type = req.report_request.get("type", "summary")
        time_range = req.report_request.get("time_range", "24h")
        
        # Generate queries for report
        query_gen = QueryGenerator(schema_service)
        queries = query_gen.generate_report_queries(report_type, time_range)
        
        # Execute queries with detected best index pattern (universal)
        index_pattern = getattr(schema_service, 'best_index_pattern', '*')
        results = []
        for q in queries:
            result = await connector.execute_query(q, index_pattern)
            results.append(result)
        
        # Format report
        summary_text = response_formatter.generate_summary(results, report_type)
        tables = response_formatter.format_multiple_tables(results)
        chart_data = response_formatter.generate_chart_data(results)
        
        return ReportResponse(
            summary_text=summary_text,
            tables=tables,
            chart_data=chart_data
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/clarify", response_model=ClarifyResponse)
async def clarify(req: ClarifyRequest):
    """Get disambiguation options for ambiguous query"""
    try:
        session = context_manager.get_session(req.session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        schema_service = session["schema_service"]
        
        # Parse and get options
        options = await nlp_parser.get_clarification_options(req.nl_query, schema_service)
        
        return ClarifyResponse(options=options)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

if __name__ == "__main__":
    import uvicorn
    import os
    
    # Railway sets PORT environment variable
    port = int(os.environ.get("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)

@app.get("/examples")
async def get_query_examples():
    """Get example queries for testing"""
    try:
        schema_service = SchemaService(None)  # Basic schema for examples
        query_gen = QueryGenerator(schema_service)
        examples = query_gen.generate_industry_query_examples()
        
        return {"examples": examples}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/validate-dsl")
async def validate_dsl(dsl: Dict[str, Any]):
    """Validate a DSL query"""
    try:
        schema_service = SchemaService(None)
        query_gen = QueryGenerator(schema_service)
        
        validated = query_gen.validate_dsl(dsl)
        optimized = query_gen.optimize_query_performance(validated)
        
        return {
            "valid": True,
            "original": dsl,
            "validated": validated,
            "optimized": optimized
        }
    except Exception as e:
        return {
            "valid": False,
            "error": str(e),
            "original": dsl
        }
@app.get("/debug-indices")
async def debug_indices():
    """Debug endpoint to check available indices and data counts"""
    try:
        # This is a debug endpoint - in production you'd need proper session management
        # For now, let's create a temporary connector for testing
        return {
            "message": "Use this endpoint after connecting to debug index patterns",
            "instructions": "Connect first, then call this endpoint"
        }
    except Exception as e:
        return {"error": str(e)}

@app.post("/test-ast")
async def test_ast(request: dict):
    """Test AST generation from natural language"""
    try:
        if not USE_AST_MODE or not ast_generator:
            return {
                "error": "AST mode not enabled",
                "message": "Set USE_AST_MODE=true and GOOGLE_API_KEY in .env file"
            }
        
        nl_query = request.get("query", "")
        if not nl_query:
            raise HTTPException(status_code=400, detail="Query required")
        
        # Generate AST
        ast = await ast_generator.generate_ast(nl_query)
        
        # Convert AST to Elasticsearch DSL
        es_dsl = ast_generator.ast_to_elasticsearch_dsl(ast)
        
        # Build complete query
        complete_query = {
            "query": es_dsl,
            "size": 100,
            "sort": [{"timestamp": {"order": "desc"}}]
        }
        
        return {
            "query": nl_query,
            "ast": ast,
            "elasticsearch_dsl": complete_query,
            "mode": "AST (Google Gemini)"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/sample-data")
async def get_sample_data(request: dict):
    """Get sample data to see available fields"""
    try:
        session_token = request.get("session_token")
        if not session_token:
            raise HTTPException(status_code=400, detail="session_token required")
        
        session = context_manager.get_session(session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        connector = session["connector"]
        schema_service = session["schema_service"]
        
        # Get a few sample documents
        sample_query = {
            "query": {"match_all": {}},
            "size": 3,
            "sort": [{"timestamp": {"order": "desc"}}]
        }
        
        index_pattern = getattr(schema_service, 'best_index_pattern', '*')
        results = await connector.execute_query(sample_query, index_pattern)
        
        # Extract field names from samples
        hits = results.get("hits", {}).get("hits", [])
        all_fields = set()
        
        for hit in hits:
            source = hit.get("_source", {})
            all_fields.update(get_all_field_paths(source))
        
        return {
            "sample_documents": hits,
            "available_fields": sorted(list(all_fields)),
            "total_documents": results.get("hits", {}).get("total", {}).get("value", 0)
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def get_all_field_paths(obj, prefix=''):
    """Recursively get all field paths from nested object"""
    fields = set()
    if isinstance(obj, dict):
        for key, value in obj.items():
            field_path = f"{prefix}.{key}" if prefix else key
            fields.add(field_path)
            if isinstance(value, dict):
                fields.update(get_all_field_paths(value, field_path))
            elif isinstance(value, list) and value and isinstance(value[0], dict):
                fields.update(get_all_field_paths(value[0], field_path))
    return fields

@app.post("/test-patterns")
async def test_patterns(request: dict):
    """Test different index patterns to find where the data is"""
    try:
        session_token = request.get("session_token")
        session = context_manager.get_session(session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        connector = session["connector"]
        
        # Test different patterns
        pattern_results = await connector.test_index_patterns()
        
        # Get actual indices
        indices = await connector.get_indices()
        
        return {
            "available_indices": indices,
            "pattern_test_results": pattern_results,
            "recommendation": max(pattern_results.items(), key=lambda x: x[1]) if pattern_results else None
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
@app.get(
"/sessions")
async def get_active_sessions():
    """Get list of active session tokens (for debugging)"""
    try:
        sessions = context_manager.sessions
        active_sessions = []
        
        for token, session_data in sessions.items():
            active_sessions.append({
                "session_token": token,
                "created": session_data.get("created", "unknown"),
                "last_activity": session_data.get("last_activity", "unknown")
            })
        
        return {
            "active_sessions": active_sessions,
            "total_count": len(active_sessions)
        }
    except Exception as e:
        return {"error": str(e)}


@app.post("/generate-report")
async def generate_report(request: dict):
    """Generate consolidated security report from current query results"""
    try:
        session_token = request.get("session_token")
        dsl = request.get("dsl")
        query_context = request.get("query_context", "")
        
        if not session_token:
            raise HTTPException(status_code=400, detail="session_token required")
        
        if not dsl:
            raise HTTPException(status_code=400, detail="dsl query required")
        
        session = context_manager.get_session(session_token)
        if not session:
            raise HTTPException(status_code=401, detail="Invalid session token")
        
        connector = session["connector"]
        schema_service = session["schema_service"]
        
        # Fetch logs for report (up to 1000)
        report_dsl = dsl.copy()
        report_dsl["size"] = min(report_dsl.get("size", 1000), 1000)
        
        index_pattern = getattr(schema_service, 'best_index_pattern', '*')
        results = await connector.execute_query(report_dsl, index_pattern)
        
        # Format logs
        logs = response_formatter.format_table(results)
        
        # Generate report
        report = report_generator.generate_report(logs, query_context)
        
        print(f"📊 Generated report: {len(logs)} events analyzed")
        print(f"📊 Key findings: {len(report.get('key_findings', []))}")
        
        return report
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
