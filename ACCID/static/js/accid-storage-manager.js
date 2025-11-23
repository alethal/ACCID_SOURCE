/**
 * ACCID Storage Manager
 * Centralized localStorage management with namespacing and ghost detection
 * Makes localStorage a secret safety net that survives disasters
 */

class ACCIDStorageManager {
    constructor() {
        this.version = 'v2.0';
        this.prefix = 'accid_project_';
    }

    /**
     * Generate namespaced key for a project
     */
    _getKey(projectName, dataType = 'data') {
        return `${this.prefix}${projectName}/${dataType}`;
    }

    /**
     * Save project data (auto-save on every edit)
     */
    save(projectName, data, dataType = 'data') {
        try {
            const key = this._getKey(projectName, dataType);
            const backup = {
                data: data,
                timestamp: Date.now(),
                version: this.version,
                projectName: projectName,
                dataType: dataType
            };
            localStorage.setItem(key, JSON.stringify(backup));
            console.log(`💾 Auto-saved ${projectName}/${dataType} to localStorage`);
            return true;
        } catch (e) {
            console.error('Failed to save to localStorage:', e);
            return false;
        }
    }

    /**
     * Load project data
     * @param {number} serverTimestamp - Optional: If provided, only load if localStorage is NEWER
     */
    load(projectName, dataType = 'data', serverTimestamp = null) {
        try {
            const key = this._getKey(projectName, dataType);
            const stored = localStorage.getItem(key);
            if (!stored) return null;

            const backup = JSON.parse(stored);

            // If server timestamp provided, check if localStorage is STALE
            if (serverTimestamp && backup.timestamp < serverTimestamp) {
                console.warn(`⚠️  localStorage is STALE for ${projectName}/${dataType}`);
                console.warn(`   Server: ${new Date(serverTimestamp).toLocaleString()}`);
                console.warn(`   localStorage: ${new Date(backup.timestamp).toLocaleString()}`);
                console.warn(`   🔄 Using server data instead of localStorage`);
                return null; // Return null = use server data instead
            }

            console.log(`📂 Loaded ${projectName}/${dataType} from localStorage (saved ${new Date(backup.timestamp).toLocaleString()})`);
            return backup;
        } catch (e) {
            console.error('Failed to load from localStorage:', e);
            return null;
        }
    }

    /**
     * Check if ghost data exists for a project (for restoration)
     */
    hasGhost(projectName) {
        const key = this._getKey(projectName, 'data');
        return localStorage.getItem(key) !== null;
    }

    /**
     * Get ghost info for display
     */
    getGhostInfo(projectName) {
        const backup = this.load(projectName, 'data');
        if (!backup) return null;

        return {
            projectName: projectName,
            lastSaved: new Date(backup.timestamp).toLocaleString(),
            timestamp: backup.timestamp,
            version: backup.version,
            dataSize: JSON.stringify(backup.data).length,
            exists: true
        };
    }

    /**
     * List ALL projects stored in localStorage
     */
    listAllProjects() {
        const projects = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith(this.prefix)) {
                try {
                    const stored = localStorage.getItem(key);
                    const backup = JSON.parse(stored);
                    projects.push({
                        key: key,
                        projectName: backup.projectName,
                        dataType: backup.dataType,
                        lastSaved: new Date(backup.timestamp).toLocaleString(),
                        timestamp: backup.timestamp,
                        size: stored.length,
                        sizeKB: (stored.length / 1024).toFixed(2)
                    });
                } catch (e) {
                    console.error('Error parsing project:', key, e);
                }
            }
        }
        return projects.sort((a, b) => b.timestamp - a.timestamp);
    }

    /**
     * HARD DELETE - requires confirmation
     * Only accessible from admin interface
     */
    dangerousDelete(projectName, dataType = 'data', confirmationName) {
        // Safety check: must type project name correctly
        if (confirmationName !== projectName) {
            throw new Error('Project name confirmation does not match');
        }

        const key = this._getKey(projectName, dataType);
        const existed = localStorage.getItem(key) !== null;

        if (existed) {
            localStorage.removeItem(key);
            console.warn(`🗑️ DELETED localStorage backup for ${projectName}/${dataType}`);
        }

        return existed;
    }

    /**
     * Get total storage usage
     */
    getStorageStats() {
        let totalSize = 0;
        let accidSize = 0;
        let projectCount = 0;

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            const value = localStorage.getItem(key);
            totalSize += key.length + value.length;

            if (key.startsWith(this.prefix)) {
                accidSize += key.length + value.length;
                projectCount++;
            }
        }

        return {
            totalSizeKB: (totalSize / 1024).toFixed(2),
            accidSizeKB: (accidSize / 1024).toFixed(2),
            projectCount: projectCount,
            estimatedLimit: '5-10 MB per domain'
        };
    }

    /**
     * Auto-save with debounce (call this on every edit)
     */
    autoSave(projectName, data, dataType = 'data', debounceMs = 1000) {
        // Clear existing timeout
        if (this._autoSaveTimeout) {
            clearTimeout(this._autoSaveTimeout);
        }

        // Set new timeout
        this._autoSaveTimeout = setTimeout(() => {
            this.save(projectName, data, dataType);
        }, debounceMs);
    }
}

// Global instance
window.ACCIDStorage = new ACCIDStorageManager();

console.log('✅ ACCID Storage Manager loaded - localStorage safety net active');
