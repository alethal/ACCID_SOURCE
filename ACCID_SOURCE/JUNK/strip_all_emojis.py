#!/usr/bin/env python3
"""
DELETE ALL emojis from Python files. No replacement, just removal.
Creates .bak backups before modifying files.
"""

import os
import re
import sys
from pathlib import Path

# Regex to catch ANY emoji (Unicode ranges)
EMOJI_PATTERN = re.compile(
    "["
    "\U0001F600-\U0001F64F"  # emoticons
    "\U0001F300-\U0001F5FF"  # symbols & pictographs
    "\U0001F680-\U0001F6FF"  # transport & map symbols
    "\U0001F1E0-\U0001F1FF"  # flags
    "\U00002702-\U000027B0"  # dingbats
    "\U000024C2-\U0001F251"  # enclosed characters
    "\U0001F900-\U0001F9FF"  # supplemental symbols
    "\U0001FA00-\U0001FA6F"  # chess symbols
    "\U00002600-\U000026FF"  # misc symbols
    "]+",
    flags=re.UNICODE
)

def remove_emojis(text):
    """Delete all emojis. No replacement."""
    return EMOJI_PATTERN.sub('', text)

def process_file(filepath):
    """Process a single Python file."""
    try:
        # Read file
        with open(filepath, 'r', encoding='utf-8') as f:
            original = f.read()
        
        # Check if it has emojis
        if not EMOJI_PATTERN.search(original):
            return False  # No emojis, skip
        
        # Remove emojis (no replacement)
        cleaned = remove_emojis(original)
        
        # Create backup
        backup_path = str(filepath) + '.bak'
        with open(backup_path, 'w', encoding='utf-8') as f:
            f.write(original)
        
        # Write cleaned version
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(cleaned)
        
        print(f"✓ Cleaned: {filepath}")
        return True
        
    except Exception as e:
        print(f"✗ Failed: {filepath} - {e}")
        return False

def main():
    if len(sys.argv) < 2:
        print("Usage: python strip_all_emojis.py <directory>")
        print("Example: python strip_all_emojis.py /path/to/ACCID_SINGLE")
        sys.exit(1)
    
    root_dir = Path(sys.argv[1])
    
    if not root_dir.exists():
        print(f"Error: Directory not found: {root_dir}")
        sys.exit(1)
    
    print(f"Scanning for Python files in: {root_dir}")
    print("-" * 60)
    
    # Find all .py files
    py_files = list(root_dir.rglob("*.py"))
    
    if not py_files:
        print("No Python files found!")
        sys.exit(1)
    
    print(f"Found {len(py_files)} Python files")
    print("Processing...")
    print("-" * 60)
    
    # Process each file
    cleaned_count = 0
    for filepath in py_files:
        if process_file(filepath):
            cleaned_count += 1
    
    print("-" * 60)
    print(f"Complete! Cleaned {cleaned_count} files")
    print(f"Backups saved as *.bak files")
    print("\nTo restore from backups:")
    print("  find . -name '*.bak' | while read f; do mv \"$f\" \"${f%.bak}\"; done")

if __name__ == "__main__":
    main() sh