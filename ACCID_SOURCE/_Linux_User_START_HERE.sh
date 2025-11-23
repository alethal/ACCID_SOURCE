#!/bin/bash
# Launch ACCID on Linux

ACCID_ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ACCID_ROOT"

chmod +x "executables/linux/ACCID/ACCID"

echo "🚀 Starting ACCID..."
"./executables/linux/ACCID/ACCID" &

sleep 2

if command -v xdg-open > /dev/null; then
    xdg-open "http://localhost:9847"
else
    echo "📍 Open http://localhost:9847 in your browser"
fi
y