// pattern-manager.js - Let users create and reuse their own patterns

class PatternManager {
  constructor() {
    this.selectedModules = new Set();
    this.userPatterns = this.loadUserPatterns();
  }

  // Load user patterns from localStorage
  loadUserPatterns() {
    const stored = localStorage.getItem('userPatterns');
    return stored ? JSON.parse(stored) : {};
  }

  // Save user patterns to localStorage
  saveUserPatterns() {
    localStorage.setItem('userPatterns', JSON.stringify(this.userPatterns));
  }

  // Toggle module selection
  toggleModuleSelection(moduleId) {
    if (this.selectedModules.has(moduleId)) {
      this.selectedModules.delete(moduleId);
      this.removeSelectionHighlight(moduleId);
    } else {
      this.selectedModules.add(moduleId);
      this.addSelectionHighlight(moduleId);
    }
    this.updateSelectionUI();
  }

  // Add visual highlight to selected module
  addSelectionHighlight(moduleId) {
    const moduleEl = document.querySelector(`[data-module-id="${moduleId}"]`);
    if (moduleEl) {
      moduleEl.classList.add('pattern-selected');
      moduleEl.style.outline = '3px solid #ff6b6b';
      moduleEl.style.backgroundColor = 'rgba(255, 107, 107, 0.1)';
    }
  }

  // Remove visual highlight
  removeSelectionHighlight(moduleId) {
    const moduleEl = document.querySelector(`[data-module-id="${moduleId}"]`);
    if (moduleEl) {
      moduleEl.classList.remove('pattern-selected');
      moduleEl.style.outline = '';
      moduleEl.style.backgroundColor = '';
    }
  }

  // Clear all selections
  clearSelection() {
    this.selectedModules.forEach(id => this.removeSelectionHighlight(id));
    this.selectedModules.clear();
    this.updateSelectionUI();
  }

  // Update selection UI (show/hide save button)
  updateSelectionUI() {
    const saveBtn = document.getElementById('savePatternBtn');
    const clearBtn = document.getElementById('clearSelectionBtn');
    const count = document.getElementById('selectionCount');

    if (this.selectedModules.size > 0) {
      saveBtn.style.display = 'block';
      clearBtn.style.display = 'block';
      count.textContent = `${this.selectedModules.size} module${this.selectedModules.size > 1 ? 's' : ''} selected`;
      count.style.display = 'block';
    } else {
      saveBtn.style.display = 'none';
      clearBtn.style.display = 'none';
      count.style.display = 'none';
    }
  }

  // Save selected modules as a pattern
  saveAsPattern() {
    if (this.selectedModules.size === 0) {
      alert('Please select at least one module first!');
      return;
    }

    const patternName = prompt('Name your pattern:', 'My Custom Pattern');
    if (!patternName) return;

    const patternKey = patternName.toLowerCase().replace(/\s+/g, '-');

    // Get selected modules data
    const builderData = HTMLModuleBlobber.getData();
    const selectedData = builderData.modules
      .filter(m => this.selectedModules.has(m.id))
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map(m => {
        // Clone module data without IDs (will be regenerated on insert)
        const { id, order, ...moduleData } = m;
        return moduleData;
      });

    // Save pattern
    this.userPatterns[patternKey] = {
      name: patternName,
      icon: '⭐',
      description: `Custom pattern with ${selectedData.length} module${selectedData.length > 1 ? 's' : ''}`,
      modules: selectedData,
      created: new Date().toISOString()
    };

    this.saveUserPatterns();
    this.clearSelection();

    alert(`✅ Pattern "${patternName}" saved!`);

    // Re-render palette to show new pattern
    if (typeof renderModulePalette === 'function') {
      renderModulePalette();
    }

    console.log('✅ Pattern saved:', patternName, selectedData);
  }

  // Delete a user pattern
  deletePattern(patternKey) {
    const pattern = this.userPatterns[patternKey];
    if (!pattern) return;

    if (confirm(`Delete pattern "${pattern.name}"?`)) {
      delete this.userPatterns[patternKey];
      this.saveUserPatterns();

      // Re-render palette
      if (typeof renderModulePalette === 'function') {
        renderModulePalette();
      }

      console.log('🗑️ Pattern deleted:', pattern.name);
    }
  }

  // Get all patterns (built-in + user)
  getAllPatterns() {
    return {
      builtin: window.PatternTemplates || {},
      user: this.userPatterns
    };
  }

  // Insert a pattern (works for both built-in and user patterns)
  insertPattern(patternKey, position, isUserPattern = false) {
    const pattern = isUserPattern
      ? this.userPatterns[patternKey]
      : window.PatternTemplates[patternKey];

    if (!pattern) {
      console.error('Pattern not found:', patternKey);
      return;
    }

    console.log(`📋 Inserting pattern: ${pattern.name} at position ${position}`);

    const data = HTMLModuleBlobber.getData();
    const sortedModules = [...data.modules].sort((a, b) => (a.order || 0) - (b.order || 0));

    // Renumber existing modules
    sortedModules.forEach((m, i) => {
      m.order = i;
    });

    // Shift modules at or after insertion point
    sortedModules.forEach((m, i) => {
      if (i >= position) {
        m.order = i + pattern.modules.length;
      }
    });

    // Create and insert pattern modules
    pattern.modules.forEach((moduleTemplate, index) => {
      const moduleDef = window.moduleRegistry.get(moduleTemplate.type);
      if (!moduleDef) {
        console.error('Module type not found:', moduleTemplate.type);
        return;
      }

      // Create module with pattern data
      const newModule = {
        ...moduleDef.create(),
        ...moduleTemplate,
        id: `${moduleTemplate.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        order: position + index
      };

      data.modules.push(newModule);
      data.moduleRegistry[newModule.id] = newModule;
    });

    // Save and re-render
    localStorage.setItem('htmlBuilderData', JSON.stringify(data));
    const builderData = HTMLModuleBlobber.getData();

    if (typeof renderModulesForEditing === 'function') {
      renderModulesForEditing(builderData);
    }

    console.log(`✅ Pattern "${pattern.name}" inserted successfully!`);
  }

  // Setup selection mode UI
  setupSelectionUI() {
    // Add selection toolbar to canvas header
    const canvasHeader = document.querySelector('.canvas-header');
    if (!canvasHeader) return;

    // Check if toolbar already exists to avoid duplicates
    if (document.getElementById('patternToolbar')) {
      console.log('✅ Pattern toolbar already exists');
      return;
    }

    const toolbar = document.createElement('div');
    toolbar.id = 'patternToolbar';
    toolbar.style.cssText = `
      display: flex;
      align-items: center;
      gap: 10px;
      margin-left: auto;
    `;

    toolbar.innerHTML = `
      <span id="selectionCount" style="display: none; font-size: 14px; color: #666; font-weight: 600;"></span>
      <button id="clearSelectionBtn" style="display: none; padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
        Clear Selection
      </button>
      <button id="savePatternBtn" style="display: none; padding: 8px 16px; background: #ff6b6b; color: white; border: none; border-radius: 4px; cursor: pointer; font-weight: 600;">
        💾 Save as Pattern
      </button>
    `;

    canvasHeader.appendChild(toolbar);

    // Add event listeners
    document.getElementById('savePatternBtn').addEventListener('click', () => {
      this.saveAsPattern();
    });

    document.getElementById('clearSelectionBtn').addEventListener('click', () => {
      this.clearSelection();
    });

    console.log('✅ Pattern toolbar added to header');
  }

  // Enable selection mode on module elements
  enableSelectionMode() {
    const modules = document.querySelectorAll('.module-editable');

    modules.forEach(moduleEl => {
      // Add selection checkbox overlay
      if (!moduleEl.querySelector('.selection-checkbox')) {
        const checkbox = document.createElement('div');
        checkbox.className = 'selection-checkbox';
        checkbox.style.cssText = `
          position: absolute;
          top: 5px;
          left: 5px;
          width: 24px;
          height: 24px;
          background: white;
          border: 2px solid #007bff;
          border-radius: 4px;
          cursor: pointer;
          z-index: 100;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
        `;

        checkbox.addEventListener('click', (e) => {
          e.stopPropagation();
          const moduleId = moduleEl.dataset.moduleId;
          this.toggleModuleSelection(moduleId);

          // Update checkbox visual
          if (this.selectedModules.has(moduleId)) {
            checkbox.textContent = '✓';
            checkbox.style.background = '#007bff';
            checkbox.style.color = 'white';
          } else {
            checkbox.textContent = '';
            checkbox.style.background = 'white';
            checkbox.style.color = '#007bff';
          }
        });

        moduleEl.style.position = 'relative';
        moduleEl.appendChild(checkbox);
      }
    });
  }
}

// Initialize pattern manager globally
window.patternManager = new PatternManager();

// Note: setupSelectionUI() and enableSelectionMode() are now called
// from creator.js in the renderModulesForEditing() function
// so we don't need to auto-initialize here anymore