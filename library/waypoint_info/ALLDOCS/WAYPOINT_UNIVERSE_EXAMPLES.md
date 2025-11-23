# 🌍 Waypoint Universe - 5 Example Topics

These examples show how the Waypoint Universe works across different domains. Each uses the same placeholder photos but with different waypoint metadata.

---

## Example 1: 🥩 Cooking Steak

### User Uploads: cooking-steak-guide/gallery.json

```json
{
  "trip": {
    "title": "The Art of Cooking Steak",
    "subtitle": "From selection to plate"
  },
  "photos": [
    {
      "filename": "ponte-vecchio-florence.jpg",
      "title": "Selecting Quality Meat",
      "sub-points": [
        {
          "title": "Marbling Quality",
          "description": "Look for white fat distribution",
          "infoTerms": ["marbling", "quality", "selection", "beef", "fat"]
        },
        {
          "title": "Cut Selection",
          "description": "Ribeye vs NY Strip",
          "infoTerms": ["ribeye", "ny-strip", "cut", "selection", "beef"]
        }
      ]
    },
    {
      "filename": "airport-departure.jpg",
      "title": "Seasoning & Prep",
      "sub-points": [
        {
          "title": "Salt & Pepper",
          "description": "Simple seasoning technique",
          "infoTerms": ["seasoning", "salt", "pepper", "prep", "technique"]
        },
        {
          "title": "Room Temperature",
          "description": "Let meat rest before cooking",
          "infoTerms": ["temperature", "resting", "prep", "timing", "technique"]
        }
      ]
    },
    {
      "filename": "colosseum-rome.jpg",
      "title": "Cooking Method",
      "sub-points": [
        {
          "title": "High Heat Searing",
          "description": "Get that perfect crust",
          "infoTerms": ["heat", "searing", "crust", "cooking", "technique"]
        },
        {
          "title": "Temperature Control",
          "description": "Medium rare perfection",
          "infoTerms": ["temperature", "medium-rare", "doneness", "cooking", "technique"]
        }
      ]
    }
  ]
}
```

### Universe After Import

```json
{
  "waypoints": [
    {
      "id": "wp-steak-marbling-001",
      "title": "Marbling Quality",
      "infoTerms": ["marbling", "quality", "selection", "beef", "fat"],
      "frequency": 1,
      "sources": [{"gallery": "cooking-steak-guide", "photo": "ponte-vecchio-florence.jpg"}],
      "connections": [
        {"waypoint_id": "wp-steak-selection-001", "shared_terms": ["selection", "beef"]}
      ]
    },
    {
      "id": "wp-steak-selection-001",
      "title": "Cut Selection",
      "infoTerms": ["ribeye", "ny-strip", "cut", "selection", "beef"],
      "frequency": 1,
      "sources": [{"gallery": "cooking-steak-guide", "photo": "ponte-vecchio-florence.jpg"}],
      "connections": [
        {"waypoint_id": "wp-steak-marbling-001", "shared_terms": ["selection", "beef"]}
      ]
    },
    {
      "id": "wp-steak-seasoning-001",
      "title": "Salt & Pepper",
      "infoTerms": ["seasoning", "salt", "pepper", "prep", "technique"],
      "frequency": 1,
      "sources": [{"gallery": "cooking-steak-guide", "photo": "airport-departure.jpg"}],
      "connections": [
        {"waypoint_id": "wp-steak-temp-001", "shared_terms": ["prep", "technique"]}
      ]
    },
    {
      "id": "wp-steak-searing-001",
      "title": "High Heat Searing",
      "infoTerms": ["heat", "searing", "crust", "cooking", "technique"],
      "frequency": 1,
      "sources": [{"gallery": "cooking-steak-guide", "photo": "colosseum-rome.jpg"}],
      "connections": [
        {"waypoint_id": "wp-steak-temp-control-001", "shared_terms": ["cooking", "technique"]}
      ]
    }
  ]
}
```

### User Experience
```
Search: "marbling"
→ Returns: Marbling Quality waypoint
→ Related: Cut Selection (shared: selection, beef)

Search: "technique"
→ Returns: 4 waypoints (seasoning, resting, searing, temperature)
→ User learns: Complete cooking workflow
```

---

## Example 2: ⚽ Sports Soccer

### User Uploads: soccer-training/gallery.json

```json
{
  "trip": {
    "title": "Soccer Training Guide"
  },
  "photos": [
    {
      "filename": "ponte-vecchio-florence.jpg",
      "title": "Ball Control",
      "sub-points": [
        {
          "title": "Dribbling Basics",
          "description": "Keep ball close to feet",
          "infoTerms": ["dribbling", "ball-control", "technique", "footwork", "skill"]
        }
      ]
    },
    {
      "filename": "airport-departure.jpg",
      "title": "Passing Accuracy",
      "sub-points": [
        {
          "title": "Short Pass",
          "description": "5-10 yard passes",
          "infoTerms": ["passing", "accuracy", "technique", "footwork", "skill"]
        }
      ]
    },
    {
      "filename": "colosseum-rome.jpg",
      "title": "Shooting",
      "sub-points": [
        {
          "title": "Power Shot",
          "description": "Strike with instep",
          "infoTerms": ["shooting", "power", "technique", "footwork", "skill"]
        }
      ]
    }
  ]
}
```

### Universe After Import

```json
{
  "waypoints": [
    {
      "id": "wp-soccer-dribbling-001",
      "title": "Dribbling Basics",
      "infoTerms": ["dribbling", "ball-control", "technique", "footwork", "skill"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-soccer-passing-001", "shared_terms": ["technique", "footwork", "skill"]}
      ]
    },
    {
      "id": "wp-soccer-passing-001",
      "title": "Short Pass",
      "infoTerms": ["passing", "accuracy", "technique", "footwork", "skill"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-soccer-shooting-001", "shared_terms": ["technique", "footwork", "skill"]}
      ]
    },
    {
      "id": "wp-soccer-shooting-001",
      "title": "Power Shot",
      "infoTerms": ["shooting", "power", "technique", "footwork", "skill"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-soccer-passing-001", "shared_terms": ["technique", "footwork", "skill"]}
      ]
    }
  ]
}
```

### User Experience
```
Search: "technique"
→ Returns: 3 waypoints (dribbling, passing, shooting)
→ All connected by shared "technique", "footwork", "skill"
→ User sees: Complete skill progression
```

---

## Example 3: 💰 Investment - 401K Setup

### User Uploads: investment-401k/gallery.json

```json
{
  "trip": {
    "title": "How to Set Up a 401K"
  },
  "photos": [
    {
      "filename": "ponte-vecchio-florence.jpg",
      "title": "Understanding 401K",
      "sub-points": [
        {
          "title": "What is 401K",
          "description": "Employer-sponsored retirement plan",
          "infoTerms": ["401k", "retirement", "employer", "plan", "basics"]
        }
      ]
    },
    {
      "filename": "airport-departure.jpg",
      "title": "Enrollment Process",
      "sub-points": [
        {
          "title": "Employer Match",
          "description": "Maximize employer contribution",
          "infoTerms": ["employer-match", "contribution", "enrollment", "strategy", "savings"]
        }
      ]
    },
    {
      "filename": "colosseum-rome.jpg",
      "title": "Investment Strategy",
      "sub-points": [
        {
          "title": "Asset Allocation",
          "description": "Diversify your portfolio",
          "infoTerms": ["asset-allocation", "diversification", "investment", "strategy", "portfolio"]
        }
      ]
    }
  ]
}
```

### Universe After Import

```json
{
  "waypoints": [
    {
      "id": "wp-401k-basics-001",
      "title": "What is 401K",
      "infoTerms": ["401k", "retirement", "employer", "plan", "basics"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-401k-match-001", "shared_terms": ["employer", "plan"]}
      ]
    },
    {
      "id": "wp-401k-match-001",
      "title": "Employer Match",
      "infoTerms": ["employer-match", "contribution", "enrollment", "strategy", "savings"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-401k-allocation-001", "shared_terms": ["strategy", "savings"]}
      ]
    },
    {
      "id": "wp-401k-allocation-001",
      "title": "Asset Allocation",
      "infoTerms": ["asset-allocation", "diversification", "investment", "strategy", "portfolio"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-401k-match-001", "shared_terms": ["strategy"]}
      ]
    }
  ]
}
```

### User Experience
```
Search: "strategy"
→ Returns: 2 waypoints (employer match, asset allocation)
→ User learns: Complete 401K strategy

Search: "employer"
→ Returns: 2 waypoints (basics, match)
→ User understands: Employer role in retirement
```

---

## Example 4: 🗺️ Travel USA - Massachusetts

### User Uploads: travel-massachusetts/gallery.json

```json
{
  "trip": {
    "title": "Massachusetts Travel Guide"
  },
  "photos": [
    {
      "filename": "ponte-vecchio-florence.jpg",
      "title": "Boston History",
      "sub-points": [
        {
          "title": "Freedom Trail",
          "description": "Historic walking path",
          "infoTerms": ["boston", "history", "walking", "landmarks", "culture"]
        }
      ]
    },
    {
      "filename": "airport-departure.jpg",
      "title": "Cape Cod Beaches",
      "sub-points": [
        {
          "title": "Sandy Beaches",
          "description": "Beautiful coastal views",
          "infoTerms": ["cape-cod", "beaches", "coastal", "nature", "relaxation"]
        }
      ]
    },
    {
      "filename": "colosseum-rome.jpg",
      "title": "Fall Foliage",
      "sub-points": [
        {
          "title": "Autumn Colors",
          "description": "Peak foliage season",
          "infoTerms": ["fall", "foliage", "nature", "scenic", "seasonal"]
        }
      ]
    }
  ]
}
```

### Universe After Import

```json
{
  "waypoints": [
    {
      "id": "wp-mass-freedom-trail-001",
      "title": "Freedom Trail",
      "infoTerms": ["boston", "history", "walking", "landmarks", "culture"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-mass-foliage-001", "shared_terms": ["landmarks", "culture"]}
      ]
    },
    {
      "id": "wp-mass-beaches-001",
      "title": "Sandy Beaches",
      "infoTerms": ["cape-cod", "beaches", "coastal", "nature", "relaxation"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-mass-foliage-001", "shared_terms": ["nature"]}
      ]
    },
    {
      "id": "wp-mass-foliage-001",
      "title": "Autumn Colors",
      "infoTerms": ["fall", "foliage", "nature", "scenic", "seasonal"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-mass-beaches-001", "shared_terms": ["nature"]}
      ]
    }
  ]
}
```

### User Experience
```
Search: "nature"
→ Returns: 2 waypoints (beaches, foliage)
→ User discovers: Natural attractions in Massachusetts

Search: "boston"
→ Returns: Freedom Trail
→ User learns: Historical sites
```

---

## Example 5: 🎓 Prepare for College - Overview

### User Uploads: college-prep/gallery.json

```json
{
  "trip": {
    "title": "College Preparation Overview"
  },
  "photos": [
    {
      "filename": "ponte-vecchio-florence.jpg",
      "title": "Academic Preparation",
      "sub-points": [
        {
          "title": "SAT/ACT Prep",
          "description": "Standardized test preparation",
          "infoTerms": ["sat", "act", "testing", "academics", "preparation"]
        }
      ]
    },
    {
      "filename": "airport-departure.jpg",
      "title": "Application Process",
      "sub-points": [
        {
          "title": "Essay Writing",
          "description": "Craft compelling essays",
          "infoTerms": ["essay", "application", "writing", "preparation", "strategy"]
        }
      ]
    },
    {
      "filename": "colosseum-rome.jpg",
      "title": "Financial Planning",
      "sub-points": [
        {
          "title": "FAFSA & Scholarships",
          "description": "Funding your education",
          "infoTerms": ["fafsa", "scholarships", "financial", "funding", "planning"]
        }
      ]
    }
  ]
}
```

### Universe After Import

```json
{
  "waypoints": [
    {
      "id": "wp-college-sat-001",
      "title": "SAT/ACT Prep",
      "infoTerms": ["sat", "act", "testing", "academics", "preparation"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-college-essay-001", "shared_terms": ["preparation"]}
      ]
    },
    {
      "id": "wp-college-essay-001",
      "title": "Essay Writing",
      "infoTerms": ["essay", "application", "writing", "preparation", "strategy"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-college-fafsa-001", "shared_terms": ["preparation", "strategy"]}
      ]
    },
    {
      "id": "wp-college-fafsa-001",
      "title": "FAFSA & Scholarships",
      "infoTerms": ["fafsa", "scholarships", "financial", "funding", "planning"],
      "frequency": 1,
      "connections": [
        {"waypoint_id": "wp-college-essay-001", "shared_terms": ["preparation", "strategy"]}
      ]
    }
  ]
}
```

### User Experience
```
Search: "preparation"
→ Returns: 2 waypoints (SAT/ACT, essay writing)
→ User learns: Academic preparation steps

Search: "strategy"
→ Returns: 2 waypoints (essay writing, FAFSA)
→ User discovers: Complete college prep strategy
```

---

## 🎯 Key Insights from Examples

### Pattern 1: Hierarchical Learning
Each topic has a natural progression:
- Steak: Selection → Prep → Cooking
- Soccer: Dribbling → Passing → Shooting
- 401K: Basics → Enrollment → Strategy
- College: Academics → Application → Funding

### Pattern 2: Shared Terms Create Connections
```
Steak: "technique" connects all cooking steps
Soccer: "skill" connects all training elements
401K: "strategy" connects planning steps
College: "preparation" connects all phases
```

### Pattern 3: Cross-Domain Discovery
```
User searches "strategy":
- Could find: 401K strategy, college strategy, soccer strategy
- Discovers: Common planning principles across domains
```

### Pattern 4: Frequency Grows with Reuse
```
If 10 users upload steak guides:
- "Technique" waypoint frequency: 10+
- "Searing" waypoint frequency: 8+
- System learns: Most important concepts
```

---

## 🚀 Testing the Universe

### Test Scenario 1: Single Topic
```
Upload: cooking-steak-guide/gallery.json
Result: 4 waypoints created
Connections: 2 connections built
```

### Test Scenario 2: Multiple Topics
```
Upload: cooking-steak-guide/gallery.json
Upload: soccer-training/gallery.json
Upload: investment-401k/gallery.json
Result: 11 waypoints total
Connections: 8 connections built
```

### Test Scenario 3: Duplicate Topics
```
Upload: cooking-steak-guide/gallery.json (User A)
Upload: cooking-steak-guide-v2/gallery.json (User B)
Result: Deduplication merges similar waypoints
Frequency increases for common concepts
```

---

## 💡 Next Steps

1. **Create test gallery.json files** for each example
2. **Test import API** with single topic
3. **Test deduplication** with duplicate topics
4. **Test search** across all topics
5. **Test recommendations** based on user interests

**Ready to build!** 🌟

