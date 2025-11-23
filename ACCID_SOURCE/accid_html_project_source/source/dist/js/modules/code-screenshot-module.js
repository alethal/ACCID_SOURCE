// code-screenshot-module.js - Interactive code screenshots with clickable hotspots

window.CodeScreenshotModule = {
  type: 'code-screenshot',
  name: 'Code Screenshot',
  icon: '📸',

  create: (options = {}) => ({
    id: `code-screenshot-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'code-screenshot',

    // Screenshot data
    title: options.title || 'Code Screenshot',
    description: options.description || '',
    imageUrl: options.imageUrl || '',
    imageWidth: options.imageWidth || 800,
    imageHeight: options.imageHeight || 600,

    // Hotspots (clickable areas with explanations)
    hotspots: options.hotspots || [],

    // Standard module properties
    layoutClass: options.layoutClass || '',
    showOnAllPages: options.showOnAllPages || false,
    order: options.order || 0,
    disabledFields: []
  }),

  render: (data, moduleRegistry, isEditMode = false) => {
    const mapId = `map-${data.id}`;

    // Generate image map areas
    const hotspotsHTML = data.hotspots.map((hotspot, index) => {
      const popupId = `popup-${data.id}-${index}`;

      return `
        <area shape="${hotspot.shape || 'rect'}"
              coords="${hotspot.coords}"
              data-popup="${popupId}"
              alt="${hotspot.title || 'Hotspot'}"
              style="cursor: pointer;">
      `;
    }).join('');

    // Generate popup divs for explanations
    const popupsHTML = data.hotspots.map((hotspot, index) => {
      const popupId = `popup-${data.id}-${index}`;

      return `
        <div id="${popupId}"
             class="code-screenshot-popup"
             style="display: none;
                    position: absolute;
                    background: white;
                    border: 2px solid #007bff;
                    border-radius: 8px;
                    padding: 15px;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
                    max-width: 400px;
                    z-index: 1000;">
          <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
            <h4 style="margin: 0; color: #007bff;">${hotspot.title || 'Info'}</h4>
            <button onclick="document.getElementById('${popupId}').style.display='none'"
                    style="background: none; border: none; font-size: 20px; cursor: pointer; color: #666;">×</button>
          </div>
          <p style="margin: 10px 0; color: #333;">${hotspot.explanation || ''}</p>
          ${hotspot.code ? `
            <pre style="background: #f5f5f5;
                        padding: 10px;
                        border-radius: 4px;
                        overflow-x: auto;
                        font-size: 13px;
                        margin: 10px 0;"><code>${hotspot.code}</code></pre>
          ` : ''}
        </div>
      `;
    }).join('');

    // Warning if no image set
    const warningHTML = (!data.imageUrl && isEditMode) ? `
      <div style="background: #fff3cd;
                  border: 2px dashed #ffc107;
                  padding: 15px;
                  border-radius: 8px;
                  margin-bottom: 15px;
                  text-align: center;">
        <strong>📸 No Image Set</strong><br>
        <span style="font-size: 13px;">Click to edit and add a screenshot image</span>
      </div>
    ` : '';

    return `
      <div class="module-code-screenshot" data-module-id="${data.id}">
        ${warningHTML}
        <div style="max-width: ${data.imageWidth}px; margin: 20px auto; position: relative;">
          ${data.title ? `<h3 style="text-align: center; color: #333; margin-bottom: 10px;">${data.title}</h3>` : ''}
          ${data.description ? `<p style="text-align: center; color: #666; margin-bottom: 20px;">${data.description}</p>` : ''}

          ${data.imageUrl ? `
            <div style="position: relative; display: inline-block; width: 100%;">
              <img src="${data.imageUrl}"
                   usemap="#${mapId}"
                   style="width: 100%;
                          height: auto;
                          border: 1px solid #ddd;
                          border-radius: 8px;
                          box-shadow: 0 2px 8px rgba(0,0,0,0.1);"
                   alt="${data.title || 'Code Screenshot'}">

              ${data.hotspots.length > 0 ? `<map name="${mapId}">${hotspotsHTML}</map>` : ''}
            </div>
            ${popupsHTML}
          ` : `
            <div style="width: 100%;
                        height: 400px;
                        background: #f5f5f5;
                        border: 2px dashed #ddd;
                        border-radius: 8px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        color: #999;">
              <div style="text-align: center;">
                <div style="font-size: 48px;">📸</div>
                <div>No image set</div>
              </div>
            </div>
          `}

          ${data.hotspots.length > 0 && !isEditMode ? `
            <p style="text-align: center; color: #666; font-size: 13px; margin-top: 10px;">
              💡 Click highlighted areas for details
            </p>
          ` : ''}
        </div>

        <script>
          (function() {
            // Add click handlers to image map areas
            const areas = document.querySelectorAll('area[data-popup]');
            areas.forEach(area => {
              area.addEventListener('click', function(e) {
                e.preventDefault();
                const popupId = this.getAttribute('data-popup');
                const popup = document.getElementById(popupId);
                if (popup) {
                  // Hide all other popups first
                  document.querySelectorAll('.code-screenshot-popup').forEach(p => p.style.display = 'none');

                  // Show this popup near the click
                  popup.style.display = 'block';
                  popup.style.left = (e.pageX + 10) + 'px';
                  popup.style.top = (e.pageY + 10) + 'px';
                }
              });
            });

            // Close popups when clicking outside
            document.addEventListener('click', function(e) {
              if (!e.target.closest('area') && !e.target.closest('.code-screenshot-popup')) {
                document.querySelectorAll('.code-screenshot-popup').forEach(p => p.style.display = 'none');
              }
            });
          })();
        </script>
      </div>
    `;
  }
};

console.log('📸 Code Screenshot Module loaded');
