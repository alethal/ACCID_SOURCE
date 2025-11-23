#!/usr/bin/env python3
"""
🎯 ACCID Waypoint Creator - Enhanced Standalone Tool
Creates gallery-data.json files ready for ACCID HTML Builder import

Features:
- Interactive CLI with guided prompts
- Template library (cooking, travel, tutorial, repair)
- Batch image import from folder
- Schema validation
- Multiple export formats
"""

import json
import os
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional
import glob
import re


class WaypointCreator:
    """Enhanced waypoint creator with templates and validation"""

    # Template library for common use cases
    TEMPLATES = {
        "travel": {
            "name": "Travel Guide",
            "description": "Photo journey with locations and waypoints",
            "default_emoji": "📍",
            "default_mood": "excited",
            "waypoint_types": ["landmark", "food", "hotel", "activity"]
        },
        "cooking": {
            "name": "Cooking Tutorial",
            "description": "Step-by-step cooking instructions",
            "default_emoji": "🍳",
            "default_mood": "educational",
            "waypoint_types": ["ingredient", "technique", "equipment", "timing"]
        },
        "repair": {
            "name": "Repair Guide",
            "description": "Fix-it tutorial with detailed waypoints",
            "default_emoji": "🔧",
            "default_mood": "focused",
            "waypoint_types": ["tool", "component", "warning", "tip"]
        },
        "tutorial": {
            "name": "Learning Tutorial",
            "description": "Educational content with interactive points",
            "default_emoji": "📚",
            "default_mood": "educational",
            "waypoint_types": ["concept", "example", "exercise", "resource"]
        },
        "workout": {
            "name": "Workout Guide",
            "description": "Exercise routine with form checks",
            "default_emoji": "💪",
            "default_mood": "energetic",
            "waypoint_types": ["form", "muscle", "variation", "safety"]
        }
    }

    def __init__(self):
        self.gallery = {
            "metadata": {
                "title": "",
                "subtitle": "",
                "created": datetime.now().strftime("%Y-%m-%d"),
                "gallery_id": "",
                "source": "waypoint-creator-enhanced"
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
        self.template = None

    # ========================================================================
    # INTERACTIVE CLI
    # ========================================================================

    def interactive_create(self):
        """Guided interactive creation"""
        print("\n" + "="*60)
        print("🎯 ACCID Waypoint Creator - Interactive Mode")
        print("="*60 + "\n")

        # Step 1: Choose template
        self.template = self._choose_template()

        # Step 2: Set metadata
        self._set_metadata_interactive()

        # Step 3: Add photos
        self._add_photos_interactive()

        # Step 4: Preview and save
        self._preview_and_save()

    def _choose_template(self):
        """Choose a template"""
        print("📋 Choose a template:\n")

        templates = list(self.TEMPLATES.keys())
        for i, key in enumerate(templates, 1):
            template = self.TEMPLATES[key]
            print(f"  {i}. {template['name']}")
            print(f"     {template['description']}")
            print()

        while True:
            choice = input("Enter template number (or 'custom' for blank): ").strip()

            if choice.lower() == 'custom':
                return None

            try:
                idx = int(choice) - 1
                if 0 <= idx < len(templates):
                    selected = templates[idx]
                    print(f"\n✅ Selected: {self.TEMPLATES[selected]['name']}\n")
                    return selected
            except ValueError:
                pass

            print("❌ Invalid choice, try again\n")

    def _set_metadata_interactive(self):
        """Set gallery metadata interactively"""
        print("📝 Gallery Information\n")

        title = input("Gallery Title: ").strip()
        subtitle = input("Subtitle (optional): ").strip()

        self.set_metadata(title, subtitle)
        print(f"\n✅ Gallery: {title}")
        if subtitle:
            print(f"   {subtitle}")
        print()

    def _add_photos_interactive(self):
        """Add photos interactively"""
        print("📸 Add Photos\n")
        print("Options:")
        print("  1. Add photos one by one")
        print("  2. Batch import from folder")
        print()

        choice = input("Choose (1 or 2): ").strip()

        if choice == "2":
            self._batch_import_interactive()
        else:
            self._add_photos_one_by_one()

    def _add_photos_one_by_one(self):
        """Add photos manually"""
        photo_num = 1

        while True:
            print(f"\n--- Photo {photo_num} ---")

            filename = input("Filename (or 'done' to finish): ").strip()
            if filename.lower() == 'done':
                break

            title = input("Title: ").strip()
            notes = input("Notes (optional): ").strip()
            location = input("Location (optional): ").strip()

            day_str = input(f"Day number (default {photo_num}): ").strip()
            day = int(day_str) if day_str else photo_num

            # Use template defaults if available
            if self.template:
                emoji = self.TEMPLATES[self.template]["default_emoji"]
                mood = self.TEMPLATES[self.template]["default_mood"]
            else:
                emoji = input("Emoji (default 📍): ").strip() or "📍"
                mood = input("Mood (default neutral): ").strip() or "neutral"

            # Add the photo
            photo = self.add_photo(filename, title, notes, location, day, emoji)
            photo["mood"] = mood

            print(f"✅ Added: {title}")

            # Ask about waypoints
            add_waypoints = input("Add waypoints to this photo? (y/n): ").strip().lower()
            if add_waypoints == 'y':
                self._add_waypoints_interactive(filename)

            photo_num += 1

    def _add_waypoints_interactive(self, filename):
        """Add waypoints to a photo"""
        waypoint_num = 1

        while True:
            print(f"\n  --- Waypoint {waypoint_num} ---")

            name = input("  Name (or 'done' to finish): ").strip()
            if name.lower() == 'done':
                break

            title = input("  Title: ").strip()
            description = input("  Description: ").strip()

            x = float(input("  X position (0-100%): ").strip())
            y = float(input("  Y position (0-100%): ").strip())

            info_terms_str = input("  Info terms (comma separated): ").strip()
            info_terms = [term.strip() for term in info_terms_str.split(",")]

            # Waypoint type from template if available
            if self.template:
                types = self.TEMPLATES[self.template]["waypoint_types"]
                print(f"  Waypoint types: {', '.join(types)}")
                wp_type = input(f"  Type (default {types[0]}): ").strip() or types[0]
            else:
                wp_type = input("  Type (default 'info'): ").strip() or "info"

            self.add_waypoint(
                filename, name, title, description,
                info_terms, x, y, wp_type
            )

            print(f"  ✅ Added waypoint: {title}")
            waypoint_num += 1

    def _batch_import_interactive(self):
        """Batch import images from a folder"""
        print("\n📂 Batch Import\n")

        folder = input("Enter folder path (or '.' for current): ").strip() or "."

        # Find images
        image_extensions = ['*.jpg', '*.jpeg', '*.png', '*.gif', '*.webp']
        images = []

        for ext in image_extensions:
            images.extend(glob.glob(os.path.join(folder, ext)))
            images.extend(glob.glob(os.path.join(folder, ext.upper())))

        if not images:
            print(f"❌ No images found in {folder}")
            return

        print(f"\n✅ Found {len(images)} images:")
        for i, img in enumerate(images, 1):
            print(f"  {i}. {os.path.basename(img)}")

        print("\nImporting images...")

        for i, img_path in enumerate(images, 1):
            filename = os.path.basename(img_path)

            # Auto-generate title from filename
            title = self._filename_to_title(filename)

            # Use template defaults
            if self.template:
                emoji = self.TEMPLATES[self.template]["default_emoji"]
                mood = self.TEMPLATES[self.template]["default_mood"]
            else:
                emoji = "📍"
                mood = "neutral"

            self.add_photo(
                filename=filename,
                title=title,
                notes=f"Imported from {folder}",
                location="",
                day=i,
                emoji=emoji
            )

            print(f"  ✅ {i}/{len(images)}: {title}")

        print(f"\n✅ Imported {len(images)} photos!")

    def _filename_to_title(self, filename):
        """Convert filename to readable title"""
        # Remove extension
        name = os.path.splitext(filename)[0]

        # Replace separators with spaces
        name = name.replace('-', ' ').replace('_', ' ')

        # Title case
        return name.title()

    def _preview_and_save(self):
        """Preview and save the gallery"""
        print("\n" + "="*60)
        print("📊 GALLERY PREVIEW")
        print("="*60)

        self.print_summary()

        # Validate
        is_valid, errors = self.validate()

        if not is_valid:
            print("\n⚠️ Validation Errors:")
            for error in errors:
                print(f"  - {error}")

            fix = input("\nTry to fix and continue? (y/n): ").strip().lower()
            if fix != 'y':
                print("❌ Aborted")
                return

        # Save
        default_filename = f"{self.gallery['metadata']['gallery_id']}.json"
        filename = input(f"\nSave as ({default_filename}): ").strip() or default_filename

        filepath = self.save(filename)
        print(f"\n✅ Saved to: {filepath}")

        # Export options
        self._export_options(filepath)

    def _export_options(self, filepath):
        """Show export options"""
        print("\n📤 Export Options:")
        print("  1. Copy to ACCID HTML project (ready to import)")
        print("  2. Keep here only")
        print()

        choice = input("Choose (1 or 2): ").strip()

        if choice == "1":
            # Try to find ACCID HTML project data folder
            accid_data = "/Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/data"

            if os.path.exists(accid_data):
                # List projects
                projects = [d for d in os.listdir(accid_data)
                           if os.path.isdir(os.path.join(accid_data, d))
                           and d.endswith("_trip")]

                if projects:
                    print(f"\n📁 Found {len(projects)} HTML projects:")
                    for i, proj in enumerate(projects, 1):
                        print(f"  {i}. {proj}")

                    proj_choice = input("\nCopy to project number (or skip): ").strip()

                    try:
                        idx = int(proj_choice) - 1
                        if 0 <= idx < len(projects):
                            dest = os.path.join(accid_data, projects[idx], "gallery-data.json")

                            import shutil
                            shutil.copy(filepath, dest)

                            print(f"\n✅ Copied to: {dest}")
                            print("💡 Now open HTML Builder and use Gallery JSON Import!")
                    except (ValueError, IndexError):
                        pass

    # ========================================================================
    # CORE METHODS (from original)
    # ========================================================================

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

    # ========================================================================
    # VALIDATION
    # ========================================================================

    def validate(self) -> tuple[bool, List[str]]:
        """Validate the gallery data"""
        errors = []

        # Check metadata
        if not self.gallery["metadata"]["title"]:
            errors.append("Title is required")

        if not self.gallery["metadata"]["gallery_id"]:
            errors.append("Gallery ID is required")

        # Check photos
        if not self.gallery["photos"]:
            errors.append("At least one photo is required")

        for i, photo in enumerate(self.gallery["photos"], 1):
            if not photo["filename"]:
                errors.append(f"Photo {i}: filename is required")

            if not photo["title"]:
                errors.append(f"Photo {i}: title is required")

            # Validate waypoints
            for j, waypoint in enumerate(photo["sub-points"], 1):
                if not waypoint["title"]:
                    errors.append(f"Photo {i}, Waypoint {j}: title is required")

                if not (0 <= waypoint["xPercent"] <= 100):
                    errors.append(f"Photo {i}, Waypoint {j}: xPercent must be 0-100")

                if not (0 <= waypoint["yPercent"] <= 100):
                    errors.append(f"Photo {i}, Waypoint {j}: yPercent must be 0-100")

        return (len(errors) == 0, errors)

    # ========================================================================
    # UTILITIES
    # ========================================================================

    def print_summary(self):
        """Show what we've got"""
        print(f"\n📸 {self.gallery['metadata']['title']}")
        if self.gallery['metadata']['subtitle']:
            print(f"   {self.gallery['metadata']['subtitle']}")

        print(f"\nGallery ID: {self.gallery['metadata']['gallery_id']}")
        print(f"Photos: {len(self.gallery['photos'])}")

        total_wp = sum(len(p['sub-points']) for p in self.gallery['photos'])
        print(f"Total Waypoints: {total_wp}")

        if self.gallery['photos']:
            print("\n📷 PHOTOS:")
            for photo in self.gallery['photos']:
                wp_count = len(photo['sub-points'])
                print(f"  {photo['emoji']} {photo['title']} ({wp_count} waypoints)")

                for wp in photo['sub-points']:
                    terms = ", ".join(wp['infoTerms'][:3])
                    print(f"      → {wp['title']}: {terms}")

    def _slugify(self, text: str) -> str:
        """Make URL-friendly ID"""
        return text.lower().replace(' ', '-').replace('/', '-')[:50]


# ============================================================================
# QUICK CREATE FUNCTIONS
# ============================================================================

def quick_create(template_name: str = None):
    """Programmatic quick create (for scripts)"""
    creator = WaypointCreator()
    creator.template = template_name
    return creator


# ============================================================================
# MAIN CLI
# ============================================================================

def main():
    """Main entry point"""
    import sys

    if len(sys.argv) > 1:
        if sys.argv[1] == "--help":
            print(__doc__)
            return
        elif sys.argv[1] == "--batch":
            # Batch mode - provide folder
            creator = WaypointCreator()
            creator.gallery["metadata"]["title"] = "Batch Import"
            creator.gallery["metadata"]["gallery_id"] = "batch-import"
            creator._batch_import_interactive()
            creator.print_summary()
            return

    # Interactive mode
    creator = WaypointCreator()
    creator.interactive_create()


if __name__ == "__main__":
    main()
