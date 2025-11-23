// ADMIN PANEL EXPORT PROCESSOR
// Handles admin panel inclusion/exclusion during project export

class AdminPanelExportProcessor {
    constructor() {
        this.panelPatterns = [
            // Admin panel iframe patterns
            /<iframe[^>]*src="admin-panels\.html[^"]*"[^>]*>.*?<\/iframe>/gis,
            
            // Admin panel script includes
            /<script[^>]*src="[^"]*admin-panels[^"]*"[^>]*><\/script>/gi,
            
            // Admin panel CSS includes
            /<link[^>]*href="[^"]*admin-panels[^"]*"[^>]*>/gi,
            
            // Admin panel HTML sections
            /<div[^>]*class="[^"]*admin-panel[^"]*"[^>]*>.*?<\/div>/gis,
            
            // Admin panel manager sections
            /<div[^>]*id="[^"]*admin-panel[^"]*"[^>]*>.*?<\/div>/gis,
            
            // Standalone admin panel files
            /admin-panels\.html/gi
        ];
    }

    /**
     * Process HTML content based on export environment
     * @param {string} htmlContent - Original HTML content
     * @param {string} environment - 'dev', 'stage', or 'prod'
     * @param {Object} options - Export options
     * @returns {string} Processed HTML content
     */
    processHTML(htmlContent, environment, options = {}) {
        const {
            keepInDev = true,
            keepInStage = false,
            keepInProd = false,
            removeAll = false
        } = options;

        // Determine if panels should be kept based on environment
        let keepPanels = false;
        
        if (removeAll) {
            keepPanels = false;
        } else {
            switch (environment) {
                case 'dev':
                    keepPanels = keepInDev;
                    break;
                case 'stage':
                    keepPanels = keepInStage;
                    break;
                case 'prod':
                    keepPanels = keepInProd;
                    break;
                default:
                    keepPanels = false;
            }
        }

        if (keepPanels) {
            // Keep panels - just return original content
            return htmlContent;
        } else {
            // Remove panels
            return this.removePanels(htmlContent);
        }
    }

    /**
     * Remove all admin panel references from HTML content
     * @param {string} htmlContent - Original HTML content
     * @returns {string} Cleaned HTML content
     */
    removePanels(htmlContent) {
        let cleaned = htmlContent;

        // Apply all panel removal patterns
        this.panelPatterns.forEach(pattern => {
            cleaned = cleaned.replace(pattern, '');
        });

        // Clean up any empty lines or extra whitespace left behind
        cleaned = cleaned.replace(/\n\s*\n\s*\n/g, '\n\n');
        
        // Add comment indicating panels were removed
        const comment = '<!-- ACCID Admin Panels removed for production deployment -->';
        cleaned = cleaned.replace('</head>', `    ${comment}\n</head>`);

        return cleaned;
    }

    /**
     * Get export options UI HTML
     * @returns {string} HTML for export options interface
     */
    getExportOptionsUI() {
        return `
            <div class="admin-panel-export-options" style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 6px; padding: 1rem; margin: 1rem 0;">
                <h4 style="margin: 0 0 1rem 0; color: #495057;">⚙️ Admin Panel Export Options</h4>
                <p style="margin: 0 0 1rem 0; color: #6c757d; font-size: 0.9rem;">
                    Choose which environments should include the admin panels:
                </p>
                
                <div style="display: grid; gap: 0.75rem;">
                    <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                        <input type="radio" name="admin-panel-option" value="dev-only" checked>
                        <strong>🔧 Development Only</strong> - Keep panels for dev, remove for stage/prod
                    </label>
                    
                    <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                        <input type="radio" name="admin-panel-option" value="dev-stage">
                        <strong>🚀 Development + Staging</strong> - Keep panels in dev and staging, remove for production
                    </label>
                    
                    <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                        <input type="radio" name="admin-panel-option" value="all-environments">
                        <strong>🌍 All Environments</strong> - Keep admin panels in dev, stage, AND production
                    </label>
                    
                    <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                        <input type="radio" name="admin-panel-option" value="remove-all">
                        <strong>🧹 Remove All</strong> - Clean export with no admin panels anywhere
                    </label>
                </div>
                
                <div style="margin-top: 1rem; padding: 0.75rem; background: #e3f2fd; border-left: 4px solid #0a84ff; border-radius: 4px; font-size: 0.85rem;">
                    <strong>💡 Recommendation:</strong> Keep panels in development for easy management, 
                    but remove them from production for cleaner user experience.
                </div>
            </div>
        `;
    }

    /**
     * Get selected export options from UI
     * @returns {Object} Export options object
     */
    getSelectedOptions() {
        const selectedOption = document.querySelector('input[name="admin-panel-option"]:checked')?.value || 'dev-only';
        
        const optionMap = {
            'dev-only': {
                keepInDev: true,
                keepInStage: false,
                keepInProd: false,
                removeAll: false
            },
            'dev-stage': {
                keepInDev: true,
                keepInStage: true,
                keepInProd: false,
                removeAll: false
            },
            'all-environments': {
                keepInDev: true,
                keepInStage: true,
                keepInProd: true,
                removeAll: false
            },
            'remove-all': {
                keepInDev: false,
                keepInStage: false,
                keepInProd: false,
                removeAll: true
            }
        };

        return optionMap[selectedOption] || optionMap['dev-only'];
    }

    /**
     * Process files in a directory for export
     * @param {Object} files - Files object with filename: content pairs
     * @param {string} environment - Target environment
     * @param {Object} options - Export options
     * @returns {Object} Processed files object
     */
    processFiles(files, environment, options) {
        const processed = {};

        for (const [filename, content] of Object.entries(files)) {
            if (filename.endsWith('.html')) {
                // Process HTML files
                processed[filename] = this.processHTML(content, environment, options);
            } else if (filename === 'admin-panels.html' && !this.shouldKeepPanels(environment, options)) {
                // Skip admin panel files if not keeping panels
                continue;
            } else {
                // Keep other files as-is
                processed[filename] = content;
            }
        }

        return processed;
    }

    /**
     * Check if panels should be kept for given environment
     * @param {string} environment - Target environment
     * @param {Object} options - Export options
     * @returns {boolean} Whether to keep panels
     */
    shouldKeepPanels(environment, options) {
        if (options.removeAll) return false;
        
        switch (environment) {
            case 'dev': return options.keepInDev;
            case 'stage': return options.keepInStage;
            case 'prod': return options.keepInProd;
            default: return false;
        }
    }
}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AdminPanelExportProcessor;
} else {
    window.AdminPanelExportProcessor = AdminPanelExportProcessor;
}
