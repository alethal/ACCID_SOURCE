// waypoint-editor.js - Inline waypoint editor for HTML Builder
// Extracted and adapted from accid_tutorial_project

class WaypointEditor {
  constructor() {
    this.currentModuleId = null;
    this.currentWaypointIndex = null;
    this.editorElement = null;
    this.init();
  }

  init() {
    // Create the editor HTML and inject it into the page
    this.createEditorHTML();
    this.attachEventListeners();
  }

  createEditorHTML() {
    const editorHTML = `
      <div id="waypointEditorInline" class="waypoint-editor-inline">
        <div class="waypoint-editor-container">
          <div class="waypoint-photo-large" id="waypointPhotoLarge">
            <img src="" alt="Photo" id="waypointPhotoImg">
            <div class="replace-photo-icon" id="replacePhotoBtn" title="Replace Photo">🔄</div>
            <!-- Waypoint dots will be added here dynamically -->
          </div>

          <div class="waypoint-editor-panel">
          <div class="waypoint-editor-header">
            <h3>📍 Edit Waypoints</h3>
            <button class="waypoint-close-btn" id="waypointCloseBtn">✕ Close</button>
          </div>

          <p style="color: #666; font-size: 13px; margin: 0;">
            Click on the photo to add waypoints. Click existing waypoints to edit them.
          </p>

          <!-- Waypoint List -->
          <div class="waypoint-form-group">
            <label>Waypoints on this image:</label>
            <div class="waypoint-list" id="waypointListInline">
              <p style="color: #999; font-size: 13px; margin: 0;">
                No waypoints yet. Click on the photo to add one!
              </p>
            </div>
          </div>

          <!-- Current Waypoint Editor -->
          <div id="waypointFormInline" style="display: none;">
            <div class="waypoint-form-group">
              <label>Waypoint Type</label>
              <select class="waypoint-form-input" id="waypointTypeInline">
                <option value="info">ℹ️ Info - Basic information point</option>
                <option value="zoom">🔍 Zoom - Click to see detail close-up</option>
                <option value="tip">💡 Tip - Helpful hint or technique</option>
                <option value="warning">⚠️ Warning - Caution or important note</option>
                <option value="rest-stop">🛑 Rest Stop - Important waypoint</option>
                <option value="grouper">📁 Grouper - Hub connecting multiple waypoints</option>
              </select>
            </div>

            <!-- Zoom Image URL (only for zoom type) -->
            <div class="waypoint-form-group" id="zoomImageGroup" style="display: none;">
              <label>Zoom Image URL</label>
              <input type="text" class="waypoint-form-input" id="waypointZoomImage"
                     placeholder="https://example.com/zoom-image.jpg">
              <small style="color: #999; font-size: 11px; margin-top: 4px; display: block;">
                Close-up image shown when waypoint is clicked
              </small>
            </div>

            <div class="waypoint-form-group">
              <label>Title</label>
              <input type="text" class="waypoint-form-input" id="waypointTitleInline"
                     placeholder="e.g., Peace Sign at Airport">
            </div>

            <div class="waypoint-form-group">
              <label>Emoji</label>
              <input type="text" class="waypoint-form-input" id="waypointEmojiInline"
                     placeholder="✌️" maxlength="4">
            </div>

            <div class="waypoint-form-group">
              <label>Description</label>
              <textarea class="waypoint-form-input" id="waypointDescInline"
                        placeholder="What happened here?" rows="3"></textarea>
            </div>

            <div class="waypoint-form-group">
              <label>Info Terms (comma-separated tags)</label>
              <input type="text" class="waypoint-form-input" id="waypointTermsInline"
                     placeholder="building, crowd, man">
              <small style="color: #999; font-size: 11px; margin-top: 4px; display: block;">
                Tags help connect related waypoints
              </small>
            </div>

            <div class="waypoint-actions">
              <button class="waypoint-save-btn" id="waypointSaveBtn">✓ Save Waypoint</button>
              <button class="waypoint-delete-btn" id="waypointDeleteBtn">🗑️ Delete</button>
            </div>
          </div>
        </div>
        </div>
      </div>
    `;

    // Insert editor after moduleContainer
    const container = document.getElementById('moduleContainer');
    if (container) {
      container.insertAdjacentHTML('afterend', editorHTML);
      this.editorElement = document.getElementById('waypointEditorInline');
    }
  }

  attachEventListeners() {
    // Close button
    document.getElementById('waypointCloseBtn')?.addEventListener('click', () => {
      this.close();
    });

    // Close when clicking backdrop (outside inner container)
    document.getElementById('waypointEditorInline')?.addEventListener('click', (e) => {
      if (e.target.id === 'waypointEditorInline') {
        this.close();
      }
    });

    // Replace photo button
    document.getElementById('replacePhotoBtn')?.addEventListener('click', () => {
      if (this.currentModuleId && window.openImagePickerForModule) {
        console.log('🔄 Opening image picker to replace photo for module:', this.currentModuleId);
        window.openImagePickerForModule(this.currentModuleId);
      } else {
        console.error('❌ Cannot replace photo - openImagePickerForModule not available');
      }
    });

    // Save button
    document.getElementById('waypointSaveBtn')?.addEventListener('click', () => {
      this.saveCurrentWaypoint();
    });

    // Delete button
    document.getElementById('waypointDeleteBtn')?.addEventListener('click', () => {
      this.deleteCurrentWaypoint();
    });

    // Click on photo to add waypoint
    document.getElementById('waypointPhotoLarge')?.addEventListener('click', (e) => {
      this.handlePhotoClick(e);
    });

    // Waypoint type change - show/hide zoom image field
    document.getElementById('waypointTypeInline')?.addEventListener('change', (e) => {
      const zoomImageGroup = document.getElementById('zoomImageGroup');
      if (e.target.value === 'zoom') {
        zoomImageGroup.style.display = 'block';
      } else {
        zoomImageGroup.style.display = 'none';
      }
    });

    // Listen for "Edit Waypoints" button clicks
    document.addEventListener('click', (e) => {
      if (e.target.classList.contains('edit-waypoints-btn')) {
        const moduleId = e.target.dataset.moduleId;
        this.open(moduleId);
      }

      // Handle zoom waypoint clicks (on the actual page)
      if (e.target.classList.contains('waypoint-dot') && e.target.dataset.waypointType === 'zoom') {
        e.stopPropagation();
        const zoomImage = e.target.dataset.zoomImage;
        if (zoomImage) {
          this.showZoomModal(zoomImage, e.target.dataset.waypointTitle);
        }
      }
    });
  }

  open(moduleId) {
    this.currentModuleId = moduleId;
    const module = this.getModule(moduleId);

    if (!module) {
      console.error('Module not found:', moduleId);
      return;
    }

    // Set the image
    document.getElementById('waypointPhotoImg').src = module.src;

    // Show the editor
    this.editorElement.classList.add('active');

    // Scroll to editor
    this.editorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Render waypoints
    this.renderWaypoints();
  }

  close() {
    this.editorElement.classList.remove('active');
    this.currentModuleId = null;
    this.currentWaypointIndex = null;

    // Clear form
    this.clearForm();

    // Re-render modules to show updated waypoint counts
    const builderData = HTMLModuleBlobber.getData();
    if (typeof renderModulesForEditing === 'function') {
      renderModulesForEditing(builderData);
    }
  }

  handlePhotoClick(e) {
    // Don't add waypoint if clicking on existing dot
    if (e.target.classList.contains('waypoint-dot')) {
      return;
    }

    const container = e.currentTarget;
    const rect = container.getBoundingClientRect();

    // Calculate click position as percentage
    const xPercent = ((e.clientX - rect.left) / rect.width * 100).toFixed(2);
    const yPercent = ((e.clientY - rect.top) / rect.height * 100).toFixed(2);

    this.addWaypointAtPosition(parseFloat(xPercent), parseFloat(yPercent));
  }

  addWaypointAtPosition(xPercent, yPercent) {
    const module = this.getModule(this.currentModuleId);

    if (!module) return;

    // Ensure waypoints array exists
    if (!module.waypoints) {
      module.waypoints = [];
    }

    // Create new waypoint
    const newWaypoint = {
      name: `waypoint-${Date.now()}`,
      xPercent: xPercent,
      yPercent: yPercent,
      title: '',
      description: '',
      emoji: '📍',
      type: 'info',
      infoTerms: []
    };

    module.waypoints.push(newWaypoint);
    this.saveModule(module);

    // Select the new waypoint for editing
    this.currentWaypointIndex = module.waypoints.length - 1;

    // Re-render and show form
    this.renderWaypoints();
    this.editWaypoint(this.currentWaypointIndex);
  }

  editWaypoint(index) {
    this.currentWaypointIndex = index;
    const module = this.getModule(this.currentModuleId);
    const waypoint = module.waypoints[index];

    if (!waypoint) return;

    // Populate form
    document.getElementById('waypointTypeInline').value = waypoint.type || 'info';
    document.getElementById('waypointTitleInline').value = waypoint.title || '';
    document.getElementById('waypointEmojiInline').value = waypoint.emoji || '📍';
    document.getElementById('waypointDescInline').value = waypoint.description || '';
    document.getElementById('waypointTermsInline').value = (waypoint.infoTerms || []).join(', ');

    // Show form
    document.getElementById('waypointFormInline').style.display = 'block';

    // Highlight active waypoint
    this.renderWaypoints();

    // Focus title input
    document.getElementById('waypointTitleInline').focus();
  }

  saveCurrentWaypoint() {
    if (this.currentWaypointIndex === null) return;

    const module = this.getModule(this.currentModuleId);
    const waypoint = module.waypoints[this.currentWaypointIndex];

    if (!waypoint) return;

    // Update waypoint from form
    waypoint.type = document.getElementById('waypointTypeInline').value;
    waypoint.title = document.getElementById('waypointTitleInline').value;
    waypoint.emoji = document.getElementById('waypointEmojiInline').value || '📍';
    waypoint.description = document.getElementById('waypointDescInline').value;

    const termsInput = document.getElementById('waypointTermsInline').value;
    waypoint.infoTerms = termsInput
      .split(',')
      .map(t => t.trim())
      .filter(t => t);

    // Save module
    this.saveModule(module);

    // Clear form
    this.clearForm();
    this.currentWaypointIndex = null;

    // Re-render
    this.renderWaypoints();
  }

  deleteCurrentWaypoint() {
    if (this.currentWaypointIndex === null) return;

    if (!confirm('Delete this waypoint?')) return;

    const module = this.getModule(this.currentModuleId);
    module.waypoints.splice(this.currentWaypointIndex, 1);

    // Save module
    this.saveModule(module);

    // Clear form
    this.clearForm();
    this.currentWaypointIndex = null;

    // Re-render
    this.renderWaypoints();
  }

  renderWaypoints() {
    const module = this.getModule(this.currentModuleId);

    if (!module) return;

    const waypoints = module.waypoints || [];
    const photoContainer = document.getElementById('waypointPhotoLarge');
    const listContainer = document.getElementById('waypointListInline');

    // Clear existing dots
    photoContainer.querySelectorAll('.waypoint-dot').forEach(dot => dot.remove());

    // Render dots on photo
    waypoints.forEach((wp, index) => {
      const dot = document.createElement('div');
      dot.className = 'waypoint-dot';
      if (index === this.currentWaypointIndex) {
        dot.classList.add('active');
      }
      dot.style.left = `${wp.xPercent}%`;
      dot.style.top = `${wp.yPercent}%`;
      dot.textContent = wp.emoji || '📍';
      dot.dataset.index = index;

      dot.addEventListener('click', (e) => {
        e.stopPropagation();
        this.editWaypoint(index);
      });

      photoContainer.appendChild(dot);
    });

    // Render waypoint list
    if (waypoints.length === 0) {
      listContainer.innerHTML = '<p style="color: #999; font-size: 13px; margin: 0;">No waypoints yet. Click on the photo to add one!</p>';
    } else {
      listContainer.innerHTML = waypoints.map((wp, index) => `
        <div class="waypoint-list-item ${index === this.currentWaypointIndex ? 'active' : ''}"
             data-index="${index}">
          <span>${wp.emoji || '📍'} ${wp.title || 'Untitled Waypoint'}</span>
          <span style="font-size: 11px; opacity: 0.7;">${wp.type || 'info'}</span>
        </div>
      `).join('');

      // Add click listeners to list items
      listContainer.querySelectorAll('.waypoint-list-item').forEach(item => {
        item.addEventListener('click', () => {
          const index = parseInt(item.dataset.index);
          this.editWaypoint(index);
        });
      });
    }
  }

  clearForm() {
    document.getElementById('waypointTypeInline').value = 'info';
    document.getElementById('waypointTitleInline').value = '';
    document.getElementById('waypointEmojiInline').value = '📍';
    document.getElementById('waypointDescInline').value = '';
    document.getElementById('waypointTermsInline').value = '';
    document.getElementById('waypointFormInline').style.display = 'none';
  }

  getModule(moduleId) {
    const data = HTMLModuleBlobber.getData();
    return data.moduleRegistry[moduleId];
  }

  saveModule(module) {
    const data = HTMLModuleBlobber.getData();
    data.moduleRegistry[module.id] = module;

    // Update in modules array
    const moduleIndex = data.modules.findIndex(m => m.id === module.id);
    if (moduleIndex !== -1) {
      data.modules[moduleIndex] = module;
    }

    // Save to localStorage
    localStorage.setItem('htmlBuilderData', JSON.stringify(data));
  }

  // Show zoom modal with close-up image
  showZoomModal(imageUrl, title) {
    // Create modal if it doesn't exist
    let modal = document.getElementById('zoomModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'zoomModal';
      modal.className = 'zoom-modal';
      modal.innerHTML = `
        <div class="zoom-modal-overlay" onclick="document.getElementById('zoomModal').remove()"></div>
        <div class="zoom-modal-content">
          <div class="zoom-modal-header">
            <h3 id="zoomModalTitle">🔍 Zoom Detail</h3>
            <button class="zoom-modal-close" onclick="document.getElementById('zoomModal').remove()">✕</button>
          </div>
          <img id="zoomModalImage" src="" alt="Zoom detail" style="max-width: 100%; height: auto;" />
        </div>
      `;
      document.body.appendChild(modal);
    }

    // Set image and title
    document.getElementById('zoomModalImage').src = imageUrl;
    document.getElementById('zoomModalTitle').textContent = `🔍 ${title || 'Zoom Detail'}`;

    // Show modal
    modal.style.display = 'flex';

    console.log('🔍 Showing zoom modal:', title);
  }
}

// Initialize waypoint editor when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.waypointEditor = new WaypointEditor();
  console.log('✅ Waypoint Editor initialized');

  // Initialize waypoint popup interactivity
  initWaypointPopups();
});

// ========================================================================
// WAYPOINT POPUP INTERACTIVITY (Frontend - View Mode)
// ========================================================================

function initWaypointPopups() {
  let currentPopup = null;

  // Global click handler for waypoint dots
  document.addEventListener('click', (e) => {
    const dot = e.target.closest('.waypoint-dot-display');

    if (dot) {
      // Don't show popup if we're in the waypoint editor lens
      if (document.getElementById('waypointEditorInline')?.classList.contains('active')) {
        return;
      }

      e.stopPropagation();

      // Get module and waypoint data
      const moduleElement = dot.closest('[data-module-id]');
      if (!moduleElement) return;

      const moduleId = moduleElement.dataset.moduleId;
      const waypointIndex = parseInt(dot.dataset.waypointIndex);

      // Get module data
      const builderData = HTMLModuleBlobber.getData();
      const module = builderData.modules.find(m => m.id === moduleId);

      if (!module || !module.waypoints || !module.waypoints[waypointIndex]) {
        console.error('Waypoint data not found');
        return;
      }

      const waypoint = module.waypoints[waypointIndex];

      // Close existing popup
      if (currentPopup) {
        currentPopup.remove();
      }

      // Create popup
      currentPopup = createWaypointPopup(waypoint, dot);
      document.body.appendChild(currentPopup);

      // Position popup
      positionPopup(currentPopup, dot);

      console.log('📍 Showing waypoint:', waypoint.title);
    } else {
      // Clicked outside - close popup
      if (currentPopup && !e.target.closest('.waypoint-info-popup')) {
        currentPopup.remove();
        currentPopup = null;
      }
    }
  });
}

function createWaypointPopup(waypoint, dotElement) {
  const popup = document.createElement('div');
  popup.className = 'waypoint-info-popup active';

  const tagsHTML = waypoint.infoTerms && waypoint.infoTerms.length > 0
    ? `<div class="waypoint-info-tags">
         ${waypoint.infoTerms.map(tag => `<span class="waypoint-info-tag">${tag}</span>`).join('')}
       </div>`
    : '';

  popup.innerHTML = `
    <div class="waypoint-info-header">
      <span class="waypoint-info-emoji">${waypoint.emoji || '📍'}</span>
      <div class="waypoint-info-title">${waypoint.title || 'Waypoint'}</div>
      <button class="waypoint-info-close" onclick="this.closest('.waypoint-info-popup').remove()">✕</button>
    </div>
    ${waypoint.description ? `<div class="waypoint-info-description">${waypoint.description}</div>` : ''}
    ${tagsHTML}
  `;

  return popup;
}

function positionPopup(popup, dotElement) {
  const dotRect = dotElement.getBoundingClientRect();
  const popupRect = popup.getBoundingClientRect();

  // Default: position below and to the right of dot
  let top = dotRect.bottom + 8;
  let left = dotRect.left;

  // If popup would go off right edge, position to left of dot
  if (left + popupRect.width > window.innerWidth - 20) {
    left = dotRect.right - popupRect.width;
  }

  // If popup would go off bottom, position above dot
  if (top + popupRect.height > window.innerHeight - 20) {
    top = dotRect.top - popupRect.height - 8;
  }

  // If popup would go off left edge
  if (left < 20) {
    left = 20;
  }

  popup.style.position = 'fixed';
  popup.style.top = `${top}px`;
  popup.style.left = `${left}px`;
}
