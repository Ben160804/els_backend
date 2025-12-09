FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for spaCy and compilation
RUN apt-get update && apt-get install -y \
    gcc \
    g++ \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements first for better Docker layer caching
COPY requirements.txt .

# Install Python dependencies with optimizations
RUN pip install --upgrade pip setuptools wheel && \
    pip install --no-cache-dir --timeout=1000 -r requirements.txt

# Copy application code
COPY *.py .

# Create directory for spaCy models (will be downloaded at runtime)
RUN mkdir -p /root/.local/share/spacy

# Expose port
EXPOSE 8000

# Health check with longer timeout for spaCy model loading
HEALTHCHECK --interval=60s --timeout=30s --start-period=120s --retries=3 \
  CMD python -c "import httpx; httpx.get('http://localhost:8000/health', timeout=10)" || exit 1

# Run application (startup.py handles spaCy model download)
CMD ["python", "startup.py"]