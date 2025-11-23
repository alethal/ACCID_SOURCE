// html-module-blobber.js - Blobs content-data.json to localStorage

class HTMLModuleBlobber {
  async blob() {
    try {
      console.log('🎯 Starting HTML module blobber...');

      // 1. READ source files (now using dropper for html_builder data)
      const [blotter, dropper] = await Promise.all([
        fetch('/accid_blotter.json').then(r => r.json()).catch(() => ({})),
        fetch('/accid_dropper.json').then(r => r.json()).catch(() => ({}))
      ]);

      console.log('📁 Loaded source files');

      // 2. EXTRACT modules from current page (always use dropper)
      let modules = [];
      let currentPage = 'index';
      let settings = {};

      if (dropper.html_builder && dropper.html_builder.pages) {
        currentPage = dropper.html_builder.current_page || 'index';
        const page = dropper.html_builder.pages[currentPage];
        modules = page ? page.modules || [] : [];
        settings = dropper.html_builder.settings || {};
        console.log(`📦 Loaded ${modules.length} modules from page: ${currentPage}`);
      } else {
        console.warn('⚠️ No html_builder data in dropper - initializing empty project');
        modules = [];
        settings = {};
      }

      // 3. CREATE blob data
      const blobData = {
        metadata: {
          projectName: blotter.project_name || 'html-project',
          projectType: 'html',
          lastModified: new Date().toISOString(),
          blobVersion: '1.0'
        },
        modules: modules,
        settings: settings,

        /**
         * MODULE INSTANCE MAP (for O(1) lookup by ID)
         *
         * This is a hash map of module INSTANCES keyed by module ID.
         * Example: { 'text-123': { id: 'text-123', type: 'text', content: '...' } }
         *
         * DO NOT CONFUSE WITH: window.moduleRegistry (which stores module TYPE DEFINITIONS)
         *
         * Purpose: Fast lookup of individual modules without iterating modules[] array
         * Usage: data.moduleRegistry['text-123'] → Returns that specific module instance
         */
        moduleRegistry: {}
      };

      // Build registry: Populate moduleRegistry map from modules array
      modules.forEach(module => {
        blobData.moduleRegistry[module.id] = module;
      });

      // 4. BLOB to localStorage
      localStorage.setItem('htmlBuilderData', JSON.stringify(blobData));

      console.log('✅ Blobber complete! Data in localStorage');

      return blobData;

    } catch (error) {
      console.error('❌ Blobber error:', error);
      throw error;
    }
  }

  // Get current blob data
  static getData() {
    const data = localStorage.getItem('htmlBuilderData');
    return data ? JSON.parse(data) : null;
  }

  // Update a module
  static updateModule(moduleId, updates) {
    const data = this.getData();
    if (!data) return false;

    const module = data.moduleRegistry[moduleId];
    if (!module) return false;

    // Store old state for undo (create a snapshot of changed fields)
    const oldModule = JSON.parse(JSON.stringify(module));

    // Update the module in moduleRegistry
    Object.assign(module, updates);

    // ALSO update the corresponding module in the modules array
    const moduleInArray = data.modules.find(m => m.id === moduleId);
    if (moduleInArray) {
      Object.assign(moduleInArray, updates);
    }

    data.metadata.lastModified = new Date().toISOString();

    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    // Record action for undo/redo (simplified: store full before/after for now)
    if (window.actionHistory) {
      // Determine what changed for better description
      const changedFields = Object.keys(updates).filter(key =>
        JSON.stringify(oldModule[key]) !== JSON.stringify(updates[key])
      );

      const description = changedFields.length > 0
        ? `Edited ${module.type} (${changedFields.join(', ')})`
        : `Edited ${module.type}`;

      window.actionHistory.record('edit', {
        moduleId: moduleId,
        oldModule: oldModule,
        newModule: JSON.parse(JSON.stringify(module)),
        moduleType: module.type
      }, description);
    }

    return true;
  }

  // Add a module
  static addModule(moduleData) {
    const data = this.getData();
    if (!data) return false;

    data.modules.push(moduleData);
    data.moduleRegistry[moduleData.id] = moduleData;
    data.metadata.lastModified = new Date().toISOString();

    localStorage.setItem('htmlBuilderData', JSON.stringify(data));
    return true;
  }
}