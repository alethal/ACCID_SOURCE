# 🌍 Waypoint Universe - Practical Implementation Guide

## Quick Start: From gallery.json to Universe

### Step 1: Extract Waypoints from User's gallery.json

```python
# app.py - New endpoint
@app.post("/api/waypoint-universe/import")
async def import_gallery_to_universe(request: Request):
    """Import waypoints from user's gallery.json into universe"""
    data = await request.json()
    gallery_data = data.get("gallery_data")
    user_id = data.get("user_id")
    gallery_id = data.get("gallery_id")
    
    # Extract all waypoints
    waypoints = []
    for photo in gallery_data.get("photos", []):
        for wp in photo.get("sub-points", []):
            waypoints.append({
                "title": wp.get("title"),
                "description": wp.get("description"),
                "infoTerms": wp.get("infoTerms", []),
                "type": wp.get("type", "info"),
                "source_photo": photo.get("filename"),
                "source_gallery": gallery_id,
                "user_id": user_id,
                "date_added": datetime.now().isoformat()
            })
    
    # Merge into universe
    universe = load_waypoint_universe()
    merged_count = merge_waypoints(waypoints, universe)
    save_waypoint_universe(universe)
    
    return {
        "success": True,
        "waypoints_imported": len(waypoints),
        "waypoints_merged": merged_count,
        "new_waypoints": len(waypoints) - merged_count
    }
```

---

### Step 2: Waypoint Universe Data Structure

```json
{
  "metadata": {
    "version": "1.0",
    "created": "2025-10-18",
    "last_updated": "2025-10-18",
    "total_waypoints": 1247,
    "total_galleries": 23,
    "total_users": 18
  },
  "waypoints": [
    {
      "id": "wp-water-001",
      "title": "Water View",
      "description": "Scenic water perspective",
      "infoTerms": ["water", "reflection", "scenic"],
      "type": "info",
      "frequency": 42,
      "created": "2025-10-15",
      "sources": [
        {
          "gallery_id": "italy-2024",
          "user_id": "user123",
          "photo": "ponte-vecchio.jpg",
          "date_added": "2025-10-15"
        },
        {
          "gallery_id": "japan-2024",
          "user_id": "user456",
          "photo": "kyoto-temple.jpg",
          "date_added": "2025-10-16"
        }
      ],
      "variants": [
        {
          "title": "Water Reflection",
          "description": "Below bridge",
          "source": "italy-2024"
        }
      ],
      "connections": [
        {
          "waypoint_id": "wp-architecture-001",
          "shared_terms": ["architecture"],
          "strength": 0.5
        }
      ]
    }
  ],
  "term_index": {
    "water": ["wp-water-001", "wp-water-002", "wp-water-003"],
    "building": ["wp-arch-001", "wp-arch-002"],
    "people": ["wp-people-001", "wp-people-002"]
  },
  "galleries": [
    {
      "gallery_id": "italy-2024",
      "user_id": "user123",
      "title": "Italy Adventure 2024",
      "waypoint_ids": ["wp-water-001", "wp-arch-001"],
      "created": "2025-10-15",
      "visibility": "public"
    }
  ]
}
```

---

### Step 3: Deduplication Algorithm

```python
def merge_waypoints(new_waypoints, universe):
    """Merge new waypoints into universe, deduplicating similar ones"""
    merged_count = 0
    
    for new_wp in new_waypoints:
        # Find similar waypoints in universe
        similar = find_similar_waypoints(new_wp, universe)
        
        if similar:
            # Merge into existing waypoint
            existing_wp = similar[0]
            existing_wp["frequency"] += 1
            existing_wp["sources"].append({
                "gallery_id": new_wp["source_gallery"],
                "user_id": new_wp["user_id"],
                "photo": new_wp["source_photo"],
                "date_added": new_wp["date_added"]
            })
            
            # Add as variant if title differs
            if new_wp["title"] != existing_wp["title"]:
                existing_wp["variants"].append({
                    "title": new_wp["title"],
                    "description": new_wp["description"],
                    "source": new_wp["source_gallery"]
                })
            
            merged_count += 1
        else:
            # Add as new waypoint
            new_wp["id"] = generate_waypoint_id()
            new_wp["frequency"] = 1
            new_wp["sources"] = [{
                "gallery_id": new_wp["source_gallery"],
                "user_id": new_wp["user_id"],
                "photo": new_wp["source_photo"],
                "date_added": new_wp["date_added"]
            }]
            new_wp["variants"] = []
            new_wp["connections"] = []
            universe["waypoints"].append(new_wp)
    
    return merged_count

def find_similar_waypoints(new_wp, universe, threshold=0.6):
    """Find waypoints in universe similar to new_wp"""
    similar = []
    
    for existing_wp in universe["waypoints"]:
        # Jaccard similarity on terms
        shared = len(set(new_wp["infoTerms"]) & set(existing_wp["infoTerms"]))
        unique = len(set(new_wp["infoTerms"]) | set(existing_wp["infoTerms"]))
        
        if unique == 0:
            continue
        
        term_similarity = shared / unique
        
        # String similarity on titles
        title_similarity = calculate_string_similarity(
            new_wp["title"],
            existing_wp["title"]
        )
        
        # Combined score
        score = (term_similarity * 0.7) + (title_similarity * 0.3)
        
        if score >= threshold:
            similar.append(existing_wp)
    
    return sorted(similar, key=lambda x: x["frequency"], reverse=True)

def calculate_string_similarity(s1, s2):
    """Calculate string similarity (0-1)"""
    from difflib import SequenceMatcher
    return SequenceMatcher(None, s1.lower(), s2.lower()).ratio()
```

---

### Step 4: Build Connection Graph

```python
def build_connections(universe):
    """Build connections between waypoints based on shared terms"""
    for wp1 in universe["waypoints"]:
        wp1["connections"] = []
        
        for wp2 in universe["waypoints"]:
            if wp1["id"] == wp2["id"]:
                continue
            
            # Find shared terms
            shared_terms = list(
                set(wp1["infoTerms"]) & set(wp2["infoTerms"])
            )
            
            if shared_terms:
                # Calculate connection strength
                strength = len(shared_terms) / len(wp1["infoTerms"])
                
                wp1["connections"].append({
                    "waypoint_id": wp2["id"],
                    "shared_terms": shared_terms,
                    "strength": strength
                })
        
        # Sort by strength
        wp1["connections"].sort(
            key=lambda x: x["strength"],
            reverse=True
        )
```

---

### Step 5: Query the Universe

```python
@app.get("/api/waypoint-universe/search")
async def search_universe(query: str, limit: int = 10):
    """Search waypoints by term"""
    universe = load_waypoint_universe()
    query_lower = query.lower()
    
    results = []
    for wp in universe["waypoints"]:
        # Check if term matches
        if any(query_lower in term.lower() for term in wp["infoTerms"]):
            results.append({
                "id": wp["id"],
                "title": wp["title"],
                "frequency": wp["frequency"],
                "sources_count": len(wp["sources"]),
                "galleries": list(set(s["gallery_id"] for s in wp["sources"]))
            })
    
    return sorted(results, key=lambda x: x["frequency"], reverse=True)[:limit]

@app.get("/api/waypoint-universe/related/{waypoint_id}")
async def get_related_waypoints(waypoint_id: str):
    """Get waypoints related to a specific waypoint"""
    universe = load_waypoint_universe()
    
    wp = next((w for w in universe["waypoints"] if w["id"] == waypoint_id), None)
    if not wp:
        return {"error": "Waypoint not found"}
    
    return {
        "waypoint": wp,
        "related": wp["connections"][:10],
        "sources": wp["sources"],
        "variants": wp["variants"]
    }
```

---

### Step 6: Frontend: Browse Universe

```javascript
// Fetch and display universe
async function loadUniverse() {
  const response = await fetch('/api/waypoint-universe/search?query=water');
  const results = await response.json();
  
  // Display results
  results.forEach(wp => {
    console.log(`${wp.title} (appears in ${wp.frequency} photos)`);
    console.log(`  From ${wp.sources_count} galleries`);
    console.log(`  Galleries: ${wp.galleries.join(', ')}`);
  });
}

// Click waypoint to see related ones
async function showRelated(waypointId) {
  const response = await fetch(`/api/waypoint-universe/related/${waypointId}`);
  const data = await response.json();
  
  console.log(`Related to "${data.waypoint.title}":`);
  data.related.forEach(rel => {
    console.log(`  - ${rel.waypoint_id} (${rel.shared_terms.join(', ')})`);
  });
}
```

---

## 🎯 Key Features

### 1. Automatic Deduplication
- Finds similar waypoints using Jaccard similarity
- Merges duplicates while preserving variants
- Tracks frequency (how many galleries have this)

### 2. Connection Graph
- Waypoints connected by shared terms
- Strength calculated from term overlap
- Enables semantic exploration

### 3. Attribution & Privacy
- Every waypoint tracks its sources
- Shows which galleries contributed
- Respects user privacy settings

### 4. Scalability
- Inverted term index for fast search
- Lazy loading for large universes
- Efficient deduplication algorithm

---

## 📊 Example Flow

```
User uploads: italy-2024/gallery.json
  ├── Photo: ponte-vecchio.jpg
  │   └── Waypoint: "Water View" [water, reflection, architecture]
  ├── Photo: colosseum.jpg
  │   └── Waypoint: "Ancient Ruins" [building, history, architecture]
  └── Photo: trevi-fountain.jpg
      └── Waypoint: "Water Fountain" [water, architecture, fountain]

System processes:
  1. Extracts 3 waypoints
  2. Finds "Water View" similar to existing "Water Reflection" (0.8 match)
  3. Merges into existing waypoint, adds as variant
  4. Creates new waypoint for "Ancient Ruins"
  5. Finds "Water Fountain" similar to "Water View" (0.7 match)
  6. Merges, adds as variant
  7. Builds connections: Water ↔ Architecture (shared term)

Result:
  - 2 waypoints merged (frequency increased)
  - 1 new waypoint created
  - Connections built
  - Universe grows by 1 net waypoint
```

---

## 🚀 Ready to Implement!

This architecture enables:
- ✅ Single gallery import
- ✅ Multi-gallery merging
- ✅ Semantic exploration
- ✅ Cross-gallery discovery
- ✅ Community knowledge building

Start with Phase 1 (single gallery import) and expand from there! 🌍

