from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

class QueryGenerator:
    """Generate validated Elasticsearch DSL from parsed intent"""
    
    def __init__(self, schema_service):
        self.schema_service = schema_service
        self.max_size = 10000
        self.max_time_range_days = 90
        self.default_timeout = "30s"
    
    def generate(self, parsed: Dict[str, Any]) -> Dict[str, Any]:
        """Generate DSL from parsed query"""
        intent = parsed.get("intent", "search")
        
        if intent == "search":
            return self._generate_search(parsed)
        elif intent == "aggregate":
            return self._generate_aggregate(parsed)
        elif intent == "trend":
            return self._generate_trend(parsed)
        elif intent == "top":
            return self._generate_top(parsed)
        else:
            return self._generate_search(parsed)
    
    def _generate_search(self, parsed: Dict[str, Any]) -> Dict[str, Any]:
        """Generate search query with basic aggregations for charts"""
        query = {
            "query": {
                "bool": {
                    "must": [],
                    "filter": []
                }
            },
            "size": 100,
            "sort": [{"@timestamp": {"order": "desc"}}],
            "aggs": {
                "over_time": {
                    "date_histogram": {
                        "field": "@timestamp",
                        "calendar_interval": "1h",
                        "min_doc_count": 0
                    }
                },
                "by_severity": {
                    "terms": {
                        "field": "rule.level",
                        "size": 10,
                        "order": {"_count": "desc"}
                    }
                }
            }
        }
        
        # Add time range
        time_range = parsed.get("time_range")
        if time_range:
            query["query"]["bool"]["filter"].append({
                "range": {
                    "@timestamp": {
                        "gte": time_range["start"],
                        "lte": time_range["end"]
                    }
                }
            })
        
        # Add entity filters
        entities = parsed.get("entities", {})
        self._add_entity_filters(query["query"]["bool"], entities)
        
        # Add custom filters
        filters = parsed.get("filters", [])
        self._add_custom_filters(query["query"]["bool"], filters)
        
        return query
    
    def _generate_aggregate(self, parsed: Dict[str, Any]) -> Dict[str, Any]:
        """Generate aggregation query"""
        query = {
            "query": {
                "bool": {
                    "filter": []
                }
            },
            "size": 0,
            "aggs": {}
        }
        
        # Add time range
        time_range = parsed.get("time_range")
        if time_range:
            query["query"]["bool"]["filter"].append({
                "range": {
                    "@timestamp": {
                        "gte": time_range["start"],
                        "lte": time_range["end"]
                    }
                }
            })
        
        # Add entity filters
        entities = parsed.get("entities", {})
        self._add_entity_filters(query["query"]["bool"], entities)
        
        # Add aggregations
        metrics = parsed.get("metrics", ["count"])
        
        if "count" in metrics:
            query["aggs"]["total_count"] = {
                "value_count": {
                    "field": "@timestamp"
                }
            }
        
        # Group by common fields
        if "event_type" in entities:
            query["aggs"]["by_event"] = {
                "terms": {
                    "field": "event.action",
                    "size": 10
                }
            }
        
        if "user" in parsed.get("filters", []):
            query["aggs"]["by_user"] = {
                "terms": {
                    "field": "user.name.keyword",
                    "size": 10
                }
            }
        
        return query
    
    def _generate_trend(self, parsed: Dict[str, Any]) -> Dict[str, Any]:
        """Generate time-based trend query"""
        query = {
            "query": {
                "bool": {
                    "filter": []
                }
            },
            "size": 0,
            "aggs": {
                "over_time": {
                    "date_histogram": {
                        "field": "@timestamp",
                        "calendar_interval": "1h",
                        "min_doc_count": 0
                    }
                }
            }
        }
        
        # Determine interval based on time range
        time_range = parsed.get("time_range")
        if time_range:
            query["query"]["bool"]["filter"].append({
                "range": {
                    "@timestamp": {
                        "gte": time_range["start"],
                        "lte": time_range["end"]
                    }
                }
            })
            
            # Adjust interval
            range_str = time_range.get("range", "24h")
            if "h" in range_str and int(range_str.replace("h", "")) <= 24:
                query["aggs"]["over_time"]["date_histogram"]["calendar_interval"] = "1h"
            elif "d" in range_str and int(range_str.replace("d", "")) <= 7:
                query["aggs"]["over_time"]["date_histogram"]["calendar_interval"] = "1h"
            elif "d" in range_str and int(range_str.replace("d", "")) <= 30:
                query["aggs"]["over_time"]["date_histogram"]["calendar_interval"] = "1d"
            else:
                query["aggs"]["over_time"]["date_histogram"]["calendar_interval"] = "1d"
        
        # Add entity filters
        entities = parsed.get("entities", {})
        self._add_entity_filters(query["query"]["bool"], entities)
        
        return query
    
    def _generate_top(self, parsed: Dict[str, Any]) -> Dict[str, Any]:
        """Generate top-N query"""
        query = {
            "query": {
                "bool": {
                    "filter": []
                }
            },
            "size": 0,
            "aggs": {}
        }
        
        # Add time range
        time_range = parsed.get("time_range")
        if time_range:
            query["query"]["bool"]["filter"].append({
                "range": {
                    "@timestamp": {
                        "gte": time_range["start"],
                        "lte": time_range["end"]
                    }
                }
            })
        
        # Add entity filters
        entities = parsed.get("entities", {})
        self._add_entity_filters(query["query"]["bool"], entities)
        
        # Determine what to group by
        group_field = "source.ip"  # Default
        if "user" in parsed.get("original_query", "").lower():
            group_field = "user.name.keyword"
        elif "host" in parsed.get("original_query", "").lower():
            group_field = "host.name.keyword"
        elif "process" in parsed.get("original_query", "").lower():
            group_field = "process.name.keyword"
        
        query["aggs"]["top_items"] = {
            "terms": {
                "field": group_field,
                "size": 10,
                "order": {"_count": "desc"}
            }
        }
        
        return query
    
    def _add_entity_filters(self, bool_query: Dict, entities: Dict[str, List[str]]):
        """Add entity-based filters to bool query"""
        # Event type
        if "event_type" in entities:
            event_types = entities["event_type"]
            if "failed_login" in event_types or "login" in event_types:
                # For login events, we might need to check actual data structure
                # Add a broad search that could match various login patterns
                bool_query["must"].append({
                    "query_string": {
                        "query": "login OR authentication OR ssh OR logon",
                        "default_field": "full_log"
                    }
                })
            elif "malware" in event_types:
                bool_query["filter"].append({
                    "exists": {"field": "data.YARA.rule_name"}
                })
            elif "audit" in event_types:
                # Use broader search for audit events
                bool_query["must"].append({
                    "query_string": {
                        "query": "audit OR command OR sudo",
                        "default_field": "rule.description"
                    }
                })
            elif "rootcheck" in event_types:
                bool_query["must"].append({
                    "query_string": {
                        "query": "rootcheck OR compliance OR policy",
                        "default_field": "full_log"
                    }
                })
            elif "geolocation" in event_types:
                bool_query["filter"].append({
                    "exists": {"field": "GeoLocation.country_name"}
                })
        
        # Outcome
        if "outcome" in entities:
            outcomes = entities["outcome"]
            if len(outcomes) == 1:
                bool_query["filter"].append({
                    "term": {"event.outcome": outcomes[0]}
                })
            else:
                bool_query["filter"].append({
                    "terms": {"event.outcome": outcomes}
                })
        
        # Severity
        if "severity" in entities:
            severities = entities["severity"]
            if len(severities) == 1:
                bool_query["filter"].append({
                    "term": {"event.severity": severities[0]}
                })
            else:
                bool_query["filter"].append({
                    "terms": {"event.severity": severities}
                })
    
    def _add_custom_filters(self, bool_query: Dict, filters: List[Dict[str, Any]]):
        """Add custom field filters"""
        for f in filters:
            field = f.get("field")
            value = f.get("value")
            operator = f.get("operator", "equals")
            
            if operator == "equals":
                # Handle keyword fields properly
                if field in ["agent.name", "manager.name", "user.name"] and not field.endswith(".keyword"):
                    # These are typically keyword fields in Wazuh
                    pass  # Use as-is
                elif not field.endswith(".keyword") and self.schema_service and hasattr(self.schema_service, 'get_field_type'):
                    field_type = self.schema_service.get_field_type(field)
                    if field_type == "text":
                        field = f"{field}.keyword"
                
                bool_query["filter"].append({
                    "term": {field: value}
                })
                
            elif operator == "terms":
                # Multiple values (OR condition)
                bool_query["filter"].append({
                    "terms": {field: value}
                })
                
            elif operator == "contains":
                if field == "_search":
                    bool_query["must"].append({
                        "query_string": {
                            "query": f"*{value}*",
                            "default_field": "*"
                        }
                    })
                else:
                    bool_query["must"].append({
                        "wildcard": {field: f"*{value}*"}
                    })
                    
            elif operator == "match":
                # Full-text search
                bool_query["must"].append({
                    "match": {field: value}
                })
                
            elif operator == "query_string":
                # General query string search
                bool_query["must"].append({
                    "query_string": {
                        "query": value,
                        "default_field": field if field != "_search" else "*"
                    }
                })
                
            elif operator == "range":
                bool_query["filter"].append({
                    "range": {field: value}
                })
                
            elif operator in ["gte", "gt", "lte", "lt"]:
                # Single range operator
                bool_query["filter"].append({
                    "range": {field: {operator: value}}
                })
                
            elif operator == "exists":
                # Field exists
                bool_query["filter"].append({
                    "exists": {"field": field}
                })
    
    def validate_dsl(self, dsl: Dict[str, Any]) -> Dict[str, Any]:
        """Validate and sanitize DSL"""
        validated = dsl.copy()
        
        # Enforce size limit
        if "size" in validated and validated["size"] > self.max_size:
            validated["size"] = self.max_size
        
        # Enforce timeout
        if "timeout" not in validated:
            validated["timeout"] = self.default_timeout
        
        # Validate time range
        if "query" in validated and "bool" in validated["query"]:
            filters = validated["query"]["bool"].get("filter", [])
            for f in filters:
                if "range" in f and "@timestamp" in f["range"]:
                    time_range = f["range"]["@timestamp"]
                    start = datetime.fromisoformat(time_range["gte"].replace("Z", ""))
                    end = datetime.fromisoformat(time_range["lte"].replace("Z", ""))
                    
                    if (end - start).days > self.max_time_range_days:
                        # Restrict to max range
                        new_start = end - timedelta(days=self.max_time_range_days)
                        time_range["gte"] = new_start.isoformat() + "Z"
        
        # Validate fields against schema
        self._validate_fields(validated)
        
        return validated
    
    def _validate_fields(self, dsl: Dict[str, Any]):
        """Recursively validate fields in DSL"""
        if isinstance(dsl, dict):
            for key, value in list(dsl.items()):
                # Check if this is a field reference
                if key in ["field", "fields"]:
                    if isinstance(value, str):
                        if not self.schema_service.validate_field(value.replace(".keyword", "")):
                            # Try to resolve
                            resolved = self.schema_service.resolve_field(value)
                            if resolved != value:
                                dsl[key] = resolved
                elif isinstance(value, (dict, list)):
                    self._validate_fields(value)
        elif isinstance(dsl, list):
            for item in dsl:
                self._validate_fields(item)
    
    def explain_dsl(self, dsl: Dict[str, Any], parsed: Dict[str, Any]) -> str:
        """Generate human-readable explanation of DSL"""
        parts = []
        
        # Explain intent
        intent = parsed.get("intent", "search")
        if intent == "search":
            parts.append("Searching for events")
        elif intent == "aggregate":
            parts.append("Aggregating events")
        elif intent == "trend":
            parts.append("Analyzing trend over time")
        elif intent == "top":
            parts.append("Finding top items")
        
        # Explain filters
        entities = parsed.get("entities", {})
        if "event_type" in entities:
            event_str = ", ".join(entities["event_type"])
            parts.append(f"of type: {event_str}")
        
        if "outcome" in entities:
            outcome_str = ", ".join(entities["outcome"])
            parts.append(f"with outcome: {outcome_str}")
        
        # Explain time range
        time_range = parsed.get("time_range")
        if time_range:
            parts.append(f"from {time_range.get('range', 'last 24h')}")
        
        # Explain custom filters
        filters = parsed.get("filters", [])
        for f in filters:
            if f.get("field") != "_search":
                parts.append(f"where {f['field']} {f['operator']} {f['value']}")
        
        return " ".join(parts)
    
    def generate_suggestions(self, parsed: Dict[str, Any], schema_service) -> List[str]:
        """Generate query enhancement suggestions"""
        suggestions = []
        
        entities = parsed.get("entities", {})
        filters = parsed.get("filters", [])
        
        # Suggest severity filter
        if "severity" not in entities:
            suggestions.append("Filter by severity (critical, high, medium, low)")
        
        # Suggest user filter
        if not any(f.get("field") == "user.name" for f in filters):
            suggestions.append("Filter by specific user")
        
        # Suggest IP filter
        if not any("ip" in f.get("field", "") for f in filters):
            suggestions.append("Filter by source or destination IP")
        
        # Suggest trend analysis
        if parsed.get("intent") == "search":
            suggestions.append("View as trend over time")
        
        # Suggest aggregation
        if parsed.get("intent") == "search" and not entities.get("outcome"):
            suggestions.append("Group by outcome (success/failure)")
        
        return suggestions[:3]
    
    def generate_report_queries(self, report_type: str, time_range: str) -> List[Dict[str, Any]]:
        """Generate queries for report generation"""
        queries = []
        
        # Parse time range
        end_time = datetime.utcnow()
        if "h" in time_range:
            hours = int(time_range.replace("h", ""))
            start_time = end_time - timedelta(hours=hours)
        elif "d" in time_range:
            days = int(time_range.replace("d", ""))
            start_time = end_time - timedelta(days=days)
        else:
            start_time = end_time - timedelta(hours=24)
        
        time_filter = {
            "range": {
                "@timestamp": {
                    "gte": start_time.isoformat() + "Z",
                    "lte": end_time.isoformat() + "Z"
                }
            }
        }
        
        if report_type == "summary":
            # Total events
            queries.append({
                "query": {"bool": {"filter": [time_filter]}},
                "size": 0,
                "aggs": {"total": {"value_count": {"field": "@timestamp"}}}
            })
            
            # Events by severity
            queries.append({
                "query": {"bool": {"filter": [time_filter]}},
                "size": 0,
                "aggs": {
                    "by_severity": {
                        "terms": {"field": "event.severity", "size": 10}
                    }
                }
            })
            
            # Top alerts
            queries.append({
                "query": {"bool": {"filter": [time_filter]}},
                "size": 0,
                "aggs": {
                    "top_rules": {
                        "terms": {"field": "rule.name.keyword", "size": 10}
                    }
                }
            })
        
        return queries    

    def generate_industry_query_examples(self) -> List[Dict[str, Any]]:
        """Generate example industry-level queries for testing"""
        examples = []
        
        # Example 1: Filter by agent.name = "vbox"
        examples.append({
            "description": "Filter by agent name",
            "dsl": {
                "query": {
                    "term": {"agent.name": "vbox"}
                },
                "size": 10,
                "sort": [{"@timestamp": {"order": "desc"}}]
            }
        })
        
        # Example 2: Filter by rule.id = 5502 or 5402
        examples.append({
            "description": "Filter by multiple rule IDs",
            "dsl": {
                "query": {
                    "terms": {"rule.id": [5502, 5402]}
                },
                "size": 10,
                "sort": [{"@timestamp": {"order": "desc"}}]
            }
        })
        
        # Example 3: Filter by full_log containing "session closed"
        examples.append({
            "description": "Search log content",
            "dsl": {
                "query": {
                    "match": {"full_log": "session closed"}
                },
                "size": 10,
                "sort": [{"@timestamp": {"order": "desc"}}]
            }
        })
        
        # Example 4: Combined filters
        examples.append({
            "description": "Combined conditions",
            "dsl": {
                "query": {
                    "bool": {
                        "must": [
                            {"term": {"agent.name": "vbox"}},
                            {"term": {"rule.id": 5502}},
                            {"match": {"full_log": "session closed"}}
                        ]
                    }
                },
                "size": 10,
                "sort": [{"@timestamp": {"order": "desc"}}]
            }
        })
        
        # Example 5: Complex conditions with ranges
        examples.append({
            "description": "Agent IP and rule level range",
            "dsl": {
                "query": {
                    "bool": {
                        "must": [
                            {"term": {"agent.ip": "192.168.56.101"}},
                            {"range": {"rule.level": {"gte": 6}}},
                            {"term": {"manager.name": "manager-01"}}
                        ]
                    }
                },
                "size": 10,
                "sort": [{"@timestamp": {"order": "desc"}}]
            }
        })
        
        return examples
    
    def optimize_query_performance(self, dsl: Dict[str, Any]) -> Dict[str, Any]:
        """Optimize query for better performance"""
        optimized = dsl.copy()
        
        # Add timeout if not present
        if "timeout" not in optimized:
            optimized["timeout"] = "30s"
        
        # Optimize bool queries
        if "query" in optimized and "bool" in optimized["query"]:
            bool_query = optimized["query"]["bool"]
            
            # Move term queries to filter context for better performance
            if "must" in bool_query:
                new_must = []
                new_filter = bool_query.get("filter", [])
                
                for clause in bool_query["must"]:
                    if "term" in clause or "terms" in clause or "range" in clause:
                        new_filter.append(clause)
                    else:
                        new_must.append(clause)
                
                bool_query["must"] = new_must
                bool_query["filter"] = new_filter
        
        # Add source filtering for large documents
        if optimized.get("size", 0) > 0:
            optimized["_source"] = [
                "@timestamp", "agent.name", "agent.ip", "rule.id", "rule.level", 
                "rule.description", "full_log", "manager.name", "user.name", 
                "source.ip", "destination.ip"
            ]
        
        return optimized