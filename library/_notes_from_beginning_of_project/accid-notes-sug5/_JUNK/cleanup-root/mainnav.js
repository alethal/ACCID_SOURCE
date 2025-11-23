class ACCIDSimpleNav {
    constructor() {
        this.currentProject = null;
        this.setupMagicRadio();
        this.setupNavigation();

        console.log('🧭 ACCID Simple Navigation initialized');
    }

    async setupMagicRadio() {
        // Turn on the radio stations we need for navigation
        if (window.RADIO_ON) {
            await window.RADIO_ON('blotter');
            await window.RADIO_ON('live');
            console.log('📻 Navigation tuned into radio stations');
        }

        // Listen for project data updates
        document.addEventListener('radio-variable-updated', (event) => {
            const { name, value } = event.detail;
            this.handleRadioUpdate(name, value);
        });

        // Listen for project switches
        document.addEventListener('accid:project-switched', (event) => {
            console.log('🔄 Navigation detected project switch');
            this.refreshNavigation();
        });
    }

    handleRadioUpdate(name, value) {
        switch(name) {
            case 'PROJECT_NAME':
                this.updateProjectName(value);
                break;
            case 'PROJECT_TYPE':
                this.updateProjectType(value);
                break;
            case 'LIVE_PROJECT':
                this.updateLiveStatus(value);
                break;
            case 'DASHBOARD_PORT':
                this.updateDashboardPort(value);
                break;
            case 'LIVE_URL':
                this.updateLiveLink(value);
                break;
        }
    }

    updateProjectName(projectName) {
        const element = document.getElementById('nav-project-name');
        if (element) {
            element.textContent = projectName;
            element.classList.remove('loading');
            this.currentProject = projectName;

            console.log(`🧭 Navigation updated project name: `);
        }
    }

    updateProjectType(projectType) {
        const element = document.getElementById('nav-project-type');
        if (element) {
            const typeDisplay = projectType === 'react' ? '⚛️ React' : '🌐 HTML';
            element.textContent = typeDisplay;

            console.log(`🧭 Navigation updated project type: `);
        }
    }

    updateLiveStatus(liveProject) {
        const element = document.getElementById('nav-live-status');
        if (element) {
            if (liveProject && liveProject !== 'None') {
                element.textContent = '🟢 Live';
                element.className = 'status-online';
            } else {
                element.textContent = '🔴 Offline';
                element.className = 'status-offline';
            }

            console.log(`🧭 Navigation updated live status: `);
        }
    }

    updateDashboardPort(port) {
        const element = document.getElementById('nav-dashboard-port');
        if (element) {
            element.textContent = port;

            console.log(`🧭 Navigation updated dashboard port: `);
        }
    }

    updateLiveLink(liveUrl) {
        const element = document.getElementById('live-project-link');
        if (element && liveUrl) {
            element.href = liveUrl;
            element.target = '_blank';
            element.title = `Open live project: `;

            console.log(`🧭 Navigation updated live link: `);
        }
    }

    setupNavigation() {
        // Set active page based on current URL
        this.setActivePage();

        // Handle live project link clicks
        document.getElementById('live-project-link').addEventListener('click', (e) => {
            if (!e.target.href || e.target.href === window.location.href) {
                e.preventDefault();
                this.handleLiveProjectClick();
            }
        });

        // Set up keyboard shortcuts
        this.setupKeyboardShortcuts();
    }

    setActivePage() {
        const currentPath = window.location.pathname;

        // Remove active class from all nav items
        document.querySelectorAll('.accid-project, .accid-nav').forEach(link => {
            link.classList.remove('active');
        });

        // Set active class based on current path
        const pathMap = {
            '/config_exports.html': 'CONFIGURATION / exports',
            '/results.html': 'Environments',
            '/project-switcher.html': 'Switch Project',
            '/about': 'ABOUT A.C.C.I.D.',
            '/more-accid': 'Next Steps',
            '/radio-control': 'Radio Control'
        };

        Object.entries(pathMap).forEach(([path, text]) => {
            if (currentPath.includes(path.split('.')[0])) {
                const link = Array.from(document.querySelectorAll('.accid-project, .accid-nav'))
                    .find(el => el.textContent.includes(text.split(' ')[0]));
                if (link) {
                    link.classList.add('active');
                }
            }
        });
    }

    handleLiveProjectClick() {
        if (this.currentProject) {
            // Try to open the live project
            const liveUrl = window.location.origin + '/';
            window.open(liveUrl, '_blank');
        } else {
            alert('No project is currently live. Please switch to a project first.');
        }
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Alt + key combinations for quick navigation
            if (e.altKey) {
                switch(e.key) {
                    case 'c':
                        e.preventDefault();
                        window.location.href = '/config_exports.html';
                        break;
                    case 'e':
                        e.preventDefault();
                        window.location.href = '/results.html';
                        break;
                    case 's':
                        e.preventDefault();
                        window.location.href = '/project-switcher.html';
                        break;
                    case 'l':
                        e.preventDefault();
                        this.handleLiveProjectClick();
                        break;
                    case 'r':
                        e.preventDefault();
                        window.location.href = '/radio-control';
                        break;
                }
            }
        });

        console.log('⌨️ Keyboard shortcuts enabled (Alt+C, Alt+E, Alt+S, Alt+L, Alt+R)');
    }

    async refreshNavigation() {
        // Refresh all navigation data
        if (window.REFRESH) {
            await window.REFRESH('blotter');
            await window.REFRESH('live');
            console.log('🔄 Navigation data refreshed');
        }
    }

    // Public method to update navigation from external components
    updateFromProject(projectData) {
        this.updateProjectName(projectData.name);
        this.updateProjectType(projectData.type);
        this.updateLiveStatus(projectData.live);
    }
}

// Initialize navigation when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Wait a moment for Magic Radio to be available
    setTimeout(() => {
        window.ACCIDNav = new ACCIDSimpleNav();
    }, 100);
});

// Make navigation globally available
window.ACCIDNav = null;
