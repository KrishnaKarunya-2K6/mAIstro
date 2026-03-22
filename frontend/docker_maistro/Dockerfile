# Base Python Image
FROM python:3.10-slim

# Install Linux dependencies
RUN apt-get update && apt-get install -y \
    git \
    curl \
    wget \
    build-essential \
    cmake \
    python3-dev \
    && rm -rf /var/lib/apt/lists/*

# Create folder for service code (NOT overwritten by volume)
WORKDIR /service

# Copy Python requirements
COPY requirements.txt /service/

# Install Python dependencies
RUN pip install --no-cache-dir -r /service/requirements.txt

# Copy service file (safe from volume overwrite)
COPY maistro_service.py /service/maistro_service.py

# Copy startup script
COPY start.sh /service/start.sh
RUN chmod +x /service/start.sh

# Workspace will be mounted at /app (do not copy here)
# EXPOSE port for Flask
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:5000/health || exit 1

# Start the service
CMD ["/service/start.sh"]
