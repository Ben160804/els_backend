"""
Pure spaCy NLP Parser - No Fallbacks
"""
import spacy
import re
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

class NLPParser:
    """Pure spaCy NLP parser - enterprise grade"""
    
    def __init__(self):
        # Load spaCy - required, no fallbacks
        try:
            self.nlp = spacy.load("en_core_web_sm")
            print("✅ spaCy NLP loaded successfully")
        except (ImportError, OSError) as e:
            print("❌ spaCy required! Install with:")
            print("pip install spacy")
            print("python -m spacy download en_core_web_sm")
            raise Exception(f"spaCy is required: {e}")
        
        # Universal field mappings
        self.field_mappings = {
            "agent": "agent.name", "host": "agent.name", "server": "agent.name",
            "rule": "rule.id", "level": "rule.level", "severity": "rule.level",
            "user": "user.name", "username": "user.name",
            "ip": "source.ip", "country": "GeoLocation.country_name",
            "manager": "manager.name", "log": "full_log"
        }
        
        # Time patterns
        self.time_patterns = {
            r"last\s+(\d+)\s+(day|days|d)": lambda m: timedelta(days=int(m.group(1))),
            r"last\s+(\d+)\s+(hour|hours|h)": lambda m: timedelta(hours=int(m.group(1))),
            r"last\s+(\d+)\s+(week|weeks|w)": lambda m: timedelta(weeks=int(m.group(1))),
            r"(\d+)\s+(day|days|d)": lambda m: timedelta(days=int(m.group(1))),
            r"(\d+)\s+(hour|hours|h)": lambda m: timedelta(hours=int(m.group(1))),
        }
    
    async def parse(self, query: str, schema_service) -> Dict[str, Any]:
        """Parse natural language query using pure spaCy"""
        return self._parse_with_spacy(query)
    
    def _parse_with_spacy(self, query: str) -> Dict[str, Any]:
        """Pure spaCy parsing with advanced NLP"""
        print(f"🔍 NLP Parser processing: '{query}'")
        doc = self.nlp(query)
        filters = []
        entities = {}
        
        # Phase 1: spaCy dependency parsing + Security term detection
        print(f"🧠 spaCy tokens: {[(token.text, token.pos_, token.dep_) for token in doc]}")
        
        # Enhanced security-specific term detection
        security_terms = {
            # Authentication & Access
            "sudo": {"field": "rule.description", "value": "sudo", "operator": "contains"},
            "pam": {"field": "rule.description", "value": "PAM", "operator": "contains"},
            "ssh": {"field": "rule.description", "value": "ssh", "operator": "contains"},
            "authentication": {"field": "rule.description", "value": "authentication", "operator": "contains"},
            "login": {"field": "rule.description", "value": "login", "operator": "contains"},
            "failed": {"field": "rule.description", "value": "failed", "operator": "contains"},
            "password": {"field": "rule.description", "value": "password", "operator": "contains"},
            
            # Web Attacks
            "sql": {"field": "rule.description", "value": "SQL", "operator": "contains"},
            "injection": {"field": "rule.description", "value": "injection", "operator": "contains"},
            "xss": {"field": "rule.description", "value": "XSS", "operator": "contains"},
            "csrf": {"field": "rule.description", "value": "CSRF", "operator": "contains"},
            "sqli": {"field": "rule.description", "value": "SQL injection", "operator": "contains"},
            
            # Malware & Threats
            "malware": {"field": "rule.description", "value": "malware", "operator": "contains"},
            "virus": {"field": "rule.description", "value": "virus", "operator": "contains"},
            "trojan": {"field": "rule.description", "value": "trojan", "operator": "contains"},
            "ransomware": {"field": "rule.description", "value": "ransomware", "operator": "contains"},
            "rootkit": {"field": "rule.description", "value": "rootkit", "operator": "contains"},
            
            # Network Attacks
            "ddos": {"field": "rule.description", "value": "DDoS", "operator": "contains"},
            "dos": {"field": "rule.description", "value": "DoS", "operator": "contains"},
            "scan": {"field": "rule.description", "value": "scan", "operator": "contains"},
            "brute": {"field": "rule.description", "value": "brute", "operator": "contains"},
            "bruteforce": {"field": "rule.description", "value": "brute force", "operator": "contains"},
            
            # System Events
            "firewall": {"field": "rule.description", "value": "firewall", "operator": "contains"},
            "intrusion": {"field": "rule.description", "value": "intrusion", "operator": "contains"},
            "exploit": {"field": "rule.description", "value": "exploit", "operator": "contains"},
            "vulnerability": {"field": "rule.description", "value": "vulnerability", "operator": "contains"},
            "suspicious": {"field": "rule.description", "value": "suspicious", "operator": "contains"}
        }
        
        # Severity level mappings (high/medium/low -> rule.level ranges)
        severity_mappings = {
            "critical": {"field": "rule.level", "value": {"gte": 12}, "operator": "range"},
            "high": {"field": "rule.level", "value": {"gte": 8, "lt": 12}, "operator": "range"},
            "medium": {"field": "rule.level", "value": {"gte": 5, "lt": 8}, "operator": "range"},
            "med": {"field": "rule.level", "value": {"gte": 5, "lt": 8}, "operator": "range"},
            "low": {"field": "rule.level", "value": {"gte": 1, "lt": 5}, "operator": "range"},
            "info": {"field": "rule.level", "value": {"lt": 3}, "operator": "range"}
        }
        
        for token in doc:
            token_lower = token.text.lower()
            
            # Check for severity levels
            if token_lower in severity_mappings:
                severity_config = severity_mappings[token_lower]
                filters.append({
                    "field": severity_config["field"],
                    "value": severity_config["value"],
                    "operator": severity_config["operator"]
                })
                print(f"⚠️ Severity level detected: {token.text} -> {severity_config}")
            
            # Check for security terms
            elif token_lower in security_terms:
                term_config = security_terms[token_lower]
                filters.append({
                    "field": term_config["field"],
                    "value": term_config["value"],
                    "operator": term_config["operator"]
                })
                print(f"🔒 Security term detected: {token.text} -> {term_config}")
            
            if token.text.lower() in self.field_mappings:
                field = self.field_mappings[token.text.lower()]
                
                # Look for dependent values using spaCy relationships
                for child in token.children:
                    if child.like_num and field in ["rule.level", "rule.id"]:
                        # Detect comparison operators
                        operator = self._detect_spacy_operator(token, child, doc)
                        value = int(child.text)
                        
                        if operator in ["gte", "gt", "lte", "lt"]:
                            filters.append({
                                "field": field,
                                "value": {operator: value},
                                "operator": "range"
                            })
                        else:
                            filters.append({
                                "field": field,
                                "value": value,
                                "operator": "equals"
                            })
                    elif child.pos_ in ["NOUN", "PROPN"] and child.text.lower() not in ["level", "rule", "events", "logs", "alerts"]:
                        filters.append({
                            "field": field,
                            "value": child.text,
                            "operator": "equals"
                        })
        
        # Phase 2: spaCy entity recognition + OR logic detection
        print(f"🏷️ spaCy entities: {[(ent.text, ent.label_) for ent in doc.ents]}")
        for ent in doc.ents:
            if ent.label_ == "GPE":  # Geographic entities
                entities["countries"] = entities.get("countries", []) + [ent.text]
            elif ent.label_ == "PERSON":
                entities["users"] = entities.get("users", []) + [ent.text]
        
        # Enhanced geographic detection for "China or Russia" patterns
        geo_pattern = r'(China|Russia|Chinese|Russian|US|USA|United States)'
        geo_matches = re.findall(geo_pattern, query, re.IGNORECASE)
        if geo_matches:
            entities["countries"] = entities.get("countries", []) + geo_matches
        
        # Phase 3: Enhanced pattern matching with spaCy context
        pattern_filters = self._extract_spacy_patterns(doc, query)
        print(f"📝 Pattern filters found: {pattern_filters}")
        filters.extend(pattern_filters)
        
        # Phase 4: Geographic entity processing with OR logic
        if "countries" in entities:
            country_values = []
            for country in entities["countries"]:
                if country.lower() in ["china", "chinese"]:
                    country_values.append("China")
                elif country.lower() in ["russia", "russian"]:
                    country_values.append("Russia")
                else:
                    country_values.append(country)
            
            if len(country_values) > 1:
                # Multiple countries = OR logic
                filters.append({"field": "GeoLocation.country_name", "value": country_values, "operator": "terms"})
            elif len(country_values) == 1:
                filters.append({"field": "GeoLocation.country_name", "value": country_values[0], "operator": "equals"})
        
        # Phase 5: Remove duplicates
        filters = self._remove_duplicate_filters(filters)
        
        print(f"✅ Final filters: {filters}")
        print(f"🎯 Intent detected: {self._detect_spacy_intent(doc)}")
        
        return {
            "intent": self._detect_spacy_intent(doc),
            "entities": entities,
            "time_range": self._extract_spacy_time_range(doc, query),
            "filters": filters,
            "metrics": ["count"],
            "ambiguity_score": 0.1,
            "clarification_prompt": None,
            "suggestions": self._generate_spacy_suggestions(doc, filters),
            "original_query": query
        }
    
    def _detect_spacy_operator(self, field_token, value_token, doc) -> str:
        """Detect operators using spaCy context"""
        # Look for comparison words near the tokens
        for token in doc:
            if token.text.lower() in ["greater", "more", "above", "over"]:
                return "gte"
            elif token.text.lower() in ["less", "below", "under"]:
                return "lte"
            elif token.text in [">", ">="]:
                return "gte"
            elif token.text in ["<", "<="]:
                return "lte"
        
        return "equals"
    
    def _detect_spacy_intent(self, doc) -> str:
        """Detect intent using spaCy analysis"""
        # Find the root verb
        root_verbs = [token for token in doc if token.dep_ == "ROOT" and token.pos_ == "VERB"]
        
        if root_verbs:
            root = root_verbs[0].lemma_.lower()
            if root in ["show", "find", "get", "list", "display"]:
                return "search"
            elif root in ["count", "sum"]:
                return "aggregate"
        
        # Check for intent keywords
        text_lower = doc.text.lower()
        if any(word in text_lower for word in ["trend", "over time", "timeline"]):
            return "trend"
        elif any(word in text_lower for word in ["top", "most", "highest"]):
            return "top"
        
        return "search"
    
    def _extract_spacy_time_range(self, doc, query: str) -> Optional[Dict[str, str]]:
        """Extract time range using spaCy entities and patterns"""
        # First check spaCy entities
        for ent in doc.ents:
            if ent.label_ in ["DATE", "TIME"]:
                # Try to parse time expressions
                text = ent.text.lower()
                if "last" in text:
                    numbers = re.findall(r'\d+', text)
                    if numbers:
                        num = int(numbers[0])
                        if "day" in text:
                            delta = timedelta(days=num)
                        elif "hour" in text:
                            delta = timedelta(hours=num)
                        elif "week" in text:
                            delta = timedelta(weeks=num)
                        else:
                            continue
                        
                        end_time = datetime.utcnow()
                        start_time = end_time - delta
                        
                        return {
                            "start": start_time.isoformat() + "Z",
                            "end": end_time.isoformat() + "Z",
                            "range": f"{num}{'d' if 'day' in text else 'h' if 'hour' in text else 'w'}"
                        }
        
        # Fallback to regex patterns
        return self._extract_time_range(query)
    
    def _generate_spacy_suggestions(self, doc, filters: List[Dict]) -> List[str]:
        """Generate suggestions using spaCy analysis"""
        suggestions = []
        
        # Analyze what's missing
        field_names = [f["field"] for f in filters]
        
        if "agent.name" not in field_names:
            suggestions.append("Add agent or host filter")
        
        if "rule.level" not in field_names:
            suggestions.append("Specify severity level")
        
        # Check for time-related tokens
        has_time = any(token.ent_type_ in ["DATE", "TIME"] for token in doc)
        if not has_time:
            suggestions.append("Add time range (e.g., 'last 7 days')")
        
        return suggestions[:3]
    
    def _extract_spacy_patterns(self, doc, query: str) -> List[Dict[str, Any]]:
        """Extract patterns using spaCy + targeted regex"""
        filters = []
        print(f"🔍 Extracting patterns from: '{query}'")
        
        # Enhanced patterns
        patterns = [
            # Rule level patterns
            (r'(?:all\s+)?(?:rule\s+)?level\s+(\d+)', "rule.level", "equals"),
            (r'(?:rule\s+)?level\s*[=:]\s*(\d+)', "rule.level", "equals"),
            (r'level\s*>=\s*(\d+)', "rule.level", "gte"),
            (r'level\s*>\s*(\d+)', "rule.level", "gt"),
            (r'severity\s+(\d+)', "rule.level", "equals"),
            
            # Rule ID patterns
            (r'rule\s*(?:id)?\s*[=:]\s*(\d+)', "rule.id", "equals"),
            
            # Agent patterns
            (r'(?:agent|host|server)\s+(\w+)', "agent.name", "equals"),
            (r'from\s+(?:agent|host|server)\s+(\w+)', "agent.name", "equals"),
            
            # User patterns
            (r'user\s+(\w+)', "user.name", "equals"),
            
            # Geographic patterns
            (r'from\s+(China|Russia|US|USA)', "GeoLocation.country_name", "equals"),
            (r'(China|Russia|Chinese|Russian)', "GeoLocation.country_name", "equals"),
            
            # Content patterns - Fixed and expanded
            (r'sudo\s+(?:events|commands|logs)', "rule.description", "contains", "sudo"),
            (r'(?:show|get|find).*sudo.*(?:logs|events|commands)', "rule.description", "contains", "sudo"),
            (r'pam\s+(?:events|logs|authentication)', "rule.description", "contains", "PAM"),
            (r'(?:show|get|find).*pam.*(?:logs|events)', "rule.description", "contains", "PAM"),
            (r'ssh\s+(?:events|logs|login)', "rule.description", "contains", "ssh"),
            (r'(?:show|get|find).*ssh.*(?:logs|events)', "rule.description", "contains", "ssh"),
            (r'malware\s+(?:detections|alerts)', "data.YARA.rule_name", "exists", None),
        ]
        
        for pattern_data in patterns:
            if len(pattern_data) == 3:
                pattern, field, operator = pattern_data
                value_transform = None
            else:
                pattern, field, operator, value_transform = pattern_data
            
            matches = re.findall(pattern, query, re.IGNORECASE)
            if matches:
                print(f"✅ Pattern '{pattern}' matched: {matches}")
            for match in matches:
                if operator == "exists":
                    filters.append({"field": field, "value": None, "operator": "exists"})
                elif value_transform:
                    filters.append({"field": field, "value": value_transform, "operator": operator})
                else:
                    value = match
                    if field in ["rule.level", "rule.id"] and str(match).isdigit():
                        value = int(match)
                    elif field == "GeoLocation.country_name":
                        if match.lower() in ["chinese", "china"]:
                            value = "China"
                        elif match.lower() in ["russian", "russia"]:
                            value = "Russia"
                        elif match.lower() in ["us", "usa"]:
                            value = "United States"
                    
                    if operator in ["gte", "gt", "lte", "lt"]:
                        filters.append({"field": field, "value": {operator: value}, "operator": "range"})
                    else:
                        filters.append({"field": field, "value": value, "operator": operator})
        
        return filters
    

    
    def _extract_time_range(self, query: str) -> Optional[Dict[str, str]]:
        """Extract time range from query"""
        # Enhanced time patterns
        enhanced_patterns = {
            r"last\s+(\d+)\s+(day|days|d)": lambda m: timedelta(days=int(m.group(1))),
            r"last\s+(\d+)\s+(hour|hours|h)": lambda m: timedelta(hours=int(m.group(1))),
            r"last\s+(\d+)\s+(week|weeks|w)": lambda m: timedelta(weeks=int(m.group(1))),
            r"(\d+)\s+(day|days|d)": lambda m: timedelta(days=int(m.group(1))),
            r"(\d+)\s+(hour|hours|h)": lambda m: timedelta(hours=int(m.group(1))),
            r"last\s+week": lambda m: timedelta(weeks=1),
            r"last\s+month": lambda m: timedelta(days=30),
        }
        
        for pattern, delta_func in enhanced_patterns.items():
            match = re.search(pattern, query, re.IGNORECASE)
            if match:
                delta = delta_func(match)
                end_time = datetime.utcnow()
                start_time = end_time - delta
                
                return {
                    "start": start_time.isoformat() + "Z",
                    "end": end_time.isoformat() + "Z",
                    "range": str(delta).replace(", 0:00:00", "d" if "day" in str(delta) else "h" if "hour" in str(delta) else "w")
                }
        
        # Default to 24 hours
        end_time = datetime.utcnow()
        start_time = end_time - timedelta(hours=24)
        return {
            "start": start_time.isoformat() + "Z",
            "end": end_time.isoformat() + "Z",
            "range": "24h"
        }
    
    def _remove_duplicate_filters(self, filters: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Remove duplicate filters and merge similar ones"""
        if not filters:
            return filters
        
        # Group by field
        field_groups = {}
        for f in filters:
            field = f["field"]
            if field not in field_groups:
                field_groups[field] = []
            field_groups[field].append(f)
        
        # Process each field group
        cleaned_filters = []
        for field, field_filters in field_groups.items():
            if len(field_filters) == 1:
                cleaned_filters.append(field_filters[0])
            else:
                # Merge multiple filters for same field
                merged = self._merge_field_filters(field, field_filters)
                if merged:
                    cleaned_filters.append(merged)
        
        return cleaned_filters
    
    def _merge_field_filters(self, field: str, filters: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        """Merge multiple filters for the same field"""
        # Collect all values
        equals_values = []
        range_filters = []
        other_filters = []
        
        for f in filters:
            if f["operator"] == "equals":
                equals_values.append(f["value"])
            elif f["operator"] == "terms":
                equals_values.extend(f["value"])
            elif f["operator"] == "range":
                range_filters.append(f)
            else:
                other_filters.append(f)
        
        # Remove duplicates from equals values
        equals_values = list(set(equals_values))
        
        # Return merged filter
        if len(equals_values) > 1:
            return {"field": field, "value": equals_values, "operator": "terms"}
        elif len(equals_values) == 1:
            return {"field": field, "value": equals_values[0], "operator": "equals"}
        elif range_filters:
            return range_filters[0]  # Take first range filter
        elif other_filters:
            return other_filters[0]  # Take first other filter
        
        return None