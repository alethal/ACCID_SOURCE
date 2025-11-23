// ============================================================================
// 📦 ACCID EXPORT MODAL COMPONENT - Reusable across all pages
// ============================================================================

class ACCIDExportModal {
    constructor(options = {}) {
        this.modalId = options.modalId || 'exportModal';
        this.statusCallback = options.statusCallback || this.defaultStatusCallback;
        this.apiEndpoint = options.apiEndpoint || '/api/utilities/export';
        this.defaultPath = options.defaultPath || '~/Downloads/ACCID_Export';
        
        this.init();
    }

    // ============================================================================
    // 🎨 CREATE MODAL HTML & CSS
    // ============================================================================

    init() {
        this.injectCSS();
        this.createModal();
        this.bindEvents();
    }

    injectCSS() {
        // Only inject if not already present
        if (document.getElementById('accid-export-modal-styles')) return;

        const style = document.createElement('style');
        style.id = 'accid-export-modal-styles';
        style.textContent = `
            /* 📦 ACCID Export Modal Styles */
            .accid-export-modal {
                display: none;
                position: fixed;
                z-index: 1000;
                left: 0;
                top: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.5);
            }

            .accid-export-modal-content {
                background-color: var(--card, #ffffff);
                margin: 10% auto;
                padding: 2rem;
                border-radius: 12px;
                width: 90%;
                max-width: 500px;
                border: 1px solid var(--border, #e2e8f0);
                box-shadow: 0 20px 25px rgba(0, 0, 0, 0.15);
            }

            .accid-export-modal-close {
                color: var(--muted, #64748b);
                float: right;
                font-size: 1.5rem;
                font-weight: bold;
                background: none;
                border: none;
                cursor: pointer;
                margin-top: -0.5rem;
                margin-right: -0.5rem;
                transition: color 0.2s;
            }

            .accid-export-modal-close:hover {
                color: var(--text, #1e293b);
            }

            .accid-export-form-group {
                margin-bottom: 1rem;
            }

            .accid-export-form-group label {
                display: block;
                margin-bottom: 0.5rem;
                font-weight: 500;
                color: var(--text, #1e293b);
            }

            .accid-export-form-group input,
            .accid-export-form-group select {
                width: 100%;
                padding: 0.75rem;
                border: 1px solid var(--border, #e2e8f0);
                border-radius: 6px;
                font-size: 1rem;
                font-family: inherit;
            }

            .accid-export-form-group input:focus,
            .accid-export-form-group select:focus {
                outline: none;
                border-color: var(--primary, #2563eb);
                box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
            }

            .accid-export-actions {
                display: flex;
                gap: 0.75rem;
                justify-content: flex-end;
                margin-top: 1.5rem;
            }

            .accid-export-btn {
                padding: 0.75rem 1.5rem;
                border-radius: 6px;
                border: none;
                font-weight: 500;
                cursor: pointer;
                font-size: 0.9rem;
                transition: all 0.2s;
            }

            .accid-export-btn-muted {
                background: var(--muted, #64748b);
                color: white;
            }

            .accid-export-btn-muted:hover {
                background: #475569;
            }

            .accid-export-btn-success {
                background: var(--success, #16a34a);
                color: white;
            }

            .accid-export-btn-success:hover {
                background: #15803d;
                transform: translateY(-1px);
            }

            .accid-export-btn:disabled {
                opacity: 0.6;
                cursor: not-allowed;
                transform: none !important;
            }
        `;
        document.head.appendChild(style);
    }

    createModal() {
        // Remove existing modal if present
        const existingModal = document.getElementById(this.modalId);
        if (existingModal) {
            existingModal.remove();
        }

        const modalHTML = `
            <div id="${this.modalId}" class="accid-export-modal">
                <div class="accid-export-modal-content">
                    <button class="accid-export-modal-close" onclick="window.AccidExport.close()">&times;</button>
                    <h3>📦 Export Project</h3>
                    <div class="accid-export-form-group">
                        <label for="${this.modalId}-project">Select Project:</label>
                        <select id="${this.modalId}-project">
                            <option value="">-- Select Project --</option>
                        </select>
                    </div>
                    <div class="accid-export-form-group">
                        <label for="${this.modalId}-path">Export Path:</label>
                        <input type="text" id="${this.modalId}-path" placeholder="/path/to/export/directory" value="${this.defaultPath}">
                    </div>
                    <div class="accid-export-actions">
                        <button onclick="window.AccidExport.close()" class="accid-export-btn accid-export-btn-muted">Cancel</button>
                        <button onclick="window.AccidExport.export()" class="accid-export-btn accid-export-btn-success" id="${this.modalId}-export-btn">📦 Export</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);
    }

    // ============================================================================
    // 🎯 MODAL FUNCTIONALITY
    // ============================================================================

    show() {
        this.updateProjectDropdown();
        document.getElementById(this.modalId).style.display = 'block';
    }

    close() {
        document.getElementById(this.modalId).style.display = 'none';
    }

    updateProjectDropdown() {
        const select = document.getElementById(`${this.modalId}-project`);
        select.innerHTML = '<option value="">-- Select Project --</option>';
        
        // Get all visible (non-deleted) project cards
        const visibleCards = document.querySelectorAll('.project-card:not(.deleted)');
        
        if (visibleCards.length === 0) {
            // Fallback: try to get projects from any data source
            const allCards = document.querySelectorAll('.project-card');
            allCards.forEach(card => this.addProjectOption(select, card));
        } else {
            visibleCards.forEach(card => this.addProjectOption(select, card));
        }
    }

    addProjectOption(select, card) {
        // Extract project ID from card class
        const classes = card.className.split(' ');
        const pid = classes.find(cls => 
            cls !== 'project-card' && 
            cls !== 'current-project' && 
            cls !== 'deleted' &&
            !cls.startsWith('status-')
        );
        
        if (pid) {
            const titleElement = card.querySelector('.project-title');
            const typeElement = card.querySelector('.project-type');
            
            const projectName = titleElement ? titleElement.textContent.replace('⭐ ', '') : pid;
            const projectType = typeElement ? typeElement.textContent : 'unknown';
            
            const option = document.createElement('option');
            option.value = pid;
            option.textContent = `${projectName} (${projectType})`;
            select.appendChild(option);
        }
    }

    async export() {
        const projectId = document.getElementById(`${this.modalId}-project`).value;
        const exportPath = document.getElementById(`${this.modalId}-path`).value;
        const exportBtn = document.getElementById(`${this.modalId}-export-btn`);
        
        if (!projectId || !exportPath) {
            this.statusCallback('Please select a project and export path', 'error');
            return;
        }
        
        // Disable button during export
        exportBtn.disabled = true;
        exportBtn.textContent = '📦 Exporting...';
        
        try {
            this.statusCallback('📦 Exporting project...', 'info');
            
            const response = await fetch(`${this.apiEndpoint}/${projectId}?export_path=${encodeURIComponent(exportPath)}`, {
                method: 'POST'
            });
            
            const result = await response.json();
            
            if (response.ok && result.success) {
                this.statusCallback(`✅ Project exported successfully! ${result.exported_files} files exported.`, 'success');
                this.close();
            } else {
                this.statusCallback(`❌ Export failed: ${result.error || 'Unknown error'}`, 'error');
            }
        } catch (error) {
            this.statusCallback(`❌ Export error: ${error.message}`, 'error');
        } finally {
            // Re-enable button
            exportBtn.disabled = false;
            exportBtn.textContent = '📦 Export';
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

function initACCIDExport(options = {}) {
    // Create global instance
    window.AccidExport = new ACCIDExportModal(options);
    
    // Return instance for chaining
    return window.AccidExport;
}

// ============================================================================
// 📤 EXPORT FOR MODULE SYSTEMS
// ============================================================================

// For ES6 modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ACCIDExportModal, initACCIDExport };
}

// For AMD
if (typeof define === 'function' && define.amd) {
    define([], function() {
        return { ACCIDExportModal, initACCIDExport };
    });
}