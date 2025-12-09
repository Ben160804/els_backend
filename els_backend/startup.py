#!/usr/bin/env python3
"""
Railway startup script - spaCy is REQUIRED for NLP functionality
"""
import subprocess
import sys
import os
import time

def download_spacy_model():
    """Download spaCy model - REQUIRED for NLP functionality"""
    try:
        import spacy
        # Try to load the model
        spacy.load("en_core_web_sm")
        print("✅ spaCy model already available")
        return True
    except (ImportError, OSError):
        print("📥 Downloading spaCy model (required for NLP)...")
        
        # Try multiple approaches to download the model
        attempts = [
            # Method 1: Standard spaCy download (most reliable)
            [sys.executable, "-m", "spacy", "download", "en_core_web_sm"],
            # Method 2: Direct pip install with correct URL
            [sys.executable, "-m", "pip", "install", 
             "https://github.com/explosion/spacy-models/releases/download/en_core_web_sm-3.7.1/en_core_web_sm-3.7.1-py3-none-any.whl",
             "--no-cache-dir"],
            # Method 3: Install via pip package name
            [sys.executable, "-m", "pip", "install", 
             "https://files.pythonhosted.org/packages/source/e/en-core-web-sm/en_core_web_sm-3.7.1.tar.gz",
             "--no-cache-dir"]
        ]
        
        for i, cmd in enumerate(attempts, 1):
            try:
                print(f"🔄 Attempt {i}: {' '.join(cmd[:4])}...")
                subprocess.run(cmd, check=True, timeout=600)  # 10 minute timeout
                
                # Verify the model works
                import spacy
                spacy.load("en_core_web_sm")
                print(f"✅ spaCy model downloaded successfully (method {i})")
                return True
                
            except (subprocess.CalledProcessError, subprocess.TimeoutExpired, OSError) as e:
                print(f"❌ Method {i} failed: {e}")
                if i < len(attempts):
                    print("🔄 Trying next method...")
                    time.sleep(2)
                
        print("❌ CRITICAL: Could not download spaCy model")
        print("❌ NLP functionality requires spaCy model - cannot start")
        return False

def start_app():
    """Start the FastAPI application"""
    import uvicorn
    from main import app
    
    port = int(os.environ.get("PORT", 8000))
    host = "0.0.0.0"
    
    print(f"🚀 Starting SIEM NLP Backend on {host}:{port}")
    
    uvicorn.run(
        app,
        host=host,
        port=port,
        log_level="info",
        access_log=True
    )

if __name__ == "__main__":
    print("🔧 Initializing SIEM NLP Backend...")
    print("⚠️  spaCy NLP model is REQUIRED - will not start without it")
    print(f"🐍 Python version: {sys.version}")
    
    # Download spaCy model - REQUIRED
    if download_spacy_model():
        print("✅ All dependencies ready - starting application")
        start_app()
    else:
        print("❌ FAILED: Cannot start without spaCy NLP model")
        print("💡 Manual fix: python -m spacy download en_core_web_sm")
        sys.exit(1)