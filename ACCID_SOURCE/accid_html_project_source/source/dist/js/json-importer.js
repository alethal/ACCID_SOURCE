/**
 * JSON Importer - Import external JSON data as HTML Builder modules
 *
 * Supports:
 * - Generic JSON arrays
 * - Matomo/Analytics data
 * - Notion exports
 * - Custom mapping schemas
 *
 * Auto-extracts semantic tags (infoTerms) from content
 * Supports spatial positioning
 */

class JSONImporter {
  constructor() {
    this.mappingPresets = {
      generic: {
        name: 'Generic JSON',
        description: 'Basic JSON array of objects',
        map: (item, index) => this.mapGenericItem(item, index)
      },
      matomo: {
        name: 'Matomo/Analytics',
        description: 'Analytics page visit data',
        map: (item, index) => this.mapMatomoItem(item, index)
      },
      notion: {
        name: 'Notion Export',
        description: 'Notion database export',
        map: (item, index) => this.mapNotionItem(item, index)
      },
      documentation: {
        name: 'Documentation Pages',
        description: 'Documentation/knowledge base',
        map: (item, index) => this.mapDocumentationItem(item, index)
      },
      gallery: {
        name: 'Gallery Import',
        description: 'Photo gallery - each photo becomes a module',
        map: (item, index) => this.mapGalleryItem(item, index)
      },
      'gallery-waypoint': {
        name: 'Gallery with Waypoints',
        description: 'Photo gallery with interactive hotspots',
        map: (item, index) => this.mapGalleryWaypointItem(item, index)
      },
      'accid-gallery': {
        name: 'ACCID Gallery',
        description: 'Import from ACCID Gallery project (gallery-data.json)',
        map: (item, index) => this.mapAccidGalleryItem(item, index)
      }
    };
  }

  /**
   * Open the JSON importer UI
   */
  openImporter() {
    const modal = this.createImporterModal();
    document.body.appendChild(modal);
  }

  /**
   * Create the importer modal UI
   */
  createImporterModal() {
    const modal = document.createElement('div');
    modal.className = 'json-importer-modal';
    modal.innerHTML = `
      <div class="json-importer-overlay" onclick="this.parentElement.remove()"></div>
      <div class="json-importer-content">
        <div class="json-importer-header">
          <h2>📥 Import JSON Data</h2>
          <button class="json-importer-close" onclick="this.closest('.json-importer-modal').remove()">✕</button>
        </div>

        <div class="json-importer-body">
          <!-- Step 1: Choose import type -->
          <div class="import-step" id="step-choose-type">
            <h3>Step 1: Choose Import Type</h3>
            <div class="import-type-grid">
              ${Object.entries(this.mappingPresets).map(([key, preset]) => `
                <div class="import-type-card" data-type="${key}" onclick="window.jsonImporter.selectImportType('${key}')">
                  <h4>${preset.name}</h4>
                  <p>${preset.description}</p>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- Step 2: Paste JSON -->
          <div class="import-step" id="step-paste-json" style="display: none;">
            <h3>Step 2: Paste JSON Data</h3>
            <textarea id="json-input" placeholder="Paste your JSON here...&#10;&#10;Example:&#10;[&#10;  {&#10;    &quot;title&quot;: &quot;My Item&quot;,&#10;    &quot;content&quot;: &quot;Description...&quot;,&#10;    &quot;tags&quot;: [&quot;tag1&quot;, &quot;tag2&quot;]&#10;  }&#10;]"></textarea>
            <div class="import-options">
              <label>
                <input type="checkbox" id="auto-extract-tags" checked>
                Auto-extract semantic tags from content
              </label>
              <label>
                <input type="checkbox" id="spatial-layout" checked>
                Enable spatial layout (arrange by semantic similarity)
              </label>
            </div>
            <div class="import-actions">
              <button onclick="window.jsonImporter.goToStep('step-choose-type')">← Back</button>
              <button onclick="window.jsonImporter.previewImport()" class="btn-primary">Preview Import →</button>
            </div>
          </div>

          <!-- Step 3: Preview and confirm -->
          <div class="import-step" id="step-preview" style="display: none;">
            <h3>Step 3: Preview Import</h3>
            <div id="preview-container"></div>
            <div class="import-summary"></div>
            <div class="import-actions">
              <button onclick="window.jsonImporter.goToStep('step-paste-json')">← Back</button>
              <button onclick="window.jsonImporter.executeImport()" class="btn-primary">Import Modules</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Add styles
    this.injectStyles();

    return modal;
  }

  /**
   * Inject CSS styles for the importer
   */
  injectStyles() {
    if (document.getElementById('json-importer-styles')) return;

    const styles = document.createElement('style');
    styles.id = 'json-importer-styles';
    styles.textContent = `
      .json-importer-modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .json-importer-overlay {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(4px);
      }

      .json-importer-content {
        position: relative;
        background: white;
        border-radius: 12px;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        width: 90%;
        max-width: 900px;
        max-height: 90vh;
        display: flex;
        flex-direction: column;
      }

      .json-importer-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 24px;
        border-bottom: 1px solid #e5e7eb;
      }

      .json-importer-header h2 {
        margin: 0;
        font-size: 24px;
        color: #1f2937;
      }

      .json-importer-close {
        background: none;
        border: none;
        font-size: 24px;
        color: #9ca3af;
        cursor: pointer;
        padding: 0;
        width: 32px;
        height: 32px;
        border-radius: 4px;
        transition: all 0.2s;
      }

      .json-importer-close:hover {
        background: #f3f4f6;
        color: #374151;
      }

      .json-importer-body {
        padding: 24px;
        overflow-y: auto;
        flex: 1;
      }

      .import-type-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 16px;
        margin-top: 16px;
      }

      .import-type-card {
        border: 2px solid #e5e7eb;
        border-radius: 8px;
        padding: 20px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .import-type-card:hover {
        border-color: #667eea;
        background: #f0f4ff;
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.15);
      }

      .import-type-card h4 {
        margin: 0 0 8px 0;
        color: #1f2937;
        font-size: 16px;
      }

      .import-type-card p {
        margin: 0;
        color: #6b7280;
        font-size: 14px;
      }

      #json-input {
        width: 100%;
        height: 300px;
        padding: 16px;
        border: 2px solid #e5e7eb;
        border-radius: 8px;
        font-family: 'Monaco', 'Courier New', monospace;
        font-size: 13px;
        resize: vertical;
        margin-top: 16px;
      }

      #json-input:focus {
        outline: none;
        border-color: #667eea;
      }

      .import-options {
        margin-top: 16px;
        padding: 16px;
        background: #f9fafb;
        border-radius: 8px;
      }

      .import-options label {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
        cursor: pointer;
        color: #374151;
      }

      .import-options input[type="checkbox"] {
        width: 18px;
        height: 18px;
        cursor: pointer;
      }

      .import-actions {
        display: flex;
        gap: 12px;
        justify-content: flex-end;
        margin-top: 24px;
      }

      .import-actions button {
        padding: 10px 20px;
        border: 1px solid #d1d5db;
        border-radius: 6px;
        background: white;
        color: #374151;
        font-size: 14px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .import-actions button:hover {
        background: #f9fafb;
      }

      .import-actions button.btn-primary {
        background: #667eea;
        color: white;
        border-color: #667eea;
      }

      .import-actions button.btn-primary:hover {
        background: #5568d3;
      }

      #preview-container {
        max-height: 400px;
        overflow-y: auto;
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        padding: 16px;
        background: #f9fafb;
      }

      .preview-module {
        background: white;
        border: 1px solid #e5e7eb;
        border-radius: 6px;
        padding: 16px;
        margin-bottom: 12px;
      }

      .preview-module-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
      }

      .preview-module-type {
        font-size: 12px;
        color: #6b7280;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }

      .preview-module-tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 8px;
      }

      .preview-tag {
        background: #e0e7ff;
        color: #4338ca;
        padding: 2px 8px;
        border-radius: 4px;
        font-size: 12px;
      }

      .import-summary {
        background: #f0f9ff;
        border: 1px solid #bae6fd;
        border-radius: 8px;
        padding: 16px;
        margin-top: 16px;
        color: #0c4a6e;
      }

      .import-summary h4 {
        margin: 0 0 8px 0;
        color: #0c4a6e;
      }

      .import-summary ul {
        margin: 0;
        padding-left: 20px;
      }
    `;

    document.head.appendChild(styles);
  }

  /**
   * Navigate to a specific step
   */
  goToStep(stepId) {
    document.querySelectorAll('.import-step').forEach(step => {
      step.style.display = 'none';
    });
    document.getElementById(stepId).style.display = 'block';
  }

  /**
   * Select import type and move to next step
   */
  selectImportType(type) {
    this.selectedType = type;
    console.log('📝 Selected import type:', type);
    this.goToStep('step-paste-json');
  }

  /**
   * Preview the import
   */
  previewImport() {
    try {
      const jsonText = document.getElementById('json-input').value.trim();
      if (!jsonText) {
        alert('Please paste some JSON data first');
        return;
      }

      // Parse JSON
      const jsonData = JSON.parse(jsonText);
      console.log('📦 Parsed JSON:', jsonData);

      // ✅ DETECT PRE-FORMATTED MODULES (meditation-journey.json, etc.)
      let items;
      let useDirectImport = false;

      if (jsonData.modules && Array.isArray(jsonData.modules)) {
        console.log('🎯 Detected pre-formatted modules array - unwrapping...');
        items = jsonData.modules;
        useDirectImport = true;
      } else {
        // Convert to array if needed
        items = Array.isArray(jsonData) ? jsonData : [jsonData];
      }

      // Get options
      const autoExtractTags = document.getElementById('auto-extract-tags').checked;
      const spatialLayout = document.getElementById('spatial-layout').checked;

      // Map to modules
      if (useDirectImport) {
        // ✅ DIRECT IMPORT - modules are already formatted, just ensure IDs
        console.log('⚡ Using direct import (skipping mapper)');
        this.previewedModules = items.map((module, index) => {
          const importedModule = {
            ...module,
            id: module.id || `imported-${Date.now()}-${index}`,
            order: module.order !== undefined ? module.order : index
          };

          // Add spatial positioning if enabled and not present
          if (spatialLayout && !importedModule.spatialX) {
            importedModule.spatialX = 0;
            importedModule.spatialY = 0;
          }

          return importedModule;
        });
      } else {
        // ✅ MAPPED IMPORT - use the selected mapper (galleries, analytics, etc.)
        const mapper = this.mappingPresets[this.selectedType];
        this.previewedModules = items.map((item, index) => {
          const module = mapper.map(item, index);

          // Auto-extract tags if enabled
          if (autoExtractTags && !module.infoTerms) {
            module.infoTerms = this.extractSemanticTags(module);
          }

          // Add spatial positioning if enabled
          if (spatialLayout && !module.spatialX) {
            module.spatialX = 0;
            module.spatialY = 0;
          }

          return module;
        });
      }

      console.log('📊 Mapped modules:', this.previewedModules);

      // Render preview
      this.renderPreview(this.previewedModules);

      // Go to preview step
      this.goToStep('step-preview');

    } catch (error) {
      alert(`JSON Parse Error: ${error.message}\n\nPlease check your JSON syntax.`);
      console.error('❌ JSON parse error:', error);
    }
  }

  /**
   * Render preview of imported modules
   */
  renderPreview(modules) {
    const container = document.getElementById('preview-container');

    container.innerHTML = modules.map((module, index) => `
      <div class="preview-module">
        <div class="preview-module-header">
          <span class="preview-module-type">${module.type}</span>
          <span>${index + 1} of ${modules.length}</span>
        </div>
        <div class="preview-module-content">
          ${this.renderModulePreview(module)}
        </div>
        ${module.infoTerms && module.infoTerms.length > 0 ? `
          <div class="preview-module-tags">
            ${module.infoTerms.map(tag => `<span class="preview-tag">${tag}</span>`).join('')}
          </div>
        ` : ''}
      </div>
    `).join('');

    // Update summary
    const summary = document.querySelector('.import-summary');
    const typeCounts = {};
    modules.forEach(m => {
      typeCounts[m.type] = (typeCounts[m.type] || 0) + 1;
    });

    const totalTags = modules.reduce((sum, m) => sum + (m.infoTerms?.length || 0), 0);

    summary.innerHTML = `
      <h4>Import Summary</h4>
      <ul>
        <li><strong>${modules.length}</strong> modules will be imported</li>
        <li><strong>${Object.keys(typeCounts).length}</strong> module types: ${Object.entries(typeCounts).map(([type, count]) => `${type} (${count})`).join(', ')}</li>
        <li><strong>${totalTags}</strong> semantic tags extracted</li>
      </ul>
    `;
  }

  /**
   * Render a module preview
   */
  renderModulePreview(module) {
    switch (module.type) {
      case 'text':
        const preview = module.content?.replace(/<[^>]+>/g, '').substring(0, 200) || 'No content';
        return `<div style="color: #6b7280;">${preview}${module.content?.length > 200 ? '...' : ''}</div>`;

      case 'image':
        return `<div style="color: #6b7280;">Image: ${module.src || 'No source'}</div>`;

      default:
        return `<pre style="margin: 0; font-size: 12px; color: #6b7280;">${JSON.stringify(module, null, 2).substring(0, 200)}...</pre>`;
    }
  }

  /**
   * Execute the import - add modules to the page
   */
  executeImport() {
    if (!this.previewedModules || this.previewedModules.length === 0) {
      alert('No modules to import');
      return;
    }

    try {
      // Get current builder data
      const builderData = HTMLModuleBlobber.getData();

      // Add all imported modules
      this.previewedModules.forEach(module => {
        HTMLModuleBlobber.addModule(module);
      });

      console.log(`✅ Imported ${this.previewedModules.length} modules`);

      // Close modal
      document.querySelector('.json-importer-modal').remove();

      // Re-render the page
      const updatedData = HTMLModuleBlobber.getData();
      if (typeof renderModulesForEditing === 'function') {
        renderModulesForEditing(updatedData);
      }

      alert(`✅ Successfully imported ${this.previewedModules.length} modules!\n\nRemember to click "Save All" to persist the changes.`);

    } catch (error) {
      console.error('❌ Import error:', error);
      alert(`Error importing modules: ${error.message}`);
    }
  }

  /**
   * Extract semantic tags from content
   */
  extractSemanticTags(module) {
    const tags = new Set();

    // Extract from content
    let text = '';
    if (module.content) {
      text = module.content.replace(/<[^>]+>/g, ' '); // Strip HTML
    }
    if (module.title) {
      text += ' ' + module.title;
    }
    if (module.description) {
      text += ' ' + module.description;
    }

    // Common stop words to exclude
    const stopWords = new Set([
      'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
      'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'be',
      'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
      'would', 'should', 'can', 'could', 'may', 'might', 'must', 'shall'
    ]);

    // Extract words (alphanumeric, 3+ chars)
    const words = text.toLowerCase().match(/\b[a-z0-9]{3,}\b/g) || [];

    // Count word frequency
    const wordCounts = {};
    words.forEach(word => {
      if (!stopWords.has(word)) {
        wordCounts[word] = (wordCounts[word] || 0) + 1;
      }
    });

    // Get top 5-10 most frequent words as tags
    const sortedWords = Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .filter(([word, count]) => count > 1) // Must appear at least twice
      .map(([word]) => word);

    return sortedWords;
  }

  // ========================================
  // MAPPING FUNCTIONS
  // ========================================

  /**
   * Map generic JSON item to module
   */
  mapGenericItem(item, index) {
    // Try to detect what kind of content this is
    if (item.content || item.text || item.body) {
      return {
        id: `imported-text-${Date.now()}-${index}`,
        type: 'text',
        content: item.content || item.text || item.body || JSON.stringify(item),
        title: item.title || item.name || '',
        fontSize: '16px',
        textAlign: 'left',
        layoutClass: '',
        order: index,
        showOnAllPages: false,
        disabledFields: [],
        infoTerms: item.tags || item.keywords || []
      };
    } else if (item.image || item.src || item.url) {
      return {
        id: `imported-image-${Date.now()}-${index}`,
        type: 'image',
        src: item.image || item.src || item.url,
        caption: item.caption || item.title || '',
        sizingMode: 'responsive',
        layoutClass: '',
        order: index,
        showOnAllPages: false,
        disabledFields: [],
        infoTerms: item.tags || item.keywords || []
      };
    } else {
      // Fallback: create text module with JSON content
      return {
        id: `imported-text-${Date.now()}-${index}`,
        type: 'text',
        content: `<pre>${JSON.stringify(item, null, 2)}</pre>`,
        fontSize: '14px',
        textAlign: 'left',
        layoutClass: '',
        order: index,
        showOnAllPages: false,
        disabledFields: [],
        infoTerms: []
      };
    }
  }

  /**
   * Map Matomo/Analytics item
   */
  mapMatomoItem(item, index) {
    return {
      id: `matomo-${Date.now()}-${index}`,
      type: 'text',
      content: `
        <h3>${item.label || item.url || 'Page'}</h3>
        <div style="background: #f9fafb; padding: 16px; border-radius: 8px; margin-top: 8px;">
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px;">
            <div>
              <div style="font-size: 12px; color: #6b7280; text-transform: uppercase;">Visits</div>
              <div style="font-size: 24px; font-weight: bold; color: #1f2937;">${item.nb_visits || 0}</div>
            </div>
            <div>
              <div style="font-size: 12px; color: #6b7280; text-transform: uppercase;">Actions</div>
              <div style="font-size: 24px; font-weight: bold; color: #1f2937;">${item.nb_actions || 0}</div>
            </div>
            <div>
              <div style="font-size: 12px; color: #6b7280; text-transform: uppercase;">Avg Time</div>
              <div style="font-size: 24px; font-weight: bold; color: #1f2937;">${item.avg_time_on_page || 0}s</div>
            </div>
          </div>
        </div>
      `,
      fontSize: '16px',
      textAlign: 'left',
      layoutClass: '',
      order: index,
      showOnAllPages: false,
      disabledFields: [],
      infoTerms: ['analytics', 'matomo', item.label?.toLowerCase()]
    };
  }

  /**
   * Map Notion export item
   */
  mapNotionItem(item, index) {
    const title = item.Name || item.Title || item.title || 'Untitled';
    const content = item.Content || item.Description || item.content || '';
    const tags = item.Tags || item.tags || [];

    return {
      id: `notion-${Date.now()}-${index}`,
      type: 'text',
      content: `
        <h2>${title}</h2>
        ${content ? `<p>${content}</p>` : ''}
      `,
      fontSize: '16px',
      textAlign: 'left',
      layoutClass: '',
      order: index,
      showOnAllPages: false,
      disabledFields: [],
      infoTerms: Array.isArray(tags) ? tags : (tags ? [tags] : [])
    };
  }

  /**
   * Map documentation item
   */
  mapDocumentationItem(item, index) {
    return {
      id: `doc-${Date.now()}-${index}`,
      type: 'text',
      content: item.content || item.html || item.body || '',
      title: item.title || item.name || '',
      fontSize: '16px',
      textAlign: 'left',
      layoutClass: '',
      order: index,
      showOnAllPages: false,
      disabledFields: [],
      infoTerms: [
        ...(item.category ? [item.category] : []),
        ...(item.tags || []),
        'documentation'
      ]
    };
  }

  /**
   * Map gallery item - each photo becomes an individual image module
   */
  mapGalleryItem(item, index) {
    // Support different gallery JSON schemas
    const imageUrl = item.url || item.src || item.image || item.imageUrl || item.path;
    const title = item.title || item.name || item.caption || '';
    const description = item.description || item.caption || item.alt || '';
    const tags = item.tags || item.keywords || [];

    return {
      id: `gallery-img-${Date.now()}-${index}`,
      type: 'image',
      src: imageUrl,
      caption: title || description,
      alt: description,
      sizingMode: 'responsive',
      layoutClass: 'r3c c' + ((index % 3) + 1), // Arrange in 3-column grid
      order: index,
      showOnAllPages: false,
      disabledFields: [],
      infoTerms: [
        'gallery',
        ...(Array.isArray(tags) ? tags : []),
        ...(item.album ? [item.album] : []),
        ...(item.category ? [item.category] : [])
      ]
    };
  }

  /**
   * Map gallery item with waypoints - creates waypoint-image modules
   */
  mapGalleryWaypointItem(item, index) {
    // Get image URL
    const imageUrl = item.url || item.src || item.image || item.imageUrl || item.path;
    const title = item.title || item.name || item.caption || '';
    const description = item.description || item.caption || item.alt || '';
    const tags = item.tags || item.keywords || [];

    // Get waypoints if they exist
    let waypoints = [];
    if (item.waypoints && Array.isArray(item.waypoints)) {
      waypoints = item.waypoints.map((wp, wpIndex) => ({
        id: `wp-${Date.now()}-${index}-${wpIndex}`,
        type: wp.type || 'info',
        title: wp.title || wp.name || '',
        emoji: wp.emoji || this.getEmojiForWaypointType(wp.type || 'info'),
        description: wp.description || wp.text || '',
        x: parseFloat(wp.x) || 0,
        y: parseFloat(wp.y) || 0,
        infoTerms: wp.tags || wp.keywords || []
      }));
    } else if (item.hotspots && Array.isArray(item.hotspots)) {
      // Alternative naming: hotspots instead of waypoints
      waypoints = item.hotspots.map((hs, hsIndex) => ({
        id: `wp-${Date.now()}-${index}-${hsIndex}`,
        type: hs.type || 'info',
        title: hs.title || hs.name || '',
        emoji: hs.emoji || this.getEmojiForWaypointType(hs.type || 'info'),
        description: hs.description || hs.text || '',
        x: parseFloat(hs.x) || 0,
        y: parseFloat(hs.y) || 0,
        infoTerms: hs.tags || hs.keywords || []
      }));
    }

    return {
      id: `gallery-waypoint-${Date.now()}-${index}`,
      type: 'waypoint-image',
      src: imageUrl,
      caption: title || description,
      alt: description,
      sizingMode: 'responsive',
      waypoints: waypoints,
      layoutClass: 'r2c c' + ((index % 2) + 1), // Arrange in 2-column grid for waypoint images
      order: index,
      showOnAllPages: false,
      disabledFields: [],
      infoTerms: [
        'gallery',
        'waypoint',
        ...(Array.isArray(tags) ? tags : []),
        ...(item.album ? [item.album] : []),
        ...(item.category ? [item.category] : [])
      ]
    };
  }

  /**
   * Get emoji for waypoint type
   */
  getEmojiForWaypointType(type) {
    const emojiMap = {
      'info': 'ℹ️',
      'tip': '💡',
      'warning': '⚠️',
      'error': '❌',
      'success': '✅',
      'question': '❓',
      'star': '⭐',
      'pin': '📍',
      'link': '🔗',
      'photo': '📷',
      'video': '🎥',
      'audio': '🎵',
      'document': '📄'
    };
    return emojiMap[type] || 'ℹ️';
  }

  /**
   * Map ACCID Gallery item (from gallery-data.json photos array)
   */
  mapAccidGalleryItem(photo, index) {
    // Get image URL - prioritize cloudUrl > backupUrl > localPath
    const imageUrl = photo.cloudUrl || photo.backupUrl || photo.localPath || photo.filename;

    // Build caption with title and notes
    const caption = photo.title || photo.caption || '';
    const fullCaption = photo.notes
      ? `${caption}<br><small>${photo.notes}</small>`
      : caption;

    // Build comprehensive tag list from all metadata
    const infoTerms = [
      'gallery',
      photo.location || photo['sub-point-name'],
      photo.mood,
      ...(photo.faces || []),
      photo.emoji,
      `day-${photo.day}`,
      photo.favorite ? 'favorite' : null,
      // Extract words from title and notes
      ...(photo.title ? photo.title.toLowerCase().split(/\s+/).filter(w => w.length > 3) : []),
      ...(photo.notes ? photo.notes.toLowerCase().split(/\s+/).filter(w => w.length > 3).slice(0, 5) : [])
    ].filter(Boolean); // Remove nulls

    // ✅ CHECK IF THIS PHOTO HAS WAYPOINTS - if so, create waypoint-image module
    const hasWaypoints = photo.waypoints && Array.isArray(photo.waypoints) && photo.waypoints.length > 0;

    if (hasWaypoints) {
      // Process waypoints to ensure they have correct format
      const processedWaypoints = photo.waypoints.map(wp => ({
        id: wp.id || `wp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        type: wp.type || 'info',
        title: wp.title || '',
        emoji: wp.emoji || this.getEmojiForWaypointType(wp.type || 'info'),
        description: wp.description || '',
        xPercent: wp.xPercent || wp.x || 0,
        yPercent: wp.yPercent || wp.y || 0,
        infoTerms: wp.infoTerms || [],
        zoomImage: wp.zoomImage || null
      }));

      // Add waypoint terms to module infoTerms
      const waypointTerms = processedWaypoints.flatMap(wp => wp.infoTerms || []);
      infoTerms.push(...waypointTerms, 'waypoint', 'interactive');

      return {
        id: `accid-gallery-wp-${Date.now()}-${index}`,
        type: 'waypoint-image',  // ✅ Use waypoint-image type
        src: imageUrl,
        caption: fullCaption,
        alt: photo.title || caption,
        sizingMode: 'responsive',
        waypoints: processedWaypoints,  // ✅ Include waypoints
        showWaypoints: true,
        layoutClass: 'r2c c' + ((index % 2) + 1), // 2-column for waypoint images
        order: photo.order || index,
        showOnAllPages: false,
        disabledFields: [],
        // Store original gallery metadata
        galleryMeta: {
          filename: photo.filename,
          location: photo.location || photo['sub-point-name'],
          day: photo.day,
          faces: photo.faces || [],
          mood: photo.mood,
          emoji: photo.emoji,
          favorite: photo.favorite || false,
          backOfPic: photo.back_of_pic || photo.backOfPic,
          color: photo.color,
          aspectRatio: photo.aspect_ratio || photo.aspectRatio
        },
        // Spatial positioning if available
        spatialX: photo['sub-point-x'],
        spatialY: photo['sub-point-y'],
        infoTerms: [...new Set(infoTerms)] // Remove duplicates
      };
    }

    // Regular image (no waypoints)
    return {
      id: `accid-gallery-${Date.now()}-${index}`,
      type: 'image',
      src: imageUrl,
      caption: fullCaption,
      alt: photo.title || caption,
      sizingMode: 'responsive',
      layoutClass: 'r3c c' + ((index % 3) + 1), // 3-column grid
      order: photo.order || index,
      showOnAllPages: false,
      disabledFields: [],
      // Store original gallery metadata
      galleryMeta: {
        filename: photo.filename,
        location: photo.location || photo['sub-point-name'],
        day: photo.day,
        faces: photo.faces || [],
        mood: photo.mood,
        emoji: photo.emoji,
        favorite: photo.favorite || false,
        backOfPic: photo.back_of_pic || photo.backOfPic,
        color: photo.color,
        aspectRatio: photo.aspect_ratio || photo.aspectRatio
      },
      // Spatial positioning if available
      spatialX: photo['sub-point-x'],
      spatialY: photo['sub-point-y'],
      infoTerms: [...new Set(infoTerms)] // Remove duplicates
    };
  }
}

// Create global instance
window.jsonImporter = new JSONImporter();

console.log('✅ json-importer.js loaded');
