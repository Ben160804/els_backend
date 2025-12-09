from typing import Dict, Any, List
import json
from datetime import datetime

class ResponseFormatter:
    """Format SIEM query results into tables, text, and chart data"""
    
    def format_table(self, results: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Format search results as table rows with prioritized security fields"""
        hits = results.get("hits", {}).get("hits", [])
        rows = []
        
        # Priority fields to display first (based on actual Wazuh schema)
        priority_fields = [
            "timestamp",
            "rule.level",
            "rule.description",
            "agent.name",
            "agent.ip",
            "rule.id",
            "rule.groups",
            "location",
            "full_log",
            "predecoder.hostname",
            "manager.name",
            # Additional fields that might exist
            "data.srcip",
            "data.dstip",
            "data.srcuser",
            "data.dstuser",
            "source.ip",
            "destination.ip",
            "GeoLocation.country_name",
            "GeoLocation.city_name",
            "user.name"
        ]
        
        for hit in hits:
            source = hit.get("_source", {})
            flattened = self._flatten_dict(source)
            
            # Build row with priority fields first
            row = {}
            
            # Add priority fields if they exist
            for field in priority_fields:
                if field in flattened:
                    row[field] = flattened[field]
            
            # Add remaining fields
            for key, value in flattened.items():
                if key not in row:
                    row[key] = value
            
            # Add metadata
            row["_id"] = hit.get("_id")
            row["_index"] = hit.get("_index")
            
            rows.append(row)
        
        return rows
    
    def _flatten_dict(self, d: Dict[str, Any], parent_key: str = "", sep: str = ".") -> Dict[str, Any]:
        """Flatten nested dictionary"""
        items = []
        for k, v in d.items():
            new_key = f"{parent_key}{sep}{k}" if parent_key else k
            
            if isinstance(v, dict):
                items.extend(self._flatten_dict(v, new_key, sep=sep).items())
            elif isinstance(v, list):
                # Convert lists to comma-separated strings
                if v and not isinstance(v[0], (dict, list)):
                    items.append((new_key, ", ".join(map(str, v))))
                else:
                    items.append((new_key, json.dumps(v)))
            else:
                items.append((new_key, v))
        
        return dict(items)
    
    def format_csv(self, results: Dict[str, Any]) -> str:
        """Format results as CSV"""
        rows = self.format_table(results)
        
        if not rows:
            return ""
        
        # Get all unique columns
        columns = set()
        for row in rows:
            columns.update(row.keys())
        columns = sorted(list(columns))
        
        # Build CSV
        csv_lines = [",".join(columns)]
        
        for row in rows:
            values = []
            for col in columns:
                val = row.get(col, "")
                # Escape commas and quotes
                if isinstance(val, str):
                    if "," in val or '"' in val:
                        val = f'"{val.replace(chr(34), chr(34)+chr(34))}"'
                values.append(str(val))
            csv_lines.append(",".join(values))
        
        return "\n".join(csv_lines)
    
    def format_aggregation(self, results: Dict[str, Any]) -> Dict[str, Any]:
        """Format aggregation results"""
        aggs = results.get("aggregations", {})
        formatted = {}
        
        for agg_name, agg_data in aggs.items():
            if "buckets" in agg_data:
                # Terms aggregation
                formatted[agg_name] = [
                    {"key": bucket["key"], "count": bucket["doc_count"]}
                    for bucket in agg_data["buckets"]
                ]
            elif "value" in agg_data:
                # Metric aggregation
                formatted[agg_name] = agg_data["value"]
            else:
                formatted[agg_name] = agg_data
        
        return formatted
    
    def generate_chart_data(self, results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Generate chart-ready data from results"""
        charts = []
        
        for result in results:
            aggs = result.get("aggregations", {})
            
            for agg_name, agg_data in aggs.items():
                if "buckets" in agg_data:
                    buckets = agg_data["buckets"]
                    
                    # Determine chart type
                    if agg_name == "over_time" or "date_histogram" in str(agg_data):
                        # Time series chart
                        charts.append({
                            "type": "line",
                            "title": f"Trend: {agg_name}",
                            "x_axis": "time",
                            "y_axis": "count",
                            "data": [
                                {
                                    "x": bucket.get("key_as_string", bucket["key"]),
                                    "y": bucket["doc_count"]
                                }
                                for bucket in buckets
                            ]
                        })
                    else:
                        # Bar chart
                        charts.append({
                            "type": "bar",
                            "title": f"Distribution: {agg_name}",
                            "x_axis": "category",
                            "y_axis": "count",
                            "data": [
                                {
                                    "x": str(bucket["key"]),
                                    "y": bucket["doc_count"]
                                }
                                for bucket in buckets[:10]  # Top 10
                            ]
                        })
                
                elif "value" in agg_data:
                    # Single metric
                    charts.append({
                        "type": "metric",
                        "title": agg_name,
                        "value": agg_data["value"]
                    })
        
        return charts
    
    def format_multiple_tables(self, results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Format multiple result sets as tables"""
        tables = []
        
        for idx, result in enumerate(results):
            if "hits" in result:
                table_data = self.format_table(result)
                tables.append({
                    "title": f"Results {idx + 1}",
                    "columns": list(table_data[0].keys()) if table_data else [],
                    "rows": table_data,
                    "total": result.get("hits", {}).get("total", {}).get("value", 0)
                })
            elif "aggregations" in result:
                agg_data = self.format_aggregation(result)
                for agg_name, agg_values in agg_data.items():
                    if isinstance(agg_values, list):
                        tables.append({
                            "title": agg_name,
                            "columns": ["key", "count"],
                            "rows": agg_values,
                            "total": len(agg_values)
                        })
        
        return tables
    
    def generate_summary(self, results: List[Dict[str, Any]], report_type: str) -> str:
        """Generate summary text from results"""
        summary_parts = []
        
        if report_type == "summary":
            summary_parts.append("SIEM Activity Summary\n")
            summary_parts.append("=" * 50 + "\n\n")
            
            for result in results:
                # Total events
                if "aggregations" in result and "total" in result["aggregations"]:
                    total = result["aggregations"]["total"]["value"]
                    summary_parts.append(f"Total Events: {total:,}\n\n")
                
                # By severity
                if "aggregations" in result and "by_severity" in result["aggregations"]:
                    summary_parts.append("Events by Severity:\n")
                    for bucket in result["aggregations"]["by_severity"]["buckets"]:
                        severity = bucket["key"]
                        count = bucket["doc_count"]
                        summary_parts.append(f"  - {severity}: {count:,}\n")
                    summary_parts.append("\n")
                
                # Top alerts
                if "aggregations" in result and "top_rules" in result["aggregations"]:
                    summary_parts.append("Top Alert Rules:\n")
                    for bucket in result["aggregations"]["top_rules"]["buckets"][:5]:
                        rule = bucket["key"]
                        count = bucket["doc_count"]
                        summary_parts.append(f"  - {rule}: {count:,} occurrences\n")
                    summary_parts.append("\n")
        
        return "".join(summary_parts)
    
    def format_error(self, error: Exception) -> Dict[str, Any]:
        """Format error response"""
        return {
            "error": True,
            "message": str(error),
            "type": type(error).__name__
        }
    
    def format_narrative(self, results: Dict[str, Any], query_context: Dict[str, Any]) -> str:
        """Generate narrative text from results"""
        total = results.get("hits", {}).get("total", {})
        total_count = total.get("value", 0) if isinstance(total, dict) else total
        
        query = query_context.get("original_query", "your query")
        
        if total_count == 0:
            return f"No results found for '{query}'."
        
        narrative = f"Found {total_count:,} events matching '{query}'.\n\n"
        
        # Add aggregation insights
        if "aggregations" in results:
            aggs = results["aggregations"]
            
            if "by_severity" in aggs:
                narrative += "Severity Distribution:\n"
                for bucket in aggs["by_severity"]["buckets"][:3]:
                    pct = (bucket["doc_count"] / total_count) * 100
                    narrative += f"  - {bucket['key']}: {pct:.1f}%\n"
                narrative += "\n"
            
            if "top_items" in aggs:
                narrative += "Top Contributors:\n"
                for bucket in aggs["top_items"]["buckets"][:3]:
                    narrative += f"  - {bucket['key']}: {bucket['doc_count']:,} events\n"
                narrative += "\n"
        
        return narrative