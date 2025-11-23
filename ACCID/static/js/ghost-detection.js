/**
 * ACCID Ghost Detection
 * Checks for localStorage backups when creating projects with the same name
 * Offers restoration before proceeding with new project creation
 */

class GhostDetector {
    constructor() {
        this.storage = window.ACCIDStorage;
        if (!this.storage) {
            console.warn('ACCIDStorage not loaded - ghost detection disabled');
        }
    }

    /**
     * Check if ghost data exists and show restoration modal if found
     * Returns: Promise<boolean> - true if should proceed, false if canceled
     */
    async checkBeforeCreate(projectName) {
        if (!this.storage) return true;

        const ghostInfo = this.storage.getGhostInfo(projectName);

        if (!ghostInfo) {
            // No ghost data found - proceed normally
            return true;
        }

        // Ghost data found! Show restoration modal
        return this.showGhostModal(ghostInfo);
    }

    /**
     * Show modal offering to restore ghost data
     */
    showGhostModal(ghostInfo) {
        return new Promise((resolve) => {
            const modal = this.createGhostModal(ghostInfo, resolve);
            document.body.appendChild(modal);
            modal.style.display = 'flex';
        });
    }

    /**
     * Create the ghost detection modal
     */
    createGhostModal(ghostInfo, resolve) {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0; left: 0;
            width: 100%; height: 100%;
            background: rgba(0,0,0,0.8);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
        `;

        const sizeKB = (ghostInfo.dataSize / 1024).toFixed(2);

        modal.innerHTML = `
            <div style="
                background: #2a2a2a;
                padding: 30px;
                border-radius: 12px;
                max-width: 500px;
                border: 2px solid #4CAF50;
            ">
                <h2 style="color: #4CAF50; margin-bottom: 20px;">
                    💾 Previous Version Found!
                </h2>

                <p style="color: #e0e0e0; margin-bottom: 20px;">
                    We found a previous version of "<strong>${ghostInfo.projectName}</strong>"
                    saved in your browser's localStorage.
                </p>

                <div style="background: #333; padding: 15px; border-radius: 6px; margin-bottom: 20px;">
                    <div style="color: #888; font-size: 14px;">Last saved</div>
                    <div style="color: #fff; font-size: 16px;">${ghostInfo.lastSaved}</div>
                    <div style="color: #888; font-size: 12px; margin-top: 10px;">
                        Size: ${sizeKB} KB | Version: ${ghostInfo.version}
                    </div>
                </div>

                <p style="color: #ccc; font-size: 14px; margin-bottom: 30px;">
                    This backup might contain work you thought was lost. What would you like to do?
                </p>

                <div style="display: flex; gap: 10px; justify-content: flex-end;">
                    <button id="ghost-delete" style="
                        background: #d32f2f;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 6px;
                        cursor: pointer;
                        font-weight: bold;
                    ">
                        Delete Old Version
                    </button>
                    <button id="ghost-keep" style="
                        background: #666;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 6px;
                        cursor: pointer;
                        font-weight: bold;
                    ">
                        Start Fresh (Keep Backup)
                    </button>
                    <button id="ghost-restore" style="
                        background: #4CAF50;
                        color: white;
                        border: none;
                        padding: 12px 24px;
                        border-radius: 6px;
                        cursor: pointer;
                        font-weight: bold;
                    ">
                        Restore Previous Version
                    </button>
                </div>
            </div>
        `;

        // Button handlers
        modal.querySelector('#ghost-restore').onclick = () => {
            this.restoreGhostData(ghostInfo);
            modal.remove();
            resolve('restore');
        };

        modal.querySelector('#ghost-keep').onclick = () => {
            console.log(`💾 Keeping backup for ${ghostInfo.projectName}, creating new project`);
            modal.remove();
            resolve('proceed');
        };

        modal.querySelector('#ghost-delete').onclick = () => {
            if (confirm(`Are you sure you want to permanently delete the backup for "${ghostInfo.projectName}"?\n\nThis cannot be undone!`)) {
                try {
                    this.storage.dangerousDelete(ghostInfo.projectName, 'data', ghostInfo.projectName);
                    alert('✅ Old backup deleted');
                    modal.remove();
                    resolve('proceed');
                } catch (e) {
                    alert('Error deleting backup: ' + e.message);
                }
            }
        };

        return modal;
    }

    /**
     * Restore ghost data to the current project
     */
    restoreGhostData(ghostInfo) {
        const backup = this.storage.load(ghostInfo.projectName, 'data');
        if (!backup) {
            alert('Failed to load backup data');
            return;
        }

        // Emit custom event that editors can listen to
        const event = new CustomEvent('accid:restore-ghost', {
            detail: {
                projectName: ghostInfo.projectName,
                data: backup.data,
                timestamp: backup.timestamp
            }
        });
        window.dispatchEvent(event);

        console.log(`✅ Restored ghost data for ${ghostInfo.projectName}`);
        alert(`✅ Restored previous version of "${ghostInfo.projectName}" from ${ghostInfo.lastSaved}`);
    }
}

// Global instance
window.GhostDetector = new GhostDetector();

console.log('✅ Ghost Detection loaded - will check for previous versions');
