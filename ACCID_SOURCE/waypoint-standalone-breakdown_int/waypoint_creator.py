"""
Waypoint Creator - FINAL VERSION
Matches the exact gallery_data.json schema
"""

import json
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional

class WaypointCreator:
    """Creates galleries matching the final schema"""

    def __init__(self):
        self.gallery = {
            "metadata": {
                "title": "",
                "subtitle": "",
                "created": datetime.now().strftime("%Y-%m-%d"),
                "gallery_id": "",
                "source": "waypoint-creator"
            },
            "photos": [],
            "trip": {
                "overall-point": "",
                "sub-points": [],
                "mapImage": "",
                "textBlocks": []
            },
            "last_modified": datetime.now().isoformat()
        }

    def set_metadata(self, title: str, subtitle: str = "", gallery_id: str = None):
        """Set gallery metadata"""
        self.gallery["metadata"]["title"] = title
        self.gallery["metadata"]["subtitle"] = subtitle
        self.gallery["metadata"]["gallery_id"] = gallery_id or self._slugify(title)

    def add_photo(self, filename: str, title: str, notes: str = "",
                  location: str = "", day: int = 1, emoji: str = "📍") -> Dict:
        """Add a photo - matches EXACT schema"""
        photo = {
            "filename": filename,
            "location": location,
            "day": day,
            "title": title,
            "notes": notes,
            "faces": [],
            "back_of_pic": "",
            "mood": "educational",
            "emoji": emoji,
            "favorite": False,
            "color": f"var(--c{(len(self.gallery['photos']) % 5) + 1})",
            "aspect_ratio": "4:3",
            "cloudUrl": "",
            "backupUrl": "",
            "localPath": f"../placeholder/{filename}",
            "size": 0,
            "modified": datetime.now().isoformat(),
            "caption": title,
            "sub-point-name": "",
            "sub-point-position": "",
            "sub-point-row": 0,
            "sub-point-col": 0,
            "sub-point-x": 0,
            "sub-point-y": 0,
            "order": len(self.gallery["photos"]),
            "sub-points": [],
            "waypointType": "info",
            "restStopInfo": "",
            "infoDetails": "",
            "grouperDesc": "",
            "infoTerms": []
        }
        self.gallery["photos"].append(photo)
        return photo

    def add_waypoint(self, filename: str, name: str, title: str,
                     description: str, info_terms: List[str],
                     x_percent: float = 50, y_percent: float = 50,
                     waypoint_type: str = "info",
                     linked_photo_id: str = None,
                     emoji: str = "📍") -> Dict:
        """Add a waypoint - matches EXACT schema"""

        # Find the photo
        photo = next((p for p in self.gallery["photos"] if p["filename"] == filename), None)
        if not photo:
            raise ValueError(f"Photo {filename} not found")

        waypoint = {
            "name": name,
            "xPercent": x_percent,
            "yPercent": y_percent,
            "gridPosition": f"{int(x_percent)}%, {int(y_percent)}%",
            "type": waypoint_type,
            "title": title,
            "description": description,
            "infoTerms": info_terms,
            "emoji": emoji
        }

        # Optional fields
        if linked_photo_id:
            waypoint["linkedPhotoId"] = linked_photo_id

        photo["sub-points"].append(waypoint)
        return waypoint

    def save(self, filepath: str) -> str:
        """Save to JSON"""
        self.gallery["last_modified"] = datetime.now().isoformat()

        path = Path(filepath)
        path.parent.mkdir(parents=True, exist_ok=True)

        with open(path, 'w') as f:
            json.dump(self.gallery, f, indent=2)

        return str(path)

    def load(self, filepath: str) -> Dict:
        """Load from JSON"""
        with open(filepath, 'r') as f:
            self.gallery = json.load(f)
        return self.gallery

    def print_summary(self):
        """Show what we've got"""
        print("\n" + "="*60)
        print(f"📸 {self.gallery['metadata']['title']}")
        print("="*60)
        print(f"Gallery ID: {self.gallery['metadata']['gallery_id']}")
        print(f"Photos: {len(self.gallery['photos'])}")

        total_wp = sum(len(p['sub-points']) for p in self.gallery['photos'])
        print(f"Total Waypoints: {total_wp}")

        print("\n📷 PHOTOS:")
        for photo in self.gallery['photos']:
            wp_count = len(photo['sub-points'])
            print(f"  {photo['emoji']} {photo['title']} ({wp_count} waypoints)")

            for wp in photo['sub-points']:
                terms = ", ".join(wp['infoTerms'][:3])
                print(f"      → {wp['title']}: {terms}")

        print("="*60 + "\n")

    def _slugify(self, text: str) -> str:
        """Make URL-friendly ID"""
        return text.lower().replace(' ', '-').replace('/', '-')[:50]


# ==========================================
# QUICK EXAMPLE
# ==========================================

def create_quick_example():
    """Create a sample gallery"""
    creator = WaypointCreator()

    creator.set_metadata(
        "Reset Smart Home Devices",
        "Quick guides for common resets",
        "smart-home-resets"
    )

    # Photo 1
    creator.add_photo(
        "alexa-echo.jpg",
        "Reset Amazon Echo",
        "How to factory reset your Echo device",
        "Home", 1, "🔊"
    )

    creator.add_waypoint(
        "alexa-echo.jpg",
        "reset-button",
        "Reset Button",
        "Hold for 25 seconds until orange ring appears",
        ["reset", "button", "amazon", "echo", "alexa"],
        30, 40, "info"
    )

    creator.add_waypoint(
        "alexa-echo.jpg",
        "power-cable",
        "Power Cable",
        "Ensure device is plugged in during reset",
        ["power", "cable", "plug", "reset"],
        70, 60, "info"
    )

    # Photo 2
    creator.add_photo(
        "smart-bulb.jpg",
        "Reset Philips Hue Bulb",
        "Reset bulb to factory settings",
        "Home", 1, "💡"
    )

    creator.add_waypoint(
        "smart-bulb.jpg",
        "power-cycle",
        "Power Cycle",
        "Turn on/off 5 times rapidly",
        ["reset", "power", "cycle", "bulb", "hue"],
        50, 50, "info"
    )

    # Save
    filepath = creator.save("smart-home-resets.json")
    creator.print_summary()
    print(f"✅ Saved to: {filepath}")

    return creator


if __name__ == "__main__":
    create_quick_example()