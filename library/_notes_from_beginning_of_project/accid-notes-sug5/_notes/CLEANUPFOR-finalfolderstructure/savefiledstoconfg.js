

// ============================================================================
// GLOBAL FUNCTIONS FOR HTML onclick HANDLERS
// ============================================================================

// Handle dropdown change - THE UNIFIED MAGIC!
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const PROJECT_NAME  = dropdown.value;

    if (!PROJECT_NAME ) {
        // Clear project
        clearCurrentProject();
        return;
    }

    // Use the unified switching method
    await projectManager.switchToProject(PROJECT_NAME );
}

// Create new project - clears form
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';

    // Clear form and set new project mode
    if (typeof clearForm === 'function') {
        clearForm();
    }

    // Set to NEW mode
    window.PROJECT_NAME  = 'NEW';
    projectManager.updateMicroDot('NEW');

    projectManager.currentProject = null;
    projectManager.renderProjectList();
    projectManager.showStatus('🆕 Ready for new project!', 'success');

    if (typeof setNewProjectMode === 'function') {
        setNewProjectMode();
    }
}

function clearCurrentProject() {
    window.PROJECT_NAME = null;
    projectManager.updateMicroDot('NONE');

    if (typeof clearForm === 'function') {
        clearForm();
    }

    projectManager.showStatus('🧹 Project cleared', 'info');
}

// Refresh projects
async function refreshProjects() {
    await projectManager.loadProjects();
    await projectManager.pickCurrentProject();
    projectManager.render();
}

// Toggle project list
function toggleProjectList() {
    const header = document.querySelector('.accordion-header');
    const content = document.getElementById('accordionContent');
    const icon = document.getElementById('accordionIcon');
    const btn = document.querySelector('.btn-show');

    projectManager.accordionExpanded = !projectManager.accordionExpanded;

    if (projectManager.accordionExpanded) {
        header.classList.add('expanded');
        content.classList.add('expanded');
        icon.classList.add('expanded');
        btn.textContent = '📊 Hide All';
    } else {
        header.classList.remove('expanded');
        content.classList.remove('expanded');
        icon.classList.remove('expanded');
        btn.textContent = '📊 Show All';
    }
}

// Export project
async function exportProject(projectName) {
    projectManager.showStatus(`📦 Exporting ${projectName}...`, 'info');
    // TODO: Implement export logic
}

// Remove project
async function removeProject(projectName) {
    if (confirm(`Remove "${projectName}"?`)) {
        projectManager.showStatus(`🗑️ Removing ${projectName}...`, 'info');
        // TODO: Implement removal logic
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================


// Handle dropdown change - THE UNIFIED MAGIC!
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const PROJECT_NAME = dropdown.value;

    if (!PROJECT_NAME) {
        // Clear project
        clearCurrentProject();
        return;
    }

    // Use the unified switching method
    await projectManager.switchToProject( PROJECT_NAME);
}

// Create new project - clears form
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';

    // Clear form and set new project mode
    if (typeof clearForm === 'function') {
        clearForm();
    }

    // Set to NEW mode
    window.PROJECT_NAME = 'NEW';
    projectManager.updateMicroDot('NEW');

    projectManager.currentProject = null;
    projectManager.renderProjectList();
    projectManager.showStatus('🆕 Ready for new project!', 'success');

    if (typeof setNewProjectMode === 'function') {
        setNewProjectMode();
    }
}

function clearCurrentProject() {
    window.PROJECT_NAME = null;
    projectManager.updateMicroDot('NONE');

    if (typeof clearForm === 'function') {
        clearForm();
    }

    projectManager.showStatus('🧹 Project cleared', 'info');
}

// Refresh projects
async function refreshProjects() {
    await projectManager.loadProjects();
    await projectManager.pickCurrentProject();
    projectManager.render();
}

// Toggle project list
function toggleProjectList() {
    const header = document.querySelector('.accordion-header');
    const content = document.getElementById('accordionContent');
    const icon = document.getElementById('accordionIcon');
    const btn = document.querySelector('.btn-show');

    projectManager.accordionExpanded = !projectManager.accordionExpanded;

    if (projectManager.accordionExpanded) {
        header.classList.add('expanded');
        content.classList.add('expanded');
        icon.classList.add('expanded');
        btn.textContent = '📊 Hide All';
    } else {
        header.classList.remove('expanded');
        content.classList.remove('expanded');
        icon.classList.remove('expanded');
        btn.textContent = '📊 Show All';
    }
}

// Export project
async function exportProject(projectName) {
    projectManager.showStatus(`📦 Exporting ${projectName}...`, 'info');
    // TODO: Implement export logic
}

// Remove project
async function removeProject(projectName) {
    if (confirm(`Remove "${projectName}"?`)) {
        projectManager.showStatus(`🗑️ Removing ${projectName}...`, 'info');
        // TODO: Implement removal logic
    }
}


// ============================================================================
// GLOBAL FUNCTIONS FOR HTML onclick HANDLERS
// ============================================================================

// Handle dropdown change - THE UNIFIED MAGIC!
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const PROJECT_NAME  = dropdown.value;

    if (!PROJECT_NAME ) {
        // Clear project
        clearCurrentProject();
        return;
    }

    // Use the unified switching method
    await projectManager.switchToProject(PROJECT_NAME );
}

// Create new project - clears form
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';

    // Clear form and set new project mode
    if (typeof clearForm === 'function') {
        clearForm();
    }

    // Set to NEW mode
    window.PROJECT_NAME  = 'NEW';
    projectManager.updateMicroDot('NEW');

    projectManager.currentProject = null;
    projectManager.renderProjectList();
    projectManager.showStatus('🆕 Ready for new project!', 'success');

    if (typeof setNewProjectMode === 'function') {
        setNewProjectMode();
    }
}

function clearCurrentProject() {
    window.PROJECT_NAME = null;
    projectManager.updateMicroDot('NONE');

    if (typeof clearForm === 'function') {
        clearForm();
    }

    projectManager.showStatus('🧹 Project cleared', 'info');
}

// Refresh projects
async function refreshProjects() {
    await projectManager.loadProjects();
    await projectManager.pickCurrentProject();
    projectManager.render();
}

// Toggle project list
function toggleProjectList() {
    const header = document.querySelector('.accordion-header');
    const content = document.getElementById('accordionContent');
    const icon = document.getElementById('accordionIcon');
    const btn = document.querySelector('.btn-show');

    projectManager.accordionExpanded = !projectManager.accordionExpanded;

    if (projectManager.accordionExpanded) {
        header.classList.add('expanded');
        content.classList.add('expanded');
        icon.classList.add('expanded');
        btn.textContent = '📊 Hide All';
    } else {
        header.classList.remove('expanded');
        content.classList.remove('expanded');
        icon.classList.remove('expanded');
        btn.textContent = '📊 Show All';
    }
}

// Export project
async function exportProject(projectName) {
    projectManager.showStatus(`📦 Exporting ${projectName}...`, 'info');
    // TODO: Implement export logic
}

// Remove project
async function removeProject(projectName) {
    if (confirm(`Remove "${projectName}"?`)) {
        projectManager.showStatus(`🗑️ Removing ${projectName}...`, 'info');
        // TODO: Implement removal logic
    }
}

// ============================================================================
// INITIALIZATION
// ============================================================================


// Handle dropdown change - THE UNIFIED MAGIC!
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const PROJECT_NAME = dropdown.value;

    if (!PROJECT_NAME) {
        // Clear project
        clearCurrentProject();
        return;
    }

    // Use the unified switching method
    await projectManager.switchToProject( PROJECT_NAME);
}

// Create new project - clears form
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';

    // Clear form and set new project mode
    if (typeof clearForm === 'function') {
        clearForm();
    }

    // Set to NEW mode
    window.PROJECT_NAME = 'NEW';
    projectManager.updateMicroDot('NEW');

    projectManager.currentProject = null;
    projectManager.renderProjectList();
    projectManager.showStatus('🆕 Ready for new project!', 'success');

    if (typeof setNewProjectMode === 'function') {
        setNewProjectMode();
    }
}

function clearCurrentProject() {
    window.PROJECT_NAME = null;
    projectManager.updateMicroDot('NONE');

    if (typeof clearForm === 'function') {
        clearForm();
    }

    projectManager.showStatus('🧹 Project cleared', 'info');
}

// Refresh projects
async function refreshProjects() {
    await projectManager.loadProjects();
    await projectManager.pickCurrentProject();
    projectManager.render();
}

// Toggle project list
function toggleProjectList() {
    const header = document.querySelector('.accordion-header');
    const content = document.getElementById('accordionContent');
    const icon = document.getElementById('accordionIcon');
    const btn = document.querySelector('.btn-show');

    projectManager.accordionExpanded = !projectManager.accordionExpanded;

    if (projectManager.accordionExpanded) {
        header.classList.add('expanded');
        content.classList.add('expanded');
        icon.classList.add('expanded');
        btn.textContent = '📊 Hide All';
    } else {
        header.classList.remove('expanded');
        content.classList.remove('expanded');
        icon.classList.remove('expanded');
        btn.textContent = '📊 Show All';
    }
}

// Export project
async function exportProject(projectName) {
    projectManager.showStatus(`📦 Exporting ${projectName}...`, 'info');
    // TODO: Implement export logic
}

// Remove project
async function removeProject(projectName) {
    if (confirm(`Remove "${projectName}"?`)) {
        projectManager.showStatus(`🗑️ Removing ${projectName}...`, 'info');
        // TODO: Implement removal logic
    }
}

<script>






    function openACCIDdrop() {
        const config = collectFormConfig(); // from earlier
        config.BLOTTER_DIR = `${config.PROJECT_NAME}/sugarcube/`;

        if (!config.GITLAB_USER || !config.PROJECT_NAME) {
            alert('Please fill in GitLab User and Project Name');
            return;
        }

        fetch('http://localhost:9848/accid_drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config)
        })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    showTerminalWithInstructions(result);
                } else {
                    alert('❌ Setup failed: ' + result.error);
                }
            })
            .catch(error => {
                alert('❌ Could not connect to Python bridge. Make sure accid_drop.py is running.');
            });
    }




    // ===== FORM HANDLER =====
    function attachFormHandler() {
        const configForm = document.getElementById('configForm');
        if (configForm) {
            console.log('✅ Form found, attaching submit handler');

            configForm.addEventListener('submit', function (e) {
                console.log('🛑 Form submission intercepted!');
                e.preventDefault();
                e.stopPropagation();

                const formData = new FormData(this);
                const config = {};

                // Build config object from form data
                console.log('📊 Processing form data...');
                for (let [key, value] of formData.entries()) {
                    config[key] = value;
                }

                // Handle custom GitLab host
                if (config.GITLAB_HOST === 'other') {
                    config.GITLAB_HOST = config.customGITLAB_HOST;
                }
                delete config.customGITLAB_HOST;

                // Set defaults for empty fields
                //config.devTunnel = config.devTunnel || (config.PROJECT_NAME  ? config.PROJECT_NAME .toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev' : '');
                config.STAGING_URL = config.STAGING_URL || '';
                config.PROD_URL = config.PROD_URL || '';
                config.GITLAB_GROUP = config.GITLAB_GROUP || '';
                config.PROJECT_TYPE = config.PROJECT_TYPE || 'standard';
                config.LHRUN_CUSTOM_DOMAIN = config.LHRUN_CUSTOM_DOMAIN || '';
                config.LHRUN_SUB_DOMAIN = config.LHRUN_SUB_DOMAIN || '';

                // Auto-generate staging/prod project names
                /*if (!config.STAGING_PROJECT && config.PROJECT_NAME ) {
                    config.STAGING_PROJECT = config.PROJECT_NAME .includes('-dev') ?
                        config.PROJECT_NAME .replace('-dev', '-stage') : config.PROJECT_NAME  + '-stage';
                }
                if (!config.PROD_PROJECT && config.PROJECT_NAME ) {
                    config.PROD_PROJECT = config.PROJECT_NAME .includes('-dev') ?
                        config.PROJECT_NAME .replace('-dev', '-prod') : config.PROJECT_NAME  + '-prod';
                }
                        */

                // Add localFolder field that your backend expects
                config.localFolder = config.PROJECT_NAME ;

                console.log('📄 Final generated config:', config);

                // Show preview
                const preview = document.getElementById('configPreview');
                const content = document.getElementById('configContent');
                if (content) {
                    content.textContent = JSON.stringify(config, null, 2);
                    console.log('📺 Preview updated');
                }
                if (preview) {
                    preview.style.display = 'block';
                    console.log('📺 Preview shown');
                }

                // Create and download JSON file
                try {
                    const configJson = JSON.stringify(config, null, 2);
                    const blob = new Blob([configJson], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'accid_config.json';
                    a.style.display = 'none';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                    console.log('💾 Config file downloaded successfully!');
                } catch (error) {
                    console.error('❌ Download failed:', error);
                    alert('Download failed. Check console for details.');
                }

                // Show setup instructions
                showSetupInstructions(config);

                return false;
            });

            console.log('🎯 Submit handler attached successfully');
        } else {
            console.error('❌ Form not found!');
        }
    }

    // ===== MAIN INITIALIZATION =====


    // Load existing config first
    loadExistingConfig();



    // Attach form handler
    attachFormHandler();

    // ===== GITLAB HOST SELECTION =====
    const GITLAB_HOSTSelect = document.getElementById('GITLAB_HOST');
    if (GITLAB_HOSTSelect) {
        GITLAB_HOSTSelect.addEventListener('change', function () {
            const customInput = document.getElementById('customGITLAB_HOST');
            if (customInput) {
                if (this.value === 'other') {
                    customInput.style.display = 'block';
                    customInput.required = true;
                } else {
                    customInput.style.display = 'none';
                    customInput.required = false;
                    customInput.value = '';
                }
            }
        });
    }

    // ===== GITLAB REMOTE PARSING =====
    const GIT_REMOTE = document.getElementById('GIT_REMOTE');
    if (GIT_REMOTE) {
        GIT_REMOTE.addEventListener('input', function () {
            const GIT_REMOTE = this.value.trim();
            const verificationDiv = document.getElementById('gitVerification');
            const parsedInfoDiv = document.getElementById('parsedInfo');

            if (!GIT_REMOTE) {
                if (verificationDiv) verificationDiv.style.display = 'none';
                return;
            }

            let match = GIT_REMOTE.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/) ||
                GIT_REMOTE.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);

            if (match) {
                const [, host, group, project] = match;

                setSelectValue('GITLAB_HOST', host === 'gitlab.com' ? 'gitlab.com' : 'other');

                if (host !== 'gitlab.com') {
                    const customInput = document.getElementById('customGITLAB_HOST');
                    if (customInput) {
                        customInput.style.display = 'block';
                        customInput.value = host;
                    }
                }


                // grab the <select> instead of checked radio
                const GIT_REPO = document.getElementById('GIT_REPO');

                // run your logic whenever it changes
                GIT_REPO.addEventListener('change', (e) => {
                    const GIT_REPO = e.target.value;           // now "user" or "group"
                    if (GIT_REPO === 'group') {
                        setFieldValue('GITLAB_GROUP', group);
                        setFieldValue('GITLAB_USER', '');
                    } else {
                        setFieldValue('GITLAB_USER', group);
                        setFieldValue('GITLAB_GROUP', '');
                    }
                });



                const repoType = document.querySelector('input[name="repoType"]:checked')?.value;
                if (repoType === 'group') {
                    setFieldValue('GITLAB_GROUP', group);
                    setFieldValue('GITLAB_USER', '');
                } else {
                    setFieldValue('GITLAB_USER', group);
                    setFieldValue('GITLAB_GROUP', '');
                }

                setFieldValue('PROJECT_NAME ', project);

                setFieldValue('devTunnel', project.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev');

                if (parsedInfoDiv) {
                    parsedInfoDiv.innerHTML = `
                        <strong>✅ Successfully parsed:</strong><br>
                        <strong>🌐 GitLab Host:</strong> ${host}<br>
                        <strong>🏢 Group/User:</strong> ${group}<br>
                        <strong>📁 Project:</strong> ${project}
                    `;
                }
                if (verificationDiv) verificationDiv.style.display = 'block';
            } else {
                if (parsedInfoDiv) {
                    parsedInfoDiv.innerHTML = `
                        <span style="color: #f44336;">❌ Could not parse git remote</span><br>
                        <small>Expected format: git@hostname:group/project.git</small>
                    `;
                }
                if (verificationDiv) verificationDiv.style.display = 'block';
            }
        });
    }




    function openACCIDdrop() {
        const config = collectFormConfig(); // from earlier
        config.BLOTTER_DIR = `${config.PROJECT_NAME}/sugarcube/`;

        if (!config.GITLAB_USER || !config.PROJECT_NAME) {
            alert('Please fill in GitLab User and Project Name');
            return;
        }

        fetch('http://localhost:9848/accid_drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config)
        })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    showTerminalWithInstructions(result);
                } else {
                    alert('❌ Setup failed: ' + result.error);
                }
            })
            .catch(error => {
                alert('❌ Could not connect to Python bridge. Make sure accid_drop.py is running.');
            });
    }





</script>
