"""
AST-based Query Generator using structured schema
Converts natural language to validated AST that matches Wazuh DSL schema
"""
import json
import os
from typing import Dict, Any, List, Optional
import google.generativeai as genai

class ASTQueryGenerator:
    """Generate validated AST from natural language using Gemini"""
    
    def __init__(self, api_key: str = None):
        """Initialize with Google API key"""
        self.api_key = api_key or os.getenv("GOOGLE_API_KEY")
        if not self.api_key:
            raise ValueError("Google API key required. Set GOOGLE_API_KEY env var or pass api_key parameter")
        
        genai.configure(api_key=self.api_key)
        # Use the latest available Gemini model
        self.model = genai.GenerativeModel('models/gemini-2.5-flash')
        print("✅ Using gemini-2.5-flash model")
        
        # AST Schema definition
        self.schema = {
            "definitions": {
                "QueryNode": {
                    "oneOf": [
                        {"$ref": "#/definitions/BoolNode"},
                        {"$ref": "#/definitions/TermNode"},
                        {"$ref": "#/definitions/RangeNode"},
                        {"$ref": "#/definitions/ExistsNode"},
                        {"$ref": "#/definitions/GeoDistanceNode"},
                        {"$ref": "#/definitions/GeoBBoxNode"},
                        {"$ref": "#/definitions/NestedNode"},
                        {"$ref": "#/definitions/AggregationNode"},
                        {"$ref": "#/definitions/SortNode"}
                    ]
                },
                "BoolNode": {
                    "type": "object",
                    "required": ["type", "must", "should", "must_not"],
                    "properties": {
                        "type": {"const": "bool"},
                        "must": {"type": "array", "items": {"$ref": "#/definitions/QueryNode"}},
                        "should": {"type": "array", "items": {"$ref": "#/definitions/QueryNode"}},
                        "must_not": {"type": "array", "items": {"$ref": "#/definitions/QueryNode"}}
                    }
                },
                "TermNode": {
                    "type": "object",
                    "required": ["type", "field", "value"],
                    "properties": {
                        "type": {"const": "term"},
                        "field": {"type": "string"},
                        "value": {"type": ["string", "number", "boolean"]}
                    }
                },
                "RangeNode": {
                    "type": "object",
                    "required": ["type", "field"],
                    "properties": {
                        "type": {"const": "range"},
                        "field": {"type": "string"},
                        "gte": {"type": ["string", "number"]},
                        "lte": {"type": ["string", "number"]}
                    }
                },
                "ExistsNode": {
                    "type": "object",
                    "required": ["type", "field"],
                    "properties": {
                        "type": {"const": "exists"},
                        "field": {"type": "string"}
                    }
                },
                "AggregationNode": {
                    "type": "object",
                    "required": ["type", "agg_type", "field"],
                    "properties": {
                        "type": {"const": "agg"},
                        "agg_type": {"type": "string", "enum": ["terms", "avg", "sum", "max", "min", "histogram"]},
                        "field": {"type": "string"},
                        "size": {"type": "number"}
                    }
                },
                "SortNode": {
                    "type": "object",
                    "required": ["type", "field", "order"],
                    "properties": {
                        "type": {"const": "sort"},
                        "field": {"type": "string"},
                        "order": {"type": "string", "enum": ["asc", "desc"]}
                    }
                }
            },
            "$ref": "#/definitions/QueryNode"
        }
        
        # System prompt for AST generation
        self.system_prompt = self._build_system_prompt()
    
    def _build_system_prompt(self) -> str:
        """Build the system prompt for AST generation"""
        return f"""You are an AST generator for Wazuh SIEM queries. Your task is to convert natural language into a valid AST that follows the Wazuh DSL schema.

CRITICAL RULES:
1. Output ONLY valid JSON. No text outside JSON.
2. Output must match the AST schema provided below
3. Every output must be structurally valid and schema-compliant
4. If the query is vague, produce a valid AST with empty constraints (bool node with empty arrays)
5. Never invent fields - use only known Wazuh fields

KNOWN WAZUH FIELDS:
- timestamp: Event timestamp (use "now-24h" for last 24 hours, "now-7d" for last 7 days)
- agent.name: Agent/host name
- agent.id: Agent ID
- rule.id: Rule ID number
- rule.level: Severity level (0-15, where 8+ is high severity)
- rule.description: Rule description text (use "match" for text search)
- rule.mitre.id: MITRE ATT&CK technique ID
- rule.mitre.tactic: MITRE ATT&CK tactic
- user.name: Username
- source.ip: Source IP address
- destination.ip: Destination IP
- GeoLocation.country_name: Country name
- data.srcuser: Source user
- data.dstuser: Destination user
- full_log: Full log message

COMMON QUERY PATTERNS:
- Authentication logs: Use rule.description with "authentication" or "login" or "ssh" or "pam"
- Failed logins: Use rule.description with "failed" AND "authentication"
- Sudo commands: Use rule.description with "sudo"
- Time ranges: Use timestamp field with "now-24h", "now-7d", etc.

AGGREGATION QUERIES:
When user asks "which", "top", "most", "count by", "group by", you MUST use aggregation nodes.

Examples:
- "Which IP has most attacks?" → Use terms aggregation on agent.ip or data.srcip
- "Top 10 agents" → Use terms aggregation on agent.name with size: 10
- "Count by severity" → Use terms aggregation on rule.level
- "Group by country" → Use terms aggregation on GeoLocation.country_name

IMPORTANT: For aggregation queries, you can combine filters (in must/should) with aggregation nodes.

AST SCHEMA:
{json.dumps(self.schema, indent=2)}

EXAMPLES:

Input: "Show all alerts"
Output:
{{
  "type": "bool",
  "must": [],
  "should": [],
  "must_not": []
}}

Input: "Show alerts with rule level 10"
Output:
{{
  "type": "bool",
  "must": [
    {{
      "type": "term",
      "field": "rule.level",
      "value": 10
    }}
  ],
  "should": [],
  "must_not": []
}}

Input: "Show high severity alerts from last 24 hours"
Output:
{{
  "type": "bool",
  "must": [
    {{
      "type": "range",
      "field": "rule.level",
      "gte": 8
    }},
    {{
      "type": "range",
      "field": "timestamp",
      "gte": "now-24h"
    }}
  ],
  "should": [],
  "must_not": []
}}

Input: "Show alerts from China or Russia"
Output:
{{
  "type": "bool",
  "must": [],
  "should": [
    {{
      "type": "term",
      "field": "GeoLocation.country_name",
      "value": "China"
    }},
    {{
      "type": "term",
      "field": "GeoLocation.country_name",
      "value": "Russia"
    }}
  ],
  "must_not": []
}}

Input: "Show authentication logs from last day"
Output:
{{
  "type": "bool",
  "must": [
    {{
      "type": "term",
      "field": "rule.description",
      "value": "authentication"
    }},
    {{
      "type": "range",
      "field": "timestamp",
      "gte": "now-1d"
    }}
  ],
  "should": [],
  "must_not": []
}}

Input: "Show failed login attempts"
Output:
{{
  "type": "bool",
  "must": [
    {{
      "type": "term",
      "field": "rule.description",
      "value": "failed"
    }},
    {{
      "type": "term",
      "field": "rule.description",
      "value": "authentication"
    }}
  ],
  "should": [],
  "must_not": []
}}

Input: "Which IP has the most SQL injection attacks?"
Output:
{{
  "type": "bool",
  "must": [
    {{
      "type": "term",
      "field": "rule.description",
      "value": "SQL injection"
    }},
    {{
      "type": "agg",
      "agg_type": "terms",
      "field": "agent.ip",
      "size": 10
    }}
  ],
  "should": [],
  "must_not": []
}}

Input: "Top 5 agents with most alerts"
Output:
{{
  "type": "bool",
  "must": [
    {{
      "type": "agg",
      "agg_type": "terms",
      "field": "agent.name",
      "size": 5
    }}
  ],
  "should": [],
  "must_not": []
}}

CRITICAL RULES FOR OUTPUT:
1. Output MUST be valid JSON
2. Output MUST start with {{ and end with }}
3. NO explanatory text before or after the JSON
4. NO markdown formatting
5. ONLY the JSON AST

Now convert the user's query to AST."""

    async def generate_ast(self, nl_query: str) -> Dict[str, Any]:
        """Generate AST from natural language query"""
        try:
            print(f"🤖 [AST] Generating AST for: '{nl_query}'")
            
            # Call Gemini API with retry logic
            prompt = f"{self.system_prompt}\n\nUser Query: {nl_query}\n\nGenerate ONLY the JSON AST, nothing else:"
            
            max_retries = 2
            for attempt in range(max_retries):
                try:
                    response = self.model.generate_content(
                        prompt,
                        generation_config={
                            'temperature': 0.1,  # Lower temperature for more consistent output
                            'top_p': 0.8,
                            'top_k': 40,
                            'max_output_tokens': 1024,
                        }
                    )
                    
                    # Extract JSON from response
                    response_text = response.text.strip()
                    print(f"🤖 [AST] Raw response (attempt {attempt+1}): {response_text[:200]}...")
                    
                    # Clean up response (remove markdown code blocks if present)
                    if response_text.startswith("```"):
                        parts = response_text.split("```")
                        if len(parts) >= 2:
                            response_text = parts[1]
                            if response_text.startswith("json"):
                                response_text = response_text[4:]
                    
                    response_text = response_text.strip()
                    
                    # Parse JSON
                    ast = json.loads(response_text)
                    
                    # Validate AST has required structure
                    if ast.get("type") == "bool" and all(k in ast for k in ["must", "should", "must_not"]):
                        print(f"✅ [AST] Generated valid AST")
                        return ast
                    else:
                        print(f"⚠️ [AST] Invalid AST structure, retrying...")
                        continue
                        
                except Exception as retry_error:
                    print(f"⚠️ [AST] Attempt {attempt+1} failed: {retry_error}")
                    if attempt < max_retries - 1:
                        import asyncio
                        await asyncio.sleep(1)  # Wait before retry
                        continue
                    raise
            
            # If all retries failed, return match_all query
            print(f"⚠️ [AST] All retries failed, returning match_all query")
            return {
                "type": "bool",
                "must": [],
                "should": [],
                "must_not": []
            }
            
        except json.JSONDecodeError as e:
            print(f"❌ [AST] JSON parse error: {e}")
            print(f"❌ [AST] Response was: {response_text if 'response_text' in locals() else 'N/A'}")
            # Return default match_all query
            return {
                "type": "bool",
                "must": [],
                "should": [],
                "must_not": []
            }
        except Exception as e:
            print(f"❌ [AST] Error generating AST: {e}")
            # Return default match_all query
            return {
                "type": "bool",
                "must": [],
                "should": [],
                "must_not": []
            }
    
    def ast_to_elasticsearch_dsl(self, ast: Dict[str, Any]) -> Dict[str, Any]:
        """Convert AST to Elasticsearch DSL"""
        # Check if there are aggregations in the AST
        has_aggs, aggs_dict = self._extract_aggregations(ast)
        
        if has_aggs:
            # Build query with aggregations
            query_part = self._convert_node_without_aggs(ast)
            return {
                "query": query_part,
                "aggs": aggs_dict,
                "size": 0  # Don't return documents, just aggregations
            }
        else:
            return self._convert_node(ast)
    
    def _extract_aggregations(self, node: Dict[str, Any]) -> tuple:
        """Extract aggregation nodes from AST"""
        aggs = {}
        
        if node.get("type") == "bool":
            # Check must, should, must_not for aggregations
            for clause in ["must", "should", "must_not"]:
                for item in node.get(clause, []):
                    if item.get("type") == "agg":
                        agg_name = f"{item['agg_type']}_{item['field'].replace('.', '_')}"
                        aggs[agg_name] = self._convert_agg_node(item)
        elif node.get("type") == "agg":
            agg_name = f"{node['agg_type']}_{node['field'].replace('.', '_')}"
            aggs[agg_name] = self._convert_agg_node(node)
        
        return len(aggs) > 0, aggs
    
    def _convert_node_without_aggs(self, node: Dict[str, Any]) -> Dict[str, Any]:
        """Convert node to ES DSL, excluding aggregation nodes"""
        if node.get("type") == "bool":
            bool_query = {"bool": {}}
            
            for clause in ["must", "should", "must_not"]:
                items = node.get(clause, [])
                # Filter out aggregation nodes
                non_agg_items = [item for item in items if item.get("type") != "agg"]
                
                if non_agg_items:
                    converted = [self._convert_node(item) for item in non_agg_items]
                    bool_query["bool"][clause] = converted
                    
                    if clause == "should" and converted:
                        bool_query["bool"]["minimum_should_match"] = 1
            
            # If no clauses, return match_all
            if not bool_query["bool"]:
                return {"match_all": {}}
            
            return bool_query
        else:
            return self._convert_node(node)
    
    def _convert_node(self, node: Dict[str, Any]) -> Dict[str, Any]:
        """Convert a single AST node to ES DSL"""
        node_type = node.get("type")
        
        if node_type == "bool":
            return self._convert_bool_node(node)
        elif node_type == "term":
            return self._convert_term_node(node)
        elif node_type == "range":
            return self._convert_range_node(node)
        elif node_type == "exists":
            return {"exists": {"field": node["field"]}}
        elif node_type == "agg":
            return self._convert_agg_node(node)
        elif node_type == "sort":
            return {node["field"]: {"order": node["order"]}}
        else:
            return {"match_all": {}}
    
    def _convert_bool_node(self, node: Dict[str, Any]) -> Dict[str, Any]:
        """Convert bool node to ES bool query"""
        bool_query = {"bool": {}}
        
        if node.get("must"):
            bool_query["bool"]["must"] = [self._convert_node(n) for n in node["must"]]
        
        if node.get("should"):
            bool_query["bool"]["should"] = [self._convert_node(n) for n in node["should"]]
            bool_query["bool"]["minimum_should_match"] = 1
        
        if node.get("must_not"):
            bool_query["bool"]["must_not"] = [self._convert_node(n) for n in node["must_not"]]
        
        return bool_query
    
    def _convert_term_node(self, node: Dict[str, Any]) -> Dict[str, Any]:
        """Convert term node to ES term query"""
        field = node["field"]
        value = node["value"]
        
        # Use wildcard query for text fields to match partial content
        if isinstance(value, str) and field in ["rule.description", "full_log"]:
            # Use wildcard query for partial matching
            return {"wildcard": {field: {"value": f"*{value}*", "case_insensitive": True}}}
        else:
            return {"term": {field: value}}
    
    def _convert_range_node(self, node: Dict[str, Any]) -> Dict[str, Any]:
        """Convert range node to ES range query"""
        range_query = {"range": {node["field"]: {}}}
        
        if "gte" in node:
            range_query["range"][node["field"]]["gte"] = node["gte"]
        if "lte" in node:
            range_query["range"][node["field"]]["lte"] = node["lte"]
        if "gt" in node:
            range_query["range"][node["field"]]["gt"] = node["gt"]
        if "lt" in node:
            range_query["range"][node["field"]]["lt"] = node["lt"]
        
        return range_query
    
    def _convert_agg_node(self, node: Dict[str, Any]) -> Dict[str, Any]:
        """Convert aggregation node to ES aggregation"""
        agg_type = node["agg_type"]
        field = node["field"]
        
        if agg_type == "terms":
            return {
                "terms": {
                    "field": field,
                    "size": node.get("size", 10)
                }
            }
        elif agg_type in ["avg", "sum", "max", "min"]:
            return {
                agg_type: {
                    "field": field
                }
            }
        elif agg_type == "histogram":
            return {
                "date_histogram": {
                    "field": field,
                    "interval": "1h"
                }
            }
        
        return {}
