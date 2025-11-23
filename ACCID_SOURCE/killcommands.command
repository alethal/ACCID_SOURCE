#!/bin/bash
# Kill any processes running on these ports
for port in 9847 9848 8000 8888 5173; do
  pid=$(sudo lsof -t -i:$port 2>/dev/null)
  if [ -n "$pid" ]; then
    echo "Killing process on port $port (PID: $pid)"
    sudo kill -9 $pid
  else
    echo "No process found on port $port"
  fi
done

# Clear Python cache for clean restart (ACCID directory only)
echo "Clearing ACCID Python cache..."
rm -rf __pycache__
find . -maxdepth 3 -name "*.pyc" -delete 2>/dev/null
find . -maxdepth 3 -name "__pycache__" -type d -exec rm -rf {} + 2>/dev/null
echo "ACCID Python cache cleared"
