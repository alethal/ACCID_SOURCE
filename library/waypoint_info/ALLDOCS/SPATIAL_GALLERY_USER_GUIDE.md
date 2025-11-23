# Spatial Gallery - User Guide

## What You'll See

### 1. The Main Gallery View
```
                    ┌─────────────────────────────────┐
                    │   🔍 Search by terms...         │  ← Search Bar (Top)
                    └─────────────────────────────────┘

        ╔═══════════════════════════════════════════════════════╗
        ║                                                       ║
        ║         [Blurry]  [Blurry]                           ║
        ║                                                       ║
        ║              ╱─────────────────╲                      ║
        ║             ╱                   ╲                     ║
        ║            │   [Center Photo]    │  ← Largest, Clearest
        ║             ╲                   ╱                     ║
        ║              ╲─────────────────╱                      ║
        ║                                                       ║
        ║         [Blurry]  [Blurry]                           ║
        ║                                                       ║
        ╚═══════════════════════════════════════════════════════╝

┌──────────────────────────────────────────────────────────────┐
│ 🔙 Navigation History                                        │
│ [Ponte Vecchio] [Venice] [Colosseum] [Duomo]               │
└──────────────────────────────────────────────────────────────┘
```

### 2. Hover Over a Photo
```
When you hover over any photo:

    ┌─────────────────────────────┐
    │ Ponte Vecchio               │  ← Photo Title
    │ 📍 Florence • Day 3         │  ← Location & Day
    │ [water] [building] [arch]   │  ← Top Terms
    └─────────────────────────────┘
         ↑
    Tooltip appears near cursor
```

### 3. Semantic Clustering
```
Center Photo: "Ponte Vecchio" (water, building, architecture, man, crowd)

Highly Similar Photos (>60% match):
    ✨ [Venice] - glowing halo, connected by line
    ✨ [Colosseum] - glowing halo, connected by line
    ✨ [Trevi] - glowing halo, connected by line

Less Similar Photos:
    [Airport] - no halo, faint connection line
    [Carbonara] - no halo, very faint line
```

### 4. Search in Action
```
User types: "water, building"

BEFORE:
    [All 7 photos visible, spread across trapezoid]

AFTER:
    [Venice] ← Closest (has both water + building)
    [Ponte Vecchio] ← Center (has both)
    [Colosseum] ← Near (has building)
    [Others fade away]
```

### 5. Click a Photo
```
When you click a photo:

1. Photo smoothly FLIES to center with bouncy animation
2. Other photos recede with layered shadows
3. Breadcrumb trail updates at bottom-left
4. Waypoint dots appear on new center photo
5. Related photos pop in around it
```

### 6. Waypoint Interaction
```
Click a waypoint dot on center photo:

    ┌─────────────────────────────────────┐
    │ Waypoint: Water View                │
    │ "River below the bridge"            │
    │ [water] [reflection] [architecture] │
    └─────────────────────────────────────┘

    Related photos pop in around center:
    
         [Photo A]  [Photo B]
              ╲      ╱
               [Center]
              ╱      ╲
         [Photo C]  [Photo D]
```

---

## Navigation Patterns

### Pattern 1: Explore by Similarity
1. Start at any photo
2. Hover to see terms
3. Click a similar photo (glowing halo)
4. Watch it fly to center
5. Repeat to explore semantic clusters

### Pattern 2: Search for Specific Content
1. Type search terms in top bar (e.g., "water, food")
2. Matching photos move closer to center
3. Click one to explore that cluster
4. Clear search to see full gallery again

### Pattern 3: Follow Waypoint Paths
1. Click center photo's waypoint dots
2. See related photos pop in around it
3. Click a related photo to navigate there
4. Repeat to follow semantic paths

### Pattern 4: Backtrack Your Journey
1. Click breadcrumb trail at bottom-left
2. Jump back to any previous photo
3. Continue exploring from there

---

## Visual Cues

| Visual | Meaning |
|--------|---------|
| **Large, Clear Photo** | Center photo (most relevant) |
| **Medium, Slightly Blurry** | Near photos (similar) |
| **Small, Very Blurry** | Distant photos (less similar) |
| **Glowing Halo** | Highly similar (>60% match) |
| **Orange Connection Line** | Direct semantic link |
| **Faint Connection Line** | Weak semantic link |
| **Tooltip on Hover** | Photo details & terms |
| **Breadcrumb Trail** | Your navigation history |
| **Waypoint Dots** | Sub-locations on center photo |
| **Pop-in Animation** | Related photos appearing |

---

## Tips for Best Experience

✅ **Do:**
- Hover over photos to discover terms
- Use search to find specific content
- Click glowing halos to explore clusters
- Use breadcrumbs to backtrack
- Click waypoint dots to explore sub-locations

❌ **Don't:**
- Expect instant results on slow connections
- Search for exact phrases (use individual terms)
- Forget to check breadcrumbs for history

---

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Esc` | Close overlay modal |
| `Click` | Select photo / navigate |
| `Hover` | Show tooltip |

---

## Performance Notes

- **Smooth animations** on modern browsers (Chrome, Firefox, Safari, Edge)
- **Connection lines** redraw on each navigation (optimized with SVG)
- **Search filtering** happens in real-time as you type
- **Tooltips** appear instantly on hover
- **Breadcrumbs** track last 10 photos visited

Enjoy exploring your spatial gallery! 🎯

