#!/bin/bash

echo "Starting mAIstro service container..."

# Ensure workspace is present
if [ ! -d "/workspace" ]; then
    echo "⚠️ WARNING: /workspace directory not found!"
    mkdir -p /workspace
fi

# Move to service directory
cd /service

echo "Running mAIstro Flask backend..."
python3 maistro_service.py
