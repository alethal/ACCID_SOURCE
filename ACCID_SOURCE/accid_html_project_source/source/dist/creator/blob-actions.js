// BLOB ACTIONS - Save and reuse module groups (like Photoshop Actions!)
// Stores in accid_blotter.json for portability and sharing

class BlobActions {
    constructor() {
        this.blobs = {};
        this.loadBlobs();
    }

    async loadBlobs() {
        try {
            // Try to load from accid_blotter.json
            const response = await fetch('/accid_blotter.json');
            if (response.ok) {
                const blotter = await response.json();
                this.blobs = blotter.custom_blobs || {};
                console.log(`✅ Loaded ${Object.keys(this.blobs).length} custom blobs`);
            }
        } catch (error) {
            console.log('📦 No custom blobs found (new project?)');
            this.blobs = {};
        }

        // Also load from localStorage (session blobs)
        try {
            const sessionBlobs = localStorage.getItem('sessionBlobs');
            if (sessionBlobs) {
                const parsed = JSON.parse(sessionBlobs);
                this.blobs = {...this.blobs, ...parsed};
            }
        } catch (error) {
            console.error('Failed to load session blobs:', error);
        }

        this.refreshBlobPanel();
    }

    // Save selected modules as a blob
    async saveAsBlob(selectedModuleIds, name, description = '') {
        if (!name || selectedModuleIds.length === 0) {
            alert('Please provide a name and select at least one module');
            return false;
        }

        try {
            const builderData = HTMLModuleBlobber.getData();
            if (!builderData) throw new Error('No builder data found');

            // Get the selected modules
            const modules = selectedModuleIds.map(id => {
                const module = builderData.moduleRegistry[id];
                if (!module) return null;
                // Deep clone to avoid reference issues
                return JSON.parse(JSON.stringify(module));
            }).filter(m => m !== null);

            // Create blob
            const blob = {
                name: name,
                description: description,
                created: new Date().toISOString(),
                moduleCount: modules.length,
                modules: modules
            };

            // Store in memory
            this.blobs[name] = blob;

            // Save to localStorage (for session)
            localStorage.setItem('sessionBlobs', JSON.stringify(this.blobs));

            // Try to save to server (accid_blotter.json)
            await this.saveBlobsToServer();

            // Refresh UI
            this.refreshBlobPanel();

            // Record action
            if (window.actionHistory) {
                window.actionHistory.record('blob_created', {name, moduleCount: modules.length}, `Created blob: ${name}`);
            }

            console.log(`💾 Blob saved: ${name} (${modules.length} modules)`);
            return true;

        } catch (error) {
            console.error('Failed to save blob:', error);
            alert('Failed to save blob: ' + error.message);
            return false;
        }
    }

    // Insert a blob (add all its modules)
    async insertBlob(blobName) {
        const blob = this.blobs[blobName];
        if (!blob) {
            alert(`Blob not found: ${blobName}`);
            return false;
        }

        try {
            const builderData = HTMLModuleBlobber.getData();
            if (!builderData) throw new Error('No builder data found');

            // Get highest current order
            const maxOrder = Math.max(0, ...builderData.modules.map(m => m.order || 0));

            // Insert each module with new IDs
            const insertedIds = [];
            blob.modules.forEach((module, index) => {
                // Generate new ID
                const newId = `${module.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                const newModule = {
                    ...module,
                    id: newId,
                    order: maxOrder + index + 1
                };

                // Add to builder data
                builderData.modules.push(newModule);
                builderData.moduleRegistry[newId] = newModule;
                insertedIds.push(newId);
            });

            // Update localStorage
            localStorage.setItem('htmlBuilderData', JSON.stringify(builderData));

            // Re-render
            this.reRender();

            // Record action
            if (window.actionHistory) {
                window.actionHistory.record('blob_inserted', {
                    blobName,
                    moduleCount: blob.modules.length,
                    insertedIds
                }, `Inserted blob: ${blobName}`);
            }

            console.log(`✨ Blob inserted: ${blobName} (${blob.modules.length} modules)`);
            return true;

        } catch (error) {
            console.error('Failed to insert blob:', error);
            alert('Failed to insert blob: ' + error.message);
            return false;
        }
    }

    // Delete a blob
    async deleteBlob(blobName) {
        if (!confirm(`Delete blob "${blobName}"?`)) return;

        delete this.blobs[blobName];
        localStorage.setItem('sessionBlobs', JSON.stringify(this.blobs));
        await this.saveBlobsToServer();
        this.refreshBlobPanel();

        console.log(`🗑️ Blob deleted: ${blobName}`);
    }

    // Export blob as JSON file
    exportBlob(blobName) {
        const blob = this.blobs[blobName];
        if (!blob) return;

        const jsonStr = JSON.stringify(blob, null, 2);
        const dataBlob = new Blob([jsonStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `${blobName.replace(/\s+/g, '-')}.blob.json`;
        a.click();

        URL.revokeObjectURL(url);
        console.log(`📤 Blob exported: ${blobName}`);
    }

    // Import blob from JSON file
    async importBlob(file) {
        try {
            const text = await file.text();
            const blob = JSON.parse(text);

            // Validate blob structure
            if (!blob.name || !blob.modules || !Array.isArray(blob.modules)) {
                throw new Error('Invalid blob format');
            }

            // Store blob
            this.blobs[blob.name] = blob;
            localStorage.setItem('sessionBlobs', JSON.stringify(this.blobs));
            await this.saveBlobsToServer();
            this.refreshBlobPanel();

            console.log(`📥 Blob imported: ${blob.name}`);
            alert(`Blob imported: ${blob.name}`);

        } catch (error) {
            console.error('Failed to import blob:', error);
            alert('Failed to import blob: ' + error.message);
        }
    }

    // Save blobs to server (accid_blotter.json)
    async saveBlobsToServer() {
        // This will be handled by a server endpoint
        // For now, just store in localStorage
        console.log('💾 Blobs saved to session storage');
        // TODO: POST to /api/html-builder/save-blobs with this.blobs
    }

    // Re-render modules
    reRender() {
        const builderData = HTMLModuleBlobber.getData();
        const container = document.getElementById('moduleContainer');

        if (!container || !builderData) return;

        container.innerHTML = '';

        const sortedModules = builderData.modules.sort((a, b) => a.order - b.order);

        sortedModules.forEach(module => {
            const html = window.renderModule(module, true);
            const wrapper = document.createElement('div');
            wrapper.innerHTML = html;
            container.appendChild(wrapper.firstElementChild);
        });

        if (window.attachModuleListeners) {
            window.attachModuleListeners();
        }
    }

    // Refresh blob panel UI
    refreshBlobPanel() {
        const panel = document.getElementById('blobList');
        if (!panel) return;

        panel.innerHTML = '';

        const blobNames = Object.keys(this.blobs);

        if (blobNames.length === 0) {
            panel.innerHTML = '<div class="empty-state">No blobs saved yet. Select modules and click "Save as Blob".</div>';
            return;
        }

        blobNames.forEach(name => {
            const blob = this.blobs[name];
            const item = document.createElement('div');
            item.className = 'blob-item';

            item.innerHTML = `
                <div class="blob-info">
                    <div class="blob-name">✨ ${blob.name}</div>
                    <div class="blob-meta">${blob.moduleCount} modules • ${new Date(blob.created).toLocaleDateString()}</div>
                    ${blob.description ? `<div class="blob-description">${blob.description}</div>` : ''}
                </div>
                <div class="blob-actions">
                    <button class="btn-small" onclick="window.blobActions.insertBlob('${name}')">Insert</button>
                    <button class="btn-small" onclick="window.blobActions.exportBlob('${name}')">Export</button>
                    <button class="btn-small btn-danger" onclick="window.blobActions.deleteBlob('${name}')">Delete</button>
                </div>
            `;

            panel.appendChild(item);
        });
    }

    // Get currently selected modules (helper)
    getSelectedModules() {
        const selected = document.querySelectorAll('.module-wrapper.selected');
        return Array.from(selected).map(el => el.dataset.moduleId).filter(id => id);
    }
}

// Global instance
window.blobActions = new BlobActions();

// UI Handlers
document.addEventListener('DOMContentLoaded', () => {
    // Save as blob button
    const saveBlobBtn = document.getElementById('saveBlobBtn');
    if (saveBlobBtn) {
        saveBlobBtn.addEventListener('click', () => {
            const selected = window.blobActions.getSelectedModules();
            if (selected.length === 0) {
                alert('Please select at least one module first');
                return;
            }

            const name = prompt('Name your blob:');
            if (!name) return;

            const description = prompt('Description (optional):') || '';

            window.blobActions.saveAsBlob(selected, name, description);
        });
    }

    // Import blob button
    const importBlobBtn = document.getElementById('importBlobBtn');
    if (importBlobBtn) {
        importBlobBtn.addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json,.blob.json';
            input.onchange = (e) => {
                const file = e.target.files[0];
                if (file) window.blobActions.importBlob(file);
            };
            input.click();
        });
    }
});

console.log('✅ blob-actions.js loaded');
console.log('💡 Select modules and save as blobs for reuse!');
