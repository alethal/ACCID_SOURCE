# 🚀 Quick Integration Guide: Add Spread Control to ACCID

## Where to Add the Control

Based on your screenshot, add the spread control in the **gallery creation/editing interface**.

---

## Step 1: Add UI Control to Gallery Settings

**Location:** Right after the "Setup Perspectives" section

```html
<!-- Existing: Setup Perspectives section -->
<div class="perspectives-section">
  <!-- Dad, Sister, Mom, Photographer perspectives -->
</div>

<!-- 🆕 NEW: Add Spread Control Here -->
<div class="spatial-spread-control" style="margin: 1.5rem 0; padding: 1rem; background: #f9fafb; border-radius: 8px; border: 1px solid #e5e7eb;">
  <h3 style="font-size: 1rem; color: #374151; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.5rem;">
    <span>📐</span>
    <span>Spatial View Layout</span>
    <span style="font-size: 0.75rem; color: #9ca3af; font-weight: normal;">(How spread out should photos be?)</span>
  </h3>

  <!-- Preset Buttons -->
  <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; margin-top: 0.75rem;">
    <button class="spread-preset" data-spread="tight">
      🤝 Tight
    </button>
    <button class="spread-preset active" data-spread="balanced">
      ⚖️ Balanced
    </button>
    <button class="spread-preset" data-spread="spread">
      🌟 Spread
    </button>
    <button class="spread-preset" data-spread="maximum">
      🎨 Maximum
    </button>
  </div>

  <!-- Description -->
  <div id="spreadDescription" style="margin-top: 0.75rem; font-size: 0.85rem; color: #6b7280; padding: 0.5rem; background: white; border-radius: 4px;">
    Good balance between relationships and visual clarity
  </div>
</div>

<style>
.spread-preset {
  padding: 0.5rem;
  border: 2px solid #e5e7eb;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 0.85rem;
  font-weight: 500;
}

.spread-preset:hover {
  border-color: #6366f1;
  background: #f5f7ff;
}

.spread-preset.active {
  border-color: #6366f1;
  background: #eef2ff;
  color: #4f46e5;
}
</style>
```

---

## Step 2: Add JavaScript Logic

```javascript
// Spread presets configuration
const SPREAD_PRESETS = {
  tight: {
    spreadPower: 0.85,
    maxRadius: 400,
    angleVariation: 0.2,
    description: 'Shows relationships - similar items cluster closely'
  },
  balanced: {
    spreadPower: 0.6,
    maxRadius: 600,
    angleVariation: 0.3,
    description: 'Good balance between relationships and visual clarity'
  },
  spread: {
    spreadPower: 0.45,
    maxRadius: 700,
    angleVariation: 0.4,
    description: 'More separation - easier to see individual photos'
  },
  maximum: {
    spreadPower: 0.3,
    maxRadius: 850,
    angleVariation: 0.5,
    description: 'Maximum spread - uses full canvas'
  }
};

// Current spread (default to balanced)
let currentSpread = 'balanced';

// Initialize buttons
document.querySelectorAll('.spread-preset').forEach(btn => {
  btn.addEventListener('click', function() {
    // Update active state
    document.querySelectorAll('.spread-preset').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    
    // Update current spread
    currentSpread = this.dataset.spread;
    
    // Update description
    const desc = SPREAD_PRESETS[currentSpread].description;
    document.getElementById('spreadDescription').textContent = desc;
    
    // Save to gallery data
    saveGallerySettings();
  });
});

// Save to gallery JSON
function saveGallerySettings() {
  // Add to your existing gallery save function
  const galleryData = {
    // ... existing gallery data
    spatialSettings: SPREAD_PRESETS[currentSpread],
    spatialPreset: currentSpread
  };
  
  // Your existing save logic here
  // e.g., POST to /api/save-gallery or update JSON file
}
```

---

## Step 3: Update Gallery JSON Schema

Add this to your `gallery_data.json`:

```json
{
  "title": "Italy Adventure 2024",
  "description": "Our best trip yet",
  "perspectives": [
    {
      "name": "Dad",
      "color": "#3b82f6",
      "description": "Engineering mind - notices technical details"
    },
    {
      "name": "Sister", 
      "color": "#eab308",
      "description": "Social media lens - notices aesthetic moments"
    },
    {
      "name": "Mom",
      "color": "#22c55e", 
      "description": "Organizer mindset - notices logistics and people"
    },
    {
      "name": "Photographer",
      "color": "#f97316",
      "description": "Artistic eye - notices composition and lighting"
    }
  ],
  "spatialSettings": {
    "preset": "balanced",
    "spreadPower": 0.6,
    "maxRadius": 600,
    "angleVariation": 0.3
  },
  "photos": [...]
}
```

---

## Step 4: Update the Spatial Template

**File:** `spatial.html` or wherever your spatial viewer is

**Find:** The `calculatePositions()` function

**Replace with:**

```javascript
function calculatePositions(centerX, centerY) {
  const positions = {};
  positions[centerPhotoIndex] = { x: centerX, y: centerY };

  const others = allPhotos
    .map((p, idx) => ({ idx, commonality: commonalityMatrix[centerPhotoIndex][idx] }))
    .filter(p => p.idx !== centerPhotoIndex)
    .sort((a, b) => b.commonality - a.commonality);

  // 🆕 Load spread settings from gallery data
  const spatialSettings = galleryData.spatialSettings || {
    spreadPower: 0.6,
    maxRadius: 600,
    angleVariation: 0.3
  };

  const { spreadPower, maxRadius, angleVariation } = spatialSettings;

  others.forEach((item, i) => {
    const commonality = item.commonality;
    const distance = 1 - commonality;

    // Apply user's chosen spread
    const amplifiedDistance = Math.pow(distance, spreadPower);
    const radialDistance = 200 + amplifiedDistance * maxRadius;

    const totalOthers = others.length;
    const usableAngleRange = Math.PI * (300 / 180);
    const startAngle = Math.PI * (30 / 180);
    const angleStep = usableAngleRange / totalOthers;
    const baseAngle = startAngle + (i * angleStep);
    const angleOffset = (Math.random() - 0.5) * angleVariation;
    const finalAngle = baseAngle + angleOffset;

    const horizontalScale = 1.3;
    const verticalScale = 0.85;

    const x = centerX + Math.cos(finalAngle) * radialDistance * horizontalScale;
    const y = centerY + Math.sin(finalAngle) * radialDistance * verticalScale;

    positions[item.idx] = { x, y };
  });

  return positions;
}
```

---

## Step 5: Export Logic

When exporting to standalone HTML:

```python
# In your Python export function

def export_spatial_gallery(gallery_data, output_path):
    # ... existing code
    
    # Include spatial settings in exported JSON
    exported_data = {
        'photos': gallery_data['photos'],
        'waypoints': gallery_data['waypoints'],
        'spatialSettings': gallery_data.get('spatialSettings', {
            'preset': 'balanced',
            'spreadPower': 0.6,
            'maxRadius': 600,
            'angleVariation': 0.3
        })
    }
    
    # Write to template
    template = load_template('spatial_template.html')
    html = template.render(gallery_data=exported_data)
    
    with open(output_path, 'w') as f:
        f.write(html)
```

---

## Step 6: Universe Mode Override

For Universe submissions, always use balanced:

```javascript
// In your Universe upload function

function prepareForUniverse(galleryData) {
  return {
    ...galleryData,
    spatialSettings: {
      preset: 'balanced',
      spreadPower: 0.6,
      maxRadius: 600,
      angleVariation: 0.3,
      locked: true,
      note: 'Universe uses fixed settings for consistency'
    }
  };
}
```

---

## Testing Checklist

- [ ] Spread control appears in gallery editor
- [ ] Clicking presets updates the UI
- [ ] Settings save to gallery JSON
- [ ] Spatial view reflects chosen spread
- [ ] Export includes spatial settings
- [ ] Universe mode overrides to balanced
- [ ] Settings persist on reload

---

## User Experience Flow

1. **Create Gallery**
   - User adds photos
   - Sets up perspectives (Dad, Sister, Mom, Photographer)
   - **NEW:** Chooses spread style

2. **Preview**
   - Click "Spatial View" button
   - See photos arranged with chosen spread
   - Can go back and adjust if needed

3. **Export**
   - Export includes spread settings
   - Standalone HTML works with settings
   - Universe version uses balanced (if shared)

---

## Quick Implementation Priority

**Minimum Viable:**
1. ✅ Add 4 preset buttons
2. ✅ Save to gallery JSON
3. ✅ Load in spatial view

**Nice to Have:**
- Custom slider for fine-tuning
- Preview before/after
- Per-perspective spread (different for each person?)
- Animation when switching spreads

**Future Ideas:**
- AI-suggested spread based on content analysis
- A/B testing different spreads
- Analytics on which spreads users prefer

---

## Where Files Are

```
accid/
├── templates/
│   ├── gallery_editor.html         ← Add spread control here
│   └── spatial_viewer.html         ← Update calculatePositions here
├── static/
│   ├── js/
│   │   └── gallery_spatial.js      ← Spread logic goes here
│   └── data/
│       └── gallery_data.json       ← Settings saved here
└── app.py                          ← Export logic updates here
```

---

## Final Result

Users see this when creating a gallery:

```
📐 Spatial View Layout (How spread out should photos be?)

[🤝 Tight] [⚖️ Balanced] [🌟 Spread] [🎨 Maximum]
           ^^^^ ACTIVE ^^^^

Good balance between relationships and visual clarity
```

Simple, clear, powerful! 🎯

---

## Support & Documentation

Link to these docs for users:
- `SPREAD-PRESETS-GUIDE.md` - When to use each preset
- `UNIVERSE-VS-CREATOR-MODE.md` - Philosophy and use cases

Make it a tooltip: "Not sure which to pick? [Learn more →]"

---

**That's it!** Simple addition, huge user control. 🚀
