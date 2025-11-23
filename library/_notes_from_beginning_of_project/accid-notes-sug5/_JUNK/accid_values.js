

    <script>
        // NEW: Project Type Selection Function
function selectProjectType(type) {
    // Update visual selection
    document.querySelectorAll('.project-type').forEach(el => {
        el.classList.remove('selected');
    });
    document.querySelector(`[data-type="${type}"]`).classList.add('selected');

    // Update hidden field
    document.getElementById('projectType').value = type;

    // Show/hide React-specific fields
    const reactFields = document.getElementById('reactFields');
    if (type === 'react') {
        reactFields.style.display = 'block';
    } else {
        reactFields.style.display = 'none';
    }

    console.log('Project type selected:', type); // Debug log
}
        // Handle GitLab host selection
        document.getElementById('gitlabHost').addEventListener('change', function() {
            const customInput = document.getElementById('customGitlabHost');
            if (this.value === 'other') {
                customInput.style.display = 'block';
                customInput.required = true;
            } else {
                customInput.style.display = 'none';
                customInput.required = false;
                customInput.value = '';
            }
        });

        // Add GitLab Remote Parsing
        document.getElementById('gitRemote').addEventListener('input', function() {
            const gitRemote = this.value.trim();
            const verificationDiv = document.getElementById('gitVerification');
            const parsedInfoDiv = document.getElementById('parsedInfo');

            if (!gitRemote) {
                verificationDiv.style.display = 'none';
                return;
            }

            // Parse git@hostname:group/project.git or https://hostname/group/project.git
            let match;

            // SSH format: git@hostname:group/project.git
            match = gitRemote.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/);
            if (!match) {
                // HTTPS format: https://hostname/group/project.git
                match = gitRemote.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);
            }

            if (match) {
                const host = match[1];
                const group = match[2];
                const project = match[3];

                // Auto-fill fields
                document.getElementById('gitlabHost').value =
                    (host === 'gitlab.com') ? 'gitlab.com' : 'other';

                if (host !== 'gitlab.com') {
                    document.getElementById('customGitlabHost').style.display = 'block';
                    document.getElementById('customGitlabHost').value = host;
                }

                // Check if it's a group or personal repo
                const repoType = document.querySelector('input[name="repoType"]:checked').value;
                if (repoType === 'group') {
                    // Group repo: git@host:groupname/project.git
                    // Put group name in Group field, leave Username empty
                    document.getElementById('gitlabGroup').value = group;
                    document.getElementById('GITLAB_USER').value = '';
                } else {
                    // Personal repo: git@host:username/project.git
                    // Put username in Username field, leave Group empty
                    document.getElementById('GITLAB_USER').value = group;
                    document.getElementById('gitlabGroup').value = '';
                }
                document.getElementById('devProject').value = project;
                document.getElementById('localFolder').value = project.toLowerCase().replace(/[^a-z0-9]/g, '-');
                document.getElementById('devTunnel').value = project.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';

                parsedInfoDiv.innerHTML = `
                    <strong>✅ Successfully parsed:</strong><br>
                    <strong>🌐 GitLab Host:</strong> ${host}<br>
                    <strong>🏢 Group/User:</strong> ${group}<br>
                    <strong>📁 Project:</strong> ${project}
                `;

                verificationDiv.style.display = 'block';
            } else {
                parsedInfoDiv.innerHTML = `
                    <span style="color: #f44336;">❌ Could not parse git remote</span><br>
                    <small>Expected format: git@hostname:group/project.git</small>
                `;
                verificationDiv.style.display = 'block';
            }
        });

        // Auto-fill local folder based on project name
        document.getElementById('devProject').addEventListener('input', function() {
            const localFolder = document.getElementById('localFolder');
            if (!localFolder.value) {
                localFolder.value = this.value.toLowerCase().replace(/[^a-z0-9]/g, '-');
            }
        });

        // Auto-fill tunnel name based on project
        document.getElementById('devProject').addEventListener('input', function() {
            const tunnelName = document.getElementById('devTunnel');
            if (!tunnelName.value) {
                tunnelName.value = this.value.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';
            }
        });

        // Form submission
        document.getElementById('configForm').addEventListener('submit', function(e) {
        e.preventDefault();

        const formData = new FormData(this);
        const config = {};

        // Build config object
        for (let [key, value] of formData.entries()) {
            config[key] = value;
        }

        // Handle custom GitLab host
        if (config.gitlabHost === 'other') {
            config.gitlabHost = config.customGitlabHost;
        }
        delete config.customGitlabHost;

        // ✅ ADD MISSING FIELDS THAT THE BASH SCRIPT EXPECTS:

        // Generate localFolder from devProject if not provided
        if (!config.localFolder) {
            config.localFolder = config.devProject;
        }

        // Set defaults for empty optional fields
        config.devTunnel = config.devTunnel || config.devProject.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';
        config.stagingUrl = config.stagingUrl || '';
        config.prodUrl = config.prodUrl || '';
        config.gitlabGroup = config.gitlabGroup || '';

        // Auto-generate staging/prod project names if not provided
        if (!config.stagingProject && config.devProject) {
            if (config.devProject.includes('-dev')) {
                config.stagingProject = config.devProject.replace('-dev', '-stage');
            } else {
                config.stagingProject = config.devProject + '-stage';
            }
        }

        if (!config.prodProject && config.devProject) {
            if (config.devProject.includes('-dev')) {
                config.prodProject = config.devProject.replace('-dev', '-prod');
            } else {
                config.prodProject = config.devProject + '-prod';
            }
        }

        // ✅ ENSURE PROJECT TYPE IS INCLUDED
        if (!config.projectType) {
            config.projectType = 'standard'; // Default fallback
        }

        console.log('Generated config:', config); // Debug log

                // Show preview
                const preview = document.getElementById('configPreview');
                const content = document.getElementById('configContent');
                content.textContent = JSON.stringify(config, null, 2);
                preview.style.display = 'block';

                // Download config file
                const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'accid_config.json';
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);

            // Get current directory path
            const currentPath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/'));

            // Show terminal instructions with copy buttons
                    const setupInstructions = document.getElementById('setupInstructions');
            setupInstructions.innerHTML = `
                <h3>🚀 Next Steps:</h3>
                <p>Your <strong>${config.projectType === 'react' ? '⚛️ React' : '🌐 Standard'}</strong> configuration file has been downloaded. Now you need to run the setup script:</p>

                <div class="command-box">
                    <div class="command-title">1. Open Terminal/Command Prompt</div>
                </div>

                <div class="command-box">
                    <div class="command-title">2. Move config file to the private folder</div>
                    <div class="command-line">
                        <code>mv ~/Downloads/accid_config.json ACCID/dashboard/private/accid_config.json</code>
                        <button onclick="copyToClipboard('mv ~/Downloads/accid_config.json ACCID/dashboard/private/accid_config.json')" class="copy-btn">Copy</button>
                    </div>
                </div>

                <div class="command-box">
                    <div class="command-title">3. Navigate to the ACCID folder</div>
                    <div class="command-line">
                        <code>cd ACCID</code>
                        <button onclick="copyToClipboard('cd ACCID')" class="copy-btn">Copy</button>
                    </div>
                </div>

                <div class="command-box">
                    <div class="command-title">4. Make the script executable and run it</div>
                    <div class="command-line">
                        <code>chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh</code>
                        <button onclick="copyToClipboard('chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh')" class="copy-btn">Copy</button>
                    </div>
                </div>

                <p style="margin-top: 20px; font-weight: bold;">After setup completes, you can start using your ACCID environment!</p>
                <p style="color: #4CAF50;">✨ Your setup will automatically create the ${config.projectType === 'react' ? 'React-optimized' : 'standard'} GitLab CI configuration!</p>
            `;
            setupInstructions.style.display = 'block';

            // Scroll to instructions
            setupInstructions.scrollIntoView({ behavior: 'smooth' });
        });

        // Function to copy text to clipboard
        function copyToClipboard(text) {
            navigator.clipboard.writeText(text).then(() => {
                alert('Command copied to clipboard!');
            }).catch(err => {
                console.error('Failed to copy: ', err);
            });
        }

        // Auto-fill GitLab project name based on remote URL
        document.getElementById('gitRemote').addEventListener('input', function() {
            const gitRemote = this.value.trim();
            const verificationDiv = document.getElementById('gitVerification');
            const parsedInfoDiv = document.getElementById('parsedInfo');

            if (!gitRemote) {
                verificationDiv.style.display = 'none';
                return;
            }

            // Parse git@hostname:group/project.git or https://hostname/group/project.git
            let match;

            // SSH format: git@hostname:group/project.git
            match = gitRemote.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/);
            if (!match) {
                // HTTPS format: https://hostname/group/project.git
                match = gitRemote.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);
            }

            if (match) {
                const host = match[1];
                const group = match[2];
                const project = match[3];

                // Auto-fill fields
                document.getElementById('gitlabHost').value =
                    (host === 'gitlab.com') ? 'gitlab.com' : 'other';

                if (host !== 'gitlab.com') {
                    document.getElementById('customGitlabHost').style.display = 'block';
                    document.getElementById('customGitlabHost').value = host;
                }

                // Check if it's a group or personal repo
                const repoType = document.querySelector('input[name="repoType"]:checked').value;
                if (repoType === 'group') {
                    // Group repo: git@host:groupname/project.git
                    document.getElementById('gitlabGroup').value = group;
                    // Leave username empty for user to fill
                    document.getElementById('GITLAB_USER').value = '';
                } else {
                    // Personal repo: git@host:username/project.git
                    document.getElementById('GITLAB_USER').value = group;
                    document.getElementById('gitlabGroup').value = '';
                }
                document.getElementById('gitlabProject').value = project;
                document.getElementById('devProject').value = project;
                document.getElementById('localFolder').value = project.toLowerCase().replace(/[^a-z0-9]/g, '-');
                document.getElementById('devTunnel').value = project.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';

                parsedInfoDiv.innerHTML = `
                    <strong>✅ Successfully parsed:</strong><br>
                    <strong>🌐 GitLab Host:</strong> ${host}<br>
                    <strong>🏢 Group/User:</strong> ${group}<br>
                    <strong>📁 Project:</strong> ${project}
                `;

                verificationDiv.style.display = 'block';
            } else {
                parsedInfoDiv.innerHTML = `
                    <span style="color: #f44336;">❌ Could not parse git remote</span><br>
                    <small>Expected format: git@hostname:group/project.git</small>
                `;
                verificationDiv.style.display = 'block';
            }
        });

        // Form validation
        const requiredFields = document.querySelectorAll('input[required]');
        requiredFields.forEach(field => {
            field.addEventListener('blur', function() {
                if (!this.value) {
                    this.style.borderColor = '#f44336';
                } else {
                    this.style.borderColor = '#4CAF50';
                }
            });
        });

        // Auto-fill GitLab project names based on dev project
        document.getElementById('devProject').addEventListener('input', function() {
            const projectName = this.value;
            const localFolder = document.getElementById('localFolder');
            const tunnelName = document.getElementById('devTunnel');
            const stagingProject = document.getElementById('stagingProject');
            const prodProject = document.getElementById('prodProject');

            if (!localFolder.value) {
                localFolder.value = projectName.toLowerCase().replace(/[^a-z0-9]/g, '-');
            }

            if (!tunnelName.value) {
                tunnelName.value = projectName.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';
            }

            if (!stagingProject.value) {
                stagingProject.value = projectName;
            }

            if (!prodProject.value) {
                prodProject.value = projectName;
            }
        });

        // Auto-fill suggestions based on development project name
        document.getElementById('devProject').addEventListener('input', function() {
            const projectName = this.value;
            const localFolder = document.getElementById('localFolder');
            const tunnelName = document.getElementById('devTunnel');
            const stagingProject = document.getElementById('stagingProject');
            const prodProject = document.getElementById('prodProject');

            // Only auto-fill if fields are empty
            if (!localFolder.value) {
                localFolder.value = projectName;
            }

            if (!tunnelName.value) {
                tunnelName.value = projectName.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';
            }

            // Suggest staging and prod project names based on patterns
            if (!stagingProject.value && projectName.includes('-dev')) {
                stagingProject.value = projectName.replace('-dev', '-stage');
            } else if (!stagingProject.value) {
                stagingProject.value = projectName + '-stage';
            }

            if (!prodProject.value && projectName.includes('-dev')) {
                prodProject.value = projectName.replace('-dev', '-prod');
            } else if (!prodProject.value) {
                prodProject.value = projectName + '-prod';
            }
        });

        /*
        // Auto-extract server names from URLs
        document.getElementById('stagingUrl').addEventListener('input', function() {
            const url = this.value.trim();
            const serverField = document.getElementById('stagingServer');

            if (url && !serverField.value) {
                try {
                    const hostname = new URL(url).hostname;
                    serverField.value = hostname;
                } catch (e) {
                    // Invalid URL, do nothing
                }
            }
        });

        document.getElementById('prodUrl').addEventListener('input', function() {
            const url = this.value.trim();
            const serverField = document.getElementById('prodServer');

            if (url && !serverField.value) {
                try {
                    const hostname = new URL(url).hostname;
                    serverField.value = hostname;
                } catch (e) {
                    // Invalid URL, do nothing
                }
            }
        });
        */
    </script>


<script>
    function showInstructions() {
        const instructionsDiv = document.getElementById('instructions');
        instructionsDiv.style.display = 'block';
        document.querySelector('.macos-button').innerHTML = '✨ HIDE INSTRUCTIONS ✨';
        document.querySelector('.macos-button').onclick = closeInstructions;
    }

    function closeInstructions() {
        const instructionsDiv = document.getElementById('instructions');
        instructionsDiv.style.display = 'none';
        document.querySelector('.macos-button').innerHTML = '🍎 CLICK HERE macOS users: You have 1 extra step to ensure success!';
        document.querySelector('.macos-button').onclick = showInstructions;
    }
</script>


<script>
    function showInstructionsBtm(event) {
        event.preventDefault(); // Prevent form submission/validation
        const instructionsDiv = document.getElementById('instructionsBtm');
        instructionsDiv.style.display = 'block';
        document.querySelector('.macos-button-bottom').innerHTML = '✨ HIDE INSTRUCTIONS ✨';
        document.querySelector('.macos-button-bottom').onclick = closeInstructionsBtm;
    }

    function closeInstructionsBtm() {
        event.preventDefault();
        const instructionsDiv = document.getElementById('instructionsBtm');
        instructionsDiv.style.display = 'none';
        document.querySelector('.macos-button-bottom').innerHTML = '🍎 CLICK HERE macOS users: You have 1 extra step to ensure success!';
        document.querySelector('.macos-button-bottom').onclick = function(event) { showInstructionsBtm(event); };
    }
</script>

<script>
    let originalConfig = {};
    let hasChanges = false;
    let isExistingConfig = false;

    // Initialize on page load
    document.addEventListener('DOMContentLoaded', function() {
        checkForExistingConfig();
    });

    function checkForExistingConfig() {
        // Simulate API call to check for master config
        // In real implementation, this would be a fetch to your backend
        fetch('/api/check_master_config')
            .then(response => response.json())
            .then(config => {
                document.getElementById('loading').classList.add('hidden');

                if (config.exists) {
                    populateFormWithExisting(config);
                    showExistingConfigBanner(config);
                    isExistingConfig = true;
                } else {
                    showNewConfigForm();
                }

                document.getElementById('main-content').classList.remove('hidden');
            })
            .catch(() => {
                // Fallback: assume no existing config
                document.getElementById('loading').classList.add('hidden');
                showNewConfigForm();
                document.getElementById('main-content').classList.remove('hidden');
            });
    }

    function populateFormWithExisting(config) {
        originalConfig = { ...config };

        // Populate all form fields
        document.getElementById('GITLAB_USER').value = config.GITLAB_USER || '';
        document.getElementById('gitlabHost').value = config.gitlabHost || 'gitlab.com';
        document.getElementById('gitlabGroup').value = config.gitlabGroup || '';
        document.getElementById('devProject').value = config.devProject || '';
        document.getElementById('localFolder').value = config.localFolder || '';
        document.getElementById('stagingProject').value = config.stagingProject || '';
        document.getElementById('prodProject').value = config.prodProject || '';
        document.getElementById('projectType').value = config.projectType || 'standard';
        document.getElementById('nodeVersion').value = config.nodeVersion || '18';
        document.getElementById('packageManager').value = config.packageManager || 'npm';
        document.getElementById('devTunnel').value = config.devTunnel || '';
        document.getElementById('stagingUrl').value = config.stagingUrl || '';
        document.getElementById('prodUrl').value = config.prodUrl || '';
        document.getElementById('port').value = config.port || '8000';

        // Show React settings if needed
        toggleReactSettings();

        // Add change detection
        addChangeDetection();
    }

    function showExistingConfigBanner(config) {
        const banner = document.getElementById('config-banner');
        const projectName = document.getElementById('project-name');

        projectName.textContent = config.devProject || 'Unknown Project';
        banner.classList.remove('hidden');

        document.getElementById('page-title').textContent = '✏️ Edit Your ACCID Configuration';
    }

    function showNewConfigForm() {
        document.getElementById('page-title').textContent = '🚀 A.C.C.I.D. Configuration';
    }

    function addChangeDetection() {
        const formInputs = document.querySelectorAll('#accid-form input, #accid-form select');

        formInputs.forEach(input => {
            input.addEventListener('change', checkForChanges);
            input.addEventListener('input', checkForChanges);
        });
    }

    function checkForChanges() {
        if (!isExistingConfig) return;

        hasChanges = false;
        const currentValues = getFormValues();

        // Check each field against original
        for (let key in originalConfig) {
            if (currentValues[key] !== originalConfig[key]) {
                hasChanges = true;
                break;
            }
        }

        updateBanner();
    }

    function getFormValues() {
        const form = document.getElementById('accid-form');
        const formData = new FormData(form);
        const values = {};

        for (let [key, value] of formData.entries()) {
            values[key] = value;
        }

        return values;
    }

    function updateBanner() {
        const banner = document.getElementById('config-banner');

        if (hasChanges) {
            banner.className = 'banner modified-config';
            banner.innerHTML = `
                <h2>⚠️ Configuration Modified</h2>
                <p>You've made changes - click "Configure ACCID" to apply them</p>
            `;
            document.getElementById('submit-btn').textContent = '💾 Save & Configure ACCID';
        } else {
            banner.className = 'banner existing-config';
            banner.innerHTML = `
                <h2>📋 Using Previous Configuration</h2>
                <p>Found existing setup for <strong>${originalConfig.devProject}</strong> - review and update as needed</p>
                <button onclick="useAsIs()" class="btn primary">✅ Use As-Is (No Changes)</button>
            `;
            document.getElementById('submit-btn').textContent = '🚀 Configure ACCID';
        }
    }

    function useAsIs() {
        // Skip setup, go straight to dashboard
        window.location.href = '/dashboard/';
    }

    function toggleReactSettings() {
        const projectType = document.getElementById('projectType').value;
        const reactSettings = document.getElementById('react-settings');

        if (projectType === 'react') {
            reactSettings.classList.remove('hidden');
        } else {
            reactSettings.classList.add('hidden');
        }
    }




    function handleSubmit(event) {
        event.preventDefault();

        const formData = getFormValues();

        // Create JSON config
        const config = {
            GITLAB_USER: formData.GITLAB_USER,
            gitlabHost: formData.gitlabHost,
            gitlabGroup: formData.gitlabGroup,
            devProject: formData.devProject,
            localFolder: formData.localFolder || formData.devProject,
            stagingProject: formData.stagingProject,
            prodProject: formData.prodProject,
            projectType: formData.projectType,
            nodeVersion: formData.nodeVersion,
            packageManager: formData.packageManager,
            devTunnel: formData.devTunnel,
            stagingUrl: formData.stagingUrl,
            prodUrl: formData.prodUrl,
            port: formData.port,
        };

        // Download the config file
        downloadConfig(config);
    }

    function downloadConfig(config) {
        const configJson = JSON.stringify(config, null, 2);
        const blob = new Blob([configJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = 'accid_config.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        // Show next steps
        alert('Configuration downloaded! Now run: ./setup_accid_script.sh');
    }
</script>
