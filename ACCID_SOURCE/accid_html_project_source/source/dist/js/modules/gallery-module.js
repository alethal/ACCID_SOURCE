// gallery-module.js - Photo gallery with thumbnails

window.GalleryModule = {
  type: 'gallery',

  create: (options = {}) => ({
    id: `gallery-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'gallery',
    images: options.images || [
      {
        src: '../placeholder/hero.jpg',
        caption: 'Photo 1'
      },
      {
        src: '../placeholder/colosseum-rome.jpg',
        caption: 'Photo 2'
      },
      {
        src: '../placeholder/venice-grand-canal.jpg',
        caption: 'Photo 3'
      }
    ],
    currentIndex: 0,
    showCaptions: options.showCaptions !== false, // default true
    autoAdvance: options.autoAdvance || false,
    autoAdvanceInterval: options.autoAdvanceInterval || 3000, // ms
    thumbnailSize: options.thumbnailSize || '80px',
    order: options.order || 0,
    disabledFields: options.disabledFields || []
  }),

  render: (data, moduleRegistry, isEditMode = false) => {
    const galleryId = `gallery-${data.id}`;
    const currentImage = data.images[data.currentIndex] || data.images[0];

    // Generate thumbnails HTML
    const thumbnailsHTML = data.images.map((img, index) => `
      <div class="gallery-thumbnail ${index === data.currentIndex ? 'active' : ''}"
           onclick="window.galleryNavigate('${data.id}', ${index})"
           style="width: ${data.thumbnailSize};
                  height: ${data.thumbnailSize};
                  cursor: pointer;
                  border: 3px solid ${index === data.currentIndex ? '#007bff' : 'transparent'};
                  border-radius: 4px;
                  overflow: hidden;
                  transition: all 0.2s;">
        <img src="${img.src}"
             alt="${img.caption || ''}"
             style="width: 100%; height: 100%; object-fit: cover;">
      </div>
    `).join('');

    return `
      <div class="module-gallery"
           data-module-id="${data.id}"
           data-module-type="gallery"
           id="${galleryId}">

        <!-- Main Image Display -->
        <div class="gallery-main"
             style="position: relative;
                    width: 100%;
                    aspect-ratio: 16/9;
                    background: #000;
                    border-radius: 8px;
                    overflow: hidden;
                    margin-bottom: 15px;">

          <!-- Current Image -->
          <img src="${currentImage.src}"
               alt="${currentImage.caption || ''}"
               style="width: 100%;
                      height: 100%;
                      object-fit: contain;
                      display: block;">

          <!-- Navigation Arrows -->
          <button class="gallery-prev"
                  onclick="window.galleryPrev('${data.id}')"
                  style="position: absolute;
                         left: 10px;
                         top: 50%;
                         transform: translateY(-50%);
                         background: rgba(0, 0, 0, 0.5);
                         color: white;
                         border: none;
                         border-radius: 50%;
                         width: 48px;
                         height: 48px;
                         font-size: 24px;
                         cursor: pointer;
                         display: flex;
                         align-items: center;
                         justify-content: center;
                         transition: all 0.2s;
                         z-index: 10;"
                  onmouseover="this.style.background='rgba(0, 0, 0, 0.8)'"
                  onmouseout="this.style.background='rgba(0, 0, 0, 0.5)'">
            ←
          </button>

          <button class="gallery-next"
                  onclick="window.galleryNext('${data.id}')"
                  style="position: absolute;
                         right: 10px;
                         top: 50%;
                         transform: translateY(-50%);
                         background: rgba(0, 0, 0, 0.5);
                         color: white;
                         border: none;
                         border-radius: 50%;
                         width: 48px;
                         height: 48px;
                         font-size: 24px;
                         cursor: pointer;
                         display: flex;
                         align-items: center;
                         justify-content: center;
                         transition: all 0.2s;
                         z-index: 10;"
                  onmouseover="this.style.background='rgba(0, 0, 0, 0.8)'"
                  onmouseout="this.style.background='rgba(0, 0, 0, 0.5)'">
            →
          </button>

          <!-- Caption Overlay -->
          ${data.showCaptions && currentImage.caption ? `
            <div style="position: absolute;
                       bottom: 0;
                       left: 0;
                       right: 0;
                       background: rgba(0, 0, 0, 0.7);
                       color: white;
                       padding: 12px 20px;
                       text-align: center;
                       font-size: 16px;">
              ${currentImage.caption}
            </div>
          ` : ''}

          <!-- Photo Counter -->
          <div style="position: absolute;
                     top: 10px;
                     right: 10px;
                     background: rgba(0, 0, 0, 0.7);
                     color: white;
                     padding: 6px 12px;
                     border-radius: 20px;
                     font-size: 14px;
                     font-weight: 600;">
            ${data.currentIndex + 1} / ${data.images.length}
          </div>

          <!-- Auto-Advance Toggle -->
          <button class="gallery-auto-toggle"
                  onclick="window.galleryToggleAuto('${data.id}')"
                  style="position: absolute;
                         top: 10px;
                         left: 10px;
                         background: ${data.autoAdvance ? '#28a745' : 'rgba(0, 0, 0, 0.7)'};
                         color: white;
                         border: none;
                         border-radius: 20px;
                         padding: 6px 12px;
                         font-size: 14px;
                         font-weight: 600;
                         cursor: pointer;
                         transition: all 0.2s;"
                  onmouseover="this.style.opacity='0.8'"
                  onmouseout="this.style.opacity='1'">
            ${data.autoAdvance ? '⏸ Auto' : '▶ Auto'}
          </button>
        </div>

        <!-- Thumbnail Strip -->
        <div class="gallery-thumbnails"
             style="display: flex;
                    gap: 10px;
                    justify-content: center;
                    flex-wrap: wrap;
                    padding: 10px;
                    background: #f5f5f5;
                    border-radius: 8px;">
          ${thumbnailsHTML}
        </div>

        ${isEditMode ? `
          <div style="margin-top: 15px; text-align: center;">
            <button onclick="window.editGalleryImages('${data.id}')"
                    style="padding: 8px 16px;
                           background: #007bff;
                           color: white;
                           border: none;
                           border-radius: 4px;
                           cursor: pointer;
                           font-weight: 600;">
              ✏️ Edit Gallery Images
            </button>
          </div>
        ` : ''}
      </div>
    `;
  }
};

// Gallery navigation functions (global so onclick can access them)
window.galleryNavigate = function(galleryId, index) {
  const data = HTMLModuleBlobber.getData();
  const gallery = data.modules.find(m => m.id === galleryId);

  if (!gallery) return;

  gallery.currentIndex = index;
  HTMLModuleBlobber.updateModule(galleryId, gallery);

  // Re-render just this gallery
  const galleryEl = document.querySelector(`[data-module-id="${galleryId}"]`).closest('.module-editable');
  if (galleryEl) {
    const builderData = HTMLModuleBlobber.getData();
    const renderedHTML = window.renderModule(gallery, builderData.moduleRegistry, true);
    galleryEl.querySelector('.module-gallery').outerHTML = renderedHTML;
  }
};

window.galleryPrev = function(galleryId) {
  const data = HTMLModuleBlobber.getData();
  const gallery = data.modules.find(m => m.id === galleryId);

  if (!gallery) return;

  gallery.currentIndex = gallery.currentIndex > 0
    ? gallery.currentIndex - 1
    : gallery.images.length - 1; // Wrap to end

  window.galleryNavigate(galleryId, gallery.currentIndex);
};

window.galleryNext = function(galleryId) {
  const data = HTMLModuleBlobber.getData();
  const gallery = data.modules.find(m => m.id === galleryId);

  if (!gallery) return;

  gallery.currentIndex = gallery.currentIndex < gallery.images.length - 1
    ? gallery.currentIndex + 1
    : 0; // Wrap to start

  window.galleryNavigate(galleryId, gallery.currentIndex);
};

window.galleryToggleAuto = function(galleryId) {
  const data = HTMLModuleBlobber.getData();
  const gallery = data.modules.find(m => m.id === galleryId);

  if (!gallery) return;

  // Toggle auto-advance
  gallery.autoAdvance = !gallery.autoAdvance;
  HTMLModuleBlobber.updateModule(galleryId, gallery);

  // Re-render to show updated button
  const galleryEl = document.querySelector(`[data-module-id="${galleryId}"]`).closest('.module-editable');
  if (galleryEl) {
    const builderData = HTMLModuleBlobber.getData();
    const renderedHTML = window.renderModule(gallery, builderData.moduleRegistry, true);
    galleryEl.querySelector('.module-gallery').outerHTML = renderedHTML;
  }

  // Start/stop auto-advance interval
  if (gallery.autoAdvance) {
    startGalleryAutoAdvance(galleryId);
  } else {
    stopGalleryAutoAdvance(galleryId);
  }
};

// Track auto-advance intervals
const galleryIntervals = {};

function startGalleryAutoAdvance(galleryId) {
  // Clear existing interval if any
  stopGalleryAutoAdvance(galleryId);

  const data = HTMLModuleBlobber.getData();
  const gallery = data.modules.find(m => m.id === galleryId);

  if (!gallery) return;

  // Start new interval
  galleryIntervals[galleryId] = setInterval(() => {
    window.galleryNext(galleryId);
  }, gallery.autoAdvanceInterval || 3000);
}

function stopGalleryAutoAdvance(galleryId) {
  if (galleryIntervals[galleryId]) {
    clearInterval(galleryIntervals[galleryId]);
    delete galleryIntervals[galleryId];
  }
}

window.editGalleryImages = function(galleryId) {
  // Open ACCID Image Picker popup
  if (typeof ACCIDImagePicker === 'undefined') {
    alert('Image picker not loaded. Please refresh the page.');
    return;
  }

  ACCIDImagePicker.open({
    project: (location.hostname.split('.')[0] || '').toLowerCase(),
    onSelect: (imageUrl, filename) => {
      const data = HTMLModuleBlobber.getData();
      const gallery = data.modules.find(m => m.id === galleryId);

      if (!gallery) return;

      // Add new image to gallery
      gallery.images.push({
        src: imageUrl,
        caption: filename.replace(/\.[^/.]+$/, '')
      });

      HTMLModuleBlobber.updateModule(galleryId, gallery);

      // Re-render
      const galleryEl = document.querySelector(`[data-module-id="${galleryId}"]`).closest('.module-editable');
      if (galleryEl) {
        const builderData = HTMLModuleBlobber.getData();
        const renderedHTML = window.renderModule(gallery, builderData.moduleRegistry, true);
        galleryEl.querySelector('.module-gallery').outerHTML = renderedHTML;
      }

      // Show success notification
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-size: 14px;
        font-weight: 500;
      `;
      notification.textContent = `✅ Added "${filename}" to gallery!`;
      document.body.appendChild(notification);
      setTimeout(() => notification.remove(), 3000);
    }
  });
};

// Keyboard navigation for galleries
document.addEventListener('keydown', (e) => {
  // Only handle arrow keys
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;

  // Find all visible galleries
  const galleries = document.querySelectorAll('.module-gallery');
  if (galleries.length === 0) return;

  // Use the first gallery (or could track focused gallery later)
  const gallery = galleries[0];
  const galleryId = gallery.dataset.moduleId;

  if (!galleryId) return;

  e.preventDefault(); // Prevent page scrolling

  if (e.key === 'ArrowLeft') {
    window.galleryPrev(galleryId);
  } else if (e.key === 'ArrowRight') {
    window.galleryNext(galleryId);
  }
});
