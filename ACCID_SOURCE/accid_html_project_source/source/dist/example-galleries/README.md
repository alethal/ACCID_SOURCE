# 📸 Example Gallery Templates

These are **ready-to-import** gallery JSON files that demonstrate different use cases for the Gallery JSON Import feature.

## Available Examples

### 🍳 Cooking Steak (`cooking-steak.json`)
- **Type:** Cooking Tutorial
- **Photos:** 3
- **Waypoints:** 6
- **Use Case:** Step-by-step cooking instructions
- **Demonstrates:** Technique waypoints, ingredient markers, timing tips

### ⚽ Soccer Training (`soccer-training.json`)
- **Type:** Sports Training
- **Photos:** Multiple drills
- **Waypoints:** Form checks, safety tips
- **Use Case:** Athletic training guides
- **Demonstrates:** Form waypoints, exercise variations

### 🗺️ Travel Guide (`travel-massachusetts.json`)
- **Type:** Travel Journey
- **Photos:** Location-based
- **Waypoints:** Landmarks, activities
- **Use Case:** Trip albums and city guides
- **Demonstrates:** Location grouping, day-based organization

## How to Use

### In HTML Builder

1. Open HTML Builder (http://localhost:9847/htmlproject)
2. Add "Gallery JSON Import" admin panel
3. Click one of the **"Try Example"** buttons:
   - 🍳 Cooking Steak
   - ⚽ Soccer Training
   - 🗺️ Travel Guide
4. Preview the stats
5. Choose grouping method (by location, by day, single page)
6. Click **Import**!

### Modify for Your Own Use

1. Copy one of these files as a starting point
2. Edit the JSON:
   - Change `trip.title` and `trip.subtitle`
   - Update photo filenames
   - Modify waypoint positions
   - Add your own info terms
3. Save with a new name
4. Import into HTML Builder!

## File Structure

Each example follows the standard gallery-data.json schema:

```json
{
  "trip": {
    "title": "Gallery Title",
    "subtitle": "Description",
    "duration": "timeframe",
    "travelers": ["user1", "user2"]
  },
  "photos": [
    {
      "filename": "photo.jpg",
      "title": "Photo Title",
      "notes": "Description",
      "emoji": "🎯",
      "location": "Place",
      "day": 1,
      "sub-points": [
        {
          "name": "waypoint1",
          "title": "Waypoint Title",
          "description": "Details",
          "xPercent": 50,
          "yPercent": 50,
          "infoTerms": ["tag1", "tag2"]
        }
      ]
    }
  ]
}
```

## Creating Your Own

Use the **Waypoint Creator** tool:

```bash
cd /Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/waypoint-standalone-breakdown
python3 waypoint_creator_enhanced.py
```

Follow the prompts to:
1. Choose a template (cooking, travel, repair, tutorial, workout)
2. Add photos
3. Add waypoints
4. Save and export!

## Template Ideas

- **Recipe Collection:** Multiple cooking tutorials
- **Workout Routines:** Exercise form guides
- **DIY Repairs:** Fix-it tutorials with component markers
- **Travel Albums:** Trip photos with landmark waypoints
- **Product Manuals:** Step-by-step assembly guides
- **Study Guides:** Educational content with concept markers
- **Home Projects:** Renovation or decoration walkthroughs

## The Synergy

```
Create in Waypoint Creator
         ↓
    gallery-data.json
         ↓
Import to HTML Builder
         ↓
  Enhanced Web Pages
         ↓
   Deploy to Live Site
```

**Start with an example, make it your own, deploy it to the world!** 🚀
