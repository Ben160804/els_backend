from typing import Dict, Any, List, Optional
import json

class SchemaService:
    """Manage index mappings, field ontology, and synonym mappings"""
    
    def __init__(self, connector):
        self.connector = connector
        self.schemas = {}
        self.ontology = {}
        self.synonym_map = self._init_synonym_map()
        self.available_indices = []
        
        # If no connector (builder mode), initialize with basic schema
        if not connector:
            self._init_basic_schema()
    
    def _init_synonym_map(self) -> Dict[str, str]:
        """Initialize field synonym mappings"""
        return {
            # User fields
            "user": "user.name",
            "username": "user.name",
            "user_name": "user.name",
            "account": "user.name",
            
            # IP fields
            "source ip": "source.ip",
            "src ip": "source.ip",
            "source_ip": "source.ip",
            "source address": "source.ip",
            "destination ip": "destination.ip",
            "dest ip": "destination.ip",
            "dst ip": "destination.ip",
            "destination_ip": "destination.ip",
            
            # Host fields
            "host": "host.name",
            "hostname": "host.name",
            "computer": "host.name",
            "host_name": "host.name",
            "machine": "host.name",
            
            # Event fields
            "event": "event.action",
            "action": "event.action",
            "event type": "event.category",
            "category": "event.category",
            "result": "event.outcome",
            "outcome": "event.outcome",
            "status": "event.outcome",
            
            # Process fields
            "process": "process.name",
            "process name": "process.name",
            "executable": "process.executable",
            "command": "process.command_line",
            "pid": "process.pid",
            
            # File fields
            "file": "file.path",
            "filename": "file.name",
            "file name": "file.name",
            "filepath": "file.path",
            "file path": "file.path",
            
            # Network fields
            "port": "destination.port",
            "protocol": "network.protocol",
            "bytes": "network.bytes",
            
            # Alert fields
            "severity": "event.severity",
            "priority": "event.severity",
            "alert": "rule.name",
            "rule": "rule.name",
            "rule name": "rule.name",
            
            # Time fields
            "timestamp": "@timestamp",
            "time": "@timestamp",
            "datetime": "@timestamp",
            
            # Common queries
            "failed login": "event.outcome:failure AND event.category:authentication",
            "failed logins": "event.outcome:failure AND event.category:authentication",
            "successful login": "event.outcome:success AND event.category:authentication",
            "login failure": "event.outcome:failure AND event.category:authentication",
            "authentication failure": "event.outcome:failure AND event.category:authentication"
        }
    
    def _init_basic_schema(self):
        """Initialize universal schema for builder mode (works with any SIEM)"""
        # Universal SIEM schema covering Wazuh, Elastic, Splunk, QRadar, etc.
        basic_mapping = {
            "properties": {
                "@timestamp": {"type": "date"},
                "timestamp": {"type": "date"},
                "agent": {
                    "properties": {
                        "name": {"type": "keyword"},
                        "ip": {"type": "ip"},
                        "id": {"type": "keyword"}
                    }
                },
                "manager": {
                    "properties": {
                        "name": {"type": "keyword"}
                    }
                },
                "rule": {
                    "properties": {
                        "id": {"type": "long"},
                        "level": {"type": "long"},
                        "description": {"type": "text"},
                        "groups": {"type": "keyword"},
                        "firedtimes": {"type": "long"}
                    }
                },
                "full_log": {"type": "text"},
                "predecoder": {
                    "properties": {
                        "program_name": {"type": "keyword"},
                        "timestamp": {"type": "keyword"}
                    }
                },
                "decoder": {
                    "properties": {
                        "name": {"type": "keyword"}
                    }
                },
                "data": {
                    "properties": {
                        "srcip": {"type": "ip"},
                        "dstip": {"type": "ip"},
                        "srcport": {"type": "long"},
                        "dstport": {"type": "long"},
                        "protocol": {"type": "keyword"}
                    }
                },
                "syscheck": {
                    "properties": {
                        "path": {"type": "keyword"},
                        "mode": {"type": "keyword"},
                        "size_before": {"type": "long"},
                        "size_after": {"type": "long"},
                        "perm_after": {"type": "keyword"},
                        "uid_after": {"type": "keyword"},
                        "gid_after": {"type": "keyword"},
                        "md5_before": {"type": "keyword"},
                        "md5_after": {"type": "keyword"},
                        "sha1_before": {"type": "keyword"},
                        "sha1_after": {"type": "keyword"},
                        "uname_after": {"type": "keyword"},
                        "gname_after": {"type": "keyword"},
                        "mtime_before": {"type": "date"},
                        "mtime_after": {"type": "date"},
                        "inode_after": {"type": "long"},
                        "diff": {"type": "text"},
                        "event": {"type": "keyword"}
                    }
                },
                "event": {
                    "properties": {
                        "category": {"type": "keyword"},
                        "outcome": {"type": "keyword"},
                        "action": {"type": "keyword"},
                        "type": {"type": "keyword"}
                    }
                },
                "user": {
                    "properties": {
                        "name": {"type": "keyword"}
                    }
                },
                "source": {
                    "properties": {
                        "ip": {"type": "ip"},
                        "port": {"type": "long"}
                    }
                },
                "destination": {
                    "properties": {
                        "ip": {"type": "ip"},
                        "port": {"type": "long"}
                    }
                },
                "process": {
                    "properties": {
                        "name": {"type": "keyword"},
                        "pid": {"type": "long"},
                        "ppid": {"type": "long"}
                    }
                },
                "file": {
                    "properties": {
                        "path": {"type": "keyword"},
                        "name": {"type": "keyword"},
                        "size": {"type": "long"}
                    }
                }
            }
        }
        
        # Set universal basic indices (works for any SIEM)
        self.available_indices = ["*"]
        self.schemas["*"] = basic_mapping
        self.best_index_pattern = "*"
        
        # Build ontology for basic schema
        for index in self.available_indices:
            self._build_ontology(index, basic_mapping)
    
    async def load_schema(self):
        """Load index mappings from Elasticsearch"""
        if not self.connector:
            # Already initialized with basic schema
            return True
            
        try:
            # Get all indices
            indices = await self.connector.get_indices()
            self.available_indices = indices
            
            # Detect best index pattern for this specific SIEM
            best_pattern = await self.connector.detect_best_index_pattern()
            self.best_index_pattern = best_pattern
            print(f"Using index pattern: {best_pattern} for this SIEM")
            
            # Load mapping for each index (limit to first few for performance)
            for index in indices[:5]:  # Only load first 5 indices
                mapping = await self.connector.get_mapping(index)
                self.schemas[index] = mapping
                self._build_ontology(index, mapping)
            
            return True
        except Exception as e:
            print(f"Error loading schema: {e}")
            return False
    
    def _build_ontology(self, index: str, mapping: Dict[str, Any]):
        """Build field ontology from mapping"""
        if index not in self.ontology:
            self.ontology[index] = {
                "fields": {},
                "types": {},
                "keywords": []
            }
        
        # Extract properties
        properties = mapping.get("properties", {})
        self._extract_fields(properties, "", self.ontology[index])
    
    def _extract_fields(self, properties: Dict, prefix: str, ontology: Dict):
        """Recursively extract fields from mapping"""
        for field_name, field_props in properties.items():
            full_path = f"{prefix}.{field_name}" if prefix else field_name
            field_type = field_props.get("type", "object")
            
            ontology["fields"][full_path] = {
                "type": field_type,
                "properties": field_props
            }
            ontology["types"][field_type] = ontology["types"].get(field_type, []) + [full_path]
            
            # Add to keywords if text/keyword type
            if field_type in ["text", "keyword"]:
                ontology["keywords"].append(full_path)
            
            # Recurse for nested objects
            if "properties" in field_props:
                self._extract_fields(field_props["properties"], full_path, ontology)
    
    def get_available_indices(self) -> List[str]:
        """Get list of available indices"""
        return self.available_indices
    
    def resolve_field(self, field_hint: str, index: Optional[str] = None) -> str:
        """Resolve field hint to actual field name"""
        field_lower = field_hint.lower().strip()
        
        # Check synonym map first
        if field_lower in self.synonym_map:
            return self.synonym_map[field_lower]
        
        # If index specified, search in that index
        if index and index in self.ontology:
            fields = self.ontology[index]["fields"]
            
            # Exact match
            if field_hint in fields:
                return field_hint
            
            # Partial match
            for field_name in fields.keys():
                if field_lower in field_name.lower():
                    return field_name
        
        # Search all indices
        for idx, ont in self.ontology.items():
            if field_hint in ont["fields"]:
                return field_hint
            
            # Partial match
            for field_name in ont["fields"].keys():
                if field_lower in field_name.lower():
                    return field_name
        
        # Return as-is if not found
        return field_hint
    
    def get_field_type(self, field: str, index: Optional[str] = None) -> str:
        """Get field type"""
        if index and index in self.ontology:
            field_info = self.ontology[index]["fields"].get(field)
            if field_info:
                return field_info["type"]
        
        # Search all indices
        for ont in self.ontology.values():
            field_info = ont["fields"].get(field)
            if field_info:
                return field_info["type"]
        
        return "keyword"  # Default type
    
    def validate_field(self, field: str, index: Optional[str] = None) -> bool:
        """Validate if field exists in schema"""
        if index and index in self.ontology:
            return field in self.ontology[index]["fields"]
        
        # Check all indices
        for ont in self.ontology.values():
            if field in ont["fields"]:
                return True
        
        return False
    
    def get_numeric_fields(self, index: Optional[str] = None) -> List[str]:
        """Get all numeric fields"""
        numeric_types = ["long", "integer", "short", "byte", "double", "float"]
        fields = []
        
        if index and index in self.ontology:
            for field_name, field_type in self.ontology[index]["types"].items():
                if field_name in numeric_types:
                    fields.extend(field_type)
        else:
            for ont in self.ontology.values():
                for field_name, field_list in ont["types"].items():
                    if field_name in numeric_types:
                        fields.extend(field_list)
        
        return list(set(fields))
    
    def get_text_fields(self, index: Optional[str] = None) -> List[str]:
        """Get all text/keyword fields"""
        if index and index in self.ontology:
            return self.ontology[index]["keywords"]
        
        # Collect from all indices
        fields = []
        for ont in self.ontology.values():
            fields.extend(ont["keywords"])
        
        return list(set(fields))
    
    def suggest_fields(self, query_hint: str, limit: int = 5) -> List[str]:
        """Suggest matching fields based on hint"""
        query_lower = query_hint.lower()
        matches = []
        
        # Check synonyms
        for synonym, field in self.synonym_map.items():
            if query_lower in synonym:
                matches.append(field)
        
        # Check actual fields
        for ont in self.ontology.values():
            for field_name in ont["fields"].keys():
                if query_lower in field_name.lower() and field_name not in matches:
                    matches.append(field_name)
        
        return matches[:limit]
    
    def get_common_fields(self) -> List[str]:
        """Get commonly used fields across indices"""
        return [
            "@timestamp",
            "event.action",
            "event.category",
            "event.outcome",
            "event.severity",
            "user.name",
            "source.ip",
            "destination.ip",
            "host.name",
            "process.name",
            "file.path",
            "rule.name"
        ]