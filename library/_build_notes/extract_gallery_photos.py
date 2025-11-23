#!/usr/bin/env python3
"""
Extract photos from ACCID Gallery gallery-data.json for import into HTML Builder

Usage:
  python extract_gallery_photos.py /path/to/gallery-data.json

This will create a photos_only.json file with just the photos array.
"""

import json
import sys
from pathlib import Path

if len(sys.argv) < 2:
    print("Usage: python extract_gallery_photos.py /path/to/gallery-data.json")
    sys.exit(1)

gallery_data_path = Path(sys.argv[1])

if not gallery_data_path.exists():
    print(f"Error: File not found: {gallery_data_path}")
    sys.exit(1)

# Read gallery data
with open(gallery_data_path, 'r') as f:
    gallery_data = json.load(f)

# Extract photos
photos = gallery_data.get('photos', [])

if not photos:
    print("Warning: No photos found in gallery-data.json")
    sys.exit(1)

# Write photos only
output_path = gallery_data_path.parent / 'photos_only.json'
with open(output_path, 'w') as f:
    json.dump(photos, f, indent=2)

print(f"✅ Extracted {len(photos)} photos")
print(f"📁 Saved to: {output_path}")
print("\nNext steps:")
print("1. Open your HTML Builder project in edit mode (?edit=1)")
print("2. Click the '📥 Import JSON' button")
print("3. Select 'ACCID Gallery' as the import type")
print(f"4. Copy and paste the contents of {output_path.name}")
print("5. Preview and import!")
print("\nEach photo will become an individual image module with:")
print("  - Full metadata preserved")
print("  - Semantic tags (location, mood, faces, day, etc.)")
print("  - Spatial positioning (if using Spatial Mode)")
print("  - 3-column responsive grid layout")
