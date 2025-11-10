#!/bin/bash
# Quick start script for TAU Use Case Advisor

echo "🚀 Starting TAU Marketing AI Use Case Advisor..."
echo ""
echo "📍 Local URL: http://localhost:8000"
echo "📍 Network URL: http://$(ipconfig getifaddr en0 2>/dev/null || hostname):8000"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

python3 -m http.server 8000
