// text-module.js - Simple text content

window.TextModule = {
  type: 'text',

  create: (content = '', options = {}) => {
    // Auto-extract infoTerms from waypoints if image has waypoints
    const autoInfoTerms = (options.waypoints || [])
      .flatMap(wp => wp.infoTerms || wp.tags || [])
      .filter(Boolean);

    const combinedInfoTerms = [
      ...new Set([
        ...(options.infoTerms || []),
        ...autoInfoTerms
      ])
    ];

    return {
      id: `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'text',
      content: content,
      fontSize: options.fontSize || '16px',
      textAlign: options.textAlign || 'left',
      layoutClass: options.layoutClass || '',
      order: options.order || 0,
      disabledFields: options.disabledFields || [],
      // Spatial mode properties
      spatialX: options.spatialX || null,  // x position in pixels (null = not positioned yet)
      spatialY: options.spatialY || null,  // y position in pixels
      infoTerms: combinedInfoTerms,   // tags for semantic connections (auto-extracts from waypoints)
      // Media attachments
      imageUrl: options.imageUrl || null,  // attached image
      imageCaption: options.imageCaption || '',
      // Waypoints on attached image
      waypoints: options.waypoints || [],  // Array of waypoint objects for the attached image
      showWaypoints: options.showWaypoints !== false  // Show waypoints by default
    };
  },

  render: (data, moduleRegistry, isEditMode = false) => {
    // Debug logging
    console.log('🎨 Text module render:', {
      id: data.id,
      hasImage: !!data.imageUrl,
      imageUrl: data.imageUrl,
      isEditMode: isEditMode
    });

    // Only apply styles for enabled fields
    const styles = [];
    if (!data.disabledFields?.includes('fontSize')) {
      styles.push(`font-size: ${data.fontSize || '16px'}`);
    }
    if (!data.disabledFields?.includes('textAlign')) {
      styles.push(`text-align: ${data.textAlign || 'left'}`);
    }

    // Make 48 in edit mode
    const contenteditable = isEditMode ? 'contenteditable="true"' : '';

    // Render waypoint dots on attached image (in both edit and view mode now!)
    const showWaypoints = data.showWaypoints !== false;
    const waypointDotsHTML = (data.imageUrl && showWaypoints && data.waypoints?.length > 0)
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

    // Edit Waypoints button (edit mode, when image exists)
    const editWaypointsBtn = (isEditMode && data.imageUrl) ? `
      <button class="edit-waypoints-btn" data-module-id="${data.id}"
              style="position: absolute; top: 8px; left: 8px;
                     background: rgba(40, 167, 69, 0.9); color: white;
                     border: none; padding: 8px 12px; border-radius: 6px;
                     cursor: pointer; font-size: 12px; font-weight: 600;
                     z-index: 100; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);">
        📍 Edit Waypoints (${data.waypoints?.length || 0})
      </button>
    ` : '';

    // Image attachment
    const imageHTML = data.imageUrl ? `
      <div class="module-image-attachment" style="margin-bottom: 16px; position: relative;">
        ${editWaypointsBtn}
        <img src="${data.imageUrl}" alt="${data.imageCaption || ''}"
             style="width: 100%; max-width: 1200px; border-radius: 8px; display: block;">
        ${waypointDotsHTML}
        ${data.imageCaption ? `<p style="font-size: 13px; color: #666; margin-top: 8px; font-style: italic;">${data.imageCaption}</p>` : ''}
        ${isEditMode ? `<button class="replace-image-btn" data-module-id="${data.id}"
                                style="position: absolute; top: 8px; right: 8px;
                                       background: rgba(255,152,0,0.9); color: white;
                                       border: none; padding: 6px 12px; border-radius: 6px;
                                       cursor: pointer; font-size: 12px; font-weight: 600;">
                          🔄 Replace
                        </button>` : ''}
      </div>
    ` : '';

    // Add Image button (only in edit mode and if no image)
    const addImageBtn = (isEditMode && !data.imageUrl) ? `
      <button class="replace-image-btn add-image-btn" data-module-id="${data.id}"
              style="margin-bottom: 12px; background: rgba(102,126,234,0.9); color: white;
                     border: none; padding: 10px 16px; border-radius: 6px;
                     cursor: pointer; font-size: 13px; font-weight: 600; width: 100%;">
        📷 Add Image
      </button>
    ` : '';

    return `
      <div class="module-text" data-module-id="${data.id}" data-module-type="${data.type}">
        ${addImageBtn}
        ${imageHTML}
        <div class="module-content" ${48} style="${styles.join('; ')};" data-field="content">
          ${data.content}
        </div>
      </div>
    `;
  },

  edit: (data, newContent) => {
    data.content = newContent;
    return data;
  }
};