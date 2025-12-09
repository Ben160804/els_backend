import httpx
from typing import Dict, Any, List, Optional
import base64
import json

class SIEMConnector:
    """Handle connections and queries to Wazuh/Elasticsearch SIEM"""
    
    def __init__(self, url: str, auth_type: str, credentials: Dict[str, str]):
        self.url = url.rstrip("/")
        self.auth_type = auth_type
        self.credentials = credentials
        self.headers = self._build_headers()
        self.timeout = 30.0
        self.max_retries = 3
    
    def _build_headers(self) -> Dict[str, str]:
        """Build authentication headers"""
        headers = {
            "Content-Type": "application/json"
        }
        
        if self.auth_type == "basic":
            username = self.credentials.get("username")
            password = self.credentials.get("password")
            auth_str = f"{username}:{password}"
            b64_auth = base64.b64encode(auth_str.encode()).decode()
            headers["Authorization"] = f"Basic {b64_auth}"
        
        elif self.auth_type == "api_key":
            api_key = self.credentials.get("api_key")
            headers["Authorization"] = f"ApiKey {api_key}"
        
        elif self.auth_type == "token":
            token = self.credentials.get("token")
            headers["Authorization"] = f"Bearer {token}"
        
        return headers
    
    async def test_connection(self) -> bool:
        """Test connection to SIEM"""
        try:
            print(f"🔍 [VERBOSE] Testing connection to: {self.url}")
            print(f"🔍 [VERBOSE] Auth type: {self.auth_type}")
            print(f"🔍 [VERBOSE] Headers: {dict((k, '***' if k == 'Authorization' else v) for k, v in self.headers.items())}")
            print(f"🔍 [VERBOSE] Timeout: {self.timeout}s")
            
            async with httpx.AsyncClient(timeout=self.timeout, verify=False) as client:
                # Try multiple endpoints to test connection
                test_endpoints = [
                    f"{self.url}/_cluster/health",
                    f"{self.url}/",
                    f"{self.url}/_cat/indices",
                    f"{self.url}/wazuh-alerts-4.x-*/_search"
                ]
                
                for endpoint in test_endpoints:
                    try:
                        print(f"🔍 [VERBOSE] Trying endpoint: {endpoint}")
                        
                        if "_search" in endpoint:
                            # Use POST for search endpoint with minimal query
                            response = await client.post(
                                endpoint,
                                headers=self.headers,
                                json={"size": 0}
                            )
                        else:
                            response = await client.get(
                                endpoint,
                                headers=self.headers
                            )
                        
                        print(f"🔍 [VERBOSE] Response status: {response.status_code}")
                        print(f"🔍 [VERBOSE] Response body: {response.text[:200]}")
                        
                        if response.status_code in [200, 201]:
                            print(f"✅ [VERBOSE] Connection test successful with endpoint: {endpoint}")
                            return True
                        elif response.status_code == 401:
                            print(f"❌ [VERBOSE] Authentication failed (401)")
                            return False
                        else:
                            print(f"⚠️ [VERBOSE] Endpoint {endpoint} returned {response.status_code}, trying next...")
                            continue
                            
                    except Exception as endpoint_error:
                        print(f"⚠️ [VERBOSE] Endpoint {endpoint} failed: {endpoint_error}, trying next...")
                        continue
                
                print(f"❌ [VERBOSE] All endpoints failed")
                return False
                
        except httpx.ConnectError as e:
            print(f"❌ [VERBOSE] Connection error - cannot reach {self.url}: {e}")
            return False
        except httpx.TimeoutException as e:
            print(f"❌ [VERBOSE] Timeout error - {self.url} took too long to respond: {e}")
            return False
        except Exception as e:
            print(f"❌ [VERBOSE] Connection test failed with exception: {type(e).__name__}: {e}")
            import traceback
            print(f"❌ [VERBOSE] Traceback: {traceback.format_exc()}")
            return False
    
    async def get_indices(self) -> List[str]:
        """Get list of available indices"""
        try:
            async with httpx.AsyncClient(timeout=self.timeout, verify=False) as client:
                response = await client.get(
                    f"{self.url}/_cat/indices?format=json",
                    headers=self.headers
                )
                
                if response.status_code == 200:
                    indices_data = response.json()
                    # Filter for Wazuh and SIEM indices
                    indices = []
                    wazuh_indices = []
                    
                    for idx in indices_data:
                        index_name = idx["index"]
                        if not index_name.startswith("."):
                            if "wazuh" in index_name.lower():
                                wazuh_indices.append(index_name)
                            elif any(pattern in index_name.lower() for pattern in ["alert", "log", "event"]):
                                indices.append(index_name)
                    
                    # Prioritize Wazuh indices
                    all_indices = wazuh_indices + indices
                    return all_indices[:20]  # Limit to 20 indices
                return []
        except Exception as e:
            print(f"Error getting indices: {e}")
            return []
    
    def get_universal_index_pattern(self) -> str:
        """Get appropriate index pattern for any SIEM platform"""
        # Universal fallback - works with any Elasticsearch-based system
        return "*"
    
    async def get_mapping(self, index: str) -> Dict[str, Any]:
        """Get index mapping"""
        try:
            async with httpx.AsyncClient(timeout=self.timeout, verify=False) as client:
                response = await client.get(
                    f"{self.url}/{index}/_mapping",
                    headers=self.headers
                )
                
                if response.status_code == 200:
                    mapping_data = response.json()
                    # Extract properties from mapping
                    if index in mapping_data:
                        return mapping_data[index].get("mappings", {})
                return {}
        except Exception as e:
            print(f"Error getting mapping for {index}: {e}")
            return {}
    
    async def execute_query(self, dsl: Dict[str, Any], index: str = "*") -> Dict[str, Any]:
        """Execute Elasticsearch DSL query"""
        print(f"🚀 Executing query on index: {index}")
        print(f"📊 Query size limit: {dsl.get('size', 'unlimited')}")
        
        retry_count = 0
        last_error = None
        
        while retry_count < self.max_retries:
            try:
                async with httpx.AsyncClient(timeout=self.timeout, verify=False) as client:
                    response = await client.post(
                        f"{self.url}/{index}/_search",
                        headers=self.headers,
                        json=dsl
                    )
                    
                    if response.status_code == 200:
                        result = response.json()
                        total_hits = result.get("hits", {}).get("total", {})
                        if isinstance(total_hits, dict):
                            hit_count = total_hits.get("value", 0)
                        else:
                            hit_count = total_hits
                        print(f"✅ Query successful! Found {hit_count} results")
                        return result
                    elif response.status_code == 400:
                        # Bad request - don't retry
                        error_data = response.json()
                        raise Exception(f"Query error: {error_data.get('error', {}).get('reason', 'Unknown error')}")
                    else:
                        last_error = f"HTTP {response.status_code}: {response.text}"
                        retry_count += 1
            except httpx.TimeoutException:
                last_error = "Query timeout"
                retry_count += 1
            except Exception as e:
                raise e
        
        raise Exception(f"Query failed after {self.max_retries} retries: {last_error}")
    
    async def estimate_count(self, dsl: Dict[str, Any], index: str = "*") -> Optional[int]:
        """Estimate result count for query"""
        try:
            # Create count query
            count_dsl = {
                "query": dsl.get("query", {"match_all": {}}),
                "size": 0,
                "track_total_hits": True
            }
            
            result = await self.execute_query(count_dsl, index)
            total = result.get("hits", {}).get("total", {})
            
            if isinstance(total, dict):
                return total.get("value", 0)
            return total
        except Exception as e:
            print(f"Error estimating count: {e}")
            return None
    
    async def scroll_query(self, dsl: Dict[str, Any], index: str = "*", scroll_size: int = 1000):
        """Execute scrolling query for large result sets"""
        try:
            # Initialize scroll
            scroll_dsl = dsl.copy()
            scroll_dsl["size"] = scroll_size
            
            async with httpx.AsyncClient(timeout=self.timeout, verify=False) as client:
                response = await client.post(
                    f"{self.url}/{index}/_search?scroll=2m",
                    headers=self.headers,
                    json=scroll_dsl
                )
                
                if response.status_code != 200:
                    raise Exception(f"Scroll init failed: {response.text}")
                
                result = response.json()
                scroll_id = result.get("_scroll_id")
                hits = result.get("hits", {}).get("hits", [])
                
                # Yield first batch
                for hit in hits:
                    yield hit
                
                # Continue scrolling
                while len(hits) > 0:
                    response = await client.post(
                        f"{self.url}/_search/scroll",
                        headers=self.headers,
                        json={"scroll": "2m", "scroll_id": scroll_id}
                    )
                    
                    if response.status_code != 200:
                        break
                    
                    result = response.json()
                    scroll_id = result.get("_scroll_id")
                    hits = result.get("hits", {}).get("hits", [])
                    
                    for hit in hits:
                        yield hit
                
                # Clear scroll
                if scroll_id:
                    await client.delete(
                        f"{self.url}/_search/scroll",
                        headers=self.headers,
                        json={"scroll_id": scroll_id}
                    )
        
        except Exception as e:
            print(f"Scroll query error: {e}")
            raise e
    
    async def aggregate_query(self, dsl: Dict[str, Any], index: str = "*") -> Dict[str, Any]:
        """Execute aggregation query"""
        return await self.execute_query(dsl, index)    

    async def detect_best_index_pattern(self) -> str:
        """Universally detect the best index pattern for any SIEM platform"""
        try:
            # Hardcoded for Wazuh at 172.16.0.48:9200
            print("🎯 Using hardcoded Wazuh index pattern: wazuh-alerts-4.x-*")
            return "wazuh-alerts-4.x-*"
            
            indices = await self.get_indices()
            if not indices:
                return "*"  # Universal fallback
            
            # SIEM Platform Detection Patterns
            siem_patterns = {
                # Wazuh patterns - try specific date patterns first
                "wazuh": [
                    "wazuh-alerts-4.x-*",
                    "wazuh-alerts-*",
                    "wazuh-alerts-4.*", 
                    "wazuh-*"
                ],
                # Elastic Security patterns
                "elastic": [
                    ".siem-signals-*",
                    "logs-*",
                    "metrics-*",
                    "apm-*"
                ],
                # Generic security patterns
                "security": [
                    "*alert*",
                    "*security*",
                    "*log*",
                    "*event*"
                ],
                # Splunk-style patterns (if using Elasticsearch backend)
                "splunk": [
                    "splunk-*",
                    "summary-*"
                ],
                # Generic patterns
                "generic": [
                    "logstash-*",
                    "filebeat-*",
                    "winlogbeat-*"
                ]
            }
            
            # Try each SIEM type in order of specificity
            for siem_type, patterns in siem_patterns.items():
                for pattern in patterns:
                    pattern_regex = pattern.replace("*", ".*").replace("-", r"\-")
                    import re
                    matching_indices = [idx for idx in indices if re.match(pattern_regex, idx, re.IGNORECASE)]
                    if matching_indices:
                        print(f"Detected {siem_type.upper()} SIEM with pattern: {pattern}")
                        print(f"Matching indices: {matching_indices[:5]}")
                        return pattern
            
            # If no patterns match, use the most common index
            # Prioritize indices with security-related names
            security_indices = [idx for idx in indices if any(term in idx.lower() 
                             for term in ['alert', 'security', 'log', 'event', 'audit'])]
            
            if security_indices:
                # Use the first security-related index
                return security_indices[0]
            
            # Final universal fallback
            return "*"
            
        except Exception as e:
            print(f"Error detecting index pattern: {e}")
            return "*"  # Universal safe default    

    async def test_index_patterns(self) -> Dict[str, int]:
        """Test different index patterns to see which ones have data"""
        patterns_to_test = [
            "wazuh-alerts-4.x-*",
            "wazuh-alerts-*", 
            "wazuh-*",
            "*alerts*",
            "*"
        ]
        
        results = {}
        for pattern in patterns_to_test:
            try:
                # Simple count query
                count_query = {
                    "query": {"match_all": {}},
                    "size": 0,
                    "track_total_hits": True
                }
                
                result = await self.execute_query(count_query, pattern)
                total = result.get("hits", {}).get("total", {})
                if isinstance(total, dict):
                    count = total.get("value", 0)
                else:
                    count = total
                
                results[pattern] = count
                print(f"Pattern '{pattern}': {count} documents")
                
            except Exception as e:
                results[pattern] = 0
                print(f"Pattern '{pattern}': Error - {e}")
        
        return results