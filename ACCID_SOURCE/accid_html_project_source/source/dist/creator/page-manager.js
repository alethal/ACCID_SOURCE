// page-manager.js - Multi-page management system

class PageManager {
    constructor() {
        this.pages = {};
        this.currentPageId = 'index';
        this.projectName = null;
    }

    async init() {
        console.log('📄 Initializing Page Manager...');

        // Get project name from blotter (dev_project = sanitized version)
        await this.loadProjectName();

        // Load pages from localStorage or create default
        await this.loadPages();

        // Setup event listeners
        this.setupEventListeners();

        // Load current page
        this.switchToPage(this.currentPageId);

        console.log('✅ Page Manager ready!');
    }

    async loadProjectName() {
        try {
            const blotter = await fetch('/accid_blotter.json').then(r => r.json()).catch(() => ({}));
            // Use dev_project (sanitized) instead of project_name (human-friendly)
            this.projectName = blotter.dev_project || 'html-project';
            console.log(`📛 Project name (dev): ${this.projectName}`);
        } catch (error) {
            console.warn('⚠️ Could not load project name, using default');
            this.projectName = 'html-project';
        }
    }

    async loadPages() {
        // First try localStorage (working session)
        let stored = localStorage.getItem('htmlBuilderPages');

        if (stored) {
            this.pages = JSON.parse(stored);
            console.log(`📚 Loaded ${Object.keys(this.pages).length} pages from localStorage (working session)`);
        } else {
            // No localStorage, load from accid_dropper.json
            try {
                const dropper = await fetch('/accid_dropper.json').then(r => r.json()).catch(() => null);

                if (dropper && dropper.html_builder && dropper.html_builder.pages) {
                    this.pages = dropper.html_builder.pages;
                    this.currentPageId = dropper.html_builder.current_page || 'index';
                    console.log(`📦 Loaded ${Object.keys(this.pages).length} pages from accid_dropper.json`);
                } else {
                    // No dropper data, create default
                    this.pages = {
                        index: {
                            id: 'index',
                            name: 'Home',
                            slug: 'index.html',
                            title: 'Welcome to My Site',
                            description: 'This is my awesome homepage',
                            modules: []
                        }
                    };
                    console.log('✨ Created default home page');
                }
            } catch (error) {
                console.warn('⚠️ Could not load from dropper, using default', error);
                this.pages = {
                    index: {
                        id: 'index',
                        name: 'Home',
                        slug: 'index.html',
                        title: 'Welcome to My Site',
                        description: 'This is my awesome homepage',
                        modules: []
                    }
                };
            }

            // Save to localStorage for working session
            this.savePages();
        }

        // Update the page select dropdown
        this.renderPageSelect();
    }

    savePages() {
        localStorage.setItem('htmlBuilderPages', JSON.stringify(this.pages));
        console.log('💾 Pages saved to localStorage');
    }

    async savePagesToDropper() {
        try {
            // Save current page's modules first
            if (this.currentPageId && this.pages[this.currentPageId]) {
                const builderData = HTMLModuleBlobber.getData();
                if (builderData) {
                    this.pages[this.currentPageId].modules = builderData.modules || [];
                }
            }

            const payload = {
                pages: this.pages,
                current_page: this.currentPageId
            };

            const response = await fetch('/api/html-builder/save-pages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success) {
                console.log('✅ Pages saved to dropper and synced to blotter');
                return true;
            } else {
                console.error('❌ Failed to save pages:', result.error);
                return false;
            }
        } catch (error) {
            console.error('❌ Error saving pages to dropper:', error);
            return false;
        }
    }

    renderPageSelect() {
        const select = document.getElementById('pageSelect');
        if (!select) return;

        select.innerHTML = '';

        Object.values(this.pages).forEach(page => {
            const option = document.createElement('option');
            option.value = page.id;
            option.textContent = page.name;
            select.appendChild(option);
        });

        select.value = this.currentPageId;
    }

    setupEventListeners() {
        // Page select change
        const pageSelect = document.getElementById('pageSelect');
        if (pageSelect) {
            pageSelect.addEventListener('change', (e) => {
                this.switchToPage(e.target.value);
            });
        }

        // Toggle settings panel
        const toggleBtn = document.getElementById('togglePageSettings');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.toggleSettingsPanel();
            });
        }

        // Save settings
        const saveBtn = document.getElementById('savePageSettings');
        if (saveBtn) {
            saveBtn.addEventListener('click', () => {
                this.savePageSettings();
            });
        }

        // New page button
        const newPageBtn = document.getElementById('newPageBtn');
        if (newPageBtn) {
            newPageBtn.addEventListener('click', () => {
                this.createNewPage();
            });
        }

        // Delete page button
        const deletePageBtn = document.getElementById('deletePageBtn');
        if (deletePageBtn) {
            deletePageBtn.addEventListener('click', () => {
                this.deletePage();
            });
        }

        // Export button
        const exportBtn = document.getElementById('exportPages');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                this.exportPagesToHTML();
            });
        }

        // Close settings when clicking outside
        document.addEventListener('click', (e) => {
            const panel = document.getElementById('pageSettingsPanel');
            const toggleBtn = document.getElementById('togglePageSettings');

            if (panel &&
                panel.style.display === 'block' &&
                !panel.contains(e.target) &&
                e.target !== toggleBtn) {
                panel.style.display = 'none';
            }
        });
    }

    toggleSettingsPanel() {
        const panel = document.getElementById('pageSettingsPanel');
        if (!panel) return;

        if (panel.style.display === 'none' || !panel.style.display) {
            panel.style.display = 'block';
            this.loadPageSettings();
        } else {
            panel.style.display = 'none';
        }
    }

    loadPageSettings() {
        const page = this.pages[this.currentPageId];
        if (!page) return;

        document.getElementById('pageTitle').value = page.title || '';
        document.getElementById('pageSlug').value = page.slug || '';
        document.getElementById('pageDescription').value = page.description || '';
    }

    savePageSettings() {
        const page = this.pages[this.currentPageId];
        if (!page) return;

        page.title = document.getElementById('pageTitle').value;
        page.slug = document.getElementById('pageSlug').value;
        page.description = document.getElementById('pageDescription').value;
        page.name = page.title || page.id; // Use title as display name

        this.savePages();
        this.renderPageSelect();

        // Close settings panel
        document.getElementById('pageSettingsPanel').style.display = 'none';

        console.log('✅ Page settings saved:', page);
    }

    switchToPage(pageId) {
        console.log(`🔄 Switching to page: ${pageId}`);

        const page = this.pages[pageId];
        if (!page) {
            console.error(`❌ Page not found: ${pageId}`);
            return;
        }

        // Save current page modules before switching
        if (this.currentPageId && this.pages[this.currentPageId]) {
            const builderData = HTMLModuleBlobber.getData();
            if (builderData) {
                // CRITICAL FIX: Only save modules that belong to THIS page
                // Don't save global modules (showOnAllPages) that were injected from other pages
                const currentPageOriginalModules = this.pages[this.currentPageId].modules || [];
                const originalModuleIds = new Set(currentPageOriginalModules.map(m => m.id));

                // Filter: keep modules that either:
                // 1. Originally belonged to this page, OR
                // 2. Were newly added during this session (not in original list)
                const modulesToSave = builderData.modules.filter(m => {
                    // If it's a global module from another page, don't save it here
                    if (m.showOnAllPages && !originalModuleIds.has(m.id)) {
                        return false; // Skip - this is an injected global module
                    }
                    return true; // Keep - either belongs here or is new
                });

                this.pages[this.currentPageId].modules = modulesToSave;
                this.savePages(); // Save after updating modules
            }
        }

        this.currentPageId = pageId;

        // ✅ Gather global modules (showOnAllPages) from ALL pages
        let globalModules = [];
        Object.values(this.pages).forEach(p => {
            if (p.modules) {
                const pageGlobals = p.modules.filter(m => m.showOnAllPages === true);
                console.log(`🔍 Page "${p.name}" has ${pageGlobals.length} global modules:`, pageGlobals.map(m => `${m.type} (${m.id})`));
                pageGlobals.forEach(gm => {
                    // Avoid duplicates
                    if (!globalModules.find(existing => existing.id === gm.id)) {
                        globalModules.push(gm);
                    }
                });
            }
        });

        // Combine page-specific modules with global modules
        let allModules = [...(page.modules || [])];

        console.log(`📄 Page "${page.name}" has ${page.modules ? page.modules.length : 0} page-specific modules`);
        console.log(`🌐 Found ${globalModules.length} total global modules to inject:`, globalModules.map(m => `${m.type} (${m.id})`));

        // Add global modules that aren't already on this page
        globalModules.forEach(gm => {
            if (!allModules.find(m => m.id === gm.id)) {
                allModules.push(gm);
                console.log(`  ✅ Injected global ${gm.type} module: ${gm.id}`);
            } else {
                console.log(`  ⏭️  Skipped global ${gm.type} (already on this page): ${gm.id}`);
            }
        });

        console.log(`📊 Total modules for page "${page.name}": ${allModules.length}`);

        // Load page modules into builder
        const blobData = {
            metadata: {
                projectName: this.projectName, // Using dev_project here
                projectType: 'html',
                lastModified: new Date().toISOString(),
                blobVersion: '1.0'
            },
            modules: allModules,
            settings: {},
            moduleRegistry: {}
        };

        // Build registry
        allModules.forEach(module => {
            blobData.moduleRegistry[module.id] = module;
        });

        // Save to localStorage for the builder
        localStorage.setItem('htmlBuilderData', JSON.stringify(blobData));

        // Update page select
        document.getElementById('pageSelect').value = pageId;

        // Re-render modules
        if (window.ACCID_EDIT_MODE && typeof renderModulesForEditing === 'function') {
            const builderData = HTMLModuleBlobber.getData();
            renderModulesForEditing(builderData);
        }

        console.log(`✅ Switched to ${page.name}`);
    }

    createNewPage() {
        const pageName = prompt('📄 Enter page name:', 'About');
        if (!pageName) return;

        const pageId = pageName.toLowerCase().replace(/\s+/g, '-');
        const pageSlug = `${pageId}.html`;

        if (this.pages[pageId]) {
            alert('❌ A page with this name already exists!');
            return;
        }

        // CRITICAL: Save current page modules BEFORE creating new page (fixes race condition)
        if (this.currentPageId && this.pages[this.currentPageId]) {
            const builderData = HTMLModuleBlobber.getData();
            if (builderData) {
                // Only save modules that belong to THIS page
                // Don't save global modules (showOnAllPages) that were injected from other pages
                const currentPageOriginalModules = this.pages[this.currentPageId].modules || [];
                const originalModuleIds = new Set(currentPageOriginalModules.map(m => m.id));

                const modulesToSave = builderData.modules.filter(m => {
                    // If it's a global module from another page, don't save it here
                    if (m.showOnAllPages && !originalModuleIds.has(m.id)) {
                        return false;
                    }
                    return true;
                });

                this.pages[this.currentPageId].modules = modulesToSave;
                console.log(`💾 Saved ${modulesToSave.length} modules from current page before creating new page`);
            }
        }

        // Create new page with EMPTY modules
        // Global modules will be injected by switchToPage()
        this.pages[pageId] = {
            id: pageId,
            name: pageName,
            slug: pageSlug,
            title: pageName,
            description: `${pageName} page`,
            modules: []
        };

        this.savePages();
        this.renderPageSelect();
        this.switchToPage(pageId);

        console.log(`✨ Created new page: ${pageName}`);
    }

    deletePage() {
        const currentPage = this.pages[this.currentPageId];

        // Prevent deleting the index page
        if (this.currentPageId === 'index') {
            alert('❌ Cannot delete the home page (index)!');
            return;
        }

        // Prevent deleting if it's the only page
        if (Object.keys(this.pages).length <= 1) {
            alert('❌ Cannot delete the only page!');
            return;
        }

        // Confirm deletion
        if (!confirm(`🗑️ Delete "${currentPage.name}"?\n\nThis cannot be undone.`)) {
            return;
        }

        // Delete the page
        delete this.pages[this.currentPageId];

        // Save changes
        this.savePages();

        // Switch to index page
        this.renderPageSelect();
        this.switchToPage('index');

        // Close settings panel
        document.getElementById('pageSettingsPanel').style.display = 'none';

        console.log(`🗑️ Deleted page: ${currentPage.name}`);
        alert(`✅ Page "${currentPage.name}" deleted!`);
    }

    getCurrentPage() {
        return this.pages[this.currentPageId];
    }

    getAllPages() {
        return this.pages;
    }

    async exportPagesToHTML() {
        try {
            console.log('📦 Starting export to static HTML...');

            // Save current page modules first
            if (this.currentPageId && this.pages[this.currentPageId]) {
                const builderData = HTMLModuleBlobber.getData();
                if (builderData) {
                    this.pages[this.currentPageId].modules = builderData.modules || [];
                }
            }

            const payload = {
                pages: this.pages,
                project_name: this.projectName
            };

            const response = await fetch('/api/html-builder/export-pages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (result.success) {
                alert(`✅ Export successful! Generated ${result.files_created} HTML files.\n\nFiles saved to: ${result.export_path}`);
                console.log('✅ Export complete:', result);
                return true;
            } else {
                alert(`❌ Export failed: ${result.error}`);
                console.error('❌ Export failed:', result.error);
                return false;
            }
        } catch (error) {
            alert(`❌ Export error: ${error.message}`);
            console.error('❌ Error exporting pages:', error);
            return false;
        }
    }
}

// Initialize page manager when in edit mode
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        if (window.ACCID_EDIT_MODE) {
            window.pageManager = new PageManager();
            window.pageManager.init();
        }
    });
} else {
    if (window.ACCID_EDIT_MODE) {
        window.pageManager = new PageManager();
        window.pageManager.init();
    }
}
