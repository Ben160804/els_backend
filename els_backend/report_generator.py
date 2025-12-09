"""
Consolidated Report Generator for SIEM Analysis
Extracts key insights and generates comprehensive security reports
"""
from typing import Dict, Any, List
import re
from collections import Counter
from datetime import datetime

class ReportGenerator:
    """Generate consolidated security reports from SIEM data"""
    
    def __init__(self):
        self.ip_pattern = re.compile(r'\b(?:\d{1,3}\.){3}\d{1,3}\b')
    
    def generate_report(self, logs: List[Dict[str, Any]], query_context: str = "") -> Dict[str, Any]:
        """Generate comprehensive report from logs"""
        
        if not logs:
            return {
                "summary": "No data available for report generation",
                "sections": [],
                "charts": []
            }
        
        report = {
            "title": "Security Analysis Report",
            "generated_at": datetime.utcnow().isoformat() + "Z",
            "query_context": query_context,
            "total_events": len(logs),
            "summary": "",
            "sections": [],
            "key_findings": [],
            "charts": []
        }
        
        # Extract all IPs from logs
        attacker_ips = self._extract_attacker_ips(logs)
        agent_ips = self._extract_agent_ips(logs)
        
        # Analyze severity distribution
        severity_analysis = self._analyze_severity(logs)
        
        # Analyze attack patterns
        attack_patterns = self._analyze_attack_patterns(logs)
        
        # Analyze agents/hosts
        agent_analysis = self._analyze_agents(logs)
        
        # Analyze geographic locations
        geo_analysis = self._analyze_geolocation(logs)
        
        # Build summary
        report["summary"] = self._build_summary(
            len(logs), attacker_ips, severity_analysis, attack_patterns
        )
        
        # Add sections
        if attacker_ips:
            report["sections"].append({
                "title": "🎯 Top Attacker IPs",
                "type": "table",
                "data": [
                    {"IP Address": ip, "Attack Count": count, "Percentage": f"{(count/len(logs)*100):.1f}%"}
                    for ip, count in attacker_ips.most_common(10)
                ]
            })
            
            report["key_findings"].append(
                f"Most active attacker IP: {attacker_ips.most_common(1)[0][0]} with {attacker_ips.most_common(1)[0][1]} attacks"
            )
        
        if severity_analysis:
            report["sections"].append({
                "title": "⚠️ Severity Distribution",
                "type": "table",
                "data": [
                    {"Severity Level": level, "Count": count, "Percentage": f"{(count/len(logs)*100):.1f}%"}
                    for level, count in sorted(severity_analysis.items(), key=lambda x: x[0], reverse=True)
                ]
            })
            
            critical_count = sum(count for level, count in severity_analysis.items() if level >= 12)
            if critical_count > 0:
                report["key_findings"].append(
                    f"⚠️ CRITICAL: {critical_count} critical severity alerts detected"
                )
        
        if attack_patterns:
            report["sections"].append({
                "title": "🔍 Attack Patterns",
                "type": "table",
                "data": [
                    {"Attack Type": pattern, "Occurrences": count}
                    for pattern, count in attack_patterns.most_common(10)
                ]
            })
            
            if attack_patterns.most_common(1):
                report["key_findings"].append(
                    f"Most common attack: {attack_patterns.most_common(1)[0][0]} ({attack_patterns.most_common(1)[0][1]} occurrences)"
                )
        
        if agent_analysis:
            most_targeted = agent_analysis.most_common(1)[0]
            most_targeted_ip = agent_ips.get(most_targeted[0], "N/A")
            
            report["sections"].append({
                "title": "🖥️ Most Targeted Devices/Agents",
                "type": "table",
                "data": [
                    {
                        "Agent/Device": agent, 
                        "IP Address": agent_ips.get(agent, "N/A"), 
                        "Alert Count": count,
                        "Percentage": f"{(count/len(logs)*100):.1f}%"
                    }
                    for agent, count in agent_analysis.most_common(10)
                ]
            })
            
            report["key_findings"].append(
                f"🎯 Most targeted device: {most_targeted[0]} ({most_targeted_ip}) with {most_targeted[1]} alerts"
            )
        
        # Add geographic analysis
        if geo_analysis:
            report["sections"].append({
                "title": "🌍 Geographic Distribution",
                "type": "table",
                "data": [
                    {"Location": location, "Attack Count": count, "Percentage": f"{(count/len(logs)*100):.1f}%"}
                    for location, count in geo_analysis.most_common(10)
                ]
            })
            
            if geo_analysis.most_common(1):
                report["key_findings"].append(
                    f"🌍 Most attacks from: {geo_analysis.most_common(1)[0][0]} ({geo_analysis.most_common(1)[0][1]} attacks)"
                )
        
        # Generate chart data
        report["charts"] = self._generate_report_charts(
            attacker_ips, severity_analysis, attack_patterns, agent_analysis
        )
        
        return report
    
    def _extract_attacker_ips(self, logs: List[Dict[str, Any]]) -> Counter:
        """Extract attacker IPs from logs"""
        ips = Counter()
        
        for log in logs:
            # Check common IP fields
            for field in ['data.srcip', 'source.ip', 'srcip', 'data.src_ip']:
                if field in log and log[field]:
                    ips[log[field]] += 1
            
            # Extract IPs from full_log using patterns
            full_log = log.get('full_log', '')
            if full_log:
                # Look for patterns like:
                # - "from 192.168.1.1"
                # - "rhost=192.168.1.1"
                # - "192.168.1.1 failed"
                # - "user@192.168.1.1"
                found_ips = self.ip_pattern.findall(full_log)
                for ip in found_ips:
                    # Filter out local/agent IPs and common non-attacker IPs
                    agent_ip = log.get('agent.ip', '')
                    if (ip != agent_ip and 
                        not ip.startswith('127.') and 
                        not ip.startswith('0.0.0.') and
                        ip != '0.0.0.0'):
                        ips[ip] += 1
        
        return ips
    
    def _extract_agent_ips(self, logs: List[Dict[str, Any]]) -> Dict[str, str]:
        """Map agent names to IPs"""
        agent_map = {}
        for log in logs:
            agent_name = log.get('agent.name')
            agent_ip = log.get('agent.ip')
            if agent_name and agent_ip:
                agent_map[agent_name] = agent_ip
        return agent_map
    
    def _analyze_severity(self, logs: List[Dict[str, Any]]) -> Dict[int, int]:
        """Analyze severity level distribution"""
        severity = Counter()
        for log in logs:
            level = log.get('rule.level')
            if level is not None:
                severity[int(level)] += 1
        return dict(severity)
    
    def _analyze_attack_patterns(self, logs: List[Dict[str, Any]]) -> Counter:
        """Identify attack patterns from rule descriptions"""
        patterns = Counter()
        
        keywords = [
            'authentication failure', 'failed login', 'brute force',
            'SQL injection', 'XSS', 'malware', 'intrusion',
            'unauthorized', 'privilege escalation', 'sudo',
            'ssh', 'pam', 'firewall', 'scan', 'exploit'
        ]
        
        for log in logs:
            desc = log.get('rule.description', '').lower()
            groups = log.get('rule.groups', '').lower()
            
            for keyword in keywords:
                if keyword in desc or keyword in groups:
                    patterns[keyword.title()] += 1
        
        return patterns
    
    def _analyze_agents(self, logs: List[Dict[str, Any]]) -> Counter:
        """Analyze which agents/hosts are most affected"""
        agents = Counter()
        for log in logs:
            agent = log.get('agent.name')
            if agent:
                agents[agent] += 1
        return agents
    
    def _analyze_geolocation(self, logs: List[Dict[str, Any]]) -> Counter:
        """Analyze geographic distribution of attacks"""
        locations = Counter()
        for log in logs:
            country = log.get('GeoLocation.country_name')
            city = log.get('GeoLocation.city_name')
            
            if country:
                location = f"{country}"
                if city:
                    location = f"{city}, {country}"
                locations[location] += 1
        
        return locations
    
    def _build_summary(self, total: int, attacker_ips: Counter, 
                      severity: Dict[int, int], patterns: Counter) -> str:
        """Build executive summary"""
        summary_parts = []
        
        summary_parts.append(f"Analyzed {total:,} security events.")
        
        if attacker_ips:
            unique_ips = len(attacker_ips)
            summary_parts.append(f"Detected {unique_ips} unique attacker IP(s).")
        
        critical = sum(count for level, count in severity.items() if level >= 12)
        high = sum(count for level, count in severity.items() if 8 <= level < 12)
        
        if critical > 0:
            summary_parts.append(f"⚠️ {critical} CRITICAL severity alerts require immediate attention.")
        if high > 0:
            summary_parts.append(f"{high} HIGH severity alerts detected.")
        
        if patterns:
            top_pattern = patterns.most_common(1)[0]
            summary_parts.append(f"Primary threat: {top_pattern[0]} ({top_pattern[1]} occurrences).")
        
        return " ".join(summary_parts)
    
    def _generate_report_charts(self, attacker_ips: Counter, severity: Dict[int, int],
                                patterns: Counter, agents: Counter) -> List[Dict[str, Any]]:
        """Generate chart data for report"""
        charts = []
        
        # Top Attacker IPs chart
        if attacker_ips:
            charts.append({
                "type": "bar",
                "title": "Top 10 Attacker IPs",
                "data": [
                    {"label": ip, "value": count}
                    for ip, count in attacker_ips.most_common(10)
                ]
            })
        
        # Severity distribution chart
        if severity:
            severity_labels = {
                range(0, 5): "Low",
                range(5, 8): "Medium",
                range(8, 12): "High",
                range(12, 16): "Critical"
            }
            
            severity_grouped = Counter()
            for level, count in severity.items():
                for level_range, label in severity_labels.items():
                    if level in level_range:
                        severity_grouped[label] += count
            
            charts.append({
                "type": "pie",
                "title": "Severity Distribution",
                "data": [
                    {"label": label, "value": count}
                    for label, count in severity_grouped.items()
                ]
            })
        
        # Attack patterns chart
        if patterns:
            charts.append({
                "type": "bar",
                "title": "Top Attack Patterns",
                "data": [
                    {"label": pattern, "value": count}
                    for pattern, count in patterns.most_common(10)
                ]
            })
        
        # Top affected hosts
        if agents:
            charts.append({
                "type": "bar",
                "title": "Most Affected Hosts",
                "data": [
                    {"label": agent, "value": count}
                    for agent, count in agents.most_common(10)
                ]
            })
        
        return charts
