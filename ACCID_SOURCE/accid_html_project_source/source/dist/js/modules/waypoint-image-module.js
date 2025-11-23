// waypoint-image-module.js - Image module with interactive waypoints
// Extracted from accid_tutorial_project and integrated into HTML builder

window.WaypointImageModule = {
  type: 'waypoint-image',

  create: (src = '', options = {}) => {
    // Auto-extract infoTerms from waypoint data
    const autoInfoTerms = (options.waypoints || [])
      .flatMap(wp => wp.infoTerms || wp.tags || [])
      .filter(Boolean);

    const combinedInfoTerms = [
      ...new Set([
        ...(options.infoTerms || []),
        ...autoInfoTerms,
        'waypoint-image',
        'interactive'
      ])
    ];

    return {
      id: `waypoint-image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'waypoint-image',
      src: src,
      caption: options.caption || '',
      sizingMode: options.sizingMode || 'auto',  // auto, aspect, maxWidth
      aspectRatio: options.aspectRatio || '16:9',
      maxWidth: options.maxWidth || '100%',
      layoutClass: options.layoutClass || '',
      order: options.order || 0,
      disabledFields: options.disabledFields || [],
      // Waypoint data
      waypoints: options.waypoints || [],  // Array of waypoint objects
      showWaypoints: options.showWaypoints !== false,  // Show waypoints by default
      // Spatial mode properties
      spatialX: options.spatialX || null,  // x position in pixels
      spatialY: options.spatialY || null,  // y position in pixels
      infoTerms: combinedInfoTerms  // tags for semantic connections
    };
  },

  render: (data, isEditMode = false) => {
    // Check which fields are enabled
    const showCaption = !data.disabledFields?.includes('caption') && data.caption;
    const sizingMode = data.disabledFields?.includes('sizingMode') ? 'auto' : (data.sizingMode || 'auto');
    const showWaypoints = data.showWaypoints !== false;

    // Check if image is valid (not empty, undefined, or "undefined" string)
    const hasValidImage = data.src && data.src !== 'undefined' && data.src.trim() !== '';

    let imgStyles = [];
    let containerStyles = [];

    if (sizingMode === 'auto') {
      imgStyles.push('width: 100%');
      imgStyles.push('height: auto');
      imgStyles.push('object-fit: contain');
    } else if (sizingMode === 'aspect') {
      const aspectRatio = data.disabledFields?.includes('aspectRatio') ? '16:9' : (data.aspectRatio || '16:9');
      const [w, h] = aspectRatio.split(':').map(Number);
      const paddingBottom = (h / w * 100).toFixed(2);

      containerStyles.push('position: relative');
      containerStyles.push(`padding-bottom: ${paddingBottom}%`);
      containerStyles.push('overflow: hidden');

      imgStyles.push('position: absolute');
      imgStyles.push('top: 0');
      imgStyles.push('left: 0');
      imgStyles.push('width: 100%');
      imgStyles.push('height: 100%');
      imgStyles.push('object-fit: cover');
    } else if (sizingMode === 'maxWidth') {
      const maxWidth = data.disabledFields?.includes('maxWidth') ? '100%' : (data.maxWidth || '100%');
      imgStyles.push(`max-width: ${maxWidth}`);
      imgStyles.push('width: 100%');
      imgStyles.push('height: auto');
      imgStyles.push('object-fit: contain');
    }

    // Add position relative for waypoint positioning
    if (!containerStyles.some(s => s.includes('position'))) {
      containerStyles.push('position: relative');
    }

    const containerStyleStr = containerStyles.length ? `style="${containerStyles.join('; ')};"` : 'style="position: relative;"';
    const imgStyleStr = `style="${imgStyles.join('; ')};"`;

    // Render waypoint dots in both edit and view mode
    const waypointDotsHTML = (showWaypoints && data.waypoints?.length > 0)
      ? data.waypoints.map((wp, idx) => `
        <div class="waypoint-dot-display"
             style="position: absolute;
                    left: ${wp.xPercent}%;
                    top: ${wp.yPercent}%;
                    transform: translate(-50%, -50%);
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    background: rgba(255, 20, 102, 0.9);
                    border: 2px solid white;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 16px;
                    cursor: pointer;
                    z-index: 10;"
             data-waypoint-index="${idx}"
             title="${wp.title || 'Waypoint'}">
          ${wp.emoji || '📍'}
        </div>
      `).join('')
      : '';

    // Edit button for editor mode - different buttons based on whether image exists
    let editButtonHTML = '';
    if (isEditMode) {
      if (!hasValidImage) {
        // No image yet - show "Add Image" button
        editButtonHTML = `
          <button class="add-waypoint-image-btn"
                  data-module-id="${data.id}"
                  style="position: absolute;
                         top: 50%;
                         left: 50%;
                         transform: translate(-50%, -50%);
                         padding: 16px 24px;
                         background: rgba(13, 110, 253, 0.95);
                         color: white;
                         border: none;
                         border-radius: 8px;
                         cursor: pointer;
                         font-size: 14px;
                         font-weight: 600;
                         z-index: 100;
                         box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                         transition: all 0.2s;">
            📷 Add Image
          </button>
        `;
      } else {
        // Has image - show "Edit Waypoints" button
        editButtonHTML = `
          <button class="edit-waypoints-btn"
                  data-module-id="${data.id}"
                  style="position: absolute;
                         top: 12px;
                         left: 12px;
                         padding: 8px 12px;
                         background: rgba(40, 167, 69, 0.9);
                         color: white;
                         border: none;
                         border-radius: 6px;
                         cursor: pointer;
                         font-size: 12px;
                         font-weight: 600;
                         z-index: 100;
                         box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
                         transition: all 0.2s;">
            📍 Edit Waypoints (${data.waypoints?.length || 0})
          </button>
        `;
      }
    }

    // Show placeholder if no image
    const imageContent = hasValidImage ? `
      <img src="${data.src}"
           ${imgStyleStr}
           alt="${showCaption ? data.caption : ''}" />
      ${waypointDotsHTML}
    ` : `
      <div style="min-height: 300px; background: #f0f0f0; display: flex; align-items: center; justify-content: center; border-radius: 8px;">
        <span style="color: #999; font-size: 14px;">📷 No image selected</span>
      </div>
    `;

    return `
      <div class="module-waypoint-image" data-module-id="${data.id}" data-module-type="waypoint-image">
        <div class="waypoint-image-container" ${containerStyleStr}>
          ${editButtonHTML}
          ${imageContent}
        </div>
        ${showCaption ? `<p class="caption">${data.caption}</p>` : ''}
      </div>
    `;
  }
};

console.log('✅ waypoint-image-module.js loaded');
