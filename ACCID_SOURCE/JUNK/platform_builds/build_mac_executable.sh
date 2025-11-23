#!/bin/bash

# ACCID Mac Executable Builder
# Run this on a Mac to create the Mac PyInstaller executable

set -e  # Exit on error

# Change to parent directory (ACCID_SINGLE root)
cd "$(dirname "$0")/.."

echo "========================================"
echo "  ACCID Mac Executable Builder"
echo "========================================"
echo ""

# Check if Python is available
if ! command -v python3 &> /dev/null; then
    echo "ERROR: Python3 not found! Please install Python 3.12+"
    exit 1
fi

echo "Using Python: $(python3 --version)"

# Check if venv exists
if [ ! -d ".venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv .venv
fi

# Activate venv
echo "Activating virtual environment..."
source .venv/bin/activate

# Install/upgrade requirements
echo "Installing requirements..."
python -m pip install --upgrade pip wheel setuptools
python -m pip install -r requirements.txt

# Run PyInstaller build
echo ""
echo "Building Mac executable with PyInstaller..."
python build_executable.py

# Copy to executables/mac
echo ""
echo "Copying executable to executables/mac..."
mkdir -p executables/mac

# PyInstaller creates dist/ACCID on Mac
if [ -d "dist/ACCID" ]; then
    cp -r dist/ACCID executables/mac/

    # Make sure the executable is executable
    chmod +x executables/mac/ACCID/ACCID

    echo ""
    echo "========================================"
    echo "  Build Complete!"
    echo "========================================"
    echo ""
    echo "Mac executable created at:"
    echo "  executables/mac/ACCID/"
    echo ""
    echo "Next step: Create user launcher"
    echo "  cd platform_builds/user_launchers"
    echo "  ./create_macos_launcher.sh"
    echo ""
else
    echo "ERROR: dist/ACCID not found!"
    exit 1
fi
