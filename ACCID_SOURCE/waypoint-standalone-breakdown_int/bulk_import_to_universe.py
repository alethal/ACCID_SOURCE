#!/usr/bin/env python3
"""
Bulk import iFixit galleries to Waypoint Universe
Uses existing /api/waypoint-universe/import endpoint
"""

import json
import requests
from pathlib import Path

ACCID_URL = "http://localhost:9847"
IMPORT_ENDPOINT = f"{ACCID_URL}/api/waypoint-universe/import"

def import_gallery(gallery_file):
    """Import a single gallery using existing API"""
    with open(gallery_file, 'r') as f:
        gallery_data = json.load(f)

    gallery_id = gallery_file.stem

    payload = {
        "gallery_data": gallery_data,
        "gallery_id": gallery_id,
        "user_id": "ifixit-seed"
    }

    try:
        response = requests.post(IMPORT_ENDPOINT, json=payload)
        return response.json()
    except Exception as e:
        return {"success": False, "error": str(e)}

def main():
    # Point to the backup folder
    guides_dir = Path("/Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/_BACKUPS/ifixit-galleries")

    print("🌱 Bulk Importing to Waypoint Galaxy...")
    print(f"🎯 Target: {ACCID_URL}")
    print(f"📂 Source: {guides_dir}\n")

    gallery_files = list(guides_dir.glob("*.json"))

    if not gallery_files:
        print("❌ No galleries found!")
        return

    success_count = 0
    total_waypoints = 0

    for gallery_file in gallery_files:
        print(f"📤 Importing {gallery_file.name}...")

        result = import_gallery(gallery_file)

        if result.get("success"):
            success_count += 1
            stats = result.get("results", {})
            new_wp = stats.get("new_waypoints", 0)
            merged_wp = stats.get("waypoints_merged", 0)
            total_waypoints += new_wp

            print(f"   ✅ Success! {new_wp} new, {merged_wp} merged")
        else:
            error = result.get("error", "Unknown error")
            print(f"   ❌ Failed: {error}")

    print(f"\n{'='*50}")
    print(f"🌟 Import Complete!")
    print(f"   Galleries imported: {success_count}/{len(gallery_files)}")
    print(f"   Total waypoints: {total_waypoints}")
    print(f"\n🌌 Check universe at: {ACCID_URL}/waypoint-universe")

if __name__ == '__main__':
    main()
