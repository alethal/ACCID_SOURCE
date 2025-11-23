// ============================================================================
// ACCID PROJECT MANAGER - FastAPI Compatible
// ============================================================================

class ACCIDProjectManager {
    constructor() {
        this.projects = {};
        this.currentProject = null;
        this.accordionExpanded = false;
        this.colors = {}; // For colorization support

        this.init();
    }

    async init() {
        console.log('🚀 Loading ACCID Project Manager...');
        await this.loadProjects();
        await this.detectCurrentProject();
        this.render();
        this.setupColorization();
    }

    async loadProjects() {
        try {
            const response = await fetch('/api/projects/current');
            if (response.ok) {
                const data = await response.json();
                this.projects = data.projects || {};
                this.showStatus(`✅ Loaded ${Object.keys(this.projects).length} projects`, 'success');
            } else {
                this.showStatus('No projects found. Create your first project!', 'info');
            }
        } catch (error) {
            this.showStatus('Could not load projects', 'error');
            console.error('Error loading projects:', error);
        }
    }

    async detectCurrentProject() {
        try {
            const response = await fetch('/.micro-dot');
            if (response.ok) {
                const currentProjectId = await response.text();
                this.currentProject = currentProjectId.trim();
                console.log(`📍 Current project: "${this.currentProject}"`);
            }
        } catch (error) {
            console.log('📍 No current project detected');
            this.currentProject = null;
        }
    }

    render() {
        this.renderCurrentProjectIndicator();
        this.renderDropdown();
        this.renderProjectList();
        this.updateActionButtons();
    }

    renderCurrentProjectIndicator() {
        const indicator = document.getElementById('currentProjectIndicator');
        if (!indicator) return;

        if (this.currentProject && this.projects[this.currentProject]) {
            const project = this.projects[this.currentProject];
            const typeIcon = this.getProjectTypeIcon(project.project_type);
            const statusIcon = this.getProjectStatusIcon(project);

            indicator.innerHTML = `
                <div class="current-project-display">
                    <div class="current-project-label">🚀 Active Project:</div>
                    <div class="current-project-name">
                        ${statusIcon} ${typeIcon} ${project.project_name}
                        ${this.renderEnvBadges(project)}
                    </div>
                    <div class="current-project-actions">
                        <button class="btn btn-small btn-export" onclick="projectManager.exportProject('${this.currentProject}')">
                            📦 Export
                        </button>
                        <button class="btn btn-small btn-build" onclick="projectManager.buildProject('${this.currentProject}')">
                            🏗️ Build
                        </button>
                        <a href="/${this.currentProject}.localhost:9847" target="_blank" class="btn btn-small btn-preview">
                            🌐 Preview
                        </a>
                        ${this.renderLocalhostRunButtons(this.projects[this.currentProject])}
                    </div>
                </div>
            `;
            indicator.style.display = 'block';
        } else {
            indicator.innerHTML = `
                <div class="no-current-project">
                    <div class="no-current-label">No active project</div>
                    <div class="no-current-message">Select a project below or create a new one</div>
                </div>
            `;
            indicator.style.display = 'block';
        }
    }

    renderDropdown() {
        const dropdown = document.getElementById('projectDropdown');
        if (!dropdown) return;

        // Show current project in the placeholder if one exists
        const currentProjectName = this.currentProject ? this.projects[this.currentProject]?.project_name : null;
        const placeholder = currentProjectName ?
            `🚀 Current: ${currentProjectName} -- Select to Switch --` :
            '-- Select Project to Switch To --';

        dropdown.innerHTML = `<option value="">${placeholder}</option>`;

        const projectList = Object.entries(this.projects)
            .filter(([pid, project]) => !project.is_trashed)
            .sort(([,a], [,b]) => new Date(b.last_modified || 0) - new Date(a.last_modified || 0));

        projectList.forEach(([pid, project]) => {
            const option = document.createElement('option');
            option.value = pid;

            const typeIcon = this.getProjectTypeIcon(project.project_type);
            const status = project.is_ready ? '✅' : (project.needs_install ? '⚠️' : '❌');

            if (pid === this.currentProject) {
                option.textContent = `🚀 ${typeIcon} ${project.project_name} ${status} (CURRENT)`;
                option.style.fontWeight = 'bold';
                option.style.backgroundColor = '#e8f5e8';
            } else {
                option.textContent = `${typeIcon} ${project.project_name} ${status}`;
            }

            dropdown.appendChild(option);
        });
    }

    renderProjectList() {
        const titleDiv = document.getElementById('accordionTitle');
        const contentDiv = document.getElementById('projectListContent');

        const activeProjects = Object.entries(this.projects)
            .filter(([pid, project]) => !project.is_trashed);

        if (titleDiv) {
            titleDiv.textContent = `📂 All Projects (${activeProjects.length})`;
        }

        if (!contentDiv) return;

        if (activeProjects.length === 0) {
            contentDiv.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">No projects found.</div>';
            return;
        }

        const sorted = activeProjects.sort(([,a], [,b]) =>
            new Date(b.last_modified || 0) - new Date(a.last_modified || 0)
        );

        contentDiv.innerHTML = sorted.map(([pid, project]) => {
            const isCurrent = pid === this.currentProject;
            const typeIcon = this.getProjectTypeIcon(project.project_type);
            const statusIcon = this.getProjectStatusIcon(project);

            return `
                <div class="project-item ${isCurrent ? 'current' : ''}" data-pid="${pid}">
                    <div class="project-header">
                        <div class="project-name ${isCurrent ? 'current' : ''}">
                            ${statusIcon} ${project.project_name} ${typeIcon} ${isCurrent ? '(CURRENT)' : ''}
                        </div>
                        <div class="project-meta">
                            <div>📅 ${this.formatDate(project.last_modified)}</div>
                            <div>${typeIcon} ${project.project_type?.toUpperCase() || 'Unknown'}</div>
                            <div>📦 ${project.folder_size_mb || 0} MB</div>
                            ${project.has_trip ? '<div>🚀 Built</div>' : '<div>⏳ Not built</div>'}
                            ${this.renderEnvBadges(project)}
                        </div>
                    </div>
                    <div class="project-actions">
                        <button class="btn btn-switch btn-small" onclick="projectManager.switchToProject('${pid}')">
                            🔄 Switch
                        </button>
                        <button class="btn btn-export btn-small" onclick="projectManager.exportProject('${pid}')">
                            📦 Export
                        </button>
                        <button class="btn btn-build btn-small" onclick="projectManager.buildProject('${pid}')">
                            🏗️ Build
                        </button>
                        <button class="btn btn-remove btn-small" onclick="projectManager.removeProject('${pid}')">
                            🗑️ Remove
                        </button>
                        ${this.renderLocalhostRunButtons(project)}
                    </div>
                </div>
            `;
        }).join('');
    }

    updateActionButtons() {
        const projectCount = Object.keys(this.projects).length;

        // Enable/disable action buttons based on project count
        const actionButtons = document.querySelectorAll('.action-btn');
        actionButtons.forEach(btn => {
            if (projectCount === 0) {
                btn.disabled = true;
                btn.style.opacity = '0.5';
            } else {
                btn.disabled = false;
                btn.style.opacity = '1';
            }
        });
    }

    getProjectTypeIcon(type) {
        const icons = {
            'react': '⚛️',
            'html': '🌐',
            'gallery': '📸',
            'vue': '💚',
            'angular': '🅰️'
        };
        return icons[type] || '📁';
    }

    getProjectStatusIcon(project) {
        if (!project.is_ready) return '❌';
        if (project.needs_install) return '⚠️';
        if (project.has_trip) return '🚀';
        return '✅';
    }

    formatDate(dateString) {
        if (!dateString) return 'Unknown';
        try {
            const date = new Date(dateString);
            const now = new Date();
            const diffDays = Math.ceil((now - date) / (1000 * 60 * 60 * 24));

            if (diffDays === 1) return 'Today';
            if (diffDays === 2) return 'Yesterday';
            if (diffDays <= 7) return `${diffDays - 1} days ago`;

            return date.toLocaleDateString();
        } catch {
            return 'Unknown';
        }
    }

    // ============================================================================
    // PROJECT ACTIONS - FastAPI Compatible
    // ============================================================================

    async switchToProject(pid) {
        try {
            this.showStatus(`🔄 Switching to ${pid}...`, 'info');

            const response = await fetch('/.micro-dot', {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain' },
                body: pid
            });

            if (response.ok) {
                this.currentProject = pid;
                this.showStatus(`✅ Switched to project: ${pid}`, 'success');
                this.render(); // Re-render to update highlighting
            } else {
                throw new Error('Failed to set current project');
            }
        } catch (error) {
            this.showStatus(`❌ Failed to switch: ${error.message}`, 'error');
        }
    }

    async exportProject(pid) {
        try {
            this.showStatus(`📦 Exporting ${pid}...`, 'info');

            // Get export path from user or use default
            const exportPath = prompt('Export to path:', '~/Downloads/') || '~/Downloads/';

            const response = await fetch(`/api/utilities/export/${pid}?export_path=${encodeURIComponent(exportPath)}`, {
                method: 'POST'
            });

            if (response.ok) {
                const result = await response.json();
                this.showStatus(`✅ Exported ${result.exported_files} files to ${result.export_path}`, 'success');
            } else {
                const error = await response.json();
                throw new Error(error.error || 'Export failed');
            }
        } catch (error) {
            this.showStatus(`❌ Export failed: ${error.message}`, 'error');
        }
    }

    async buildProject(pid) {
        try {
            this.showStatus(`🏗️ Building ${pid}...`, 'info');

            const response = await fetch(`/api/project/${pid}/deploy`, {
                method: 'POST'
            });

            if (response.ok) {
                const result = await response.json();
                this.showStatus(`✅ Build complete! Preview at ${pid}.localhost:9847`, 'success');

                // Refresh project data to show new trip status
                await this.loadProjects();
                this.render();
            } else {
                const error = await response.json();
                throw new Error(error.error || 'Build failed');
            }
        } catch (error) {
            this.showStatus(`❌ Build failed: ${error.message}`, 'error');
        }
    }

    async removeProject(pid) {
        if (!confirm(`Move "${pid}" to trash?\n\nYou can restore it later from the trash.`)) {
            return;
        }

        try {
            this.showStatus(`🗑️ Moving ${pid} to trash...`, 'info');

            const response = await fetch(`/api/project/${pid}/trash`, {
                method: 'POST'
            });

            if (response.ok) {
                const result = await response.json();
                this.showStatus(`🗑️ Moved ${pid} to trash`, 'success');

                // Remove from local projects list
                delete this.projects[pid];

                // Clear current project if it was the removed one
                if (this.currentProject === pid) {
                    this.currentProject = null;
                }

                this.render();
            } else {
                const error = await response.json();
                throw new Error(error.error || 'Remove failed');
            }
        } catch (error) {
            this.showStatus(`❌ Remove failed: ${error.message}`, 'error');
        }
    }

    // ============================================================================
    // UI CONTROL FUNCTIONS
    // ============================================================================

    async handleProjectChange() {
        const dropdown = document.getElementById('projectDropdown');
        const selectedPid = dropdown.value;

        if (!selectedPid) return;

        await this.switchToProject(selectedPid);
    }

    async refreshProjects() {
        this.showStatus('🔄 Refreshing projects...', 'info');
        await this.loadProjects();
        await this.detectCurrentProject();
        this.render();
        this.showStatus('✅ Projects refreshed', 'success');
    }

    toggleProjectList() {
        console.log('🔧 toggleProjectList called, current state:', this.accordionExpanded);
        
        const header = document.querySelector('.accordion-header');
        const content = document.getElementById('accordionContent');
        const icon = document.getElementById('accordionIcon');
        const btn = document.querySelector('.btn-show');

        console.log('🔧 Elements found:', { header: !!header, content: !!content, icon: !!icon, btn: !!btn });

        this.accordionExpanded = !this.accordionExpanded;
        console.log('🔧 New state:', this.accordionExpanded);

        if (this.accordionExpanded) {
            // Calculate the actual content height
            const contentInner = content?.querySelector('#projectListContent');
            if (content && contentInner) {
                const actualHeight = contentInner.scrollHeight;
                console.log('🔧 Setting height to:', actualHeight + 'px');
                // Use height instead of max-height
                content.style.setProperty('height', actualHeight + 'px', 'important');
                content.style.setProperty('max-height', 'none', 'important');
                content.style.setProperty('overflow', 'visible', 'important');
            }
            
            header?.classList.add('expanded');
            content?.classList.add('expanded');
            icon?.classList.add('expanded');
            if (btn) btn.textContent = '📊 Hide All';
        } else {
            // Collapse to 0
            if (content) {
                console.log('🔧 Collapsing to 0px');
                content.style.setProperty('height', '0px', 'important');
                content.style.setProperty('max-height', '0px', 'important');
                content.style.setProperty('overflow', 'hidden', 'important');
            }
            
            header?.classList.remove('expanded');
            content?.classList.remove('expanded');
            icon?.classList.remove('expanded');
            if (btn) btn.textContent = '📊 Show All';
        }
    }

    showStatus(message, type = 'info') {
        const status = document.getElementById('projectStatus');
        if (!status) return;

        status.style.display = 'block';
        status.textContent = message;
        status.className = `status-display status-${type}`;

        // Auto-hide non-error messages
        if (type !== 'error') {
            setTimeout(() => status.style.display = 'none', 4000);
        }

        console.log(`📊 ${type.toUpperCase()}: ${message}`);
    }

    // ============================================================================
    // COLORIZATION SUPPORT
    // ============================================================================

    setupColorization() {
        // Load color palette if available
        this.loadColorPalette();

        // Apply colors to project manager
        this.applyColorization();
    }

    async loadColorPalette() {
        try {
            // Try to load color palette from CSS custom properties
            const rootStyles = getComputedStyle(document.documentElement);

            // Check for ACCID color variables
            this.colors = {
                primary: rootStyles.getPropertyValue('--accid-primary') || 'var(--c1)',
                secondary: rootStyles.getPropertyValue('--accid-secondary') || 'var(--c2)',
                accent: rootStyles.getPropertyValue('--accid-accent') || 'var(--c3)',
                success: rootStyles.getPropertyValue('--accid-success') || 'var(--c4)',
                warning: rootStyles.getPropertyValue('--accid-warning') || 'var(--c5)'
            };
        } catch (error) {
            console.log('No color palette found, using defaults');
        }
    }

    applyColorization() {
        const manager = document.getElementById('accid-project-manager-console');
        if (!manager) return;

        // Apply dynamic colors if available
        if (this.colors.primary) {
            manager.style.setProperty('--project-manager-primary', this.colors.primary);
            manager.style.setProperty('--project-manager-accent', this.colors.accent);
        }
    }

    // Render localhost.run quick copy buttons if configured in blotter
    renderLocalhostRunButtons(project) {
        try {
            if (!project) return '';
            const hasLHR = project.localhost_run_user || project.localhost_run_account_type;
            if (!hasLHR) return '';

            const domain = project.custom_domain ? project.custom_domain : '80';
            const userPart = project.localhost_run_user ? `${project.localhost_run_user}@localhost.run` : 'localhost.run';
            const liveCmd = `ssh -R ${domain}:80:localhost:5173 ${userPart}`;
            const builtCmd = `ssh -R ${domain}:80:localhost:9847 ${userPart}`;

            return `
                <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
                    <button class="btn btn-small" style="background: var(--neutral-800); color: var(--neutral-0);" onclick="navigator.clipboard.writeText('${liveCmd.replace(/'/g, "\\'")}'); alert('Live SSH copied');">🔴 Copy Live SSH</button>
                    <button class="btn btn-small" style="background: var(--neutral-800); color: var(--neutral-0);" onclick="navigator.clipboard.writeText('${builtCmd.replace(/'/g, "\\'")}'); alert('Built SSH copied');">✅ Copy Built SSH</button>
                </div>
            `;
        } catch (_) {
            return '';
        }

    }

    // Render compact environment badges/links
    renderEnvBadges(project) {
        try {
            const bits = [];
            if (project.staging_project || project.staging_url) {
                const label = project.staging_project ? project.staging_project : 'staging';
                const link = project.staging_url ? `<a href="${project.staging_url}" target="_blank">${project.staging_url}</a>` : '';
                bits.push(`<span style="background: var(--neutral-100); border-radius: 10px; padding: 2px 6px; font-size: 12px;">🎭 ${label} ${link ? '• ' + link : ''}</span>`);
            }
            if (project.prod_project || project.prod_url) {
                const label = project.prod_project ? project.prod_project : 'prod';
                const link = project.prod_url ? `<a href="${project.prod_url}" target="_blank">${project.prod_url}</a>` : '';
                bits.push(`<span style="background: var(--neutral-100); border-radius: 10px; padding: 2px 6px; font-size: 12px;">🏭 ${label} ${link ? '• ' + link : ''}</span>`);
            }
            if (!bits.length) return '';
            return `<span style="display:inline-flex; gap:6px; align-items:center; margin-left:8px;">${bits.join('')}</span>`;
        } catch {
            return '';
        }
    }

    }
// ============================================================================
// GLOBAL FUNCTIONS FOR HTML INTEGRATION
// ============================================================================

let projectManager;

// Initialize project manager
function initProjectManager() {
    projectManager = new ACCIDProjectManager();
}

// Functions callable from HTML
function handleProjectChange() {
    if (projectManager) projectManager.handleProjectChange();
}

function refreshProjects() {
    if (projectManager) projectManager.refreshProjects();
}

function toggleProjectList() {
    if (projectManager) projectManager.toggleProjectList();
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initProjectManager);
} else {
    initProjectManager();
}

// Export disabled for classic script usage
// export { ACCIDProjectManager };