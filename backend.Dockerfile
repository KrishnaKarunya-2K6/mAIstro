# Use your prebuilt mAIstro image as base (already has Python 3.11, Flask, FastAPI)
FROM maistro_env:v1.0

# Install ONLY supervisord for process management
RUN apt-get update && apt-get install -y \
    supervisor \
    && rm -rf /var/lib/apt/lists/*

# Create application directories
WORKDIR /app

# Copy application files
COPY frontend/python_backend/main.py /app/main.py
COPY frontend/docker_maistro/maistro_service.py /app/maistro_service.py
COPY backend/mAIstro_tools.py /workspace/mAIstro_tools.py

# Copy supervisord configuration
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

# Create necessary directories
RUN mkdir -p /workspace /app/output /var/log/supervisor

# Set workspace in PATH so maistro_service can import tools
ENV PYTHONPATH="/workspace:${PYTHONPATH}"

# Expose ports
EXPOSE 8000 5000 8888

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD curl -f http://localhost:8000/ && curl -f http://localhost:5000/health || exit 1

# Start supervisord
CMD ["/usr/bin/supervisord", "-c", "/etc/supervisor/conf.d/supervisord.conf"]
