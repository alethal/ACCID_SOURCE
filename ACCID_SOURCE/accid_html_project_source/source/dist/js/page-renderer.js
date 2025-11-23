// page-renderer.js - Renders page from localStorage

async function initPage() {
  console.log('🎨 Initializing page renderer...');

  try {
    // 1. Check if we have data in localStorage
    let builderData = HTMLModuleBlobber.getData();

    if (!builderData) {
      console.log('📦 No data in localStorage, running blobber...');
      const blobber = new HTMLModuleBlobber();
      builderData = await blobber.blob();
    }

    console.log(`✅ Builder data loaded: ${builderData.modules.length} modules`);

    // 2. Render all modules
    renderPage(builderData);

  } catch (error) {
    console.error('❌ Page initialization error:', error);
    document.body.innerHTML = `
      <div style="padding: 40px; text-align: center;">
        <h1>⚠️ Error Loading Page</h1>
        <p>${error.message}</p>
        <button onclick="location.reload()">Reload</button>
      </div>
    `;
  }
}

function renderPage(builderData) {
  const container = document.getElementById('moduleContainer');

  if (!container) {
    console.error('❌ Module container not found!');
    return;
  }

  // Clear container
  container.innerHTML = '';

  // ✅ Inject global modules (marked as showOnAllPages)
  let modulesToRender = [...builderData.modules];

  // Find modules marked as "show on all pages"
  const globalModules = modulesToRender.filter(m => m.showOnAllPages === true);

  if (globalModules.length > 0) {
    console.log(`🌐 Found ${globalModules.length} global modules to show on all pages`);
    // Global modules are already in the list, just log for debugging
  }

  // Sort modules by order
  const sortedModules = modulesToRender.sort((a, b) => (a.order || 0) - (b.order || 0));

  // Render all modules (pass edit mode from global variable)
  const isEditMode = window.ACCID_EDIT_MODE || false;

  // Create or get module registry
  const registry = window.moduleRegistry || new ModuleRegistry();
  window.moduleRegistry = registry;

  // Track row state
  let inRow = false;
  let rowColumnsLeft = 0;
  let rowContainer = null;

  sortedModules.forEach(module => {
    const html = window.renderModule(module, registry, isEditMode);

    // ✅ Create outer wrapper (like edit mode does)
    const moduleEl = document.createElement('div');
    moduleEl.className = 'module-wrapper ' + (module.layoutClass || '');
    moduleEl.dataset.moduleId = module.id;
    moduleEl.dataset.moduleType = module.type;
    moduleEl.innerHTML = html;

    // Handle row markers
    if (module.type === 'row') {
      // Start a new row
      inRow = true;
      rowColumnsLeft = module.columnCount || 2;

      rowContainer = document.createElement('div');
      rowContainer.className = 'row-container';
      rowContainer.style.cssText = `
        display: flex;
        gap: ${module.gap || '20px'};
        margin: 20px 0;
      `;

      // Add the row marker itself (invisible in view mode, visible in edit mode)
      container.appendChild(moduleEl);

    } else if (inRow && rowColumnsLeft > 0) {
      // This module goes in the row
      const column = document.createElement('div');
      column.className = 'row-column';
      column.style.cssText = 'flex: 1; min-width: 0;';
      column.appendChild(moduleEl);
      rowContainer.appendChild(column);
      rowColumnsLeft--;

      // If this was the last column, add the row to the page
      if (rowColumnsLeft === 0) {
        container.appendChild(rowContainer);
        inRow = false;
        rowContainer = null;
      }

    } else {
      // Normal module (not in a row)
      container.appendChild(moduleEl);
    }

    console.log(`✓ Rendered module: ${module.id}`);
  });

  console.log(`✅ Page rendering complete! (${sortedModules.length} modules)`);

  // Show/hide top drop zone based on edit mode
  updateTopDropZone();
}

// Show drop zone hint when page is empty and in edit mode
function updateDropZoneHint() {
  const dropZoneHint = document.getElementById('dropZoneHint');
  const container = document.getElementById('moduleContainer');
  const isEditMode = window.ACCID_EDIT_MODE || false;

  console.log('🎯 updateDropZoneHint called:', {
    dropZoneHint: !!dropZoneHint,
    container: !!container,
    isEditMode
  });

  if (!dropZoneHint || !container) return;

  // Show hint if: in edit mode AND container has no modules
  const moduleWrappers = container.querySelectorAll('.module-wrapper');
  const hasModules = moduleWrappers.length > 0;

  console.log('🎯 Drop zone check:', { isEditMode, hasModules, moduleCount: moduleWrappers.length });

  if (isEditMode && !hasModules) {
    console.log('✅ SHOWING drop zone hint');
    dropZoneHint.style.display = 'block';
  } else {
    console.log('❌ HIDING drop zone hint');
    dropZoneHint.style.display = 'none';
  }
}

// Expose globally for creator.js to call after adding/removing modules
window.updateDropZoneHint = updateDropZoneHint;

// Show/hide top drop zone based on edit mode
function updateTopDropZone() {
  const topDropZone = document.getElementById('topDropZone');

  if (topDropZone) {
    // Always show drop zone (no longer hiding based on edit mode)
    topDropZone.style.display = 'block';
  }
  // Element is optional - silently skip if not found
}

// Expose globally
window.updateTopDropZone = updateTopDropZone;

// Auto-init on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPage);
} else {
  initPage();
}