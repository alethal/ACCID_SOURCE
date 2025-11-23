class ModuleRegistry {
  constructor() {
    this.modules = {};
    this.loadCoreModules();
  }

  // Load built-in core modules
  loadCoreModules() {
    this.register('text', TextModule);
    this.register('image', ImageModule);
    this.register('waypoint-image', WaypointImageModule);
    this.register('button', ButtonModule);
    this.register('link', LinkModule);
    this.register('row', RowModule);
    this.register('section', SectionModule);
    this.register('navigation', NavigationModule);
    this.register('form', FormModule);
    this.register('code-screenshot', CodeScreenshotModule);

    console.log('✅ Core modules loaded');
  }

  // Register a module
  register(type, moduleDefinition) {
    // Validate module has required methods
    if (!moduleDefinition.type || !moduleDefinition.create || !moduleDefinition.render) {
      console.error(`Invalid module: ${type}`, moduleDefinition);
      return false;
    }

    this.modules[type] = moduleDefinition;
    console.log(`✅ Registered module: ${type}`);
    return true;
  }

  // Get a module by type
  get(type) {
    return this.modules[type];
  }

  // Get all registered modules
  getAll() {
    return this.modules;
  }

  // Get all module types (for dropdown, palette, etc.)
  getTypes() {
    return Object.keys(this.modules);
  }

  // Load external module from URL
  async loadExternal(url) {
    try {
      console.log(`📦 Loading external module: ${url}`);

      // Dynamically import the module
      const module = await import(url);

      // Module should export a default object with our pattern
      if (module.default) {
        this.register(module.default.type, module.default);
        return true;
      }

      console.error('Module does not export default');
      return false;

    } catch (error) {
      console.error(`Failed to load module from ${url}:`, error);
      return false;
    }
  }



  // Auto-discover modules from config
  async autoDiscover() {
    try {
      // Check accid_dropper for custom modules - the web server cannot get blotter
      const response = await fetch('/accid_dropper.json');

      // Skip if file doesn't exist (template mode)
      if (!response.ok) {
        console.log('📦 No accid_dropper.json found (template mode - using core modules only)');
        return;
      }

      // Check if response is actually JSON
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        console.log('📦 No accid_dropper.json found (template mode - using core modules only)');
        return;
      }

      const dropper = await response.json();

      // Load admin modules if they exist
      if (dropper.admin_modules) {
        for (const [moduleId, config] of Object.entries(dropper.admin_modules)) {
          if (config.enabled) {
            const modulePath = `/admin-panels/${moduleId}.js`;
            await this.loadAdminModule(moduleId, modulePath, config);
          }
        }
      }

      // Load custom user modules if they exist
      if (dropper.custom_modules) {
        for (const [moduleId, config] of Object.entries(dropper.custom_modules)) {
          if (config.enabled) {
            const modulePath = config.path || `/custom-modules/${moduleId}.js`;
            await this.loadExternal(modulePath);
          }
        }
      }

    } catch (error) {
      console.error('Auto-discovery failed:', error);
    }
  }

  // Special handler for admin modules (they might need adapters)
  async loadAdminModule(moduleId, path, config) {
    try {
      console.log(`🔧 Loading admin module: ${moduleId}`);

      // Admin modules might not follow our pattern exactly
      // So we create an ADAPTER
      const adminModule = {
        type: `admin-${moduleId}`,

        create: (options = {}) => ({
          id: `admin-${moduleId}-${Date.now()}`,
          type: `admin-${moduleId}`,
          config: config,
          order: options.order || 0,
          disabledFields: []
        }),

        render: (data) => {
          // Admin modules render as iframes or embedded panels
          return `
            <div class="module-admin" data-module-id="${data.id}">
              <div class="admin-panel-container">
                <h3>${config.name}</h3>
                <p>${config.description}</p>
                <iframe src="/admin-panels/${moduleId}.html"
                        style="width: 100%; min-height: 400px; border: 1px solid #ddd; border-radius: 4px;">
                </iframe>
              </div>
            </div>
          `;
        }
      };

      this.register(adminModule.type, adminModule);
      return true;

    } catch (error) {
      console.error(`Failed to load admin module ${moduleId}:`, error);
      return false;
    }
  }
}

/**
 * MODULE TYPE REGISTRY (Global Instance)
 *
 * This stores the DEFINITIONS/CLASSES for each module type.
 * Example: TextModule, ImageModule, ButtonModule, etc.
 *
 * DO NOT CONFUSE WITH: data.moduleRegistry (which stores module INSTANCES by ID)
 *
 * Usage:
 * - moduleRegistry.get('text') → Returns TextModule definition
 * - moduleRegistry.get('text').create() → Creates a new text module instance
 * - moduleRegistry.get('text').render(data) → Renders a text module
 */
window.moduleRegistry = new ModuleRegistry();

// Note: window.renderModule is defined in index.html inline script
// This allows it to be available immediately when page-renderer.js loads

// Helper: Get module from localStorage
function getModule(moduleId) {
  const data = HTMLModuleBlobber.getData();
  return data ? data.moduleRegistry[moduleId] : null;
}

// Helper: Create new module
function createModule(type, ...args) {
  const moduleType = window.moduleRegistry.get(type);
  if (!moduleType) {
    console.error(`Unknown module type: ${type}`);
    return null;
  }
  return moduleType.create(...args);
}

// Debug logging
console.log('📦 module-registry.js loaded');
console.log('✅ window.renderModule:', typeof window.renderModule);
console.log('✅ window.moduleRegistry:', typeof window.moduleRegistry);