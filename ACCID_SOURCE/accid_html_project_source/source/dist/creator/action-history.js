// ACTION-BASED HISTORY - Photoshop-style undo/redo with TINY storage
// Only stores the ACTIONS, not full snapshots (100 bytes vs 10KB per entry!)

class ActionHistory {
    constructor() {
        this.actions = [];
        this.currentIndex = -1;
        this.maxActions = 500; // Can store way more actions than snapshots!

        // Load existing actions from sessionStorage
        this.loadFromSession();

        console.log('📜 Action History initialized');
    }

    loadFromSession() {
        try {
            const saved = sessionStorage.getItem('creatorActionHistory');
            if (saved) {
                const data = JSON.parse(saved);
                this.actions = data.actions || [];
                this.currentIndex = data.currentIndex || -1;
                console.log(`✅ Loaded ${this.actions.length} actions from session`);
            }
        } catch (error) {
            console.error('❌ Failed to load action history:', error);
        }
    }

    saveToSession() {
        try {
            const data = {
                actions: this.actions,
                currentIndex: this.currentIndex,
                timestamp: Date.now()
            };
            sessionStorage.setItem('creatorActionHistory', JSON.stringify(data));
        } catch (error) {
            console.error('❌ Failed to save action history:', error);
        }
    }

    // Record an action (TINY storage!)
    record(actionType, details, description) {
        // If we're not at the end, truncate future actions (like Photoshop)
        if (this.currentIndex < this.actions.length - 1) {
            this.actions = this.actions.slice(0, this.currentIndex + 1);
        }

        // Create action record
        const action = {
            type: actionType,     // 'add', 'edit', 'delete', 'move'
            details: details,     // Module data, field changes, etc.
            description: description || this.getDefaultDescription(actionType, details),
            timestamp: Date.now()
        };

        // Add to history
        this.actions.push(action);
        this.currentIndex = this.actions.length - 1;

        // Limit size
        if (this.actions.length > this.maxActions) {
            this.actions.shift();
            this.currentIndex--;
        }

        // Persist
        this.saveToSession();

        // Update UI
        this.refreshHistoryPanel();

        console.log(`📸 ${action.description} (${this.currentIndex + 1}/${this.actions.length})`);
    }

    // Generate default description
    getDefaultDescription(actionType, details) {
        switch(actionType) {
            case 'add':
                return `Added ${details.moduleType} module`;
            case 'edit':
                return `Edited ${details.moduleId}`;
            case 'delete':
                return `Deleted ${details.moduleType} module`;
            case 'move':
                return `Moved module`;
            default:
                return 'Action';
        }
    }

    // Undo - reverse the last action
    undo() {
        if (!this.canUndo()) return;

        const action = this.actions[this.currentIndex];
        this.reverseAction(action);
        this.currentIndex--;
        this.saveToSession();
        this.refreshHistoryPanel();

        console.log(`↩️ Undo: ${action.description}`);
    }

    // Redo - reapply the next action
    redo() {
        if (!this.canRedo()) return;

        this.currentIndex++;
        const action = this.actions[this.currentIndex];
        this.applyAction(action);
        this.saveToSession();
        this.refreshHistoryPanel();

        console.log(`↪️ Redo: ${action.description}`);
    }

    // Apply an action
    applyAction(action) {
        const builderData = HTMLModuleBlobber.getData();
        if (!builderData) return;

        switch(action.type) {
            case 'add':
                // Add module back
                builderData.modules.push(action.details.module);
                builderData.moduleRegistry[action.details.module.id] = action.details.module;
                break;

            case 'edit':
                // Reapply edit
                const module = builderData.moduleRegistry[action.details.moduleId];
                if (module && action.details.newModule) {
                    // Replace with new module state
                    Object.assign(module, action.details.newModule);
                    // Also update in modules array
                    const moduleInArray = builderData.modules.find(m => m.id === action.details.moduleId);
                    if (moduleInArray) {
                        Object.assign(moduleInArray, action.details.newModule);
                    }
                }
                break;

            case 'delete':
                // Remove module
                builderData.modules = builderData.modules.filter(m => m.id !== action.details.moduleId);
                delete builderData.moduleRegistry[action.details.moduleId];
                break;

            case 'move':
                // Reapply order change
                const moveModule = builderData.moduleRegistry[action.details.moduleId];
                if (moveModule) {
                    moveModule.order = action.details.newOrder;
                }
                break;
        }

        // Update localStorage
        localStorage.setItem('htmlBuilderData', JSON.stringify(builderData));

        // Re-render
        this.reRender();
    }

    // Reverse an action
    reverseAction(action) {
        const builderData = HTMLModuleBlobber.getData();
        if (!builderData) return;

        switch(action.type) {
            case 'add':
                // Remove the added module
                builderData.modules = builderData.modules.filter(m => m.id !== action.details.module.id);
                delete builderData.moduleRegistry[action.details.module.id];
                break;

            case 'edit':
                // Restore old module state
                const module = builderData.moduleRegistry[action.details.moduleId];
                if (module && action.details.oldModule) {
                    // Replace with old module state
                    Object.assign(module, action.details.oldModule);
                    // Also update in modules array
                    const moduleInArray = builderData.modules.find(m => m.id === action.details.moduleId);
                    if (moduleInArray) {
                        Object.assign(moduleInArray, action.details.oldModule);
                    }
                }
                break;

            case 'delete':
                // Restore deleted module
                builderData.modules.push(action.details.module);
                builderData.moduleRegistry[action.details.module.id] = action.details.module;
                break;

            case 'move':
                // Restore old order
                const moveModule = builderData.moduleRegistry[action.details.moduleId];
                if (moveModule) {
                    moveModule.order = action.details.oldOrder;
                }
                break;
        }

        // Update localStorage
        localStorage.setItem('htmlBuilderData', JSON.stringify(builderData));

        // Re-render
        this.reRender();
    }

    // Re-render the module container
    reRender() {
        const builderData = HTMLModuleBlobber.getData();
        const container = document.getElementById('moduleContainer');

        if (!container || !builderData) return;

        // Clear container
        container.innerHTML = '';

        // Sort and render modules
        const sortedModules = builderData.modules.sort((a, b) => a.order - b.order);

        sortedModules.forEach(module => {
            const html = window.renderModule(module, true);
            const wrapper = document.createElement('div');
            wrapper.innerHTML = html;
            container.appendChild(wrapper.firstElementChild);
        });

        // Re-attach event listeners if needed
        if (window.attachModuleListeners) {
            window.attachModuleListeners();
        }
    }

    canUndo() {
        return this.currentIndex >= 0;
    }

    canRedo() {
        return this.currentIndex < this.actions.length - 1;
    }

    // Jump to specific action index
    jumpTo(index) {
        if (index < -1 || index >= this.actions.length) return;

        // Determine direction
        if (index < this.currentIndex) {
            // Undo to index
            while (this.currentIndex > index) {
                this.undo();
            }
        } else if (index > this.currentIndex) {
            // Redo to index
            while (this.currentIndex < index) {
                this.redo();
            }
        }
    }

    // Update history panel UI
    refreshHistoryPanel() {
        const panel = document.getElementById('historyList');
        if (!panel) return;

        panel.innerHTML = '';

        // Show "Initial State" at top
        const initialItem = document.createElement('div');
        initialItem.className = 'history-item';
        if (this.currentIndex === -1) {
            initialItem.classList.add('active');
        }
        initialItem.innerHTML = `
            <div class="history-action">📄 Initial State</div>
        `;
        initialItem.addEventListener('click', () => this.jumpTo(-1));
        panel.appendChild(initialItem);

        // Show all actions
        this.actions.forEach((action, index) => {
            const item = document.createElement('div');
            item.className = 'history-item';

            if (index === this.currentIndex) {
                item.classList.add('active');
            }

            if (index > this.currentIndex) {
                item.classList.add('future');
            }

            const time = new Date(action.timestamp).toLocaleTimeString();

            item.innerHTML = `
                <div class="history-action">${action.description}</div>
                <div class="history-time">${time}</div>
            `;

            item.addEventListener('click', () => this.jumpTo(index));

            panel.appendChild(item);
        });

        // Update undo/redo buttons
        const undoBtn = document.getElementById('historyUndo');
        const redoBtn = document.getElementById('historyRedo');

        if (undoBtn) undoBtn.disabled = !this.canUndo();
        if (redoBtn) redoBtn.disabled = !this.canRedo();

        // Update history info
        const info = document.getElementById('historyInfo');
        if (info) {
            const bytes = JSON.stringify(this.actions).length;
            const kb = (bytes / 1024).toFixed(2);
            info.textContent = `${this.actions.length} actions • ${kb}KB`;
        }
    }

    // Clear history
    clear() {
        this.actions = [];
        this.currentIndex = -1;
        this.saveToSession();
        this.refreshHistoryPanel();
        console.log('🗑️ Action history cleared');
    }

    // Get storage info
    getStorageInfo() {
        const bytes = JSON.stringify(this.actions).length;
        return {
            actionCount: this.actions.length,
            currentIndex: this.currentIndex,
            bytes: bytes,
            kb: (bytes / 1024).toFixed(2),
            mb: (bytes / 1024 / 1024).toFixed(3)
        };
    }
}

// Create global instance
window.actionHistory = new ActionHistory();

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    const modifier = isMac ? e.metaKey : e.ctrlKey;

    if (modifier && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
            window.actionHistory.redo();
        } else {
            window.actionHistory.undo();
        }
    }
});

console.log('✅ action-history.js loaded');
console.log('⌨️ Shortcuts: Cmd/Ctrl+Z (undo), Cmd/Ctrl+Shift+Z (redo)');
