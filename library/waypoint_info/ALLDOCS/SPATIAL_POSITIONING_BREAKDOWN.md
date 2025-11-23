# Spatial Gallery: Position Calculation Based on Term Similarity

## Overview
The spatial gallery calculates photo positions based on **semantic similarity** - how many terms (waypoint metadata) photos share. More similar photos appear closer to the center; dissimilar photos appear farther away in a "Star Wars trapezoid" perspective.

---

## Step 1: Extract Terms from Photos

### Code: `getPhotoTerms(photo)`
```javascript
function getPhotoTerms(photo) {
  if (!photo['sub-points']) return [];
  const terms = [];
  photo['sub-points'].forEach(wp => {
    if (wp.infoTerms && Array.isArray(wp.infoTerms)) {
      terms.push(...wp.infoTerms);
    }
  });
  return [...new Set(terms)];  // Remove duplicates
}
```

### Example:
```json
Photo: "Ponte Vecchio"
sub-points: [
  { infoTerms: ["water", "building", "architecture"] },
  { infoTerms: ["building", "man", "crowd"] },
  { infoTerms: ["food", "woman", "shopping"] }
]

Result: ["water", "building", "architecture", "man", "crowd", "food", "woman", "shopping"]
```

---

## Step 2: Calculate Commonality Between Two Photos

### Code: `getCommonality(photoA, photoB)`
```javascript
function getCommonality(photoA, photoB) {
  const termsA = getPhotoTerms(photoA);
  const termsB = getPhotoTerms(photoB);

  if (termsA.length === 0 || termsB.length === 0) return 0;

  // Count shared terms
  const shared = termsA.filter(t => termsB.includes(t)).length;
  
  // Count total unique terms (Jaccard similarity)
  const unique = new Set([...termsA, ...termsB]).size;

  // Return ratio: shared / total unique
  return shared / unique;
}
```

### Example:
```
Photo A (Ponte Vecchio): ["water", "building", "architecture", "man", "crowd", "food", "woman", "shopping"]
Photo B (Venice): ["water", "reflection", "boat", "building", "architecture", "man", "travel", "sky", "romantic"]

Shared terms: ["water", "building", "architecture", "man"] = 4 terms
Total unique: ["water", "building", "architecture", "man", "crowd", "food", "woman", "shopping", "reflection", "boat", "travel", "sky", "romantic"] = 13 terms

Commonality = 4 / 13 = 0.31 (31% similar)
```

---

## Step 3: Build Commonality Matrix

### Code: `calculateCommonalities()`
```javascript
function calculateCommonalities() {
  commonalityMatrix = [];

  for (let i = 0; i < allPhotos.length; i++) {
    commonalityMatrix[i] = [];
    for (let j = 0; j < allPhotos.length; j++) {
      if (i === j) {
        commonalityMatrix[i][j] = 1;  // Photo is 100% similar to itself
      } else {
        commonalityMatrix[i][j] = getCommonality(allPhotos[i], allPhotos[j]);
      }
    }
  }
}
```

### Result Matrix (7 photos):
```
        Ponte  Airport  Colosseum  Duomo  Venice  Trevi  Carbonara
Ponte    1.0    0.35     0.42      0.38   0.44    0.40   0.15
Airport  0.35   1.0      0.30      0.25   0.28    0.32   0.10
Colosseum 0.42  0.30     1.0       0.50   0.35    0.38   0.12
Duomo    0.38   0.25     0.50      1.0    0.32    0.40   0.08
Venice   0.44   0.28     0.35      0.32   1.0     0.42   0.10
Trevi    0.40   0.32     0.38      0.40   0.42    1.0    0.12
Carbonara 0.15  0.10     0.12      0.08   0.10    0.12   1.0
```

---

## Step 4: Calculate Position Based on Distance

### Code: `calculatePositions(centerX, centerY)`

When center photo is "Ponte Vecchio" (index 0):

```javascript
function calculatePositions(centerX, centerY) {
  const positions = {};
  
  // Center photo stays at center
  positions[0] = { x: centerX, y: centerY };

  // Get all other photos sorted by similarity to center
  const others = [
    { idx: 4, commonality: 0.44 },  // Venice (most similar)
    { idx: 2, commonality: 0.42 },  // Colosseum
    { idx: 5, commonality: 0.40 },  // Trevi
    { idx: 3, commonality: 0.38 },  // Duomo
    { idx: 1, commonality: 0.35 },  // Airport
    { idx: 6, commonality: 0.15 }   // Carbonara (least similar)
  ];

  others.forEach((item, i) => {
    const commonality = item.commonality;
    const distance = 1 - commonality;  // 0 = identical, 1 = completely different
    
    // Depth factor: 0 (close) to 1 (far)
    const depthFactor = Math.min(1, distance * 2);
    
    // Horizontal spread increases with depth
    const horizontalRatio = (i / (others.length - 1)) - 0.5;  // -0.5 to 0.5
    const horizontalSpread = 100 + depthFactor * 400;
    
    // Vertical angle constrained to ±15°
    const verticalAngle = (15 * Math.PI / 180) * depthFactor * (Math.random() - 0.5) * 2;
    
    // Calculate final position
    const baseDistance = 150 + depthFactor * 600;
    const x = centerX + horizontalRatio * horizontalSpread;
    const y = centerY + Math.tan(verticalAngle) * baseDistance;
    
    positions[item.idx] = { x, y };
  });

  return positions;
}
```

### Position Calculation Example (Venice, idx=4):
```
commonality = 0.44
distance = 1 - 0.44 = 0.56
depthFactor = min(1, 0.56 * 2) = 1.0

horizontalRatio = (0 / 5) - 0.5 = -0.5
horizontalSpread = 100 + 1.0 * 400 = 500
x = 512 + (-0.5) * 500 = 262

verticalAngle = (15° * π/180) * 1.0 * random = ~0.15 radians
baseDistance = 150 + 1.0 * 600 = 750
y = 384 + tan(0.15) * 750 = 384 + 113 = 497

Position: { x: 262, y: 497 }
```

---

## Step 5: Apply Visual Effects Based on Distance

### Code: Rendering with distance-based effects
```javascript
const commonality = commonalityMatrix[centerPhotoIndex][idx];
const distance = 1 - commonality;

// Blur increases with distance
const blurAmount = idx === centerPhotoIndex ? 0 : Math.min(8, distance * 10);

// Brightness decreases with distance
const brightness = idx === centerPhotoIndex ? 1 : Math.max(0.6, 1 - distance * 0.4);

// Apply filter
card.style.filter = `brightness(${brightness}) blur(${blurAmount}px)`;
```

### Visual Effect Examples:
```
Venice (distance=0.56):
  blur = min(8, 0.56 * 10) = 5.6px
  brightness = max(0.6, 1 - 0.56 * 0.4) = 0.776

Carbonara (distance=0.85):
  blur = min(8, 0.85 * 10) = 8px
  brightness = max(0.6, 1 - 0.85 * 0.4) = 0.66
```

---

## Summary: Similarity → Position Pipeline

```
Photo Terms → Commonality Score → Distance → Position + Visual Effects
   ↓              ↓                  ↓            ↓
Extract all   Compare shared    1 - commonality  Trapezoid layout
waypoint      terms using       (0=same, 1=diff) with blur/brightness
terms         Jaccard index                      based on distance
```

**Key Formula:**
```
Commonality = Shared Terms / Total Unique Terms
Distance = 1 - Commonality
Position = Center + (Distance × Spread Factor)
Blur = Distance × 10 (capped at 8px)
```

