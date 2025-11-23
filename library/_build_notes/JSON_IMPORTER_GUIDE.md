# JSON Importer - Complete Guide

## Overview

The JSON Importer lets you import external data into your HTML Builder as modules. Each data item becomes an individual, editable module with semantic tags for spatial navigation.

## Location

- **UI Button:** Top toolbar → "📥 Import JSON"
- **Code:** `/js/json-importer.js`
- **Added to:** `index.html` (line 202 script, line 145 button)

## Supported Import Types

### 1. Generic JSON
**Format:**
```json
[
  {
    "title": "My Item",
    "content": "Description...",
    "tags": ["tag1", "tag2"]
  }
]
```

### 2. Gallery Import
**Format:**
```json
[
  {
    "url": "https://example.com/photo.jpg",
    "title": "Photo Title",
    "description": "Photo description",
    "tags": ["nature", "landscape"],
    "album": "vacation-2024"
  }
]
```

**Result:** Each photo becomes individual image module in 3-column grid

### 3. Gallery with Waypoints
**Format:**
```json
[
  {
    "url": "https://example.com/photo.jpg",
    "title": "Annotated Photo",
    "waypoints": [
      {
        "type": "info",
        "title": "Important Detail",
        "description": "Explanation...",
        "x": 30,
        "y": 40,
        "tags": ["detail"]
      }
    ]
  }
]
```

**Result:** Each photo becomes waypoint-image module with interactive hotspots

### 4. ACCID Gallery
**Format:** Your `gallery-data.json` photos array

**Extract photos from gallery project:**
```bash
python extract_gallery_photos.py /path/to/gallery-data.json
```

**Result:** Rich image modules with:
- Full metadata preserved (location, day, mood, faces, emoji)
- Semantic tags auto-extracted
- Spatial positioning (spatialX, spatialY)
- 3-column grid layout

**Features:**
- Each photo is individual module
- Editable separately
- Full metadata in `galleryMeta` property
- Works with Spatial Mode

### 5. Matomo/Analytics
**Format:**
```json
[
  {
    "label": "Page Name",
    "url": "/page-url",
    "nb_visits": 1234,
    "nb_actions": 5678,
    "avg_time_on_page": 120
  }
]
```

### 6. Notion Export
**Format:**
```json
[
  {
    "Name": "Note Title",
    "Content": "Note content...",
    "Tags": ["tag1", "tag2"]
  }
]
```

### 7. Documentation
**Format:**
```json
[
  {
    "title": "API Reference",
    "content": "<h2>Usage</h2><p>...</p>",
    "category": "api",
    "tags": ["reference", "docs"]
  }
]
```

## Features

### Auto-Extract Semantic Tags
When enabled, the importer:
- Extracts frequent words from content
- Removes common stop words
- Creates `infoTerms` array for each module
- Enables semantic search and spatial clustering

### Spatial Layout
When enabled, each module gets:
- `spatialX` and `spatialY` coordinates
- Works with Spatial Mode toggle
- Modules cluster by semantic similarity

### Individual Modules
- Each JSON item = separate module
- Fully editable in HTML Builder
- Can be moved, styled, or deleted independently

## Usage

### Step 1: Open Importer
1. Open your HTML Builder project
2. Add `?edit=1` to URL
3. Click "📥 Import JSON" button in toolbar

### Step 2: Choose Type
- Select import type that matches your data format
- Each type has optimized field mapping

### Step 3: Paste JSON
- Paste your JSON data
- Enable/disable options:
  - ☑️ Auto-extract semantic tags
  - ☑️ Enable spatial layout

### Step 4: Preview
- Review imported modules
- Check semantic tags
- See summary stats

### Step 5: Import
- Click "Import Modules"
- Modules added to page
- Remember to click "Save All"!

## Examples

### Import Gallery Photos

1. **Extract photos from gallery project:**
```bash
cd /Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/_build_notes
python extract_gallery_photos.py \
  ../accid_gallery_multi_project_source/source/dist/gallery-data.json
```

2. **Open HTML Builder:**
```
http://localhost:9847/?edit=1
```

3. **Import:**
- Click "📥 Import JSON"
- Select "ACCID Gallery"
- Paste contents of `photos_only.json`
- Preview & import

4. **Result:**
- Each photo is individual image module
- Arranged in 3-column grid
- Tagged with location, mood, day, faces
- Spatial positioning preserved

### Import Documentation Pages

1. **Create JSON:**
```json
[
  {
    "title": "Getting Started",
    "content": "<h2>Welcome</h2><p>Instructions...</p>",
    "category": "tutorial",
    "tags": ["beginner", "setup"]
  },
  {
    "title": "Advanced Features",
    "content": "<h2>Advanced</h2><p>Deep dive...</p>",
    "category": "tutorial",
    "tags": ["advanced", "features"]
  }
]
```

2. **Import as "Documentation" type**
3. **Each becomes text module with semantic tags**

## Sample Files

- `/ACCID_SINGLE/_build_notes/sample_gallery_import.json` - Simple gallery
- `/ACCID_SINGLE/_build_notes/sample_gallery_with_waypoints.json` - Waypoint gallery
- `/ACCID_SINGLE/_build_notes/HTML_Builder_Documentation_Page.json` - Documentation example

## vs. Gallery Admin Panel

The JSON Importer complements the existing Gallery Admin Panel:

| Feature | JSON Importer | Gallery Admin Panel |
|---------|---------------|---------------------|
| Access | Toolbar button (quick) | Admin panel (full screen) |
| Formats | Generic + 6 presets | ACCID Gallery only |
| Organization | Individual modules | Grouped sections |
| Use case | Quick import, any JSON | Full gallery projects |
| Spatial | Yes, auto-tagged | No |
| Grouping | No (flat import) | By location/day |

**Use JSON Importer when:**
- Importing diverse data formats
- Want individual editable modules
- Using Spatial Mode / semantic search
- Quick import needed

**Use Gallery Admin Panel when:**
- Importing full gallery project
- Want organized sections
- Need location/day grouping
- Want rich metadata display

## Troubleshooting

**"Please paste some JSON data first"**
- JSON textarea is empty
- Paste valid JSON before clicking Preview

**"JSON Parse Error"**
- Invalid JSON syntax
- Use JSONLint.com to validate
- Check for trailing commas, missing brackets

**"No modules to import"**
- Preview not run yet
- Click "Preview Import" first

**Modules imported but not visible:**
- Did you click "Save All" button?
- Refresh page to reload from server

## Technical Details

### Module Properties Added

Every imported module gets:
```javascript
{
  id: "generated-unique-id",
  type: "text|image|waypoint-image|...",
  order: autoIncrement,
  showOnAllPages: false,
  disabledFields: [],
  infoTerms: ["extracted", "semantic", "tags"],
  spatialX: 0,  // if spatial enabled
  spatialY: 0,  // if spatial enabled
  // ...type-specific properties
}
```

### Gallery Metadata Preservation

ACCID Gallery imports preserve:
```javascript
{
  galleryMeta: {
    filename: "photo.jpg",
    location: "Rome",
    day: 3,
    faces: ["mom", "dad"],
    mood: "happy",
    emoji: "🌟",
    favorite: true,
    backOfPic: "Fun story...",
    color: "var(--c2)",
    aspectRatio: "16:9"
  }
}
```

## Next Steps

After importing:
1. **Edit modules** - Click any module to edit inline
2. **Arrange layout** - Drag modules, change layoutClass
3. **Try Spatial Mode** - Toggle to see semantic clustering
4. **Save** - Click "Save All" to persist
5. **Export** - Generate static HTML
