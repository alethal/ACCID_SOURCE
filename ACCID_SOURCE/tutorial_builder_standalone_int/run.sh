#!/bin/bash

# Tutorial Builder Standalone Runner
echo "🎯 Starting Tutorial Builder..."

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required but not installed."
    exit 1
fi

# Check if pip is installed
if ! command -v pip3 &> /dev/null; then
    echo "❌ pip3 is required but not installed."
    exit 1
fi

# Install dependencies if requirements.txt exists
if [ -f "requirements.txt" ]; then
    echo "📦 Installing dependencies..."
    pip3 install -r requirements.txt
fi

# Create data directory if it doesn't exist
mkdir -p data

# Start the server
echo "🚀 Starting server on http://localhost:9847"
echo "📚 Create tutorials and access them at: http://[project-name].localhost:9847"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

python3 app.py
