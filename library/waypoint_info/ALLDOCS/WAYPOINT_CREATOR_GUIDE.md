# 🎯 Waypoint Creator - Standalone Tool

## What Is This?

A **standalone Python tool** for creating waypoint-enabled gallery.json files **without needing ACCID**.

Perfect for:
- Users who want to create waypoint data independently
- Teams collaborating on waypoint creation
- Deploying waypoint creation as a separate service
- Easy distribution to non-technical users

---

## 🚀 Quick Start

### 1. Run the Creator
```bash
python waypoint_creator.py
```

### 2. Choose Mode
```
Choose mode:
1. Interactive (create your own)
2. Example (see how it works)
3. Load existing (edit existing gallery)
```

### 3. Create Your Gallery
Follow the prompts to:
- Add photos
- Add waypoints to each photo
- Set metadata
- Save as gallery.json

### 4. Use the File
```bash
# Import into Waypoint Universe
curl -X POST http://localhost:9847/api/waypoint-universe/import \
  -H "Content-Type: application/json" \
  -d '{
    "gallery_id": "my-gallery",
    "user_id": "user1",
    "gallery_data": '$(cat gallery.json)'
  }'
```

---

## 📖 Usage Modes

### Mode 1: Interactive (Create Your Own)

```bash
python waypoint_creator.py
# Choose: 1
```

**Steps:**
1. Enter gallery title
2. Enter gallery description
3. Add photos one by one
4. For each photo, add waypoints
5. Save to file

**Example:**
```
Gallery Title: My Travel Guide
Gallery Description: Photos from my trip

Photo 1 ID: photo-1
Photo Title: Eiffel Tower
Photo URL: https://example.com/eiffel.jpg
Photo Description: Beautiful view from the top

Adding waypoints to 'Eiffel Tower'
Waypoint 1 ID: wp-1
Waypoint Title: Iron Structure
Waypoint Description: Gustave Eiffel's engineering marvel
Info Terms: architecture, iron, engineering, france
Type (Info/Rest Stop/Grouper) [Info]: Info

... (repeat for more waypoints)

Save to file: my-gallery.json
✅ Saved to: my-gallery.json
```

### Mode 2: Example (See How It Works)

```bash
python waypoint_creator.py
# Choose: 2
```

**Creates:** example-gallery.json with cooking steak example
**Shows:** How waypoints are structured
**Perfect for:** Understanding the format

### Mode 3: Load Existing (Edit)

```bash
python waypoint_creator.py
# Choose: 3
# Enter path: gallery.json
```

**Loads:** Existing gallery.json
**Shows:** Summary of photos and waypoints
**Allows:** Further editing via code

---

## 🎯 API Reference

### WaypointCreator Class

#### Initialize
```python
from waypoint_creator import WaypointCreator

creator = WaypointCreator()
```

#### Add Photo
```python
creator.add_photo(
    photo_id="photo-1",
    title="Eiffel Tower",
    url="https://example.com/eiffel.jpg",
    description="Beautiful view"
)
```

#### Add Waypoint
```python
creator.add_waypoint(
    photo_id="photo-1",
    waypoint_id="wp-1",
    title="Iron Structure",
    description="Gustave Eiffel's engineering marvel",
    info_terms=["architecture", "iron", "engineering"],
    x_percent=50,      # Position on photo (0-100)
    y_percent=50,      # Position on photo (0-100)
    waypoint_type="Info"  # Info, Rest Stop, or Grouper
)
```

#### Set Metadata
```python
creator.set_gallery_metadata(
    title="My Gallery",
    description="Description here"
)
```

#### Save to File
```python
creator.save_to_file("gallery.json")
```

#### Load from File
```python
creator.load_from_file("gallery.json")
```

#### Get Gallery Data
```python
gallery_data = creator.get_gallery()
```

#### Print Summary
```python
creator.print_summary()
```

---

## 💻 Programmatic Usage

### Create Gallery in Code

```python
from waypoint_creator import WaypointCreator

# Create
creator = WaypointCreator()
creator.set_gallery_metadata("Cooking Steak", "Learn to cook steak")

# Add photo
creator.add_photo("steak-1", "Raw Steak", "https://example.com/steak.jpg")

# Add waypoint
creator.add_waypoint(
    "steak-1",
    "wp-1",
    "Marbling",
    "Look for good fat distribution",
    ["beef", "quality", "marbling"]
)

# Save
creator.save_to_file("steak-gallery.json")

# Print summary
creator.print_summary()
```

### Batch Create Multiple Galleries

```python
from waypoint_creator import WaypointCreator
import json

galleries = [
    {
        "title": "Cooking",
        "photos": [
            {
                "id": "photo-1",
                "title": "Steak",
                "url": "https://example.com/steak.jpg",
                "waypoints": [
                    {
                        "id": "wp-1",
                        "title": "Marbling",
                        "description": "Fat distribution",
                        "terms": ["beef", "quality"]
                    }
                ]
            }
        ]
    }
]

for gallery_config in galleries:
    creator = WaypointCreator()
    creator.set_gallery_metadata(gallery_config["title"])
    
    for photo in gallery_config["photos"]:
        creator.add_photo(photo["id"], photo["title"], photo["url"])
        
        for wp in photo["waypoints"]:
            creator.add_waypoint(
                photo["id"],
                wp["id"],
                wp["title"],
                wp["description"],
                wp["terms"]
            )
    
    creator.save_to_file(f"{gallery_config['title'].lower()}.json")
```

---

## 📊 Output Format

### Generated gallery.json Structure

```json
{
  "metadata": {
    "created": "2025-10-18T...",
    "last_updated": "2025-10-18T...",
    "title": "Cooking Steak",
    "description": "Learn how to cook the perfect steak",
    "version": "1.0"
  },
  "photos": [
    {
      "id": "steak-1",
      "title": "Raw Steak",
      "url": "https://example.com/steak.jpg",
      "description": "Fresh steak ready to cook",
      "sub-points": [
        {
          "id": "wp-1",
          "name": "Marbling",
          "title": "Marbling",
          "description": "Look for good fat distribution",
          "infoTerms": ["beef", "quality", "marbling"],
          "xPercent": 30,
          "yPercent": 40,
          "gridPosition": "30,40",
          "type": "Info",
          "created": "2025-10-18T..."
        }
      ]
    }
  ]
}
```

---

## 🔄 Integration with Waypoint Universe

### Step 1: Create Gallery
```bash
python waypoint_creator.py
# Create your gallery.json
```

### Step 2: Import to Universe
```bash
# Start ACCID server
python app.py

# Import the gallery
curl -X POST http://localhost:9847/api/waypoint-universe/import \
  -H "Content-Type: application/json" \
  -d '{
    "gallery_id": "my-gallery",
    "user_id": "user1",
    "gallery_data": '$(cat gallery.json)'
  }'
```

### Step 3: Search
```bash
curl "http://localhost:9847/api/waypoint-universe/search?query=marbling"
```

---

## 🎯 Use Cases

### 1. Individual Creator
```bash
python waypoint_creator.py
# Interactive mode
# Create personal gallery
# Export as JSON
```

### 2. Team Collaboration
```bash
# Person A creates base gallery
python waypoint_creator.py

# Person B loads and edits
python waypoint_creator.py
# Mode 3: Load existing
```

### 3. Batch Processing
```python
# Script to create multiple galleries
# From CSV, database, or API
```

### 4. Web Service
```python
# Wrap WaypointCreator in Flask/FastAPI
# Provide web UI for creation
# Serve gallery.json files
```

---

## 🚀 Deployment Options

### Option 1: Standalone Script
```bash
# Users run locally
python waypoint_creator.py
```

### Option 2: Web Service
```python
# Wrap in Flask/FastAPI
# Deploy to server
# Users access via web UI
```

### Option 3: Docker Container
```dockerfile
FROM python:3.11
COPY waypoint_creator.py .
CMD ["python", "waypoint_creator.py"]
```

### Option 4: Integrated with ACCID
```python
# Import WaypointCreator in app.py
# Add web UI endpoint
# Users create waypoints in ACCID
```

---

## 📋 Waypoint Types

### Info
- General information waypoint
- Default type
- Used for descriptive content

### Rest Stop
- Stopping point
- Used for breaks or transitions
- Marks important locations

### Grouper
- Groups related waypoints
- Used for organization
- Creates connections

---

## 💡 Tips

### 1. Info Terms
- Use 3-5 relevant terms
- Lowercase, comma-separated
- Used for semantic search
- Examples: "beef", "quality", "marbling"

### 2. Positioning
- xPercent: 0-100 (left to right)
- yPercent: 0-100 (top to bottom)
- Default: 50, 50 (center)
- Used for visual layout

### 3. IDs
- Use unique, descriptive IDs
- Format: "photo-1", "wp-1"
- Used for referencing
- No spaces or special characters

### 4. URLs
- Use full URLs
- Can be local or remote
- Used for displaying images
- Examples: https://example.com/photo.jpg

---

## ✅ Status

**READY TO USE**

The waypoint creator is:
- ✅ Standalone (no ACCID required)
- ✅ Easy to use (interactive mode)
- ✅ Programmatic (Python API)
- ✅ Deployable (multiple options)
- ✅ Integrated (works with Waypoint Universe)

---

## 🎉 Summary

**Waypoint Creator** is a standalone tool that:
- ✅ Creates waypoint-enabled gallery.json files
- ✅ Works independently from ACCID
- ✅ Can be deployed separately
- ✅ Integrates with Waypoint Universe
- ✅ Perfect for distributed teams

**Use it to empower users to create waypoint data!** 🌍

