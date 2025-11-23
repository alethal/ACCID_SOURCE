// ============================================================================
// 🗑️ ACCID TRASH MODAL COMPONENT - Reusable across all pages
// ============================================================================

class ACCIDTrashModal {
    constructor(options = {}) {
        this.modalId = options.modalId || 'trashModal';
        this.statusCallback = options.statusCallback || this.defaultStatusCallback;
        this.apiEndpoint = options.apiEndpoint || '/api/trash';
        
        this.init();
    }

    // ============================================================================
    // 🎨 CREATE MODAL HTML & CSS
    // ============================================================================

    init() {
        this.injectCSS();
        this.bindEvents();
    }

    injectCSS() {
        // Only inject if not already present
        if (document.getElementById('accid-trash-modal-styles')) return;

        const style = document.createElement('style');
        style.id = 'accid-trash-modal-styles';
        style.textContent = `
            /* 🗑️ ACCID Trash Modal Styles */
            .accid-trash-modal {
                display: none;
                position: fixed;
                z-index: 1000;
                left: 0;
                top: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.5);
            }

            .accid-trash-modal-content {
                background-color: var(--card, #ffffff);
                margin: 5% auto;
                padding: 2rem;
                border-radius: 12px;
                width: 90%;
                max-width: 700px;
                max-height: 80vh;
                overflow-y: auto;
                border: 1px solid var(--border, #e2e8f0);
                box-shadow: 0 20px 25px rgba(0, 0, 0, 0.15);
            }

            .accid-trash-modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 1.5rem;
            }

            .accid-trash-modal-header h2 {
                margin: 0;
                color: var(--text, #1e293b);
            }

            .accid-trash-modal-close {
                color: var(--muted, #64748b);
                font-size: 1.5rem;
                font-weight: bold;
                background: none;
                border: none;
                cursor: pointer;
                transition: color 0.2s;
            }

            .accid-trash-modal-close:hover {
                color: var(--text, #1e293b);
            }

            .accid-trash-empty-state {
                text-align: center;
                padding: 3rem 1rem;
                color: var(--muted, #64748b);
            }

            .accid-trash-empty-icon {
                font-size: 3rem;
                margin-bottom: 1rem;
            }

            .accid-trash-actions-header {
                margin-bottom: 1.5rem;
            }

            .accid-trash-item {
                border: 1px solid var(--border, #e2e8f0);
                border-radius: 8px;
                padding: 1rem;
                margin-bottom: 0.75rem;
                display: flex;
                justify-content: space-between;
                align-items: center;
                transition: box-shadow 0.2s;
            }

            .accid-trash-item:hover {
                box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
            }

            .accid-trash-item-info {
                flex-grow: 1;
            }

            .accid-trash-item-title {
                font-weight: 600;
                color: var(--text, #1e293b);
                margin-bottom: 0.25rem;
            }

            .accid-trash-item-meta {
                font-size: 0.875rem;
                color: var(--muted, #64748b);
            }

            .accid-trash-item-actions {
                display: flex;
                gap: 0.5rem;
                flex-shrink: 0;
                margin-left: 1rem;
            }

            .accid-trash-btn {
                padding: 0.5rem 0.75rem;
                border-radius: 6px;
                border: none;
                font-weight: 500;
                cursor: pointer;
                font-size: 0.8rem;
                transition: all 0.2s;
            }

            .accid-trash-btn-restore {
                background: var(--success, #16a34a);
                color: white;
            }

            .accid-trash-btn-restore:hover {
                background: #15803d;
                transform: translateY(-1px);
            }

            .accid-trash-btn-delete {
                background: #ef4444;
                color: white;
            }

            .accid-trash-btn-delete:hover {
                background: #dc2626;
                transform: translateY(-1px);
            }

            .accid-trash-btn-empty {
                background: #ef4444;
                color: white;
                padding: 0.5rem 1rem;
                font-size: 0.9rem;
            }

            .accid-trash-btn-empty:hover {
                background: #dc2626;
                transform: translateY(-1px);
            }

            .accid-trash-btn:disabled {
                opacity: 0.6;
                cursor: not-allowed;
                transform: none !important;
            }

            .accid-trash-loading {
                text-align: center;
                padding: 2rem;
                color: var(--muted, #64748b);
            }
        `;
        document.head.appendChild(style);
    }

    // ============================================================================
    // 🎯 MODAL FUNCTIONALITY
    // ============================================================================

    async show() {
        this.createModal();
        await this.loadTrashItems();
        document.getElementById(this.modalId).style.display = 'block';
    }

    close() {
        const modal = document.getElementById(this.modalId);
        if (modal) {
            modal.style.display = 'none';
        }
    }

    createModal() {
        // Remove existing modal if present
        const existingModal = document.getElementById(this.modalId);
        if (existingModal) {
            existingModal.remove();
        }

        const modalHTML = `
            <div id="${this.modalId}" class="accid-trash-modal">
                <div class="accid-trash-modal-content">
                    <div class="accid-trash-modal-header">
                        <h2 id="${this.modalId}-title">🗑️ Loading Trash...</h2>
                        <button class="accid-trash-modal-close" onclick="window.AccidTrash.close()">&times;</button>
                    </div>
                    <div id="${this.modalId}-content" class="accid-trash-loading">
                        Loading trash items...
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    async loadTrashItems() {
        const titleElement = document.getElementById(`${this.modalId}-title`);
        const contentElement = document.getElementById(`${this.modalId}-content`);

        try {
            const response = await fetch(this.apiEndpoint);
            if (!response.ok) {
                throw new Error('Failed to load trash');
            }

            const data = await response.json();
            const trashItems = data.trash_items || [];

            // Update title with count
            titleElement.textContent = `🗑️ Trash (${trashItems.length} items)`;

            if (trashItems.length === 0) {
                contentElement.innerHTML = this.renderEmptyState();
            } else {
                contentElement.innerHTML = this.renderTrashItems(trashItems);
            }

        } catch (error) {
            titleElement.textContent = '🗑️ Trash (Error)';
            contentElement.innerHTML = `
                <div class="accid-trash-empty-state">
                    <div class="accid-trash-empty-icon">❌</div>
                    <h3>Error Loading Trash</h3>
                    <p>${error.message}</p>
                </div>
            `;
            this.statusCallback(`❌ Failed to load trash: ${error.message}`, 'error');
        }
    }

    renderEmptyState() {
        return `
            <div class="accid-trash-empty-state">
                <div class="accid-trash-empty-icon">🗑️</div>
                <h3>Trash is empty</h3>
                <p>No projects in trash</p>
            </div>
        `;
    }

    renderTrashItems(trashItems) {
        const emptyAllButton = `
            <div class="accid-trash-actions-header">
                <button onclick="window.AccidTrash.emptyAllTrash()" class="accid-trash-btn accid-trash-btn-empty">
                    🧹 Empty All Trash
                </button>
            </div>
        `;

        const itemsHTML = trashItems.map(item => {
            const trashedDate = item.trashed_at !== 'unknown' ? 
                new Date(item.trashed_at).toLocaleDateString() : 
                'Unknown date';

            return `
                <div class="accid-trash-item">
                    <div class="accid-trash-item-info">
                        <div class="accid-trash-item-title">${item.project_name}</div>
                        <div class="accid-trash-item-meta">
                            ${item.project_type} • PID: ${item.pid} • Trashed: ${trashedDate}
                        </div>
                    </div>
                    <div class="accid-trash-item-actions">
                        <button onclick="window.AccidTrash.restoreProject('${item.pid}')" 
                                class="accid-trash-btn accid-trash-btn-restore">
                            ♻️ Restore
                        </button>
                        <button onclick="window.AccidTrash.permanentlyDelete('${item.pid}')" 
                                class="accid-trash-btn accid-trash-btn-delete">
                            💀 Delete Forever
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        return emptyAllButton + itemsHTML;
    }

    // ============================================================================
    // 🔥 TRASH ACTIONS
    // ============================================================================

    async restoreProject(pid) {
        try {
            const response = await fetch(`/api/project/${pid}/restore`, {
                method: 'POST'
            });

            const data = await response.json();

            if (data.success) {
                this.statusCallback(`♻️ Project "${data.pid}" restored successfully`, 'success');
                this.close();
                
                // Refresh page to show restored project
                setTimeout(() => window.location.reload(), 1000);
            } else {
                throw new Error(data.error || 'Restore failed');
            }
        } catch (error) {
            this.statusCallback(`❌ Failed to restore: ${error.message}`, 'error');
        }
    }

    async permanentlyDelete(pid) {
        if (!confirm(`PERMANENTLY DELETE "${pid}"?\n\n⚠️ This action CANNOT be undone!\nAll files, keys, and deployments will be lost forever.`)) {
            return;
        }

        try {
            const response = await fetch(`/api/project/${pid}/permanent`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                this.statusCallback(`💀 Project "${data.pid}" permanently deleted`, 'success');
                // Refresh trash modal
                await this.loadTrashItems();
                
                // Update trash count if callback exists
                if (window.updateTrashCount && typeof window.updateTrashCount === 'function') {
                    window.updateTrashCount();
                }
            } else {
                throw new Error(data.error || 'Permanent deletion failed');
            }
        } catch (error) {
            this.statusCallback(`❌ Failed to permanently delete: ${error.message}`, 'error');
        }
    }

    async emptyAllTrash() {
        if (!confirm(`EMPTY ALL TRASH?\n\n⚠️ This will PERMANENTLY DELETE all trashed projects!\nThis action CANNOT be undone!`)) {
            return;
        }

        try {
            const response = await fetch('/api/trash/empty', {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                this.statusCallback(`🧹 Trash emptied - ${data.deleted_count} projects permanently deleted`, 'success');
                this.close();
                
                // Update trash count if callback exists
                if (window.updateTrashCount && typeof window.updateTrashCount === 'function') {
                    window.updateTrashCount();
                }
            } else {
                throw new Error(data.error || 'Empty trash failed');
            }
        } catch (error) {
            this.statusCallback(`❌ Failed to empty trash: ${error.message}`, 'error');
        }
    }

    bindEvents() {
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            const modal = document.getElementById(this.modalId);
            if (e.target === modal) {
                this.close();
            }
        });

        // Close modal with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.close();
            }
        });
    }

    // ============================================================================
    // 📱 DEFAULT STATUS CALLBACK
    // ============================================================================

    defaultStatusCallback(message, type) {
        // Fallback status display - can be overridden
        console.log(`${type.toUpperCase()}: ${message}`);
        
        // Try to use existing status display if available
        if (window.showStatus && typeof window.showStatus === 'function') {
            window.showStatus(message, type);
        } else {
            // Simple alert fallback
            alert(message);
        }
    }
}

// ============================================================================
// 🌍 GLOBAL INITIALIZATION HELPER
// ============================================================================

function initACCIDTrash(options = {}) {
    // Create global instance
    window.AccidTrash = new ACCIDTrashModal(options);
    
    // Return instance for chaining
    return window.AccidTrash;
}

// ============================================================================
// 📤 EXPORT FOR MODULE SYSTEMS
// ============================================================================

// For ES6 modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ACCIDTrashModal, initACCIDTrash };
}

// For AMD
if (typeof define === 'function' && define.amd) {
    define([], function() {
        return { ACCIDTrashModal, initACCIDTrash };
    });
}