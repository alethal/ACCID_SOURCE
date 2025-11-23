#!/bin/bash

# ACCID Linux Executable Builder
# Run this on a Linux machine to create the Linux executable

set -e  # Exit on error

# Change to parent directory (ACCID_SINGLE root)
cd "$(dirname "$0")/.."

echo "========================================"
echo "  ACCID Linux Executable Builder"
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
echo "Building Linux executable with PyInstaller..."
python build_executable.py

# Copy to executables/linux
echo ""
echo "Copying executable to executables/linux..."
mkdir -p executables/linux

# PyInstaller creates dist/ACCID on Linux
if [ -d "dist/ACCID" ]; then
    cp -r dist/ACCID executables/linux/

    # Make sure the executable is executable
    chmod +x executables/linux/ACCID/ACCID

    echo ""
    echo "========================================"
    echo "  Build Complete!"
    echo "========================================"
    echo ""
    echo "Linux executable created at:"
    echo "  executables/linux/ACCID/"
    echo ""
    echo "To run ACCID:"
    echo "  cd executables/linux/ACCID"
    echo "  ./ACCID"
    echo ""
else
    echo "ERROR: dist/ACCID not found!"
    exit 1
fi
