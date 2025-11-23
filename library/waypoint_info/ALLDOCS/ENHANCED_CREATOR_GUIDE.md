# 🎯 Enhanced Waypoint Creator Guide

## What's New

The enhanced waypoint creator is a **standalone interactive tool** that creates gallery-data.json files ready for ACCID HTML Builder import!

### New Features

✅ **Interactive CLI** - Guided step-by-step creation
✅ **Template Library** - Pre-built templates for common use cases
✅ **Batch Import** - Import entire folders of images
✅ **Schema Validation** - Ensures JSON is valid before saving
✅ **Direct Export** - Copy straight to ACCID HTML projects
✅ **Smart Defaults** - Auto-generates titles, IDs, and metadata

---

## Quick Start

### Interactive Mode (Recommended)

```bash
cd /Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/waypoint-standalone-breakdown
python3 waypoint_creator_enhanced.py
```

Follow the prompts to:
1. Choose a template (travel, cooking, repair, tutorial, workout)
2. Set gallery info (title, subtitle)
3. Add photos (one-by-one or batch import)
4. Add waypoints to photos
5. Save and export

### Batch Mode (Quick Import)

```bash
python3 waypoint_creator_enhanced.py --batch
```

Import all images from a folder instantly!

---

## Templates

### 🧳 Travel Guide
- Photo journey with locations
- Waypoint types: landmark, food, hotel, activity
- Perfect for: Trip albums, city guides

### 🍳 Cooking Tutorial
- Step-by-step instructions
- Waypoint types: ingredient, technique, equipment, timing
- Perfect for: Recipes, cooking techniques

### 🔧 Repair Guide
- Fix-it tutorials
- Waypoint types: tool, component, warning, tip
- Perfect for: How-to guides, maintenance

### 📚 Learning Tutorial
- Educational content
- Waypoint types: concept, example, exercise, resource
- Perfect for: Online courses, study guides

### 💪 Workout Guide
- Exercise routines
- Waypoint types: form, muscle, variation, safety
- Perfect for: Fitness guides, training plans

---

## Example Session

```
🎯 ACCID Waypoint Creator - Interactive Mode
============================================================

📋 Choose a template:

  1. Travel Guide
     Photo journey with locations and waypoints

  2. Cooking Tutorial
     Step-by-step cooking instructions

  3. Repair Guide
     Fix-it tutorial with detailed waypoints

Enter template number (or 'custom' for blank): 2

✅ Selected: Cooking Tutorial

📝 Gallery Information

Gallery Title: Perfect Scrambled Eggs
Subtitle (optional): Master the basics

✅ Gallery: Perfect Scrambled Eggs
   Master the basics

📸 Add Photos

Options:
  1. Add photos one by one
  2. Batch import from folder

Choose (1 or 2): 1

--- Photo 1 ---
Filename (or 'done' to finish): eggs-in-bowl.jpg
Title: Crack the Eggs
Notes (optional): Start with room temperature eggs
Location (optional): Kitchen
Day number (default 1): 1

✅ Added: Crack the Eggs

Add waypoints to this photo? (y/n): y

  --- Waypoint 1 ---
  Name (or 'done' to finish): bowl-position
  Title: Bowl Placement
  Description: Use a medium sized bowl
  X position (0-100%): 50
  Y position (0-100%): 40
  Info terms (comma separated): bowl, preparation, eggs
  Waypoint types: ingredient, technique, equipment, timing
  Type (default ingredient): equipment

  ✅ Added waypoint: Bowl Placement

  --- Waypoint 2 ---
  Name (or 'done' to finish): done

...

📊 GALLERY PREVIEW
============================================================

📸 Perfect Scrambled Eggs
   Master the basics

Gallery ID: perfect-scrambled-eggs
Photos: 3
Total Waypoints: 7

Save as (perfect-scrambled-eggs.json):

✅ Saved to: perfect-scrambled-eggs.json

📤 Export Options:
  1. Copy to ACCID HTML project (ready to import)
  2. Keep here only

Choose (1 or 2): 1

📁 Found 2 HTML projects:
  1. htmlproject_trip
  2. testproject_trip

Copy to project number (or skip): 1

✅ Copied to: /Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/data/htmlproject_trip/gallery-data.json
💡 Now open HTML Builder and use Gallery JSON Import!
```

---

## Batch Import Example

Perfect for when you have a folder full of images:

```bash
python3 waypoint_creator_enhanced.py --batch
```

```
📂 Batch Import

Enter folder path (or '.' for current): ~/Downloads/vacation-photos

✅ Found 24 images:
  1. beach-sunset.jpg
  2. hotel-room.jpg
  3. local-food.jpg
  ...

Importing images...
  ✅ 1/24: Beach Sunset
  ✅ 2/24: Hotel Room
  ✅ 3/24: Local Food
  ...

✅ Imported 24 photos!
```

Then add waypoints manually to important photos!

---

## The Complete Workflow

```
1. Create Gallery
   └─→ python3 waypoint_creator_enhanced.py

2. Choose Template
   └─→ cooking / travel / repair / tutorial / workout

3. Add Photos
   └─→ One-by-one OR batch import folder

4. Add Waypoints
   └─→ Interactive hotspots on each photo

5. Validate & Save
   └─→ Auto-validates schema

6. Export to ACCID
   └─→ Copies to HTML project data folder

7. Import in HTML Builder
   └─→ Open HTML Builder → Gallery JSON Import panel
   └─→ Drag & drop your gallery-data.json
   └─→ Choose grouping (by location / by day / single page)
   └─→ Click Import!

8. Enhance in HTML Builder
   └─→ Add navigation, forms, CTAs
   └─→ Style with CSS
   └─→ Add extra pages

9. Deploy
   └─→ FTP to live server
   └─→ Share your interactive waypoint tutorial!
```

---

## Validation

The creator automatically validates:
- ✅ Gallery has a title
- ✅ Gallery has an ID
- ✅ At least one photo exists
- ✅ All photos have filenames and titles
- ✅ All waypoints have valid coordinates (0-100%)
- ✅ All waypoints have titles

If validation fails, you'll see specific errors and can fix them before saving.

---

## Tips & Tricks

### Smart Filename Conversion
```
beach-sunset.jpg  →  Beach Sunset
my_trip_photo.png →  My Trip Photo
IMG_1234.jpg      →  Img 1234
```

### Waypoint Coordinates
- Think of the photo as a 100x100 grid
- (0, 0) = top-left corner
- (50, 50) = center
- (100, 100) = bottom-right corner

### Info Terms
Good info terms are:
- Specific: "ribeye", not "meat"
- Searchable: "technique", "timing", "safety"
- Multiple: Add 3-5 terms per waypoint

### Template Customization
You can modify templates in the code:
```python
TEMPLATES = {
    "mytemplate": {
        "name": "My Custom Template",
        "description": "Description here",
        "default_emoji": "🎨",
        "default_mood": "creative",
        "waypoint_types": ["type1", "type2"]
    }
}
```

---

## Programmatic Use

You can also use it in Python scripts:

```python
from waypoint_creator_enhanced import WaypointCreator

# Create instance
creator = WaypointCreator()

# Set metadata
creator.set_metadata("My Tutorial", "Learn the basics", "my-tutorial")

# Add photos
photo = creator.add_photo("step1.jpg", "First Step", "Start here")

# Add waypoints
creator.add_waypoint(
    filename="step1.jpg",
    name="important-point",
    title="Key Concept",
    description="This is crucial",
    info_terms=["concept", "important", "learn"],
    x_percent=50,
    y_percent=30,
    waypoint_type="concept"
)

# Save
creator.save("my-tutorial.json")
```

---

## Next Steps

1. **Create your first gallery** with the interactive CLI
2. **Import into HTML Builder** using the Gallery JSON Import panel
3. **Enhance with web modules** - add navigation, forms, styling
4. **Deploy to production** - FTP to your live server

---

## The Synergy

```
Waypoint Creator (standalone, lightweight)
         ↓
   gallery-data.json (portable, sharable)
         ↓
   HTML Builder Import (our new feature!)
         ↓
   Enhanced Web Pages (interactive, styled)
         ↓
   Live Deployment (FTP to server)
```

**This is the modular ACCID vision in action!** 🚀

---

## Support

Questions? Check:
- `waypoint_creator_enhanced.py --help` for CLI help
- Original `waypoint_creator.py` for programmatic examples
- `test-universes/` folder for complete examples
- HTML Builder Gallery Import panel for import options
