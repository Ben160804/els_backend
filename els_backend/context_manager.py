from typing import Dict, Any, Optional
from datetime import datetime, timedelta
import json

class ContextManager:
    """Manage session state and conversation context"""
    
    def __init__(self):
        self.sessions = {}
        self.session_timeout = timedelta(hours=2)
    
    def create_session(self, session_token: str, connector, schema_service):
        """Create new session"""
        self.sessions[session_token] = {
            "connector": connector,
            "schema_service": schema_service,
            "created_at": datetime.utcnow(),
            "last_activity": datetime.utcnow(),
            "context": {
                "last_query": None,
                "last_dsl": None,
                "last_parsed": None,
                "active_filters": [],
                "active_entities": {},
                "query_history": []
            }
        }
    
    def get_session(self, session_token: str) -> Optional[Dict[str, Any]]:
        """Get session data"""
        session = self.sessions.get(session_token)
        
        if not session:
            return None
        
        # Check if session expired
        if datetime.utcnow() - session["last_activity"] > self.session_timeout:
            del self.sessions[session_token]
            return None
        
        # Update activity
        session["last_activity"] = datetime.utcnow()
        return session
    
    def update_context(self, session_token: str, updates: Dict[str, Any]):
        """Update session context"""
        session = self.get_session(session_token)
        if not session:
            return False
        
        context = session["context"]
        
        # Update fields
        for key, value in updates.items():
            if key in context:
                context[key] = value
        
        # Add to history
        if "last_query" in updates:
            context["query_history"].append({
                "timestamp": datetime.utcnow().isoformat(),
                "query": updates["last_query"],
                "dsl": updates.get("last_dsl")
            })
            
            # Keep only last 10 queries
            if len(context["query_history"]) > 10:
                context["query_history"] = context["query_history"][-10:]
        
        return True
    
    def get_context(self, session_token: str) -> Optional[Dict[str, Any]]:
        """Get session context"""
        session = self.get_session(session_token)
        if not session:
            return None
        return session["context"]
    
    def clear_context(self, session_token: str):
        """Clear session context"""
        session = self.get_session(session_token)
        if session:
            session["context"] = {
                "last_query": None,
                "last_dsl": None,
                "last_parsed": None,
                "active_filters": [],
                "active_entities": {},
                "query_history": []
            }
    
    def delete_session(self, session_token: str):
        """Delete session"""
        if session_token in self.sessions:
            del self.sessions[session_token]
    
    def cleanup_expired_sessions(self):
        """Clean up expired sessions"""
        now = datetime.utcnow()
        expired = []
        
        for token, session in self.sessions.items():
            if now - session["last_activity"] > self.session_timeout:
                expired.append(token)
        
        for token in expired:
            del self.sessions[token]
        
        return len(expired)