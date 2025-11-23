// creator.js - Visual editor logic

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

    console.log('✅ Creator mode ready!');
}

// Shows the actual modules ON THE PAGE
// These are the INSTANCES users added

function renderModulesForEditing(builderData) {
    const container = document.getElementById('moduleContainer');

    // ✅ Preserve the top drop zone, only clear module content
    const topDropZone = document.getElementById('topDropZone');
    const dropZoneHTML = topDropZone ? topDropZone.outerHTML : '';

    container.innerHTML = dropZoneHTML; // Keep drop zone, clear everything else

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

            if (module.type === 'navigation') {
                // Navigation modules use the editor form
                e.stopPropagation();
                makeModuleEditableInline(moduleEl, module, e);
            } else if (module.type !== 'section' && module.type !== 'row') {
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
    addDropZoneIndicators();

    // Setup drag-and-drop reordering
    setupModuleReordering();

    // Initialize top drop zone
    initTopDropZone();

    // Make sure top drop zone is visible in edit mode
    if (window.updateTopDropZone) {
        window.updateTopDropZone();
    }
}

// Add visual drop zone indicators between modules
function addDropZoneIndicators() {
    const container = document.getElementById('moduleContainer');
    const modules = container.querySelectorAll('.module-editable');

    // ONLY add drop zone before first module (position 0)
    if (modules.length > 0) {
        const firstDropZone = createDropZoneIndicator(0);
        container.insertBefore(firstDropZone, modules[0]);
    } else {
        // If no modules, add it to empty container
        const firstDropZone = createDropZoneIndicator(0);
        container.appendChild(firstDropZone);
    }

    // Removed: drop zones between and after modules
}

// Create a single drop zone indicator
function createDropZoneIndicator(position) {
    const dropZone = document.createElement('div');

    // Add special class for first drop zone
    dropZone.className = position === 0 ? 'module-drop-zone first-drop-zone' : 'module-drop-zone';
    dropZone.dataset.dropPosition = position;

    // Special styling for first drop zone (position 0)
    if (position === 0) {
        dropZone.id = 'firstDropZone';
        dropZone.style.cssText = `
            height: 30px;
            margin: 15px 0;
            border-radius: 8px;
            background: linear-gradient(135deg, rgba(255, 0, 255, 0.4) 0%, rgba(255, 50, 255, 0.4) 100%);
            border: 5px dashed #ff00ff;
            display: block;
            transition: all 0.2s;
            cursor: pointer;
            box-shadow: 0 0 25px rgba(255, 0, 255, 0.6);
        `;
        dropZone.innerHTML = '<div style="text-align: center; font-size: 16px; font-weight: 800; color: #000;">⬆️ DROP AT TOP ⬆️</div>';
    } else {
        // Regular drop zones
        dropZone.style.cssText = `
            height: 20px;
            margin: 15px 0;
            border-radius: 8px;
            background: linear-gradient(135deg, rgba(0, 255, 0, 0.3) 0%, rgba(50, 255, 50, 0.3) 100%);
            border: 3px dashed #00ff00;
            display: block;
            transition: all 0.2s;
            cursor: pointer;
            box-shadow: 0 0 15px rgba(0, 255, 0, 0.4);
        `;
        dropZone.innerHTML = '<div style="text-align: center; font-size: 14px; font-weight: 700; color: #000;">⬇️ Drop Here</div>';
    }

    // Drag-over effect - turn brighter green and grow
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropZone.style.background = 'linear-gradient(135deg, rgba(0, 255, 0, 0.6) 0%, rgba(50, 255, 50, 0.6) 100%)';
        dropZone.style.height = '40px';
        dropZone.style.boxShadow = '0 0 30px rgba(0, 255, 0, 0.8)';
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.style.background = 'linear-gradient(135deg, rgba(0, 255, 0, 0.3) 0%, rgba(50, 255, 50, 0.3) 100%)';
        dropZone.style.height = '20px';
        dropZone.style.boxShadow = '0 0 15px rgba(0, 255, 0, 0.4)';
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

    // Record action for undo/redo
    if (window.actionHistory) {
        window.actionHistory.record('add', {
            module: newModule,
            moduleType: moduleType
        }, `Added ${moduleType} at position ${position}`);
    }

    console.log(`✅ Added ${moduleType} with order ${position}`);
    console.log(`📋 New module list:`, data.modules.sort((a,b) => a.order - b.order).map(m => `${m.type}(${m.order})`));

    const builderData = HTMLModuleBlobber.getData();
    renderModulesForEditing(builderData);

    // Update drop zone hint visibility
    if (window.updateDropZoneHint) {
        window.updateDropZoneHint();
    }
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
        newModule = moduleDef.create('../placeholder/placeholder.gif', 'Click to edit');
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
        else if (type === 'waypoint-image') icon = '📍';

        //else if (type === 'row') icon = '➖';
        else if (type === 'gallery') icon = '🖼️';
        //else if (type === 'section') icon = '📦';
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

    // ✅ Add Pattern Templates section
    if (window.PatternTemplates) {
        const patternsHeader = document.createElement('div');
        patternsHeader.style.cssText = 'padding: 15px 10px 10px; font-weight: 700; color: #667eea; border-top: 2px solid #e5e7eb; margin-top: 15px;';
        patternsHeader.textContent = '✨ Pattern Templates';
        palette.appendChild(patternsHeader);

        Object.entries(window.PatternTemplates).forEach(([key, pattern]) => {
            const item = document.createElement('div');
            item.className = 'module-item pattern-item';
            item.dataset.patternKey = key;
            item.innerHTML = `${pattern.icon} <span>${pattern.name}</span>`;
            item.title = pattern.description;

            // Click to insert pattern
            item.addEventListener('click', () => {
                insertPattern(key);
            });

            palette.appendChild(item);
        });
    }

    console.log(`✅ Palette rendered with ${paletteModules.length} module types`);
}

// Insert a pattern template (multiple modules at once)
function insertPattern(patternKey) {
    const pattern = window.PatternTemplates[patternKey];
    if (!pattern) {
        console.error('❌ Pattern not found:', patternKey);
        return;
    }

    console.log(`✨ Inserting pattern: ${pattern.name}`, pattern);

    const builderData = HTMLModuleBlobber.getData();
    const highestOrder = Math.max(0, ...builderData.modules.map(m => m.order || 0));

    // Add each module from the pattern
    pattern.modules.forEach((moduleData, index) => {
        console.log(`📦 Processing pattern module ${index}:`, moduleData);

        if (!moduleData.type) {
            console.error('❌ Module has no type!', moduleData);
            return;
        }

        const ModuleDef = window.moduleRegistry.get(moduleData.type);
        if (!ModuleDef) {
            console.warn(`⚠️ Module type not found: ${moduleData.type}`);
            return;
        }

        const newModule = ModuleDef.create({
            ...moduleData,
            order: highestOrder + index + 1
        });

        console.log(`✅ Created module:`, newModule);
        builderData.modules.push(newModule);
        builderData.moduleRegistry[newModule.id] = newModule;
    });

    // Save and re-render
    HTMLModuleBlobber.saveData(builderData);
    renderModulesForEditing(builderData);

    console.log(`✅ Pattern "${pattern.name}" inserted with ${pattern.modules.length} modules`);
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
        newModule = moduleDef.create('../placeholder/placeholder.gif', 'Click to edit');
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
            newModule = moduleDef.create('../placeholder/placeholder.gif', { caption: 'Click to change image' });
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

        // Record action for undo/redo
        if (window.actionHistory) {
            window.actionHistory.record('add', {
                module: newModule,
                moduleType: moduleType
            }, `Added ${moduleType} module`);
        }

        // Re-render
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        // Auto-open editor for new module (if it's not an admin module or container)
        const containerTypes = ['row', 'section', 'navigation'];
        if (!moduleType.startsWith('admin-') && !containerTypes.includes(moduleType)) {
            // Auto-open removed - click module to edit;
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

    // SKIP sections/hero/gallery - let clicks pass through to children inside
    // Hero and Gallery have their own built-in editing controls
    if (module.type === 'section' || module.type === 'hero' || module.type === 'gallery') {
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
        case 'code-screenshot':
            makeCodeScreenshotEditableInline(moduleEl, module, event);
            break;
        case 'row':
            makeRowEditableInline(moduleEl, module, event);
            break;
        case 'form':
            makeFormEditableInline(moduleEl, module, event);
            break;
        case 'navigation':
            makeNavigationEditableInline(moduleEl, module, event);
            break;
        case 'link':
            makeLinkEditableInline(moduleEl, module, event);
            break;
        default:
            // For other types, fall back to the old editor panel
    }
}

// Delete module directly without opening editor
function deleteModuleDirectly(moduleId) {
    if (!confirm('Delete this module?')) return;

    const data = HTMLModuleBlobber.getData();

    // Get module before deleting (for undo)
    const moduleToDelete = data.moduleRegistry[moduleId];

    data.modules = data.modules.filter(m => m.id !== moduleId);
    delete data.moduleRegistry[moduleId];

    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    // Record action for undo/redo
    if (window.actionHistory && moduleToDelete) {
        window.actionHistory.record('delete', {
            moduleId: moduleId,
            module: moduleToDelete,
            moduleType: moduleToDelete.type
        }, `Deleted ${moduleToDelete.type} module`);
    }

    const builderData = HTMLModuleBlobber.getData();
    renderModulesForEditing(builderData);

    // Update drop zone hint visibility
    if (window.updateDropZoneHint) {
        window.updateDropZoneHint();
    }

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
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Content:</label>

            <!-- Formatting Toolbar -->
            <div style="display: flex; gap: 8px; margin-bottom: 8px; padding: 8px; background: #f8f9fa; border-radius: 4px; flex-wrap: wrap; align-items: center;">
                <!-- Preview/Code toggle -->
                <button type="button" id="btn-toggle-view" title="Toggle Preview/Code" style="padding: 6px 12px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; font-weight: 600;">👁️ Preview</button>

                <div style="width: 1px; height: 24px; background: #ddd;"></div>

                <!-- Heading dropdown -->
                <select id="heading-select" style="padding: 6px 8px; border: 1px solid #ddd; border-radius: 4px; background: white; font-size: 13px;">
                    <option value="">Normal</option>
                    <option value="h1">H1</option>
                    <option value="h2">H2</option>
                    <option value="h3">H3</option>
                    <option value="h4">H4</option>
                    <option value="h5">H5</option>
                    <option value="h6">H6</option>
                </select>

                <div style="width: 1px; height: 24px; background: #ddd;"></div>

                <!-- Text formatting -->
                <button type="button" id="btn-bold" title="Bold" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-weight: bold; font-size: 14px;">B</button>
                <button type="button" id="btn-italic" title="Italic" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-style: italic; font-size: 14px;">I</button>
                <button type="button" id="btn-underline" title="Underline" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; text-decoration: underline; font-size: 14px;">U</button>

                <div style="width: 1px; height: 24px; background: #ddd;"></div>

                <!-- Alignment -->
                <button type="button" id="btn-align-left" title="Align Left" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-size: 14px;">⬅</button>
                <button type="button" id="btn-align-center" title="Align Center" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-size: 14px;">⬌</button>
                <button type="button" id="btn-align-right" title="Align Right" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-size: 14px;">➡</button>

                <div style="width: 1px; height: 24px; background: #ddd;"></div>

                <!-- Lists -->
                <button type="button" id="btn-ul" title="Bullet List" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-size: 14px;">•≡</button>
                <button type="button" id="btn-ol" title="Numbered List" style="width: 32px; height: 32px; padding: 0; background: white; border: 1px solid #ddd; border-radius: 4px; cursor: pointer; font-size: 14px;">1≡</button>

                <div style="width: 1px; height: 24px; background: #ddd;"></div>

                <!-- Text color -->
                <input type="color" id="text-color" title="Text Color" style="width: 32px; height: 32px; padding: 2px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">
            </div>

            <textarea id="inline-text-content"
                      style="width: 100%; min-height: 150px; padding: 12px; font-family: inherit; border: 1px solid #ddd; border-radius: 4px; resize: vertical; box-sizing: border-box;">${originalContent}</textarea>

            <div id="inline-text-preview"
                 style="display: none; width: 100%; min-height: 150px; padding: 12px; border: 1px solid #ddd; border-radius: 4px; background: white; box-sizing: border-box; overflow: auto;"></div>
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
        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">🏷️ Info Terms (Tags for Spatial Mode)</label>
            <input type="text" id="field-infoTerms"
                   value="${(module.infoTerms || []).join(', ')}"
                   placeholder="e.g., meditation, breathing, focus"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px;">
                Tags help connect related modules in Spatial Mode. Separate with commas.
            </span>
        </div>
        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #667eea; border-radius: 4px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="field-showOnAllPages" ${module.showOnAllPages ? 'checked' : ''} style="margin-right: 8px; width: 18px; height: 18px;">
                <span>🌐 Show on All Pages</span>
            </label>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px; margin-left: 26px;">
                This module will appear on all new pages (great for headers/footers)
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

    // Get textarea and preview references
    const textarea = document.getElementById('inline-text-content');
    const preview = document.getElementById('inline-text-preview');
    const toggleBtn = document.getElementById('btn-toggle-view');
    let isPreviewMode = false;

    // Toggle between preview and code view
    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isPreviewMode = !isPreviewMode;

        if (isPreviewMode) {
            // Show preview, hide textarea
            preview.innerHTML = textarea.value;
            preview.style.display = 'block';
            textarea.style.display = 'none';
            toggleBtn.textContent = '📝 Code';
            toggleBtn.style.background = '#28a745';
        } else {
            // Show textarea, hide preview
            textarea.style.display = 'block';
            preview.style.display = 'none';
            toggleBtn.textContent = '👁️ Preview';
            toggleBtn.style.background = '#667eea';
        }
    });

    // Helper function to wrap selected text or insert at cursor
    function wrapSelection(before, after = '') {
        // If in preview mode, switch back to code mode first
        if (isPreviewMode) {
            isPreviewMode = false;
            textarea.style.display = 'block';
            preview.style.display = 'none';
            toggleBtn.textContent = '👁️ Preview';
            toggleBtn.style.background = '#667eea';
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = textarea.value.substring(start, end);
        const beforeText = textarea.value.substring(0, start);
        const afterText = textarea.value.substring(end);

        if (selectedText) {
            // Wrap selected text
            textarea.value = beforeText + before + selectedText + after + afterText;
            textarea.selectionStart = start + before.length;
            textarea.selectionEnd = start + before.length + selectedText.length;
        } else {
            // Insert at cursor with placeholder
            const placeholder = 'text';
            textarea.value = beforeText + before + placeholder + after + afterText;
            textarea.selectionStart = start + before.length;
            textarea.selectionEnd = start + before.length + placeholder.length;
        }
        textarea.focus();
    }

    // Heading select
    document.getElementById('heading-select').addEventListener('change', (e) => {
        e.stopPropagation();
        const tag = e.target.value;
        if (tag) {
            wrapSelection(`<${tag}>`, `</${tag}>`);
        }
        e.target.value = ''; // Reset dropdown
    });

    // Bold button
    document.getElementById('btn-bold').addEventListener('click', (e) => {
        e.stopPropagation();
        wrapSelection('<strong>', '</strong>');
    });

    // Italic button
    document.getElementById('btn-italic').addEventListener('click', (e) => {
        e.stopPropagation();
        wrapSelection('<em>', '</em>');
    });

    // Underline button
    document.getElementById('btn-underline').addEventListener('click', (e) => {
        e.stopPropagation();
        wrapSelection('<u>', '</u>');
    });

    // Align left
    document.getElementById('btn-align-left').addEventListener('click', (e) => {
        e.stopPropagation();
        wrapSelection('<div style="text-align: left;">', '</div>');
    });

    // Align center
    document.getElementById('btn-align-center').addEventListener('click', (e) => {
        e.stopPropagation();
        wrapSelection('<div style="text-align: center;">', '</div>');
    });

    // Align right
    document.getElementById('btn-align-right').addEventListener('click', (e) => {
        e.stopPropagation();
        wrapSelection('<div style="text-align: right;">', '</div>');
    });

    // Bullet list
    document.getElementById('btn-ul').addEventListener('click', (e) => {
        e.stopPropagation();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = textarea.value.substring(start, end);

        if (selectedText) {
            const items = selectedText.split('\n').filter(line => line.trim());
            const listHtml = '<ul>\n' + items.map(item => `  <li>${item.trim()}</li>`).join('\n') + '\n</ul>';
            const beforeText = textarea.value.substring(0, start);
            const afterText = textarea.value.substring(end);
            textarea.value = beforeText + listHtml + afterText;
        } else {
            wrapSelection('<ul>\n  <li>', '</li>\n  <li>Item 2</li>\n  <li>Item 3</li>\n</ul>');
        }
        textarea.focus();
    });

    // Numbered list
    document.getElementById('btn-ol').addEventListener('click', (e) => {
        e.stopPropagation();
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = textarea.value.substring(start, end);

        if (selectedText) {
            const items = selectedText.split('\n').filter(line => line.trim());
            const listHtml = '<ol>\n' + items.map(item => `  <li>${item.trim()}</li>`).join('\n') + '\n</ol>';
            const beforeText = textarea.value.substring(0, start);
            const afterText = textarea.value.substring(end);
            textarea.value = beforeText + listHtml + afterText;
        } else {
            wrapSelection('<ol>\n  <li>', '</li>\n  <li>Item 2</li>\n  <li>Item 3</li>\n</ol>');
        }
        textarea.focus();
    });

    // Text color
    document.getElementById('text-color').addEventListener('change', (e) => {
        e.stopPropagation();
        const color = e.target.value;
        wrapSelection(`<span style="color: ${color};">`, '</span>');
    });

    // Focus textarea
    textarea.focus();
    textarea.select();

    // Save handler
    document.getElementById('inline-text-save').onclick = (e) => {
        e.stopPropagation();
        module.content = document.getElementById('inline-text-content').value;
        module.layoutClass = document.getElementById('field-layoutClass').value;
        module.showOnAllPages = document.getElementById('field-showOnAllPages').checked;

        // Save infoTerms for Spatial Mode
        const infoTermsInput = document.getElementById('field-infoTerms');
        if (infoTermsInput) {
            module.infoTerms = infoTermsInput.value
                .split(',')
                .map(t => t.trim())
                .filter(t => t);
        }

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

        // ALSO save to server so changes persist on refresh (silent, no alert)
        saveAllModulesToServer(false);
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
        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #667eea; border-radius: 4px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="field-showOnAllPages-btn" ${module.showOnAllPages ? 'checked' : ''} style="margin-right: 8px; width: 18px; height: 18px;">
                <span>🌐 Show on All Pages</span>
            </label>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px; margin-left: 26px;">
                This module will appear on all new pages (great for headers/footers)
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
        module.showOnAllPages = document.getElementById('field-showOnAllPages-btn').checked;

        HTMLModuleBlobber.updateModule(module.id, module);

        // IMPORTANT: If this module is inside a row, update the row's children array
        updateParentRowIfNeeded(module);

        // Re-render the entire page to apply layoutClass
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Button saved inline:', module.id);
        saveAllModulesToServer(false);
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
        saveAllModulesToServer(false);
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
        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #667eea; border-radius: 4px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="field-showOnAllPages-img" ${module.showOnAllPages ? 'checked' : ''} style="margin-right: 8px; width: 18px; height: 18px;">
                <span>🌐 Show on All Pages</span>
            </label>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px; margin-left: 26px;">
                This module will appear on all new pages (great for headers/footers)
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
        module.showOnAllPages = document.getElementById('field-showOnAllPages-img').checked;

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render the entire page to apply layoutClass
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Image saved inline:', module.id);
        saveAllModulesToServer(false);
    };

    // Cancel handler
    document.getElementById('inline-img-cancel').onclick = () => {
        imageContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for CODE SCREENSHOT modules
function makeCodeScreenshotEditableInline(moduleEl, module) {
    const screenshotContainer = moduleEl.querySelector('.module-code-screenshot');
    if (!screenshotContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = screenshotContainer.innerHTML;

    // Create inline edit form
    const editForm = document.createElement('div');
    editForm.className = 'inline-edit-form';
    editForm.style.cssText = `
        padding: 20px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 800px;
        margin: 10px auto;
    `;
    editForm.innerHTML = `
        <h3 style="margin-top: 0; color: #007bff;">📸 Code Screenshot Settings</h3>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Title:</label>
            <input type="text" id="inline-cs-title" value="${module.title || ''}"
                   placeholder="e.g., Login Form Component"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
        </div>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Description:</label>
            <textarea id="inline-cs-description"
                      placeholder="Brief description of what this code does..."
                      style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; min-height: 60px;">${module.description || ''}</textarea>
        </div>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Screenshot Image:</label>
            <button id="inline-cs-choose" style="width: 100%; padding: 12px; background: #3b82f6; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; margin-bottom: 10px;">
                🖼️ Choose Screenshot
            </button>
            <input type="text" id="inline-cs-imageUrl" value="${module.imageUrl || ''}" readonly
                   placeholder="No image selected"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 10px; background: #f9fafb;">
            ${module.imageUrl ? `<img src="${module.imageUrl}" style="max-width: 100%; border-radius: 4px; margin-bottom: 10px;">` : ''}
        </div>

        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #3b82f6; border-radius: 4px;">
            <p style="margin: 0 0 10px 0; font-weight: 600; color: #3b82f6;">💡 Hotspots</p>
            <p style="margin: 0; font-size: 13px; color: #666;">
                Hotspots are currently managed via JSON. In a future update, you'll be able to add clickable areas directly!
            </p>
            <p style="margin: 10px 0 0 0; font-size: 12px; color: #999;">
                Current hotspots: ${module.hotspots ? module.hotspots.length : 0}
            </p>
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
        </div>

        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #667eea; border-radius: 4px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="field-showOnAllPages-cs" ${module.showOnAllPages ? 'checked' : ''} style="margin-right: 8px; width: 18px; height: 18px;">
                <span>🌐 Show on All Pages</span>
            </label>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px; margin-left: 26px;">
                This module will appear on all new pages
            </span>
        </div>

        <div style="display: flex; gap: 10px;">
            <button id="inline-cs-save" style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-cs-cancel" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    screenshotContainer.innerHTML = '';
    screenshotContainer.appendChild(editForm);

    // Choose Image button - opens image picker
    document.getElementById('inline-cs-choose').onclick = () => {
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

        const handleMessage = (event) => {
            if (event.data && event.data.type === 'ACCID_IMAGE_SELECTED') {
                const { url } = event.data;
                document.getElementById('inline-cs-imageUrl').value = url;
                window.removeEventListener('message', handleMessage);
            }
        };

        window.addEventListener('message', handleMessage);
    };

    // Save handler
    document.getElementById('inline-cs-save').onclick = () => {
        module.title = document.getElementById('inline-cs-title').value;
        module.description = document.getElementById('inline-cs-description').value;
        module.imageUrl = document.getElementById('inline-cs-imageUrl').value;
        module.layoutClass = document.getElementById('field-layoutClass').value;
        module.showOnAllPages = document.getElementById('field-showOnAllPages-cs').checked;

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Code Screenshot saved:', module.id);
    };

    // Cancel handler
    document.getElementById('inline-cs-cancel').onclick = () => {
        screenshotContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for FORM modules
function makeFormEditableInline(moduleEl, module, event) {
    console.log('📝 Opening form editor');

    const formContainer = moduleEl.querySelector('.module-form');
    if (!formContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = formContainer.innerHTML;

    // Create inline edit form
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

    // Build fields editor HTML
    const fieldsEditorHTML = module.fields.map((field, index) => `
        <div class="form-field-editor" style="background: #f8f9fa; padding: 15px; border-radius: 4px; margin-bottom: 10px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong>Field ${index + 1}</strong>
                <button class="remove-field-btn" data-index="${index}"
                        style="background: #dc3545; color: white; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer;">
                    🗑️ Remove
                </button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 8px;">
                <div>
                    <label style="font-size: 12px; font-weight: 600; display: block; margin-bottom: 3px;">Type</label>
                    <select class="field-type" data-index="${index}"
                            style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                        <option value="text" ${field.type === 'text' ? 'selected' : ''}>Text</option>
                        <option value="email" ${field.type === 'email' ? 'selected' : ''}>Email</option>
                        <option value="tel" ${field.type === 'tel' ? 'selected' : ''}>Phone</option>
                        <option value="number" ${field.type === 'number' ? 'selected' : ''}>Number</option>
                        <option value="url" ${field.type === 'url' ? 'selected' : ''}>URL</option>
                        <option value="textarea" ${field.type === 'textarea' ? 'selected' : ''}>Textarea</option>
                    </select>
                </div>
                <div>
                    <label style="font-size: 12px; font-weight: 600; display: block; margin-bottom: 3px;">Name (for data)</label>
                    <input type="text" class="field-name" data-index="${index}" value="${field.name}"
                           style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
                </div>
            </div>
            <div style="margin-bottom: 8px;">
                <label style="font-size: 12px; font-weight: 600; display: block; margin-bottom: 3px;">Label</label>
                <input type="text" class="field-label" data-index="${index}" value="${field.label || ''}"
                       placeholder="e.g., Your Name"
                       style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            <div style="margin-bottom: 8px;">
                <label style="font-size: 12px; font-weight: 600; display: block; margin-bottom: 3px;">Placeholder</label>
                <input type="text" class="field-placeholder" data-index="${index}" value="${field.placeholder || ''}"
                       placeholder="e.g., Enter your name"
                       style="width: 100%; padding: 6px; border: 1px solid #ddd; border-radius: 4px;">
            </div>
            <div>
                <label style="font-size: 12px; font-weight: 600;">
                    <input type="checkbox" class="field-required" data-index="${index}" ${field.required ? 'checked' : ''}>
                    Required field
                </label>
            </div>
        </div>
    `).join('');

    editForm.innerHTML = `
        <h3 style="margin-top: 0;">📝 Form Settings</h3>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">
                Form Action URL
                <span style="font-weight: 400; color: #666; font-size: 12px;">
                    (where to send data)
                </span>
            </label>
            <input type="text" id="inline-form-action" value="${module.action || ''}"
                   placeholder="https://pipedream.com/..."
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; margin-bottom: 5px;">
            <div style="background: #e7f3ff; padding: 10px; border-radius: 4px; font-size: 12px;">
                💡 <strong>Testing:</strong> Create a free endpoint at
                <a href="https://pipedream.com/requestbin" target="_blank" style="color: #007bff;">Pipedream RequestBin</a>
                to see form submissions in real-time!
            </div>
        </div>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Submit Button Text</label>
            <input type="text" id="inline-form-submit-text" value="${module.submitText}"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
        </div>

        <div style="margin-bottom: 15px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <strong>Form Fields</strong>
                <button id="add-field-btn"
                        style="background: #28a745; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: 600;">
                    + Add Field
                </button>
            </div>
            <div id="fields-editor-container">
                ${fieldsEditorHTML}
            </div>
        </div>

        <div style="display: flex; gap: 10px;">
            <button id="inline-form-save"
                    style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-form-cancel"
                    style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    formContainer.innerHTML = '';
    formContainer.appendChild(editForm);

    // Prevent clicks inside form from bubbling
    editForm.addEventListener('click', (e) => e.stopPropagation());

    // Add field button
    document.getElementById('add-field-btn').addEventListener('click', () => {
        module.fields.push({
            type: 'text',
            name: `field_${module.fields.length + 1}`,
            label: 'New Field',
            placeholder: '',
            required: false
        });
        // Re-open editor to show new field
        makeFormEditableInline(moduleEl, module, event);
    });

    // Remove field buttons
    document.querySelectorAll('.remove-field-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const index = parseInt(btn.dataset.index);
            module.fields.splice(index, 1);
            // Re-open editor
            makeFormEditableInline(moduleEl, module, event);
        });
    });

    // Save handler
    document.getElementById('inline-form-save').onclick = (e) => {
        e.stopPropagation();

        // Update action URL and submit text
        module.action = document.getElementById('inline-form-action').value;
        module.submitText = document.getElementById('inline-form-submit-text').value;

        // Update fields from editor
        module.fields.forEach((field, index) => {
            field.type = document.querySelector(`.field-type[data-index="${index}"]`).value;
            field.name = document.querySelector(`.field-name[data-index="${index}"]`).value;
            field.label = document.querySelector(`.field-label[data-index="${index}"]`).value;
            field.placeholder = document.querySelector(`.field-placeholder[data-index="${index}"]`).value;
            field.required = document.querySelector(`.field-required[data-index="${index}"]`).checked;
        });

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Form saved:', module.id);
    };

    // Cancel handler
    document.getElementById('inline-form-cancel').onclick = (e) => {
        e.stopPropagation();
        formContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for NAVIGATION modules
function makeNavigationEditableInline(moduleEl, module) {
    const navContainer = moduleEl.querySelector('.module-navigation');
    if (!navContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = navContainer.innerHTML;

    // Create inline edit form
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

    // Build navigation items editor
    const itemsHtml = module.items.map((item, index) => `
        <div class="nav-item-row" data-index="${index}" style="display: flex; gap: 8px; margin-bottom: 8px; padding: 10px; background: #f8f9fa; border-radius: 4px;">
            <input type="text" class="nav-item-label" data-index="${index}" value="${item.label}"
                   placeholder="Label"
                   style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
            <input type="text" class="nav-item-url" data-index="${index}" value="${item.url}"
                   placeholder="URL"
                   style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
            <button class="nav-item-delete" data-index="${index}"
                    style="padding: 8px 12px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕
            </button>
        </div>
    `).join('');

    editForm.innerHTML = `
        <h3 style="margin-top: 0; color: #007bff;">🧭 Navigation Settings</h3>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Navigation Items:</label>
            <div id="nav-items-list" style="margin-bottom: 10px;">
                ${itemsHtml}
            </div>
            <button id="nav-add-item"
                    style="width: 100%; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                + Add Navigation Item
            </button>
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
            <div>
                <label style="display: block; font-weight: 600; margin-bottom: 5px;">Background Color:</label>
                <input type="color" id="inline-nav-bgcolor" value="${module.backgroundColor || '#2c3e50'}"
                       style="width: 100%; height: 40px; padding: 2px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">
            </div>
            <div>
                <label style="display: block; font-weight: 600; margin-bottom: 5px;">Text Color:</label>
                <input type="color" id="inline-nav-textcolor" value="${module.textColor || '#ffffff'}"
                       style="width: 100%; height: 40px; padding: 2px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">
            </div>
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

        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #667eea; border-radius: 4px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="field-showOnAllPages" ${module.showOnAllPages ? 'checked' : ''} style="margin-right: 8px; width: 18px; height: 18px;">
                <span>🌐 Show on All Pages</span>
            </label>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px; margin-left: 26px;">
                This navigation will appear on all pages (perfect for site-wide navigation)
            </span>
        </div>

        <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button id="inline-nav-save" style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-nav-cancel" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    // Replace content with form
    navContainer.innerHTML = '';
    navContainer.appendChild(editForm);

    // Prevent clicks inside the form from bubbling to the module
    editForm.addEventListener('click', (e) => e.stopPropagation());

    // Add item button handler
    document.getElementById('nav-add-item').onclick = (e) => {
        e.stopPropagation();
        const itemsList = document.getElementById('nav-items-list');
        const newIndex = itemsList.querySelectorAll('.nav-item-row').length;

        const newRow = document.createElement('div');
        newRow.className = 'nav-item-row';
        newRow.dataset.index = newIndex;
        newRow.style.cssText = 'display: flex; gap: 8px; margin-bottom: 8px; padding: 10px; background: #f8f9fa; border-radius: 4px;';
        newRow.innerHTML = `
            <input type="text" class="nav-item-label" data-index="${newIndex}" value=""
                   placeholder="Label"
                   style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
            <input type="text" class="nav-item-url" data-index="${newIndex}" value=""
                   placeholder="URL"
                   style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
            <button class="nav-item-delete" data-index="${newIndex}"
                    style="padding: 8px 12px; background: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕
            </button>
        `;

        itemsList.appendChild(newRow);

        // Attach delete handler to new button
        newRow.querySelector('.nav-item-delete').onclick = (e) => {
            e.stopPropagation();
            newRow.remove();
        };
    };

    // Delete item buttons handlers
    document.querySelectorAll('.nav-item-delete').forEach(btn => {
        btn.onclick = (e) => {
            e.stopPropagation();
            const row = btn.closest('.nav-item-row');
            row.remove();
        };
    });

    // Save handler
    document.getElementById('inline-nav-save').onclick = (e) => {
        e.stopPropagation();

        // Collect navigation items
        const items = [];
        document.querySelectorAll('.nav-item-row').forEach(row => {
            const index = row.dataset.index;
            const label = row.querySelector('.nav-item-label').value;
            const url = row.querySelector('.nav-item-url').value;

            if (label && url) {
                items.push({ label, url });
            }
        });

        // Update module
        module.items = items;
        module.backgroundColor = document.getElementById('inline-nav-bgcolor').value;
        module.textColor = document.getElementById('inline-nav-textcolor').value;
        module.layoutClass = document.getElementById('field-layoutClass').value;
        module.showOnAllPages = document.getElementById('field-showOnAllPages').checked;

        console.log('🔍 Navigation module before save:', {
            id: module.id,
            showOnAllPages: module.showOnAllPages,
            items: module.items.length
        });

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render the entire page to apply changes
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Navigation saved inline:', module.id, '- showOnAllPages:', module.showOnAllPages);
        saveAllModulesToServer(false);
    };

    // Cancel handler
    document.getElementById('inline-nav-cancel').onclick = (e) => {
        e.stopPropagation();
        navContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Inline editing for LINK modules
function makeLinkEditableInline(moduleEl, module) {
    const linkContainer = moduleEl.querySelector('.module-link');
    if (!linkContainer) return;

    moduleEl.classList.add('inline-editing');

    const originalHTML = linkContainer.innerHTML;

    // Create inline edit form
    const editForm = document.createElement('div');
    editForm.className = 'inline-edit-form';
    editForm.style.cssText = `
        padding: 20px;
        background: white;
        border: 2px solid #007bff;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        max-width: 500px;
        margin: 10px auto;
    `;

    editForm.innerHTML = `
        <h3 style="margin-top: 0; color: #007bff;">🔗 Link Settings</h3>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">Link Text:</label>
            <input type="text" id="inline-link-text" value="${module.text || 'Click here'}"
                   placeholder="Click here"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
        </div>

        <div style="margin-bottom: 15px;">
            <label style="display: block; font-weight: 600; margin-bottom: 5px;">URL:</label>
            <input type="text" id="inline-link-url" value="${module.url || '#'}"
                   placeholder="https://example.com"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box;">
        </div>

        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
            <div>
                <label style="display: block; font-weight: 600; margin-bottom: 5px;">Open in:</label>
                <select id="inline-link-target" style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                    <option value="_self" ${module.target === '_self' ? 'selected' : ''}>Same Tab</option>
                    <option value="_blank" ${module.target === '_blank' ? 'selected' : ''}>New Tab</option>
                </select>
            </div>
            <div>
                <label style="display: block; font-weight: 600; margin-bottom: 5px;">Text Color:</label>
                <input type="color" id="inline-link-color" value="${module.textColor || '#007bff'}"
                       style="width: 100%; height: 38px; padding: 2px; border: 1px solid #ddd; border-radius: 4px; cursor: pointer;">
            </div>
        </div>

        <div style="margin-bottom: 15px;">
            <label style="display: flex; align-items: center; cursor: pointer;">
                <input type="checkbox" id="inline-link-underline" ${module.underline !== false ? 'checked' : ''} style="margin-right: 8px;">
                <span>Underline link</span>
            </label>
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
        </div>

        <div style="margin-bottom: 15px; padding: 12px; background: #f0f8ff; border: 1px solid #667eea; border-radius: 4px;">
            <label style="display: flex; align-items: center; cursor: pointer; font-weight: 600;">
                <input type="checkbox" id="field-showOnAllPages" ${module.showOnAllPages ? 'checked' : ''} style="margin-right: 8px; width: 18px; height: 18px;">
                <span>🌐 Show on All Pages</span>
            </label>
            <span style="font-size: 12px; color: #666; display: block; margin-top: 5px; margin-left: 26px;">
                This link will appear on all pages (great for navigation)
            </span>
        </div>

        <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button id="inline-link-save" style="flex: 1; padding: 10px; background: #28a745; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✓ Save
            </button>
            <button id="inline-link-cancel" style="flex: 1; padding: 10px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
                ✕ Cancel
            </button>
        </div>
    `;

    // Replace content with form
    linkContainer.innerHTML = '';
    linkContainer.appendChild(editForm);

    // Prevent clicks inside the form from bubbling
    editForm.addEventListener('click', (e) => e.stopPropagation());

    // Focus text input
    document.getElementById('inline-link-text').focus();
    document.getElementById('inline-link-text').select();

    // Save handler
    document.getElementById('inline-link-save').onclick = (e) => {
        e.stopPropagation();

        // Update module
        module.text = document.getElementById('inline-link-text').value;
        module.url = document.getElementById('inline-link-url').value;
        module.target = document.getElementById('inline-link-target').value;
        module.textColor = document.getElementById('inline-link-color').value;
        module.underline = document.getElementById('inline-link-underline').checked;
        module.layoutClass = document.getElementById('field-layoutClass').value;
        module.showOnAllPages = document.getElementById('field-showOnAllPages').checked;

        HTMLModuleBlobber.updateModule(module.id, module);

        // Re-render
        const builderData = HTMLModuleBlobber.getData();
        renderModulesForEditing(builderData);

        console.log('✅ Link saved inline:', module.id);
        saveAllModulesToServer(false);
    };

    // Cancel handler
    document.getElementById('inline-link-cancel').onclick = (e) => {
        e.stopPropagation();
        linkContainer.innerHTML = originalHTML;
        moduleEl.classList.remove('inline-editing');
    };
}

// Setup event listeners
function setupEventListeners() {
    document.getElementById('closePanel').addEventListener('click', () => {
        document.querySelector('.modules-panel').classList.toggle('closed');
    });

    document.getElementById('togglePanel').addEventListener('click', () => {
        document.querySelector('.modules-panel').classList.toggle('closed');
    });

    // History panel toggle
    const toggleHistoryBtn = document.getElementById('toggleHistory');
    if (toggleHistoryBtn) {
        toggleHistoryBtn.addEventListener('click', () => {
            const historyPanel = document.getElementById('historyPanel');
            if (historyPanel) {
                historyPanel.classList.toggle('open');
                // Refresh panel when opened
                if (historyPanel.classList.contains('open') && window.actionHistory) {
                    window.actionHistory.refreshHistoryPanel();
                }
            }
        });
    }

    // Close history panel button
    const closeHistoryBtn = document.getElementById('closeHistoryPanel');
    if (closeHistoryBtn) {
        closeHistoryBtn.addEventListener('click', () => {
            document.getElementById('historyPanel')?.classList.remove('open');
        });
    }

    // History undo/redo buttons
    const undoBtn = document.getElementById('historyUndo');
    const redoBtn = document.getElementById('historyRedo');
    if (undoBtn) {
        undoBtn.addEventListener('click', () => {
            if (window.actionHistory) {
                window.actionHistory.undo();
            }
        });
    }
    if (redoBtn) {
        redoBtn.addEventListener('click', () => {
            if (window.actionHistory) {
                window.actionHistory.redo();
            }
        });
    }

    // Clear history button
    const clearHistoryBtn = document.getElementById('clearHistory');
    if (clearHistoryBtn) {
        clearHistoryBtn.addEventListener('click', () => {
            if (window.actionHistory && confirm('Clear all history? This cannot be undone.')) {
                window.actionHistory.clear();
            }
        });
    }

    // ZAPP panel toggle
    const toggleZappBtn = document.getElementById('toggleZapp');
    if (toggleZappBtn) {
        toggleZappBtn.addEventListener('click', () => {
            const zappPanel = document.getElementById('zappPanel');
            if (zappPanel) {
                zappPanel.classList.toggle('open');
                // Render ZAPP list when opened
                if (zappPanel.classList.contains('open') && window.zappEngine) {
                    renderZappList();
                }
            }
        });
    }

    // Close ZAPP panel button
    const closeZappBtn = document.getElementById('closeZappPanel');
    if (closeZappBtn) {
        closeZappBtn.addEventListener('click', () => {
            document.getElementById('zappPanel')?.classList.remove('open');
        });
    }

    // Export ZAPP button
    const exportZappBtn = document.getElementById('exportZappBtn');
    if (exportZappBtn) {
        exportZappBtn.addEventListener('click', () => {
            if (window.zappEngine) {
                window.zappEngine.exportCurrentPage();
            }
        });
    }

    // Import ZAPP file
    const importZappFile = document.getElementById('importZappFile');
    if (importZappFile) {
        importZappFile.addEventListener('change', (e) => {
            if (window.zappEngine) {
                window.zappEngine.importPackFromFile(e.target);
                // Clear input so same file can be imported again
                e.target.value = '';
            }
        });
    }

    // ZAPP search
    const zappSearch = document.getElementById('zappSearch');
    if (zappSearch) {
        zappSearch.addEventListener('input', (e) => {
            renderZappList(e.target.value);
        });
    }

    // Image picker for text modules and waypoint-image modules
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('replace-image-btn')) {
            const moduleId = e.target.dataset.moduleId;
            openImagePickerForModule(moduleId);
        }

        // Add image to waypoint-image module
        if (e.target.classList.contains('add-waypoint-image-btn')) {
            const moduleId = e.target.dataset.moduleId;
            console.log('📷 Opening image picker for waypoint-image module:', moduleId);
            openImagePickerForModule(moduleId);
        }

        // Waypoint editor for waypoint-image modules and text modules with images
        if (e.target.classList.contains('edit-waypoints-btn')) {
            const moduleId = e.target.dataset.moduleId;
            if (window.waypointEditor) {
                console.log('🎯 Opening waypoint editor for:', moduleId);
                window.waypointEditor.open(moduleId);
            } else {
                console.error('❌ Waypoint editor not loaded!');
                alert('Waypoint editor not available. Please reload the page.');
            }
        }
    });

    document.getElementById('previewMode').addEventListener('click', () => {
        window.location.href = '../index.html';
    });

    // OLD EDITOR REMOVED - using inline editing now

    document.getElementById('saveAll').addEventListener('click', () => saveAllModulesToServer());
}

// Save all modules to server (called by SAVE ALL button and inline save buttons)
async function saveAllModulesToServer(showAlert = true) {
    try {
        // Get modules from localStorage (already up to date from inline edits)
        const blobData = HTMLModuleBlobber.getData();
        if (!blobData || !blobData.modules) {
            console.warn('No data to save');
            return false;
        }

        // Prepare the content-data structure
        const contentData = {
            modules: blobData.modules,
            settings: blobData.settings || { theme: 'light' },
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

            if (showAlert) {
                alert('✅ Saved successfully!');
            }
            console.log('✅ Save successful:', result);
            return true;
        } else {
            if (showAlert) {
                alert(`❌ Save failed: ${result.error}`);
            }
            console.error('❌ Save failed:', result);
            return false;
        }
    } catch (error) {
        if (showAlert) {
            alert(`❌ Save error: ${error.message}`);
        }
        console.error('❌ Save error:', error);
        return false;
    }
}

// Read module data from DOM based on type
function readModuleFromDOM(moduleEl, moduleType) {
    switch (moduleType) {
        case 'text':
            // Check if module is in inline-editing mode
            if (moduleEl.classList.contains('inline-editing')) {
                // Read from textarea (user is editing)
                const textarea = moduleEl.querySelector('#inline-text-content');
                const layoutSelect = moduleEl.querySelector('#field-layoutClass');
                return {
                    content: textarea ? textarea.value : '',
                    fontSize: '16px',
                    textAlign: 'left',
                    layoutClass: layoutSelect ? layoutSelect.value : '',
                    disabledFields: []
                };
            } else {
                // Read from rendered content
                const textContent = moduleEl.querySelector('.module-content');
                return {
                    content: textContent ? textContent.innerHTML : '',
                    fontSize: textContent?.style.fontSize || '16px',
                    textAlign: textContent?.style.textAlign || 'left',
                    disabledFields: []
                };
            }

        case 'button':
            // Check if module is in inline-editing mode
            if (moduleEl.classList.contains('inline-editing')) {
                // Read from form inputs (user is editing)
                const textInput = moduleEl.querySelector('#inline-button-text');
                const urlInput = moduleEl.querySelector('#inline-button-url');
                return {
                    text: textInput ? textInput.value : 'Button',
                    url: urlInput ? urlInput.value : '#',
                    style: 'primary',
                    size: 'medium',
                    disabledFields: []
                };
            } else {
                // Read from rendered content
                const buttonEl = moduleEl.querySelector('.module-button a');
                return {
                    text: buttonEl ? buttonEl.textContent : 'Button',
                    url: buttonEl ? buttonEl.href : '#',
                    style: 'primary',
                    size: 'medium',
                    disabledFields: []
                };
            }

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

        case 'waypoint-image':
            const waypointImgEl = moduleEl.querySelector('.waypoint-image-container img');
            const waypointCaptionEl = moduleEl.querySelector('.waypoint-image-container .image-caption');
            // Waypoints are managed by waypoint editor, preserved from existing module data
            return {
                src: waypointImgEl ? waypointImgEl.src : '',
                caption: waypointCaptionEl ? waypointCaptionEl.textContent : '',
                sizingMode: 'auto',
                aspectRatio: '16:9',
                maxWidth: '100%',
                disabledFields: []
                // waypoints array preserved from existingModule merge above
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
// Initialize top drop zone handlers
function initTopDropZone() {
    const topDropZone = document.getElementById('topDropZone');
    if (!topDropZone) return;

    topDropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
    });

    topDropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();

        const moduleType = e.dataTransfer.getData('text/plain');
        if (moduleType) {
            console.log(`📦 Adding ${moduleType} at top`);
            addModuleAtPosition(moduleType, 0); // Add at position 0 (top)
        }
    });

    topDropZone.addEventListener('click', (e) => {
        e.stopPropagation();
        showQuickAddMenu(topDropZone, 0); // Show menu to add at top
    });
}

// Render ZAPP pack list
function renderZappList(searchQuery = '') {
    const zappList = document.getElementById('zappList');
    if (!zappList || !window.zappEngine) return;

    // Get packs (filtered by search if provided)
    const packs = searchQuery
        ? window.zappEngine.searchPacks(searchQuery)
        : window.zappEngine.packs;

    // Group by category
    const categories = {
        'landing': [],
        'forms': [],
        'content': [],
        'ecommerce': [],
        'media': [],
        'social-proof': [],
        'navigation': [],
        'personal': [],
        'custom': []
    };

    packs.forEach(pack => {
        if (categories[pack.category]) {
            categories[pack.category].push(pack);
        }
    });

    // Render
    let html = '';

    Object.entries(categories).forEach(([category, categoryPacks]) => {
        if (categoryPacks.length === 0) return;

        const categoryNames = {
            'landing': '🎯 Landing Pages',
            'forms': '📧 Forms',
            'content': '📄 Content',
            'ecommerce': '💰 E-commerce',
            'media': '🖼️ Media',
            'social-proof': '💬 Social Proof',
            'navigation': '🧭 Navigation',
            'personal': '👤 Personal',
            'custom': '✨ Custom'
        };

        html += `<div class="zapp-category">
            <h3 class="zapp-category-title">${categoryNames[category]}</h3>
        `;

        categoryPacks.forEach(pack => {
            html += `
                <div class="zapp-pack-card" data-pack-id="${pack.id}">
                    <div class="zapp-pack-icon">${pack.thumbnail}</div>
                    <div class="zapp-pack-info">
                        <h4 class="zapp-pack-name">${pack.name}</h4>
                        <p class="zapp-pack-description">${pack.description}</p>
                        <div class="zapp-pack-meta">
                            <span class="zapp-pack-author">by ${pack.author}</span>
                            <span class="zapp-pack-modules">${pack.modules.length} modules</span>
                        </div>
                    </div>
                </div>
            `;
        });

        html += `</div>`;
    });

    zappList.innerHTML = html || '<p style="text-align: center; padding: 20px; color: #999;">No packs found</p>';

    // Add click handlers
    zappList.querySelectorAll('.zapp-pack-card').forEach(card => {
        card.addEventListener('click', () => {
            const packId = card.dataset.packId;
            if (confirm('Apply this ZAPP pack? This will add all modules to your page.')) {
                const success = window.zappEngine.applyPack(packId);
                if (success) {
                    document.getElementById('zappPanel')?.classList.remove('open');
                    alert('✅ ZAPP applied successfully!');
                }
            }
        });
    });
}

// Init on load - ONLY if edit mode is active
// Image picker for modules
function openImagePickerForModule(moduleId) {
    console.log('🖼️ Opening image picker for module:', moduleId);

    // Get project name from hostname
    const dev_project = (location.hostname.split('.')[0] || '').toLowerCase();

    // Use ACCIDImagePicker
    if (window.ACCIDImagePicker) {
        window.ACCIDImagePicker.open({
            project: dev_project,
            onSelect: (imageUrl, filename) => {
                console.log('✅ Image selected:', imageUrl, filename);

                // Update module data
                const builderData = HTMLModuleBlobber.getData();
                const module = builderData.moduleRegistry[moduleId];

                if (module) {
                    console.log('📝 Before update:', {
                        moduleId: moduleId,
                        moduleType: module.type,
                        registryHasImage: !!(module.imageUrl || module.src),
                        registryUrl: module.imageUrl || module.src
                    });

                    // Text modules use imageUrl, waypoint-image modules use src
                    if (module.type === 'waypoint-image') {
                        module.src = imageUrl;
                        module.caption = filename;
                    } else {
                        module.imageUrl = imageUrl;
                        module.imageCaption = filename;
                    }

                    // ALSO update in modules array
                    const moduleInArray = builderData.modules.find(m => m.id === moduleId);
                    console.log('🔍 Found in modules array?', !!moduleInArray);

                    if (moduleInArray) {
                        if (moduleInArray.type === 'waypoint-image') {
                            moduleInArray.src = imageUrl;
                            moduleInArray.caption = filename;
                            console.log('✏️ Updated waypoint-image module:', moduleInArray.id, moduleInArray.src);
                        } else {
                            moduleInArray.imageUrl = imageUrl;
                            moduleInArray.imageCaption = filename;
                            console.log('✏️ Updated text module:', moduleInArray.id, moduleInArray.imageUrl);
                        }
                    } else {
                        console.error('❌ Module not found in modules array! moduleId:', moduleId);
                        console.log('📋 Available module IDs:', builderData.modules.map(m => m.id));
                    }

                    // Save
                    localStorage.setItem('htmlBuilderData', JSON.stringify(builderData));

                    // Re-render with updated data
                    console.log('🔄 Re-rendering with data:', {
                        totalModules: builderData.modules.length,
                        moduleHasImage: !!builderData.modules.find(m => m.id === moduleId)?.imageUrl
                    });
                    renderModulesForEditing(builderData);

                    console.log('✅ Image attached to module:', moduleId);
                } else {
                    console.error('Module not found in registry:', moduleId);
                }
            }
        });
    } else {
        alert('❌ Image picker not available. Make sure accid-image-picker.js is loaded.');
    }
}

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
