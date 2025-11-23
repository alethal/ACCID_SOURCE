# Spatial Gallery - Code Reference

## Key Functions Implemented

### 1. Search & Filter

```javascript
function applySearchFilter() {
  if (!currentSearchFilter) {
    filteredPhotoIndices = null;
    renderGallery();
    return;
  }

  const searchTerms = currentSearchFilter
    .split(',')
    .map(t => t.trim().toLowerCase())
    .filter(t => t);
  
  filteredPhotoIndices = allPhotos
    .map((photo, idx) => {
      const photoTerms = getPhotoTerms(photo).map(t => t.toLowerCase());
      const matches = searchTerms.filter(st => 
        photoTerms.some(pt => pt.includes(st))
      );
      return { idx, matchCount: matches.length };
    })
    .filter(item => item.matchCount > 0)
    .sort((a, b) => b.matchCount - a.matchCount)
    .map(item => item.idx);

  renderGallery();
}
```

---

### 2. Navigation History & Breadcrumbs

```javascript
function addToNavigationHistory(photoIdx) {
  const photo = allPhotos[photoIdx];
  const exists = navigationHistory.some(h => h.idx === photoIdx);
  
  if (!exists) {
    navigationHistory.push({ idx: photoIdx, title: photo.title });
    if (navigationHistory.length > 10) navigationHistory.shift();
  }
  
  updateBreadcrumbTrail();
}

function updateBreadcrumbTrail() {
  if (navigationHistory.length === 0) {
    document.getElementById('breadcrumbTrail').style.display = 'none';
    return;
  }

  document.getElementById('breadcrumbTrail').style.display = 'block';
  const items = document.getElementById('breadcrumbItems');
  items.innerHTML = navigationHistory.map((h, i) => `
    <div class="breadcrumb-item ${h.idx === centerPhotoIndex ? 'active' : ''}" 
         onclick="selectPhoto(${h.idx})" 
         title="${h.title}">
      ${h.title.substring(0, 15)}${h.title.length > 15 ? '...' : ''}
    </div>
  `).join('');
}
```

---

### 3. Hover Tooltips

```javascript
function showPhotoTooltip(photoIdx, event) {
  const photo = allPhotos[photoIdx];
  const terms = getPhotoTerms(photo);
  const tooltip = document.getElementById('photoTooltip');

  tooltip.innerHTML = `
    <div class="tooltip-title">${photo.title}</div>
    <div style="font-size: 0.8em; color: #ccc; margin-bottom: 0.5em;">
      📍 ${photo.location || 'Unknown'} • Day ${photo.day}
    </div>
    <div class="tooltip-terms">
      ${terms.slice(0, 6).map(t => 
        `<span class="tooltip-term">${t}</span>`
      ).join('')}
    </div>
  `;

  tooltip.classList.add('active');
  tooltip.style.left = (event.clientX + 10) + 'px';
  tooltip.style.top = (event.clientY + 10) + 'px';
}

function hidePhotoTooltip() {
  document.getElementById('photoTooltip').classList.remove('active');
}
```

---

### 4. Connection Lines

```javascript
function drawConnectionLines() {
  const svg = document.getElementById('connectionLines');
  svg.innerHTML = '';

  const cards = document.querySelectorAll('.photo-card');
  if (cards.length < 2) return;

  const centerCard = document.querySelector('.photo-card.center');
  if (!centerCard) return;

  const centerRect = centerCard.getBoundingClientRect();
  const centerX = centerRect.left + centerRect.width / 2;
  const centerY = centerRect.top + centerRect.height / 2;

  // Draw lines to nearby photos
  cards.forEach((card, idx) => {
    if (card.classList.contains('center')) return;

    const rect = card.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', centerX);
    line.setAttribute('y1', centerY);
    line.setAttribute('x2', x);
    line.setAttribute('y2', y);

    // Highlight lines for near photos
    if (card.classList.contains('near')) {
      line.classList.add('active');
    }

    svg.appendChild(line);
  });
}
```

---

### 5. Semantic Clustering

```javascript
function highlightSemanticClusters() {
  const cards = document.querySelectorAll('.photo-card');
  cards.forEach(card => card.classList.remove('cluster-highlight'));

  const centerTerms = getPhotoTerms(allPhotos[centerPhotoIndex]);
  const threshold = 0.6;

  cards.forEach((card, idx) => {
    if (idx === centerPhotoIndex) return;
    const commonality = commonalityMatrix[centerPhotoIndex][idx];
    if (commonality >= threshold) {
      card.classList.add('cluster-highlight');
    }
  });
}
```

---

## CSS Styling Reference

### Smooth Animations
```css
.photo-card {
  transition: all 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

### 3D Perspective
```css
.photo-card.center {
  transform: translate(-50%, -50%) scale(1.2) perspective(1200px) rotateY(0deg);
}

.photo-card.near {
  transform: perspective(1200px) rotateX(-8deg) rotateY(-5deg) scale(1);
}
```

### Semantic Clustering
```css
.photo-card.cluster-highlight {
  box-shadow: 0 0 30px rgba(255, 102, 0, 0.6), 
              inset 0 0 20px rgba(255, 102, 0, 0.2);
  border: 2px solid rgba(255, 102, 0, 0.5);
}
```

### Connection Lines
```css
svg.connection-lines line {
  stroke: rgba(255, 102, 0, 0.2);
  stroke-width: 1;
  transition: all 0.3s ease;
}

svg.connection-lines line.active {
  stroke: rgba(255, 102, 0, 0.6);
  stroke-width: 2;
  filter: drop-shadow(0 0 5px rgba(255, 102, 0, 0.4));
}
```

### Tooltips
```css
.photo-tooltip {
  background: rgba(0, 0, 0, 0.95);
  border: 1px solid rgba(255, 102, 0, 0.3);
  backdrop-filter: blur(10px);
  animation: tooltipFadeIn 0.3s ease;
}

@keyframes tooltipFadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

### Search Bar
```css
.search-container {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  padding: 1em;
  border-radius: 12px;
}

.search-input {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 102, 0, 0.3);
  color: white;
  padding: 0.75em 1em;
  width: 300px;
}

.search-input:focus {
  outline: none;
  background: rgba(255, 255, 255, 0.15);
  border-color: #ff6600;
  box-shadow: 0 0 15px rgba(255, 102, 0, 0.3);
}
```

### Breadcrumbs
```css
.breadcrumb-trail {
  position: fixed;
  bottom: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(10px);
  padding: 1em;
  border-radius: 12px;
}

.breadcrumb-item {
  display: inline-block;
  background: rgba(255, 102, 0, 0.2);
  color: #ff6600;
  padding: 0.4em 0.8em;
  border-radius: 6px;
  margin: 0.3em;
  cursor: pointer;
  transition: all 0.3s ease;
}

.breadcrumb-item.active {
  background: rgba(255, 102, 0, 0.6);
  font-weight: 600;
}
```

---

## Integration Points

### In renderGallery()
```javascript
// Add hover tooltips
card.addEventListener('mouseenter', (e) => showPhotoTooltip(idx, e));
card.addEventListener('mouseleave', hidePhotoTooltip);

// Draw connections and clusters after render
setTimeout(() => {
  drawConnectionLines();
  highlightSemanticClusters();
}, 100);
```

### In selectPhoto()
```javascript
function selectPhoto(idx) {
  centerPhotoIndex = idx;
  addToNavigationHistory(idx);  // ← NEW
  renderGallery();
  showThumbnailPreviews(idx);
}
```

### In initializeEventListeners()
```javascript
const searchInput = document.getElementById('searchInput');
searchInput.addEventListener('input', (e) => {
  currentSearchFilter = e.target.value.toLowerCase();
  applySearchFilter();
});
```

---

## Performance Notes

- **Debounced Rendering**: Connection lines drawn with 100ms delay
- **SVG Reuse**: Single SVG element for all lines
- **CSS Transitions**: Hardware-accelerated
- **History Limit**: Only 10 photos tracked
- **Partial Matching**: Substring search for flexibility

All features are optimized for smooth performance! ✨

