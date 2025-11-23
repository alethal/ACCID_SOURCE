// creator.js - Visual editor logic

let currentEditingModule = null;
let draggedModuleType = null;

// Initialize on load
async function initCreator() {
    console.log('🎨 Initializing creator mode...');

    // Initialize module registry if not already done
    if (!window.moduleRegistry) {
        window.moduleRegistry = new ModuleRegistry();
    }

    // 1. Auto-discover modules (including admin modules and custom user modules!)
    console.log('📦 Auto-discovering modules...');
    await window.moduleRegistry.autoDiscover();

    // 2. Render module palette (LEFT PANEL) with all discovered modules
    renderModulePalette();

    // 3. Blob data if needed
    let builderData = HTMLModuleBlobber.getData();
    if (!builderData) {
        const blobber = new HTMLModuleBlobber();
        builderData = await blobber.blob();
    }

    // 4. Render existing modules (CENTER)
    renderModulesForEditing(builderData);

    // 5. Setup drag & drop
    setupDragAndDrop();

    // 6. Setup event listeners
    setupEventListeners();

    // 7. Check if returning from Dropbox OAuth
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('dropbox') === 'connected') {
        // Show success message
        const notification = document.createElement('div');
        notification.className = 'notification notification-success';
        notification.textContent = '✅ Dropbox connected! Click the Dropbox button to browse your images.';
        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), 5000);

        // Clean URL
        window.history.replaceState({}, document.title, window.location.pathname);
    }

    // 8. Initialize Waypoint Universe (share waypoints from gallery-data.json)
    initWaypointUniverse();

    console.log('✅ Creator mode ready!');
}

// Initialize waypoint universe connection
async function initWaypointUniverse() {
    try {
        // Load gallery-data.json to share waypoints
        const response = await fetch('../gallery-data.json');
        if (!response.ok) return; // No gallery data yet

        const galleryData = await response.json();

        // Initialize waypoint universe integration
        if (typeof WaypointUniverseIntegration !== 'undefined') {
            WaypointUniverseIntegration.init({
                projectId: galleryData.metadata?.gallery_id || 'waypoint-creator',
                galleryData: galleryData,
                participateInUniverse: true
            });
            console.log('🌌 Waypoint Universe connected from creator');
        }
    } catch (error) {
        console.log('ℹ️ No gallery data to share (this is OK for new projects)');
    }
}

// Shows the actual modules ON THE PAGE
// These are the INSTANCES users added

function renderModulesForEditing(builderData) {
    const container = document.getElementById('moduleContainer');
    container.innerHTML = '';

    // Sort modules by order
    const sortedModules = [...builderData.modules].sort((a, b) => (a.order || 0) - (b.order || 0));

    // Track row state (same logic as page-renderer.js)
    let inRow = false;
    let rowColumnsLeft = 0;
    let rowContainer = null;

    // Render each module with row handling
    sortedModules.forEach(module => {
        const moduleEl = document.createElement('div');
        // ✅ Apply layoutClass to OUTER wrapper, not inner module div
        moduleEl.className = 'module-editable ' + (module.layoutClass || '');
        moduleEl.dataset.moduleId = module.id;
        moduleEl.dataset.moduleType = module.type;
        moduleEl.innerHTML = `
      ${window.renderModule(module, true)}
      <div class="delete-badge">🗑️</div>
      <div class="drag-handle">⋮⋮</div>
    `;

        // Add click handlers
        moduleEl.addEventListener('click', (e) => {
            if (e.target.classList.contains('delete-badge')) {
                console.log('🗑️ Delete badge clicked for:', module.id, module.type);
                e.stopPropagation();
                e.preventDefault();
                deleteModuleDirectly(module.id);
                return;
            }

            if (module.type !== 'section' && module.type !== 'navigation' && module.type !== 'row') {
                makeModuleEditableInline(moduleEl, module, e);
            }
        });

        // Handle row markers (same logic as page-renderer.js)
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
                padding: 10px;
                background: rgba(102, 126, 234, 0.05);
                border-radius: 8px;
            `;

            // Add the row marker itself
            container.appendChild(moduleEl);

        } else if (inRow && rowColumnsLeft > 0) {
            // This module goes in the row
            const column = document.createElement('div');
            column.className = 'row-column';
            column.style.cssText = `
                flex: 1;
                min-width: 0;
                padding: 10px;
                border: 2px dashed #ddd;
                border-radius: 4px;
            `;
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
    });

    // Add drop zone indicators between modules
    // DISABLED: Drop zones break up layout classes - using Add Module button instead
    // addDropZoneIndicators();

    // Setup drag-and-drop reordering
    setupModuleReordering();
}

// Add visual drop zone indicators between modules
function addDropZoneIndicators() {
    const container = document.getElementById('moduleContainer');
    const modules = container.querySelectorAll('.module-editable');

    // Add drop zone before first module
    if (modules.length > 0) {
        const firstDropZone = createDropZoneIndicator(0);
        container.insertBefore(firstDropZone, modules[0]);
    }

    // Add drop zones between and after modules
    modules.forEach((module, index) => {
        const dropZone = createDropZoneIndicator(index + 1);
        if (module.nextSibling) {
            container.insertBefore(dropZone, module.nextSibling);
        } else {
            container.appendChild(dropZone);
        }
    });
}

// Create a single drop zone indicator
function createDropZoneIndicator(position) {
    const dropZone = document.createElement('div');
    dropZone.className = 'module-drop-zone';
    dropZone.dataset.dropPosition = position;
    dropZone.style.cssText = `
        height: 12px;
        margin: 8px 0;
        border-radius: 4px;
        border-radius: 4px;
        background: radial-gradient(#3b82f68f, #9198e500);
        display: block;
        transition: all 0.2s;
        cursor: pointer;
    `;
    dropZone.innerHTML = '';

    // Drag-over effect - turn blue and grow
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.style.background = '#007bff';
        dropZone.style.height = '24px';
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.style.background = '#eee';
        dropZone.style.height = '12px';
    });

    // Handle drop and track when dropping happened
    let justDropped = false;
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();

        justDropped = true;
        setTimeout(() => justDropped = false, 100);

        // Get dragged module type
        const moduleType = e.dataTransfer.getData('text/plain');

        console.log('🎯 Drop event fired!');
        console.log('📦 Module type from dataTransfer:', moduleType);

        // Reset styling
        dropZone.style.background = '#eee';
        dropZone.style.height = '12px';

        if (moduleType) {
            console.log(`📦 Adding ${moduleType} at position ${position}`);
            addModuleAtPosition(moduleType, position);
        } else {
            console.log('❌ No module type received');
        }
    });

    dropZone.addEventListener('click', (e) => {
        if (justDropped) return; // Don't show menu if we just dropped
        e.stopPropagation();
        // Show a quick menu of module types
        showQuickAddMenu(dropZone, position);
    });

    return dropZone;
}

// Show quick add menu at drop zone
function showQuickAddMenu(dropZone, position) {
    // Remove any existing menu
    const existingMenu = document.querySelector('.quick-add-menu');
    if (existingMenu) existingMenu.remove();

    const menu = document.createElement('div');
    menu.className = 'quick-add-menu';
    menu.style.cssText = `
        position: absolute;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        min-width: 150px;
        padding: 5px 0;
    `;

    menu.innerHTML = `
        <div style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: 600; color: #333; font-size: 12px;">Add Module:</div>
        <button class="quick-add-option" data-type="text" style="width: 100%; padding: 10px; border: none; background: white; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 8px;">
            <span>📝</span> Text
        </button>
        <button class="quick-add-option" data-type="image" style="width: 100%; padding: 10px; border: none; background: white; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 8px;">
            <span>🖼️</span> Image
        </button>
        <button class="quick-add-option" data-type="button" style="width: 100%; padding: 10px; border: none; background: white; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 8px;">
            <span>🔘</span> Button
        </button>
        <button class="quick-add-option" data-type="row" style="width: 100%; padding: 10px; border: none; background: white; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 8px;">
            <span>➖</span> Row
        </button>
    `;

    // Position menu
    const rect = dropZone.getBoundingClientRect();
    menu.style.top = `${rect.bottom + window.scrollY}px`;
    menu.style.left = `${rect.left}px`;

    document.body.appendChild(menu);

    // Add hover effects
    menu.querySelectorAll('.quick-add-option').forEach(btn => {
        btn.addEventListener('mouseenter', () => btn.style.background = '#f0f0f0');
        btn.addEventListener('mouseleave', () => btn.style.background = 'white');
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const moduleType = btn.dataset.type;
            addModuleAtPosition(moduleType, position);
            menu.remove();
        });
    });

    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 10);
}

// Add module at specific position
function addModuleAtPosition(moduleType, position) {
    const data = HTMLModuleBlobber.getData();
    const moduleDef = window.moduleRegistry.get(moduleType);

    if (!moduleDef) {
        alert(`Unknown module type: ${moduleType}`);
        return;
    }

    console.log(`📍 Inserting ${moduleType} at drop position ${position}`);
    console.log(`📋 Current modules:`, data.modules.map(m => `${m.type}(order:${m.order})`));

    const newModule = moduleDef.create();

    // Sort existing modules by order to get actual positions
    const sortedModules = [...data.modules].sort((a, b) => (a.order || 0) - (b.order || 0));

    // Renumber all modules sequentially first
    sortedModules.forEach((m, i) => {
        m.order = i;
    });

    // Now insert at the correct position
    sortedModules.forEach((m, i) => {
        if (i >= position) {
            m.order = i + 1; // Shift everything at or after position
        }
    });

    newModule.order = position;

    data.modules.push(newModule);
    data.moduleRegistry[newModule.id] = newModule;

    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    console.log(`✅ Added ${moduleType} with order ${position}`);
    console.log(`📋 New module list:`, data.modules.sort((a,b) => a.order - b.order).map(m => `${m.type}(${m.order})`));

    const builderData = HTMLModuleBlobber.getData();
    renderModulesForEditing(builderData);
}

// Setup click handlers for modules inside row columns
function setupRowChildrenEditing() {
    // Handle EDIT badge clicks
    document.querySelectorAll('.row-column .edit-badge').forEach(badge => {
        badge.addEventListener('click', (e) => {
            e.stopPropagation();

            const column = badge.closest('.row-column');
            const rowId = column.dataset.rowId;
            const columnIndex = parseInt(column.dataset.columnIndex);

            const builderData = HTMLModuleBlobber.getData();
            const rowModule = builderData.modules.find(m => m.id === rowId);

            if (!rowModule || !rowModule.children || !rowModule.children[columnIndex]) {
                console.error('Could not find child module to edit');
                return;
            }

            const childModule = rowModule.children[columnIndex];

            // Create a temporary wrapper to make the module editable
            const contentWrapper = column.querySelector('.row-child-module-content');
            if (!contentWrapper) return;

            // Call the appropriate inline editor based on module type
            const tempModuleEl = document.createElement('div');
            tempModuleEl.className = 'module-editable temp-row-child-editor';
            tempModuleEl.dataset.moduleId = childModule.id;
            tempModuleEl.dataset.moduleType = childModule.type;
            tempModuleEl.innerHTML = window.renderModule(childModule, true);

            // Replace content temporarily
            const originalHTML = contentWrapper.innerHTML;
            contentWrapper.innerHTML = '';
            contentWrapper.appendChild(tempModuleEl);

            // Open the editor
            makeModuleEditableInline(tempModuleEl, childModule, e);

            // Watch for when editing is complete
            const checkInterval = setInterval(() => {
                if (!tempModuleEl.classList.contains('inline-editing')) {
                    clearInterval(checkInterval);

                    // Get updated data and re-render
                    const updatedData = HTMLModuleBlobber.getData();
                    const updatedRow = updatedData.modules.find(m => m.id === rowId);

                    // The child module should have been updated in place
                    // Re-render everything to show changes
                    renderModulesForEditing(updatedData);
                }
            }, 100);
        });
    });

    // Handle DELETE badge clicks
    document.querySelectorAll('.row-column .delete-badge').forEach(badge => {
        badge.addEventListener('click', (e) => {
            e.stopPropagation();

            const column = badge.closest('.row-column');
            const rowId = column.dataset.rowId;
            const columnIndex = parseInt(column.dataset.columnIndex);

            if (!confirm('Remove this module from the column?')) return;

            const builderData = HTMLModuleBlobber.getData();
            const rowModule = builderData.modules.find(m => m.id === rowId);

            if (!rowModule || !rowModule.children) return;

            // Set this column back to null (empty)
            rowModule.children[columnIndex] = null;

            // Update the row in the modules array
            const rowIndex = builderData.modules.findIndex(m => m.id === rowId);
            if (rowIndex !== -1) {
                builderData.modules[rowIndex] = rowModule;
            }

            // Save and re-render
            localStorage.setItem('htmlBuilderData', JSON.stringify(builderData));
            renderModulesForEditing(builderData);
        });
    });
}

// Setup click handlers for row "+" buttons
function setupRowAddButtons() {
    document.addEventListener('click', (e) => {
        // Check if clicking the + button or its parent
        const addBtn = e.target.closest('.row-add-btn');
        if (addBtn) {
            e.stopPropagation();
            e.preventDefault();
            const rowId = addBtn.dataset.rowId;
            showAddModuleMenu(rowId, addBtn);
        }
    });
}

// Setup click handlers for row column count buttons
function setupRowColumnButtons() {
    document.addEventListener('click', (e) => {
        const columnBtn = e.target.closest('.row-column-btn');
        if (columnBtn) {
            e.stopPropagation();
            e.preventDefault();

            const rowId = columnBtn.dataset.rowId;
            const newColumnCount = parseInt(columnBtn.dataset.columnCount);

            console.log(`🔢 Changing row ${rowId} to ${newColumnCount} columns`);

            // Update the row module
            const data = HTMLModuleBlobber.getData();
            const rowModule = data.modules.find(m => m.id === rowId);

            if (!rowModule) {
                console.error('❌ Row not found:', rowId);
                return;
            }

            const oldColumnCount = rowModule.columnCount;
            rowModule.columnCount = newColumnCount;

            // Adjust children array size
            if (newColumnCount > oldColumnCount) {
                // Add more null slots
                while (rowModule.children.length < newColumnCount) {
                    rowModule.children.push(null);
                }
            } else if (newColumnCount < oldColumnCount) {
                // Trim to new size (keeps existing modules if they fit)
                rowModule.children = rowModule.children.slice(0, newColumnCount);
            }

            // Save and re-render
            HTMLModuleBlobber.updateModule(rowModule.id, rowModule);
            const builderData = HTMLModuleBlobber.getData();
            renderModulesForEditing(builderData);

            console.log(`✅ Row now has ${newColumnCount} columns`);
        }
    });
}

// Helper: Update parent row's children array when a child module is edited
function updateParentRowIfNeeded(childModule) {
    const builderData = HTMLModuleBlobber.getData();
    if (!builderData || !builderData.modules) return;

    // Find all row modules
    const rowModules = builderData.modules.filter(m => m.type === 'row');

    // Check each row to see if it contains this child
    for (const rowModule of rowModules) {
        if (!rowModule.children || !Array.isArray(rowModule.children)) continue;

        // Check if any child in this row matches the edited module
        const childIndex = rowModule.children.findIndex(child => child && child.id === childModule.id);

        if (childIndex !== -1) {
            // Found it! Update this child in the row's children array
            rowModule.children[childIndex] = { ...childModule }; // Copy the updated module

            // Save the updated row module
            HTMLModuleBlobber.updateModule(rowModule.id, rowModule);

            console.log(`✅ Updated child ${childModule.id} in parent row ${rowModule.id}`);
            return; // Exit after finding the parent
        }
    }
}

// Show menu to add module to row
function showAddModuleMenu(rowId, buttonEl) {
    // Remove any existing menu
    const existingMenu = document.querySelector('.row-add-menu');
    if (existingMenu) existingMenu.remove();

    // Create menu
    const menu = document.createElement('div');
    menu.className = 'row-add-menu';
    menu.style.cssText = `
        position: absolute;
        top: ${buttonEl.offsetTop + 40}px;
        right: 10px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        min-width: 150px;
    `;

    // Dynamically build menu from ALL available modules
    const allModules = window.moduleRegistry.getAll();
    const availableModules = Object.entries(allModules).filter(([type]) => {
        // Filter out modules that shouldn't go inside rows
        return type !== 'section' && type !== 'row'; // Don't nest rows inside rows
    });

    let menuHTML = `<div style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: 600; color: #333;">Add to Row:</div>`;

    availableModules.forEach(([type, moduleDef], index) => {
        const isLast = index === availableModules.length - 1;
        const borderRadius = isLast ? 'border-bottom-left-radius: 8px; border-bottom-right-radius: 8px;' : '';
        const emoji = moduleDef.icon || '📦';
        const name = moduleDef.name || type.charAt(0).toUpperCase() + type.slice(1);

        menuHTML += `
            <button class="row-add-option" data-type="${type}" style="width: 100%; padding: 10px; border: none; background: white; text-align: left; cursor: pointer; display: flex; align-items: center; gap: 8px; ${borderRadius}">
                <span>${emoji}</span> ${name}
            </button>
        `;
    });

    menu.innerHTML = menuHTML;

    // Add hover effects
    menu.querySelectorAll('.row-add-option').forEach(btn => {
        btn.addEventListener('mouseenter', () => btn.style.background = '#f0f0f0');
        btn.addEventListener('mouseleave', () => btn.style.background = 'white');
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const moduleType = btn.dataset.type;
            addModuleToRow(rowId, moduleType);
            menu.remove();
        });
    });

    // Position relative to the row - find the .module-row element
    const rowEl = document.querySelector(`.module-row[data-module-id="${rowId}"]`);
    if (!rowEl) {
        console.error('❌ Row element not found:', rowId);
        return;
    }
    rowEl.style.position = 'relative';
    rowEl.appendChild(menu);

    console.log('✅ Menu added to row:', rowId);

    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu(e) {
            if (!menu.contains(e.target)) {
                menu.remove();
                document.removeEventListener('click', closeMenu);
            }
        });
    }, 10);
}

// Add a module to a row's children
function addModuleToRow(rowId, moduleType) {
    console.log(`➕ Adding ${moduleType} to row ${rowId}`);

    // Get the module definition
    const moduleDef = window.moduleRegistry.get(moduleType);
    if (!moduleDef) {
        alert(`Unknown module type: ${moduleType}`);
        return;
    }

    // Create the new module with default content
    let newModule;
    if (moduleType === 'text') {
        newModule = moduleDef.create('Edit me!');
    } else if (moduleType === 'button') {
        newModule = moduleDef.create('Click Me', '#');
    } else if (moduleType === 'image') {
        newModule = moduleDef.create('../placeholder/placeholder.jpg', 'Click to edit');
    } else {
        newModule = moduleDef.create();
    }

    // Get the row module
    const data = HTMLModuleBlobber.getData();
    const rowModule = data.modules.find(m => m.id === rowId);

    if (!rowModule) {
        alert('Row not found!');
        return;
    }

    // Initialize children array if needed (ensure it has enough slots for all columns)
    if (!rowModule.children) {
        rowModule.children = [];
    }

    // Ensure array is large enough to hold columnCount items
    while (rowModule.children.length < rowModule.columnCount) {
        rowModule.children.push(null);
    }

    // Find the first empty slot
    let emptyIndex = rowModule.children.findIndex(child => !child);
    if (emptyIndex === -1) {
        // All slots full, replace the last one
        emptyIndex = rowModule.children.length - 1;
    }

    // SIMPLIFIED: Put the ACTUAL module directly in the children array!
    rowModule.children[emptyIndex] = newModule;

    console.log(`📝 Row column ${emptyIndex} now has actual module:`, rowModule.children[emptyIndex]);

    // Update the row in the modules array
    const rowIndex = data.modules.findIndex(m => m.id === rowId);
    if (rowIndex !== -1) {
        data.modules[rowIndex] = rowModule;
    }

    // Save everything
    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    // Re-render immediately (no timeout)
    const builderData = HTMLModuleBlobber.getData();
    console.log(`🔄 Re-rendering... Row children:`, builderData.modules.find(m => m.id === rowId)?.children);
    console.log(`🔄 Registry has new module?`, !!builderData.moduleRegistry[newModule.id]);
    renderModulesForEditing(builderData);
    console.log(`✅ Added ${moduleType} to row!`);
}

// Render the module palette (left panel with draggable types)
function renderModulePalette() {
    const palette = document.querySelector('.module-palette');
    if (!palette) {
        console.warn('⚠️ Module palette element not found');
        return;
    }

    palette.innerHTML = '';

    // Get all registered module types
    const allModules = window.moduleRegistry.getAll();

    // Filter out modules that shouldn't be in the palette
    const paletteModules = Object.entries(allModules).filter(([type]) => {
        return type !== 'section'; // Section is only for use inside Rows
    });

    // Create palette item for each type
    for (const [type, module] of paletteModules) {
        const item = document.createElement('div');
        item.className = 'module-item';
        item.dataset.moduleType = type;
        item.draggable = true;

        // Icon based on type
        let icon = '📦';
        let displayName = type;

        // Built-in module icons
        if (type === 'text') icon = '📝';
        else if (type === 'image') icon = '🖼️';
        else if (type === 'button') icon = '🔘';
        else if (type === 'row') icon = '➖';
        else if (type === 'gallery') icon = '🖼️';
        else if (type === 'section') icon = '📦';
        else if (type === 'navigation') icon = '🧭';
        // Admin modules
        else if (type.startsWith('admin-')) {
            icon = '🔧';
            displayName = type.replace('admin-', '').replace(/-/g, ' ');
        }
        // Custom user modules
        else {
            icon = '⭐';
        }

        item.innerHTML = `${icon} <span>${displayName}</span>`;
        palette.appendChild(item);

        // Add drag handlers immediately to this item
        item.addEventListener('dragstart', (e) => {
            draggedModuleType = item.dataset.moduleType;
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', draggedModuleType);
            item.style.opacity = '0.5';
            console.log(`🎬 Started dragging: ${draggedModuleType}`);
        });

        item.addEventListener('dragend', (e) => {
            item.style.opacity = '1';
        });

        // Also support click to add
        item.addEventListener('click', () => {
            addModule(item.dataset.moduleType);
        });
    }

    console.log(`✅ Palette rendered with ${paletteModules.length} module types`);
}


// Setup drag & drop from palette
function setupDragAndDrop() {
    const moduleItems = document.querySelectorAll('.module-item');
    const dropZone = document.getElementById('moduleContainer');

    // Drag start
    moduleItems.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            draggedModuleType = e.target.dataset.moduleType;
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', draggedModuleType); // Add this so drop zones can read it!
            e.target.style.opacity = '0.5';
        });

        item.addEventListener('dragend', (e) => {
            e.target.style.opacity = '1';
        });

        // Also support click to add
        item.addEventListener('click', () => {
            addModule(item.dataset.moduleType);
        });
    });

    // Drop zone
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drop-active');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drop-active');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drop-active');

        if (draggedModuleType) {
            addModule(draggedModuleType);
            draggedModuleType = null;
        }
    });

    // Setup drag-into-row handlers
    setupRowDragHandlers();
}

// Setup drag & drop INTO rows
function setupRowDragHandlers() {
    const rows = document.querySelectorAll('.module-row');

    rows.forEach(rowEl => {
        let highlightedColumn = null;

        rowEl.addEventListener('dragover', (e) => {
            // Only handle palette drags, not reordering
            if (!draggedModuleType) return;

            e.preventDefault();
            e.stopPropagation();

            const rowId = rowEl.dataset.moduleId;
            const builderData = HTMLModuleBlobber.getData();
            const rowModule = builderData.modules.find(m => m.id === rowId);

            if (!rowModule) return;

            // Calculate which column based on mouse X position
            const rect = rowEl.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const columnWidth = rect.width / rowModule.columnCount;
            const columnIndex = Math.floor(x / columnWidth);

            // Highlight the target column
            if (highlightedColumn !== columnIndex) {
                // Clear previous highlights
                rowEl.querySelectorAll('.row-column').forEach(col => {
                    col.style.background = '';
                    col.style.outline = '';
                    col.style.transform = '';
                    col.style.boxShadow = '';
                    col.style.borderColor = '';
                });

                // Highlight specific column with STRONG visual feedback
                const columns = rowEl.querySelectorAll('.row-column');
                if (columns[columnIndex]) {
                    columns[columnIndex].style.outline = '4px solid #28a745';
                    columns[columnIndex].style.background = 'rgba(40, 167, 69, 0.2)';
                    columns[columnIndex].style.transform = 'scale(1.02)';
                    columns[columnIndex].style.boxShadow = '0 4px 16px rgba(40, 167, 69, 0.3)';
                    columns[columnIndex].style.borderColor = '#28a745';
                }

                highlightedColumn = columnIndex;
            }
        });

        rowEl.addEventListener('dragleave', (e) => {
            // Only clear if leaving the row entirely
            if (!rowEl.contains(e.relatedTarget)) {
                rowEl.querySelectorAll('.row-column').forEach(col => {
                    col.style.background = '';
                    col.style.outline = '';
                    col.style.transform = '';
                    col.style.boxShadow = '';
                    col.style.borderColor = '';
                });
                rowEl.style.outline = '';
                rowEl.style.background = '';
                highlightedColumn = null;
            }
        });

        // DON'T handle drops at the row level - only columns should accept drops
        // This prevents drops on the row edges from disappearing into the void
        rowEl.addEventListener('drop', (e) => {
            // Only prevent default if NOT over a column (let columns handle their own drops)
            const targetColumn = e.target.closest('.row-column');
            if (!targetColumn) {
                // Dropped on row edge/padding - reject it
                e.preventDefault();
                e.stopPropagation();

                console.log('❌ Drop rejected - must drop directly on a column');

                // Show brief error feedback
                rowEl.style.background = 'rgba(255, 0, 0, 0.1)';
                rowEl.style.outline = '2px solid red';
                setTimeout(() => {
                    rowEl.style.background = '';
                    rowEl.style.outline = '';
                }, 300);
            }

            // Clear highlights
            rowEl.querySelectorAll('.row-column').forEach(col => {
                col.style.background = '';
                col.style.outline = '';
                col.style.transform = '';
                col.style.boxShadow = '';
                col.style.borderColor = '';
            });
            highlightedColumn = null;
        });
    });

    // Also setup individual column drop handlers for BOTH empty AND filled columns
    const columns = document.querySelectorAll('.row-column');
    columns.forEach(columnEl => {
        // Stop clicks on columns from bubbling up (prevents accidental row editing)
        // Columns are ONLY drop zones - no click behavior
        columnEl.addEventListener('click', (e) => {
            e.stopPropagation();
            // No other behavior - columns are zen, they just wait for drops
        });

        columnEl.addEventListener('dragover', (e) => {
            if (!draggedModuleType) return;
            e.preventDefault();
            e.stopPropagation();

            // Visual feedback: columns glow when you drag over them (even filled ones)
            columnEl.style.outline = '4px solid #28a745';
            columnEl.style.background = 'rgba(40, 167, 69, 0.2)';
            columnEl.style.transform = 'scale(1.02)';
            columnEl.style.boxShadow = '0 4px 16px rgba(40, 167, 69, 0.3)';

            // If filled, show it will be replaced
            if (!columnEl.classList.contains('row-column-empty')) {
                columnEl.style.borderColor = '#ffc107'; // Yellow warning
                // Add "replace" indicator
                if (!columnEl.querySelector('.replace-indicator')) {
                    const indicator = document.createElement('div');
                    indicator.className = 'replace-indicator';
                    indicator.style.cssText = `
                        position: absolute;
                        top: 5px;
                        left: 50%;
                        transform: translateX(-50%);
                        background: #ffc107;
                        color: #000;
                        padding: 4px 8px;
                        border-radius: 4px;
                        font-size: 11px;
                        font-weight: 600;
                        pointer-events: none;
                        z-index: 1000;
                    `;
                    indicator.textContent = '⚠️ Will Replace';
                    columnEl.style.position = 'relative';
                    columnEl.appendChild(indicator);
                }
            }
        });

        columnEl.addEventListener('dragleave', (e) => {
            if (!draggedModuleType) return;
            // Only clear if actually leaving the column
            if (!columnEl.contains(e.relatedTarget)) {
                columnEl.style.outline = '';
                columnEl.style.background = '';
                columnEl.style.transform = '';
                columnEl.style.boxShadow = '';
                columnEl.style.borderColor = '';

                // Remove replace indicator
                const indicator = columnEl.querySelector('.replace-indicator');
                if (indicator) indicator.remove();
            }
        });

        columnEl.addEventListener('drop', (e) => {
            if (!draggedModuleType) return;

            e.preventDefault();
            e.stopPropagation();

            const rowId = columnEl.dataset.rowId;
            const columnIndex = parseInt(columnEl.dataset.columnIndex);

            const isEmpty = columnEl.classList.contains('row-column-empty');
            console.log(`🎯 Dropped ${draggedModuleType} into column ${columnIndex} of row ${rowId} (${isEmpty ? 'empty' : 'replacing existing'})`);

            // Clear visual feedback
            columnEl.style.outline = '';
            columnEl.style.background = '';
            columnEl.style.transform = '';
            columnEl.style.boxShadow = '';
            columnEl.style.borderColor = '';

            // Remove replace indicator
            const indicator = columnEl.querySelector('.replace-indicator');
            if (indicator) indicator.remove();

            // Add/replace module in that specific column
            addModuleToRowColumn(rowId, draggedModuleType, columnIndex);

            // Clear the dragged type
            draggedModuleType = null;
        });
    });
}

// Add module to specific column in a row
function addModuleToRowColumn(rowId, moduleType, columnIndex) {
    console.log(`➕ Adding ${moduleType} to row ${rowId}, column ${columnIndex}`);

    const moduleDef = window.moduleRegistry.get(moduleType);
    if (!moduleDef) {
        alert(`Unknown module type: ${moduleType}`);
        return;
    }

    // Create the new module
    let newModule;
    if (moduleType === 'text') {
        newModule = moduleDef.create('Edit me!');
    } else if (moduleType === 'button') {
        newModule = moduleDef.create('Click Me', '#');
    } else if (moduleType === 'image') {
        newModule = moduleDef.create('../placeholder/placeholder.jpg', 'Click to edit');
    } else {
        newModule = moduleDef.create();
    }

    // Get the row module
    const data = HTMLModuleBlobber.getData();
    const rowModule = data.modules.find(m => m.id === rowId);

    if (!rowModule) {
        alert('Row not found!');
        return;
    }

    console.log(`🐟 New module created:`, newModule);

    // Initialize children array if needed (ensure it has enough slots for all columns)
    if (!rowModule.children) {
        rowModule.children = [];
    }

    // Ensure array is large enough to hold columnCount items
    while (rowModule.children.length < rowModule.columnCount) {
        rowModule.children.push(null);
    }

    // SIMPLIFIED: Put the ACTUAL module directly in the children array!
    // No registry lookup needed - the fish IS the hook!
    rowModule.children[columnIndex] = newModule;

    console.log(`📝 Row column ${columnIndex} now contains:`, rowModule.children[columnIndex]);

    // Update the row in the modules array
    const rowIndex = data.modules.findIndex(m => m.id === rowId);
    if (rowIndex !== -1) {
        data.modules[rowIndex] = rowModule;
    }

    // Save everything
    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    console.log(`💾 Saved! Column has actual module data (not just ID)`);

    // Re-render
    renderModulesForEditing(data);

    console.log(`✅ Added ${moduleType} to row column ${columnIndex}!`);
}

// Setup drag-and-drop reordering for modules on the page
function setupModuleReordering() {
    const container = document.getElementById('moduleContainer');
    const modules = Array.from(container.querySelectorAll('.module-editable'));

    modules.forEach((moduleEl, index) => {
        // Make module draggable
        moduleEl.draggable = true;

        // Drag start - store the index
        moduleEl.addEventListener('dragstart', (e) => {
            e.stopPropagation(); // Don't interfere with palette drag
            e.dataTransfer.setData('text/plain', index.toString());
            moduleEl.style.opacity = '0.5';
            moduleEl.classList.add('dragging');
        });

        // Drag end - restore opacity
        moduleEl.addEventListener('dragend', (e) => {
            moduleEl.style.opacity = '';
            moduleEl.classList.remove('dragging');
        });

        // Drag over - allow drop
        moduleEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            moduleEl.classList.add('drag-over');
        });

        // Drag leave - remove highlight
        moduleEl.addEventListener('dragleave', (e) => {
            moduleEl.classList.remove('drag-over');
        });

        // Drop - reorder modules
        moduleEl.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            moduleEl.classList.remove('drag-over');

            const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
            const toIndex = modules.indexOf(moduleEl);

            if (fromIndex === toIndex || fromIndex < 0) return;

            // Reorder in DOM
            const movingElement = modules[fromIndex];
            const targetElement = modules[toIndex];

            if (!movingElement || !targetElement) return; // Safety check

            if (fromIndex < toIndex) {
                container.insertBefore(movingElement, targetElement.nextSibling);
            } else {
                container.insertBefore(movingElement, targetElement);
            }

            // Update order in localStorage
            saveModuleOrder();
        });
    });
}

// Save the new module order to localStorage
function saveModuleOrder() {
    const data = HTMLModuleBlobber.getData();
    if (!data) return;

    // Get current DOM order
    const moduleElements = Array.from(document.querySelectorAll('.module-editable'));
    const newOrder = moduleElements.map(el => el.dataset.moduleId);

    // Update order property for each module
    data.modules.forEach(module => {
        const position = newOrder.indexOf(module.id);
        if (position >= 0) {
            module.order = position;
        }
    });

    // Update moduleRegistry
    data.modules.forEach(module => {
        if (data.moduleRegistry[module.id]) {
            data.moduleRegistry[module.id].order = module.order;
        }
    });

    // Save to localStorage
    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    console.log('✅ Module order saved to localStorage');
}

// Add a new module (DYNAMIC - works with ANY registered module!)
function addModule(moduleType) {
    console.log(`➕ Adding ${moduleType} module...`);

    // Get module definition from registry
    const moduleDef = window.moduleRegistry.get(moduleType);

    if (!moduleDef) {
        console.error('Unknown module type:', moduleType);
        alert(`Module type "${moduleType}" not found. Make sure it's registered.`);
        return;
    }

    // Create module with type-specific defaults
    let newModule;

    try {
        // Built-in modules with custom defaults
        if (moduleType === 'text') {
            newModule = moduleDef.create('Click to edit this text');
        } else if (moduleType === 'image') {
            newModule = moduleDef.create('../placeholder/placeholder.jpg', { caption: 'Click to change image' });
        } else if (moduleType === 'button') {
            newModule = moduleDef.create('Click Me', '#');
        } else if (moduleType === 'section') {
            newModule = moduleDef.create('two-column', []);
        } else {
            // Admin modules, canvas, navigation, and custom user modules
            // Just call create() with default options
            newModule = moduleDef.create();
        }

        // Add to localStorage
        HTMLModuleBlobber.addModule(newModule);

        // Re-render
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        // Auto-open editor for new module (if it's not an admin module or container)
        const containerTypes = ['row', 'section', 'navigation'];
        if (!moduleType.startsWith('admin-') && !containerTypes.includes(moduleType)) {
            openEditor(newModule);
        } else {
            console.log('✅ Container module added to page');
        }

    } catch (error) {
        console.error(`Error creating module ${moduleType}:`, error);
        alert(`Failed to create module: ${error.message}`);
    }
}

// INLINE CLICK-TO-EDIT SYSTEM (htmx-style!)
function makeModuleEditableInline(moduleEl, module, event) {
    // Don't trigger if clicking drag handle
    if (event.target.classList.contains('drag-handle')) {
        return;
    }

    // If clicking delete badge, delete the module
    if (event.target.classList.contains('delete-badge')) {
        console.log('🗑️ Delete badge clicked for:', module.id);
        event.stopPropagation();
        event.preventDefault();
        deleteModuleDirectly(module.id);
        return;
    }

    // Prevent multiple edits at once
    if (moduleEl.classList.contains('inline-editing')) {
        return;
    }

    // SKIP sections/navigation/hero/gallery - let clicks pass through to children inside
    // Hero and Gallery have their own built-in editing controls
    if (module.type === 'section' || module.type === 'navigation' || module.type === 'hero' || module.type === 'gallery') {
        event.stopPropagation();
        return;
    }

    console.log('✏️ Making module editable inline:', module.type, module.id);

    switch (module.type) {
        case 'text':
            makeTextEditableInline(moduleEl, module, event);
            break;
        case 'button':
            makeButtonEditableInline(moduleEl, module, event);
            break;
        case 'image':
            makeImageEditableInline(moduleEl, module, event);
            break;
        case 'row':
            makeRowEditableInline(moduleEl, module, event);
            break;
        default:
            // For other types, fall back to the old editor panel
            openEditor(module);
    }
}

// Delete module directly without opening editor
function deleteModuleDirectly(moduleId) {
    if (!confirm('Delete this module?')) return;

    const data = HTMLModuleBlobber.getData();
    data.modules = data.modules.filter(m => m.id !== moduleId);
    delete data.moduleRegistry[moduleId];

    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    const builderData = HTMLModuleBlobber.getData();
    renderModulesForEditing(builderData);

    console.log('🗑️ Module deleted:', moduleId);
}

// Inline editing for TEXT modules
function makeTextEditableInline(moduleEl, module) {
    const contentDiv = moduleEl.querySelector('.module-content');
    if (!contentDiv) return;

    // Mark as editing
    moduleEl.classList.add('inline-editing');

    // Store original content
    const originalContent = contentDiv.innerHTML;

    // Create inline edit form with layout selector
    const editForm = document.createElement('div');
    editForm.className = 'inline-edit-form';
    editForm.style.cssText = `
        padding: 20px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 600px;
        margin: 10px auto;
    `;
    editForm.innerHTML = `
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Content (HTML allowed):</label>
            <textarea id="inline-text-content"
                      style="width: 100%; min-height: 100px; padding: 12px; font-family: inherit; border: 1px solid #ddd; border-radius: 4px; resize: vertical; box-sizing: border-box;">${originalContent}</textarea>
        </div>
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Layout Position</label>
            <select id="field-layoutClass" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                <option value="" ${!module.layoutClass ? 'selected' : ''}>Full Width (Default)</option>
                <optgroup label="2 Columns">
                    <option value="r2c c1" ${module.layoutClass === 'r2c c1' ? 'selected' : ''}>2 Columns - Left</option>
                    <option value="r2c c2" ${module.layoutClass === 'r2c c2' ? 'selected' : ''}>2 Columns - Right</option>
                </optgroup>
                <optgroup label="3 Columns">
                    <option value="r3c c1" ${module.layoutClass === 'r3c c1' ? 'selected' : ''}>3 Columns - Left</option>
                    <option value="r3c c2" ${module.layoutClass === 'r3c c2' ? 'selected' : ''}>3 Columns - Center</option>
                    <option value="r3c c3" ${module.layoutClass === 'r3c c3' ? 'selected' : ''}>3 Columns - Right</option>
                </optgroup>
                <optgroup label="4 Columns">
                    <option value="r4c c1" ${module.layoutClass === 'r4c c1' ? 'selected' : ''}>4 Columns - 1st</option>
                    <option value="r4c c2" ${module.layoutClass === 'r4c c2' ? 'selected' : ''}>4 Columns - 2nd</option>
                    <option value="r4c c3" ${module.layoutClass === 'r4c c3' ? 'selected' : ''}>4 Columns - 3rd</option>
                    <option value="r4c c4" ${module.layoutClass === 'r4c c4' ? 'selected' : ''}>4 Columns - 4th</option>
                </optgroup>
            </select>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px;">
                Stacks to full width on mobile automatically
            </span>
        </div>
        <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button id="inline-text-save" style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-text-cancel" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    // Replace content with form
    contentDiv.innerHTML = '';
    contentDiv.appendChild(editForm);

    // Prevent clicks inside the form from bubbling to the module
    editForm.addEventListener('click', (e) => e.stopPropagation());

    // Focus textarea
    document.getElementById('inline-text-content').focus();
    document.getElementById('inline-text-content').select();

    // Save handler
    document.getElementById('inline-text-save').onclick = (e) => {
        e.stopPropagation();
        module.content = document.getElementById('inline-text-content').value;
        module.layoutClass = document.getElementById('field-layoutClass').value;

        // Update in storage
        HTMLModuleBlobber.updateModule(module.id, module);

        // IMPORTANT: If this module is inside a row, update the row's children array
        updateParentRowIfNeeded(module);

        // Restore display mode
        contentDiv.innerHTML = module.content;
        moduleEl.classList.remove('inline-editing');

        // Re-render the entire module to apply layoutClass
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Text saved inline:', module.id);
    };

    // Cancel handler
    document.getElementById('inline-text-cancel').onclick = (e) => {
        e.stopPropagation();
        contentDiv.innerHTML = originalContent;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for BUTTON modules
function makeButtonEditableInline(moduleEl, module) {
    // Close the main editor panel if it's open
    closeEditor();

    const buttonContainer = moduleEl.querySelector('.module-button');
    if (!buttonContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = buttonContainer.innerHTML;

    // Create inline edit form
    const editForm = document.createElement('div');
    editForm.className = 'inline-edit-form';
    editForm.style.cssText = `
        padding: 20px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 400px;
        margin: 10px auto;
    `;
    editForm.innerHTML = `
        <div style="margin-bottom: 10px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Button Text:</label>
            <input type="text" id="inline-btn-text" value="${module.text}"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
        </div>
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">URL:</label>
            <input type="text" id="inline-btn-url" value="${module.url}"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
        </div>
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Layout Position</label>
            <select id="field-layoutClass" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                <option value="" ${!module.layoutClass ? 'selected' : ''}>Full Width (Default)</option>
                <optgroup label="2 Columns">
                    <option value="r2c c1" ${module.layoutClass === 'r2c c1' ? 'selected' : ''}>2 Columns - Left</option>
                    <option value="r2c c2" ${module.layoutClass === 'r2c c2' ? 'selected' : ''}>2 Columns - Right</option>
                </optgroup>
                <optgroup label="3 Columns">
                    <option value="r3c c1" ${module.layoutClass === 'r3c c1' ? 'selected' : ''}>3 Columns - Left</option>
                    <option value="r3c c2" ${module.layoutClass === 'r3c c2' ? 'selected' : ''}>3 Columns - Center</option>
                    <option value="r3c c3" ${module.layoutClass === 'r3c c3' ? 'selected' : ''}>3 Columns - Right</option>
                </optgroup>
                <optgroup label="4 Columns">
                    <option value="r4c c1" ${module.layoutClass === 'r4c c1' ? 'selected' : ''}>4 Columns - 1st</option>
                    <option value="r4c c2" ${module.layoutClass === 'r4c c2' ? 'selected' : ''}>4 Columns - 2nd</option>
                    <option value="r4c c3" ${module.layoutClass === 'r4c c3' ? 'selected' : ''}>4 Columns - 3rd</option>
                    <option value="r4c c4" ${module.layoutClass === 'r4c c4' ? 'selected' : ''}>4 Columns - 4th</option>
                </optgroup>
            </select>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px;">
                Stacks to full width on mobile automatically
            </span>
        </div>
        <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button id="inline-btn-save" style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-btn-cancel" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    buttonContainer.innerHTML = '';
    buttonContainer.appendChild(editForm);

    // Prevent clicks inside the form from bubbling to the module
    editForm.addEventListener('click', (e) => e.stopPropagation());

    // Focus first input
    document.getElementById('inline-btn-text').focus();
    document.getElementById('inline-btn-text').select();

    // Save handler
    const saveBtn = document.getElementById('inline-btn-save');
    const cancelBtn = document.getElementById('inline-btn-cancel');

    saveBtn.onclick = (e) => {
        e.stopPropagation(); // Prevent click from bubbling to module
        module.text = document.getElementById('inline-btn-text').value;
        module.url = document.getElementById('inline-btn-url').value;
        module.layoutClass = document.getElementById('field-layoutClass').value;

        HTMLModuleBlobber.updateModule(module.id, module);

        // IMPORTANT: If this module is inside a row, update the row's children array
        updateParentRowIfNeeded(module);

        // Re-render the entire page to apply layoutClass
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Button saved inline:', module.id);
    };

    cancelBtn.onclick = (e) => {
        e.stopPropagation(); // Prevent click from bubbling to module
        buttonContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for ROW modules
function makeRowEditableInline(moduleEl, module, event) {
    // Don't open editor if clicking the + button or menu
    if (event && (event.target.closest('.row-add-btn') || event.target.closest('.row-add-menu'))) {
        return;
    }

    console.log('🎯 Opening inline row editor');

    // Close the main editor panel if it's open
    closeEditor();

    const rowContainer = moduleEl.querySelector('.module-row');
    if (!rowContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = rowContainer.innerHTML;

    // Create inline edit form
    const editForm = document.createElement('div');
    editForm.className = 'inline-edit-form';
    editForm.style.cssText = `
        padding: 20px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 400px;
        margin: 10px auto;
    `;
    editForm.innerHTML = `
        <div style="margin-bottom: 10px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Number of Columns:</label>
            <select id="inline-row-columns" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
                <option value="1" ${module.columnCount === 1 ? 'selected' : ''}>1 Column</option>
                <option value="2" ${module.columnCount === 2 ? 'selected' : ''}>2 Columns</option>
                <option value="3" ${module.columnCount === 3 ? 'selected' : ''}>3 Columns</option>
                <option value="4" ${module.columnCount === 4 ? 'selected' : ''}>4 Columns</option>
            </select>
        </div>
        <div style="font-size: 12px; color: #666; margin-bottom: 15px;">
            Drag modules into this row to create columns
        </div>
        <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button id="inline-row-save" style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-row-cancel" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    rowContainer.innerHTML = '';
    rowContainer.appendChild(editForm);

    // Prevent clicks inside the form from bubbling to the module
    editForm.addEventListener('click', (e) => e.stopPropagation());

    // Focus the select
    document.getElementById('inline-row-columns').focus();

    // Save handler
    const saveBtn = document.getElementById('inline-row-save');
    const cancelBtn = document.getElementById('inline-row-cancel');

    saveBtn.onclick = (e) => {
        e.stopPropagation();
        module.columnCount = parseInt(document.getElementById('inline-row-columns').value);

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render the row
        rowContainer.innerHTML = window.renderModule(module, true);
        moduleEl.classList.remove('inline-editing');

        console.log('✅ Row saved inline:', module.id);
    };

    cancelBtn.onclick = (e) => {
        e.stopPropagation();
        rowContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for IMAGE modules
function makeImageEditableInline(moduleEl, module) {
    const imageContainer = moduleEl.querySelector('.module-image');
    if (!imageContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = imageContainer.innerHTML;

    // Create inline edit form
    const editForm = document.createElement('div');
    editForm.className = 'inline-edit-form';
    editForm.style.cssText = `
        padding: 20px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    `;
    editForm.innerHTML = `
        <div style="margin-bottom: 10px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Image:</label>
            <button id="inline-img-choose" style="width: 100%; padding: 12px; background: #3b82f6; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; margin-bottom: 10px; font-size: 14px;">
                🖼️ Choose Image
            </button>
            <input type="text" id="inline-img-src" value="${module.src}" readonly
                   placeholder="No image selected"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 10px; background: #f9fafb; cursor: pointer;"
                   title="Click 'Choose Image' button above">
            ${module.src ? `<img src="${module.src}" style="max-width: 100%; border-radius: 4px; margin-bottom: 10px;">` : ''}
        </div>
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Caption (optional):</label>
            <input type="text" id="inline-img-caption" value="${module.caption || ''}"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
        </div>
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Layout Position</label>
            <select id="field-layoutClass" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                <option value="" ${!module.layoutClass ? 'selected' : ''}>Full Width (Default)</option>
                <optgroup label="2 Columns">
                    <option value="r2c c1" ${module.layoutClass === 'r2c c1' ? 'selected' : ''}>2 Columns - Left</option>
                    <option value="r2c c2" ${module.layoutClass === 'r2c c2' ? 'selected' : ''}>2 Columns - Right</option>
                </optgroup>
                <optgroup label="3 Columns">
                    <option value="r3c c1" ${module.layoutClass === 'r3c c1' ? 'selected' : ''}>3 Columns - Left</option>
                    <option value="r3c c2" ${module.layoutClass === 'r3c c2' ? 'selected' : ''}>3 Columns - Center</option>
                    <option value="r3c c3" ${module.layoutClass === 'r3c c3' ? 'selected' : ''}>3 Columns - Right</option>
                </optgroup>
                <optgroup label="4 Columns">
                    <option value="r4c c1" ${module.layoutClass === 'r4c c1' ? 'selected' : ''}>4 Columns - 1st</option>
                    <option value="r4c c2" ${module.layoutClass === 'r4c c2' ? 'selected' : ''}>4 Columns - 2nd</option>
                    <option value="r4c c3" ${module.layoutClass === 'r4c c3' ? 'selected' : ''}>4 Columns - 3rd</option>
                    <option value="r4c c4" ${module.layoutClass === 'r4c c4' ? 'selected' : ''}>4 Columns - 4th</option>
                </optgroup>
            </select>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px;">
                Stacks to full width on mobile automatically
            </span>
        </div>
        <div style="display: flex; gap: 10px;">
            <button id="inline-img-save" style="flex: 1; padding: 8px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-img-cancel" style="flex: 1; padding: 8px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    imageContainer.innerHTML = '';
    imageContainer.appendChild(editForm);

    // Choose Image button - opens universal picker
    document.getElementById('inline-img-choose').onclick = () => {
        // Open universal image picker popup
        // Get project name from subdomain (e.g., "myproject.localhost:9847" -> "myproject")
        const hostname = window.location.hostname;
        const projectName = hostname.includes('localhost') && hostname !== 'localhost'
            ? hostname.split('.')[0]
            : (window.ACCID_PROJECT_NAME || 'html_builder_template');
        const pickerUrl = `http://localhost:9847/image-picker?project=${encodeURIComponent(projectName)}`;

        const popup = window.open(pickerUrl, 'ACCID_Image_Picker', 'width=800,height=700,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes,left=100,top=100');

        if (!popup) {
            alert('Popup blocked! Please allow popups for this site.');
            return;
        }

        // Listen for image selection from popup
        const handleMessage = (event) => {
            if (event.data && event.data.type === 'ACCID_IMAGE_SELECTED') {
                const { url, filename } = event.data;
                document.getElementById('inline-img-src').value = url;

                // Auto-fill caption if empty
                if (!document.getElementById('inline-img-caption').value && filename) {
                    document.getElementById('inline-img-caption').value = filename.replace(/\.[^/.]+$/, '');
                }

                window.removeEventListener('message', handleMessage);
            }
        };

        window.addEventListener('message', handleMessage);
    };

    document.getElementById('inline-img-src').focus();

    // Save handler
    document.getElementById('inline-img-save').onclick = () => {
        module.src = document.getElementById('inline-img-src').value;
        module.caption = document.getElementById('inline-img-caption').value;
        module.layoutClass = document.getElementById('field-layoutClass').value;

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render the entire page to apply layoutClass
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Image saved inline:', module.id);
    };

    // Cancel handler
    document.getElementById('inline-img-cancel').onclick = () => {
        imageContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Open inline editor with X-out buttons
function openEditor(module) {
    currentEditingModule = module;
    const editor = document.getElementById('inlineEditor');
    const fieldsContainer = document.getElementById('editorFields');

    // Initialize disabledFields if not present
    if (!module.disabledFields) {
        module.disabledFields = [];
    }

    // Highlight selected module
    document.querySelectorAll('.module-editable').forEach(el => {
        el.classList.remove('selected');
    });
    document.querySelector(`[data-module-id="${module.id}"]`)?.classList.add('selected');

    // Build fields based on module type
    fieldsContainer.innerHTML = '';

    switch (module.type) {
        case 'text':
            fieldsContainer.innerHTML = `
        <div class="editor-field">
          <div class="field-header">
            <label>Content (HTML allowed)</label>
          </div>
          <textarea id="field-content">${module.content}</textarea>
        </div>

        <div class="editor-field">
          <div class="field-header">
            <label>Font Size</label>
            <button class="field-toggle ${module.disabledFields.includes('fontSize') ? 'disabled' : ''}"
                    onclick="toggleField('fontSize')">
              ${module.disabledFields.includes('fontSize') ? '↻' : '✕'}
            </button>
          </div>
          <input type="text" id="field-fontSize"
                 value="${module.fontSize}"
                 placeholder="16px"
                 ${module.disabledFields.includes('fontSize') ? 'disabled' : ''}>
          <span class="field-helper">e.g., 16px, 1.5rem, 2em</span>
        </div>

        <div class="editor-field">
          <div class="field-header">
            <label>Text Align</label>
            <button class="field-toggle ${module.disabledFields.includes('textAlign') ? 'disabled' : ''}"
                    onclick="toggleField('textAlign')">
              ${module.disabledFields.includes('textAlign') ? '↻' : '✕'}
            </button>
          </div>
          <select id="field-textAlign"
                  ${module.disabledFields.includes('textAlign') ? 'disabled' : ''}>
            <option value="left" ${module.textAlign === 'left' ? 'selected' : ''}>Left</option>
            <option value="center" ${module.textAlign === 'center' ? 'selected' : ''}>Center</option>
            <option value="right" ${module.textAlign === 'right' ? 'selected' : ''}>Right</option>
          </select>
        </div>
      `;
            break;



        case 'image':
            fieldsContainer.innerHTML = `
    <div class="editor-field">
      <div class="field-header">
        <label>Image</label>
      </div>
      <button id="btn-choose-image" class="btn-primary" style="width: 100%; padding: 12px; font-size: 14px; font-weight: 500; margin-bottom: 10px;">
        🖼️ Choose Image
      </button>
      <input type="text" id="field-src"
             value="${module.src}"
             placeholder="No image selected"
             readonly
             style="cursor: pointer; background: #f9fafb;"
             title="Click 'Choose Image' button above">
    </div>

    <div class="editor-field">
      <div class="field-header">
        <label>Caption</label>
        <button class="field-toggle ${module.disabledFields.includes('caption') ? 'disabled' : ''}"
                onclick="toggleField('caption')">
          ${module.disabledFields.includes('caption') ? '↻' : '✕'}
        </button>
      </div>
      <input type="text" id="field-caption"
             value="${module.caption || ''}"
             placeholder="Optional caption"
             ${module.disabledFields.includes('caption') ? 'disabled' : ''}>
      <span class="field-helper">Leave empty or X out to hide caption</span>
    </div>

    <div class="editor-field">
      <div class="field-header">
        <label>Sizing Mode</label>
      </div>
      <select id="field-sizingMode" onchange="updateSizingOptions()">
        <option value="auto" ${module.sizingMode === 'auto' ? 'selected' : ''}>
          Auto (Natural aspect ratio)
        </option>
        <option value="aspect" ${module.sizingMode === 'aspect' ? 'selected' : ''}>
          Fixed Aspect Ratio
        </option>
        <option value="maxWidth" ${module.sizingMode === 'maxWidth' ? 'selected' : ''}>
          Max Width (Custom)
        </option>
      </select>
      <span class="field-helper">
        Auto = image keeps natural proportions<br>
        Aspect = locked ratio with cropping<br>
        Max Width = constrain width, auto height
      </span>
    </div>

    <!-- Aspect Ratio (shown only if sizingMode = 'aspect') -->
    <div class="editor-field" id="aspectRatioField"
         style="display: ${module.sizingMode === 'aspect' ? 'block' : 'none'};">
      <div class="field-header">
        <label>Aspect Ratio</label>
        <button class="field-toggle ${module.disabledFields.includes('aspectRatio') ? 'disabled' : ''}"
                onclick="toggleField('aspectRatio')">
          ${module.disabledFields.includes('aspectRatio') ? '↻' : '✕'}
        </button>
      </div>
      <select id="field-aspectRatio"
              ${module.disabledFields.includes('aspectRatio') ? 'disabled' : ''}>
        <option value="16:9" ${module.aspectRatio === '16:9' ? 'selected' : ''}>16:9 (Landscape)</option>
        <option value="4:3" ${module.aspectRatio === '4:3' ? 'selected' : ''}>4:3 (Standard)</option>
        <option value="1:1" ${module.aspectRatio === '1:1' ? 'selected' : ''}>1:1 (Square)</option>
        <option value="3:4" ${module.aspectRatio === '3:4' ? 'selected' : ''}>3:4 (Portrait)</option>
        <option value="21:9" ${module.aspectRatio === '21:9' ? 'selected' : ''}>21:9 (Ultrawide)</option>
        <option value="2:1" ${module.aspectRatio === '2:1' ? 'selected' : ''}>2:1 (Banner)</option>
        <option value="3:1" ${module.aspectRatio === '3:1' ? 'selected' : ''}>3:1 (Wide Banner)</option>
      </select>
      <span class="field-helper">Image will be cropped to fit this ratio</span>
    </div>

    <!-- Max Width (shown only if sizingMode = 'maxWidth') -->
    <div class="editor-field" id="maxWidthField"
         style="display: ${module.sizingMode === 'maxWidth' ? 'block' : 'none'};">
      <div class="field-header">
        <label>Max Width</label>
        <button class="field-toggle ${module.disabledFields.includes('maxWidth') ? 'disabled' : ''}"
                onclick="toggleField('maxWidth')">
          ${module.disabledFields.includes('maxWidth') ? '↻' : '✕'}
        </button>
      </div>
      <input type="text" id="field-maxWidth"
             value="${module.maxWidth || '100%'}"
             placeholder="e.g., 100%, 800px, 50vw"
             ${module.disabledFields.includes('maxWidth') ? 'disabled' : ''}>
      <span class="field-helper">
        Examples: 100%, 800px, 50vw, 60rem<br>
        Height will be automatic
      </span>
    </div>
  `;
            // Add event listeners for image upload buttons
            setTimeout(() => {
                const chooseImageBtn = document.getElementById('btn-choose-image');

                if (chooseImageBtn) {
                    chooseImageBtn.addEventListener('click', (e) => {
                        e.preventDefault();

                        // Open universal image picker popup
                        // Get project name from subdomain (e.g., "myproject.localhost:9847" -> "myproject")
                        const hostname = window.location.hostname;
                        const projectName = hostname.includes('localhost') && hostname !== 'localhost'
                            ? hostname.split('.')[0]
                            : (window.ACCID_PROJECT_NAME || 'html_builder_template');
                        const pickerUrl = `http://localhost:9847/image-picker?project=${encodeURIComponent(projectName)}`;

                        const popup = window.open(pickerUrl, 'ACCID_Image_Picker', 'width=800,height=700,menubar=no,toolbar=no,location=no,status=no,resizable=yes,scrollbars=yes,left=100,top=100');

                        if (!popup) {
                            alert('Popup blocked! Please allow popups for this site.');
                            return;
                        }

                        // Listen for image selection from popup
                        const handleMessage = (event) => {
                            if (event.data && event.data.type === 'ACCID_IMAGE_SELECTED') {
                                const { url, filename } = event.data;

                                // Update the input field
                                const srcInput = document.getElementById('field-src');
                                if (srcInput) {
                                    srcInput.value = url;
                                    srcInput.dispatchEvent(new Event('change'));
                                }

                                // Show success notification
                                const notification = document.createElement('div');
                                notification.textContent = `✅ Image selected: ${filename}`;
                                notification.style.cssText = `
                                    position: fixed;
                                    top: 20px;
                                    right: 20px;
                                    background: #10b981;
                                    color: white;
                                    padding: 12px 20px;
                                    border-radius: 8px;
                                    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
                                    z-index: 10000;
                                    font-size: 14px;
                                    font-weight: 500;
                                `;
                                document.body.appendChild(notification);
                                setTimeout(() => notification.remove(), 3000);

                                window.removeEventListener('message', handleMessage);
                            }
                        };

                        window.addEventListener('message', handleMessage);
                    });
                }
            }, 0);
            break;

        case 'navigation':
            fieldsContainer.innerHTML = `
    <div class="editor-field">
      <div class="field-header">
        <label>Menu Items</label>
      </div>
      <div id="navItemsList">
        ${module.items.map((item, index) => `
          <div class="nav-item-editor" data-index="${index}">
            <input type="text"
                   placeholder="Label"
                   value="${item.label}"
                   onchange="updateNavItem(${index}, 'label', this.value)">
            <input type="text"
                   placeholder="URL"
                   value="${item.url}"
                   onchange="updateNavItem(${index}, 'url', this.value)">
            <button onclick="removeNavItem(${index})" class="btn-danger btn-small">✕</button>
          </div>
        `).join('')}
      </div>
      <button onclick="addNavItem()" class="btn-secondary">+ Add Item</button>
    </div>

    <div class="editor-field">
      <div class="field-header">
        <label>Position</label>
        <button class="field-toggle ${module.disabledFields.includes('position') ? 'disabled' : ''}"
                onclick="toggleField('position')">
          ${module.disabledFields.includes('position') ? '↻' : '✕'}
        </button>
      </div>
      <select id="field-position"
              ${module.disabledFields.includes('position') ? 'disabled' : ''}>
        <option value="top" ${module.position === 'top' ? 'selected' : ''}>Top</option>
        <option value="bottom" ${module.position === 'bottom' ? 'selected' : ''}>Bottom</option>
      </select>
    </div>

    <div class="editor-field">
      <div class="field-header">
        <label>Style</label>
        <button class="field-toggle ${module.disabledFields.includes('style') ? 'disabled' : ''}"
                onclick="toggleField('style')">
          ${module.disabledFields.includes('style') ? '↻' : '✕'}
        </button>
      </div>
      <select id="field-style"
              ${module.disabledFields.includes('style') ? 'disabled' : ''}>
        <option value="horizontal" ${module.style === 'horizontal' ? 'selected' : ''}>Horizontal</option>
        <option value="vertical" ${module.style === 'vertical' ? 'selected' : ''}>Vertical</option>
      </select>
    </div>

    <div class="editor-field">
      <div class="field-header">
        <label>Background Color</label>
        <button class="field-toggle ${module.disabledFields.includes('backgroundColor') ? 'disabled' : ''}"
                onclick="toggleField('backgroundColor')">
          ${module.disabledFields.includes('backgroundColor') ? '↻' : '✕'}
        </button>
      </div>
      <input type="color" id="field-backgroundColor"
             value="${module.backgroundColor}"
             ${module.disabledFields.includes('backgroundColor') ? 'disabled' : ''}>
    </div>

    <div class="editor-field">
      <div class="field-header">
        <label>Text Color</label>
        <button class="field-toggle ${module.disabledFields.includes('textColor') ? 'disabled' : ''}"
                onclick="toggleField('textColor')">
          ${module.disabledFields.includes('textColor') ? '↻' : '✕'}
        </button>
      </div>
      <input type="color" id="field-textColor"
             value="${module.textColor}"
             ${module.disabledFields.includes('textColor') ? 'disabled' : ''}>
    </div>
  `;
            break;


        case 'button':
            fieldsContainer.innerHTML = `
        <div class="editor-field">
          <div class="field-header">
            <label>Button Text</label>
          </div>
          <input type="text" id="field-text"
                 value="${module.text}">
        </div>

        <div class="editor-field">
          <div class="field-header">
            <label>URL</label>
          </div>
          <input type="text" id="field-url"
                 value="${module.url}"
                 placeholder="#">
          <span class="field-helper">e.g., /about, #contact, https://example.com</span>
        </div>

        <div class="editor-field">
          <div class="field-header">
            <label>Style</label>
            <button class="field-toggle ${module.disabledFields.includes('style') ? 'disabled' : ''}"
                    onclick="toggleField('style')">
              ${module.disabledFields.includes('style') ? '↻' : '✕'}
            </button>
          </div>
          <select id="field-style"
                  ${module.disabledFields.includes('style') ? 'disabled' : ''}>
            <option value="primary" ${module.style === 'primary' ? 'selected' : ''}>Primary (Blue)</option>
            <option value="secondary" ${module.style === 'secondary' ? 'selected' : ''}>Secondary (Gray)</option>
            <option value="ghost" ${module.style === 'ghost' ? 'selected' : ''}>Ghost (Outline)</option>
          </select>
        </div>

        <div class="editor-field">
          <div class="field-header">
            <label>Size</label>
            <button class="field-toggle ${module.disabledFields.includes('size') ? 'disabled' : ''}"
                    onclick="toggleField('size')">
              ${module.disabledFields.includes('size') ? '↻' : '✕'}
            </button>
          </div>
          <select id="field-size"
                  ${module.disabledFields.includes('size') ? 'disabled' : ''}>
            <option value="small" ${module.size === 'small' ? 'selected' : ''}>Small</option>
            <option value="medium" ${module.size === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="large" ${module.size === 'large' ? 'selected' : ''}>Large</option>
          </select>
        </div>
      `;
            break;
    }

    // Show editor
    editor.style.display = 'flex';
}

// Toggle field enabled/disabled
function toggleField(fieldName) {
    if (!currentEditingModule) return;

    const disabledFields = currentEditingModule.disabledFields || [];
    const index = disabledFields.indexOf(fieldName);

    if (index > -1) {
        // Re-enable field
        disabledFields.splice(index, 1);
    } else {
        // Disable field
        disabledFields.push(fieldName);
    }

    currentEditingModule.disabledFields = disabledFields;

    // Re-render editor to show updated state
    openEditor(currentEditingModule);
}

// Show/hide sizing options based on mode
function updateSizingOptions() {
    const mode = document.getElementById('field-sizingMode')?.value;

    // Show/hide aspect ratio field
    const aspectField = document.getElementById('aspectRatioField');
    if (aspectField) {
        aspectField.style.display = mode === 'aspect' ? 'block' : 'none';
    }

    // Show/hide max width field
    const maxWidthField = document.getElementById('maxWidthField');
    if (maxWidthField) {
        maxWidthField.style.display = mode === 'maxWidth' ? 'block' : 'none';
    }
}

// Save module changes
function saveModuleChanges() {
    if (!currentEditingModule) return;

    const module = currentEditingModule;

    // Update fields based on type
    switch (module.type) {
        case 'text':
            const newContent = document.getElementById('field-content').value;
            console.log('🔍 Saving text module:');
            console.log('  Old content:', module.content);
            console.log('  New content:', newContent);
            module.content = newContent;
            module.fontSize = document.getElementById('field-fontSize').value;
            module.textAlign = document.getElementById('field-textAlign').value;
            break;

        case 'image':
            module.src = document.getElementById('field-src').value;
            module.caption = document.getElementById('field-caption').value;
            module.sizingMode = document.getElementById('field-sizingMode').value;
            if (module.sizingMode === 'aspect') {
                module.aspectRatio = document.getElementById('field-aspectRatio').value;
            }
            if (module.sizingMode === 'maxWidth') {
                module.maxWidth = document.getElementById('field-maxWidth').value;
            }
            break;

        case 'button':
            module.text = document.getElementById('field-text').value;
            module.url = document.getElementById('field-url').value;
            module.style = document.getElementById('field-style').value;
            module.size = document.getElementById('field-size').value;
            break;

        case 'navigation':
            module.position = document.getElementById('field-position').value;
            module.style = document.getElementById('field-style').value;
            module.backgroundColor = document.getElementById('field-backgroundColor').value;
            module.textColor = document.getElementById('field-textColor').value;
            // items are updated in real-time via updateNavItem()
            break;

        case 'section':
            // Section editing - if needed later
            break;
    }

    // Update localStorage
    HTMLModuleBlobber.updateModule(module.id, module);

    // Re-render
    const builderData = HTMLModuleBlobber.getData();
    renderModulesForEditing(builderData);

    // Close editor
    closeEditor();

    console.log('✅ Module saved:', module.id);
}

// Delete module
function deleteModule() {
    if (!currentEditingModule) return;

    if (!confirm('Delete this module?')) return;

    const data = HTMLModuleBlobber.getData();
    data.modules = data.modules.filter(m => m.id !== currentEditingModule.id);
    delete data.moduleRegistry[currentEditingModule.id];

    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    const builderData = HTMLModuleBlobber.getData();
    renderModulesForEditing(builderData);

    closeEditor();

    console.log('🗑️ Module deleted');
}

// Close editor
function closeEditor() {
    document.getElementById('inlineEditor').style.display = 'none';
    document.querySelectorAll('.module-editable').forEach(el => {
        el.classList.remove('selected');
    });
    currentEditingModule = null;
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('closePanel').addEventListener('click', () => {
        document.querySelector('.modules-panel').classList.toggle('closed');
    });

    document.getElementById('togglePanel').addEventListener('click', () => {
        document.querySelector('.modules-panel').classList.toggle('closed');
    });

    document.getElementById('previewMode').addEventListener('click', () => {
        window.location.href = '../index.html';
    });

    document.getElementById('closeEditor').addEventListener('click', closeEditor);
    document.getElementById('saveModule').addEventListener('click', saveModuleChanges);
    document.getElementById('deleteModule').addEventListener('click', deleteModule);

    // Shrink editor button
    const editor = document.getElementById('inlineEditor');
    const shrinkBtn = document.getElementById('shrinkEditor');
    shrinkBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!editor.classList.contains('shrunk')) {
            editor.classList.add('shrunk');
            shrinkBtn.textContent = '+'; // Change icon to expand
        } else {
            editor.classList.remove('shrunk');
            shrinkBtn.textContent = '—'; // Change back to shrink icon
        }
    });

    document.getElementById('saveAll').addEventListener('click', async () => {
        try {
            // READ FROM DOM - Single source of truth!
            const modules = [];
            const moduleElements = document.querySelectorAll('.module-editable');

            console.log(`📖 Reading ${moduleElements.length} modules from DOM...`);

            moduleElements.forEach((el, index) => {
                const moduleId = el.dataset.moduleId;
                const moduleType = el.dataset.moduleType;

                // Read module data based on type
                const moduleData = readModuleFromDOM(el, moduleType);
                moduleData.id = moduleId;
                moduleData.type = moduleType;
                moduleData.order = index; // Order is determined by DOM position

                modules.push(moduleData);
                console.log(`✓ Read ${moduleType} module:`, moduleId);
            });

            // Prepare the content-data structure
            const contentData = {
                modules: modules,
                settings: { theme: 'light' },
                last_modified: new Date().toISOString()
            };

            console.log('💾 Saving to server:', contentData);

            const response = await fetch('/api/html-builder/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(contentData)
            });

            const result = await response.json();

            if (result.success) {
                // Also save pages if page manager exists
                if (window.pageManager) {
                    console.log('💾 Saving pages to dropper and blotter...');
                    const pagesSaved = await window.pageManager.savePagesToDropper();
                    if (!pagesSaved) {
                        console.warn('⚠️ Pages save had issues, but modules saved OK');
                    }
                }

                alert('✅ Saved successfully!');
                console.log('✅ Save successful:', result);

                // Update localStorage for undo/redo tracking
                const blobber = new HTMLModuleBlobber();
                await blobber.blob();
            } else {
                alert(`❌ Save failed: ${result.error}`);
                console.error('❌ Save failed:', result);
            }
        } catch (error) {
            alert(`❌ Save error: ${error.message}`);
            console.error('❌ Save error:', error);
        }
    });
}

// Read module data from DOM based on type
function readModuleFromDOM(moduleEl, moduleType) {
    switch (moduleType) {
        case 'text':
            const textContent = moduleEl.querySelector('.module-content');
            return {
                content: textContent.innerHTML,
                fontSize: textContent.style.fontSize || '16px',
                textAlign: textContent.style.textAlign || 'left',
                disabledFields: []
            };

        case 'button':
            const buttonEl = moduleEl.querySelector('.module-button a');
            return {
                text: buttonEl ? buttonEl.textContent : 'Button',
                url: buttonEl ? buttonEl.href : '#',
                style: 'primary',
                size: 'medium',
                disabledFields: []
            };

        case 'image':
            const imgEl = moduleEl.querySelector('.module-image img');
            const captionEl = moduleEl.querySelector('.module-image .image-caption');
            return {
                src: imgEl ? imgEl.src : '',
                caption: captionEl ? captionEl.textContent : '',
                sizingMode: 'auto',
                aspectRatio: '16:9',
                maxWidth: '100%',
                disabledFields: []
            };

        case 'section':
            return {
                layout: 'two-column',
                children: [],
                style: {
                    backgroundColor: '#ffffff',
                    padding: '40px',
                    gap: '20px'
                },
                disabledFields: []
            };

        case 'navigation':
            const navItems = Array.from(moduleEl.querySelectorAll('.module-navigation a')).map(link => ({
                label: link.textContent,
                url: link.href
            }));
            return {
                items: navItems,
                position: 'top',
                style: 'horizontal',
                backgroundColor: '#2c3e50',
                textColor: '#ffffff',
                disabledFields: []
            };

        default:
            console.warn(`Unknown module type: ${moduleType}`);
            return { disabledFields: [] };
    }
}

// Helpers for nav items
function updateNavItem(index, field, value) {
    if (!currentEditingModule) return;
    currentEditingModule.items[index][field] = value;
}

function addNavItem() {
    if (!currentEditingModule) return;
    currentEditingModule.items.push({
        label: 'New Item',
        url: '#'
    });
    openEditor(currentEditingModule); // Re-render editor
}

function removeNavItem(index) {
    if (!currentEditingModule) return;
    currentEditingModule.items.splice(index, 1);
    openEditor(currentEditingModule); // Re-render editor
}

// Init on load - ONLY if edit mode is active
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.ACCID_EDIT_MODE) {
            initCreator();
        } else {
            console.log('👁️ View mode - Creator disabled');
        }
    });
} else {
    if (window.ACCID_EDIT_MODE) {
        initCreator();
    } else {
        console.log('👁️ View mode - Creator disabled');
    }
}
