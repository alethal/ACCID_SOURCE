


<script>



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
                    config.GITLAB_HOST = config.GITLAB_HOST_CUSTOM_URL;
                }
                delete config.customGITLAB_HOST;

                // Set defaults for empty fields
                //config.devTunnel = config.devTunnel || (config.DEV_PROJECT ? config.DEV_PROJECT.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev' : '');
                config.DEV_PROJECT_DIR = config.DEV_PROJECT_DIR || '';
                config.DEV_PROJECT_GITLAB_ID = config.DEV_PROJECT_GITLAB_ID || '';
                config.STAGE_PROJECT_DIR = config.STAGE_PROJECT_DIR || '';
                config.STAGE_PROJECT_GITLAB_ID = config.STAGE_PROJECT_GITLAB_ID || '';
                config.PROD_PROJECT_DIR = config.PROD_PROJECT_DIR || '';
                config.PROD_PROJECT_GITLAB_ID = config.PROD_PROJECT_GITLAB_ID || '';
                config.BLOTTER_DIR = config.BLOTTER_DIR || '';
                config.STAGING_URL = config.STAGING_URL || '';
                config.PROD_URL = config.PROD_URL || '';
                config.GITLAB_GROUP = config.GITLAB_GROUP || '';
                config.PROJECT_TYPE = config.PROJECT_TYPE || 'standard';
                config.LHRUN_CUSTOM_DOMAIN = config.LHRUN_CUSTOM_DOMAIN || '';
                config.LHRUN_SUB_DOMAIN = config.LHRUN_SUB_DOMAIN || '';

                // Auto-generate staging/prod project names
                /*if (!config.STAGING_PROJECT && config.DEV_PROJECT) {
                    config.STAGING_PROJECT = config.DEV_PROJECT.includes('-dev') ?
                        config.DEV_PROJECT.replace('-dev', '-stage') : config.DEV_PROJECT + '-stage';
                }
                if (!config.PROD_PROJECT && config.DEV_PROJECT) {
                    config.PROD_PROJECT = config.DEV_PROJECT.includes('-dev') ?
                        config.DEV_PROJECT.replace('-dev', '-prod') : config.DEV_PROJECT + '-prod';
                }
                        */

                // Add localFolder field that your backend expects
                //config.localFolder = config.PROJECT_NAME;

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

<script>
    function openACCIDdrop() {

        attachFormHandler
        const data = {
            GITLAB_USER: document.getElementById('GITLAB_USER')?.value || '',
            PROJECT_NAME: document.getElementById('PROJECT_NAME')?.value || '',
            PROJECT_TYPE: document.getElementById('PROJECT_TYPE')?.value || 'standard',
            GITLAB_HOST: document.getElementById('GITLAB_HOST')?.value || 'gitlab.com',
            GITLAB_GROUP: document.getElementById('GITLAB_GROUP')?.value || ''
        };

       // Explicitly calculate where the blotter should go
        const BLOTTER_DIR = `${data.PROJECT_NAME}/sugarcube/`;
        data.BLOTTER_DIR = BLOTTER_DIR;

        if (!data.GITLAB_USER || !data.PROJECT_NAME) {
            alert('Please fill in GitLab User and Project Name');
            return;
        }

        // Start the setup process
        fetch('http://localhost:9848/accid_drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    // Show terminal and instructions
                    showTerminalWithInstructions(result);
                } else {
                    alert('❌ Setup failed: ' + result.error);
                }
            })
            .catch(error => {
                alert('❌ Could not connect to Python bridge. Make sure python3 accid_drop.py is running.');
            });
    }

    function showTerminalWithInstructions(setupInfo) {
        // Show terminal container
        const terminalContainer = document.getElementById('terminal-container');
        if (terminalContainer) {
            terminalContainer.style.display = 'block';

            // Set terminal iframe source
            const terminalFrame = document.getElementById('terminal-frame');
            if (terminalFrame) {
                terminalFrame.src = setupInfo.terminal_url; // http://localhost:8888
            }

            // Show command to run
            const commandDisplay = document.getElementById('command-display');
            if (commandDisplay) {
                commandDisplay.textContent = setupInfo.command_to_run;
            }

            console.log('✅ Terminal ready at:', setupInfo.terminal_url);
            console.log('📋 Run this command:', setupInfo.command_to_run);
        }
    }

</script>

<script>
    function copySetupCommand() {
        const command = document.getElementById('setup-command').textContent;
        navigator.clipboard.writeText(command.trim());
        alert('Command copied! Paste it in the terminal below.');
    }

    function checkSetupComplete() {
        // Hide terminal and show next step
        document.getElementById('setup-terminal').style.display = 'none';
        alert('🎉 Setup complete! Your project is ready.');
        // Continue to next phase...
    }
</script>


<body>






<div id="site-demo-banner" class="announcement-banner demo" style="display:none;">
🎬 DEMO MODE: This configuration will NOT be saved when you close ACCID!
    <br><small>💡 Use this to explore features, then run in production mode to save your work.</small>
</div>
<div class="page-container" style="position: relative; min-height: 100vh;">
          <!-- Demo Mode Banner -->

        <div class="container">
   <!-- Universal Announcements -->

            <div class="header">
                <h1>🚀 <span>Welcome to A.C.C.I.D.</span></h1>
                <div class="subtitle"><span>A</span>ccessible <span>C</span>ross <span>C</span>loud <span>I</span>nfrastructure & <span>D</span>eployment</div>
            </div>






<!-- Add to accid_taker.html -->
<div id="setup-terminal" style="display:none;">
    <div class="wrap-terminal">
    <h2>🔧 Setup Terminal - Manual Execution</h2>

    <div style="background: #f0f8ff; padding: 15px; border-radius: 8px; margin-bottom: 15px;">
        <h3>📋 Instructions:</h3>
        <ol>
            <li><strong>Copy this command:</strong>
                <code id="setup-command" style="background: #e6e6e6; padding: 5px;">
            setup_accid_script.sh PROJECT_NAME
                </code>
                <button onclick="copySetupCommand()">📋 Copy</button>
            </li>
            <li><strong>Paste it in the terminal below</strong></li>
            <li><strong>Press Enter</strong> to start setup</li>
            <li><strong>Answer Y/N</strong> to any prompts that appear</li>
            <li><strong>Wait for "Setup Complete!"</strong> message</li>
        </ol>
    </div>

    <!-- Terminal iframe -->
    <iframe src="http://localhost:8888"
            width="100%"
            height="500px"
            style="border: 2px solid #ccc; border-radius: 8px; display: block;">
    </iframe>

    <div style="margin-top: 10px; text-align: center;">
        <button onclick="checkSetupComplete()" style="padding: 10px 20px;">
            ✅ Setup Complete - Continue
        </button>
    </div>
</div>

<script>
function copySetupCommand() {
    const command = document.getElementById('setup-command').textContent;
    navigator.clipboard.writeText(command.trim());
    alert('Command copied! Paste it in the terminal below.');
}

function checkSetupComplete() {
    // Hide terminal and show next step
    document.getElementById('setup-terminal').style.display = 'none';
    alert('🎉 Setup complete! Your project is ready.');
    // Continue to next phase...
}
</script>
</div>



<div class="topnav">
<div class="nav-project-title">$PROJECT_NAME:</div>
<div class="accid-project-elements">
  <a class="/" href="config_exports.html" class="accid-project">CONFIGURATION / exports</a>
  <a href="/results.html" class="accid-project">Environments</a>
</div>
  <div class="accid-nav-elements">
  <a href="/about" class="accid-nav">ABOUT A.C.C.I.D.</a>
  <a href="/more-accid"  class="accid-nav">Next Steps</a>
  </div>
</div>











<script>

    // GitLab URL Parser Logic
    function parseGitLabURL(url) {
        if (!url) return null;

        const result = {
            host: null,
            user: null,
            group: null,
            project: null,
            protocol: null
        };

        try {
            // SSH format: git@host:path/project.git
            const sshMatch = url.match(/^git@([^:]+):(.+)\.git$/);
            if (sshMatch) {
                result.protocol = 'ssh';
                result.host = sshMatch[1];
                const path = sshMatch[2];

                // Check if path has group (contains /)
                if (path.includes('/')) {
                    const pathParts = path.split('/');
                    result.group = pathParts[0];
                    result.project = pathParts[1];
                } else {
                    result.user = path.split('/')[0];
                    result.project = path;
                }

                return result;
            }

            // HTTPS format: https://host/user/project.git or https://host/group/project.git
            const httpsMatch = url.match(/^https:\/\/([^\/]+)\/(.+?)(?:\.git)?$/);
            if (httpsMatch) {
                result.protocol = 'https';
                result.host = httpsMatch[1];
                const path = httpsMatch[2];

                const pathParts = path.split('/');
                if (pathParts.length >= 2) {
                    // Could be user/project or group/project
                    // We'll determine based on the repo type selection
                    const repoType = document.getElementById('GITLAB_REPO_TYPE').value;

                    if (repoType === 'group') {
                        result.group = pathParts[0];
                    } else {
                        result.user = pathParts[0];
                    }
                    result.project = pathParts[1];
                }

                return result;
            }

        } catch (e) {
            console.error('URL parsing error:', e);
        }

        return null;
    }

    function updateFieldsFromParsing(parsed) {
        if (!parsed) return;

        const resultDiv = document.getElementById('parse-result');
        const hostSelect = document.getElementById('gitlab-host');
        const customHostInput = document.getElementById('custom-gitlab-host');
        const groupInput = document.getElementById('gitlab-group');
        const projectInput = document.getElementById('PROJECT_NAME');

        // Update host
        if (parsed.host) {
            if (parsed.host === 'gitlab.com') {
                hostSelect.value = 'gitlab.com';
                document.getElementById('custom-host-group').style.display = 'none';
            } else {
                hostSelect.value = 'custom';
                document.getElementById('custom-host-group').style.display = 'block';
                customHostInput.value = parsed.host;
                customHostInput.classList.add('auto-filled');
                setTimeout(() => customHostInput.classList.remove('auto-filled'), 1000);
            }
        }

        // Update group (if detected)
        if (parsed.group) {
            groupInput.value = parsed.group;
            groupInput.classList.add('auto-filled');
            setTimeout(() => groupInput.classList.remove('auto-filled'), 1000);
        }

        // Update project name
        if (parsed.project) {
            projectInput.value = parsed.project;
            projectInput.classList.add('auto-filled');
            setTimeout(() => projectInput.classList.remove('auto-filled'), 1000);
        }

        // Show parsing result
        resultDiv.style.display = 'block';
        resultDiv.classList.remove('parse-error');
        resultDiv.innerHTML = `
                ✅ <strong>Successfully parsed Git remote:</strong><br>
                🌐 <strong>GitLab Host:</strong> ${parsed.host}<br>
                ${parsed.group ? `👥 <strong>Group:</strong> ${parsed.group}<br>` : ''}
                ${parsed.user ? `👤 <strong>User:</strong> ${parsed.user}<br>` : ''}
                📁 <strong>Project:</strong> ${parsed.project}<br>
                🔧 <strong>Protocol:</strong> ${parsed.protocol.toUpperCase()}
                <div style="margin-top: 10px; font-size: 12px; opacity: 0.8;">
                    💡 Auto-filled fields are highlighted. You can still edit them manually.
                </div>
            `;
    }

    function showParsingError(message) {
        const resultDiv = document.getElementById('parse-result');
        resultDiv.style.display = 'block';
        resultDiv.classList.add('parse-error');
        resultDiv.innerHTML = `
                ❌ <strong>Could not parse Git URL:</strong><br>
                ${message}<br>
                <div style="margin-top: 10px; font-size: 12px;">
                    💡 Please check the URL format or enter details manually.
                </div>
            `;
    }

    // Event Listeners
    document.getElementById('git-remote').addEventListener('input', function () {
        const url = this.value.trim();

        if (!url) {
            document.getElementById('parse-result').style.display = 'none';
            return;
        }

        const parsed = parseGitLabURL(url);

        if (parsed) {
            updateFieldsFromParsing(parsed);
        } else {
            showParsingError('URL format not recognized. Expected SSH (git@host:path.git) or HTTPS (https://host/path.git) format.');
        }
    });

    // Show/hide custom host field
    document.getElementById('gitlab-host').addEventListener('change', function () {
        const customGroup = document.getElementById('custom-host-group');
        if (this.value === 'custom') {
            customGroup.style.display = 'block';
        } else {
            customGroup.style.display = 'none';
        }
    });

    // Re-parse when repo type changes
    document.getElementById('GITLAB_REPO_TYPE').addEventListener('change', function () {
        const gitRemoteInput = document.getElementById('git-remote');
        if (gitRemoteInput.value.trim()) {
            // Trigger re-parsing
            gitRemoteInput.dispatchEvent(new Event('input'));
        }
    });

    // Demo functionality - you can remove this in production
    console.log('🦊 GitLab URL Parser Ready!');
    console.log('Try pasting: git@spiffydesign.com:spiffy_set/flap-dev.git');
</script>







<script>

        /*

        // ===== SMART GITLAB REMOTE PARSING =====
        const GIT_REMOTE = document.getElementById('GIT_REMOTE');
        if (GIT_REMOTE) {
            GIT_REMOTE.addEventListener('input', function () {
                const gitRemoteValue = this.value.trim();
                const verificationDiv = document.getElementById('gitVerification');
                const parsedInfoDiv = document.getElementById('parsedInfo');

                if (!gitRemoteValue) {
                    if (verificationDiv) verificationDiv.style.display = 'none';
                    return;
                }

                console.log(`🔍 Parsing Git remote: ${gitRemoteValue}`);

                // Parse both SSH and HTTPS formats
                let match = gitRemoteValue.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/) ||
                    gitRemoteValue.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);

                if (match) {
                    const [, host, groupOrUser, project] = match;
                    console.log(`✅ Parsed: host=${host}, groupOrUser=${groupOrUser}, project=${project}`);

                    // Set GitLab host
                    setSelectValue('GITLAB_HOST', host === 'gitlab.com' ? 'gitlab.com' : 'other');

                    // Handle custom GitLab host
                    if (host !== 'gitlab.com') {
                        const customInput = document.getElementById('GITLAB_HOST_CUSTOM');
                        if (customInput) {
                            customInput.style.display = 'block';
                            customInput.value = host;
                            customInput.required = true;
                        }
                    }

                    // Get the repo type
                    const repoTypeSelect = document.getElementById('GITLAB_REPO_TYPE');
                    const currentRepoType = repoTypeSelect ? repoTypeSelect.value : 'personal';

                    // SMART AUTO-FILL: Only fill if fields are empty
                    if (currentRepoType === 'group') {
                        setFieldValue('GITLAB_GROUP', groupOrUser);  // Only if empty
                        setFieldValue('GITLAB_USER', '');           // Clear user field
                    } else {
                        setFieldValue('GITLAB_USER', groupOrUser);   // Only if empty
                        setFieldValue('GITLAB_GROUP', '');          // Clear group field
                    }

                    // SMART PROJECT NAME: Extract base project name and suggest it
                    const projectBase = project.replace(/-dev$|-stage$|-staging$|-prod$|-production$/, '');
                    setFieldValue('PROJECT_NAME', projectBase);  // Only if empty

                    // Trigger placeholder update after setting project name
                    setTimeout(updatePlaceholders, 100);

                    // Show success feedback
                    if (parsedInfoDiv) {
                        parsedInfoDiv.innerHTML = `
                        <strong>✅ Successfully parsed Git remote:</strong><br>
                        <strong>🌐 GitLab Host:</strong> ${host}<br>
                        <strong>🏢 ${currentRepoType === 'group' ? 'Group' : 'User'}:</strong> ${groupOrUser}<br>
                        <strong>📁 Project:</strong> ${project}<br>
                        <small>💡 Updated project name and placeholders. Your existing values preserved.</small>
                    `;
                    }
                    if (verificationDiv) verificationDiv.style.display = 'block';

                    showStatus('✅ Git remote parsed successfully', 'success');

                } else {
                    console.warn(`❌ Could not parse Git remote: ${gitRemoteValue}`);

                    // Show error feedback
                    if (parsedInfoDiv) {
                        parsedInfoDiv.innerHTML = `
                        <span style="color: #f44336;">❌ Could not parse Git remote URL</span><br>
                        <small><strong>Expected formats:</strong><br>
                        • SSH: <code>git@hostname:group/project.git</code><br>
                        • HTTPS: <code>https://hostname/group/project.git</code><br><br>
                        <strong>Example:</strong> <code>git@spiffydesign.com:spiffy_set/flap-dev.git</code></small>
                    `;
                    }
                    if (verificationDiv) verificationDiv.style.display = 'block';

                    showStatus('❌ Could not parse Git remote URL', 'error');
                }
            });
        }

        */
</script>
        <script>

        // ===== REPO TYPE CHANGE HANDLER =====
        const repoTypeSelect = document.getElementById('GITLAB_REPO_TYPE');
        if (repoTypeSelect) {
            repoTypeSelect.addEventListener('change', function () {
                console.log(`🔄 Repo type changed to: ${this.value}`);

                // Re-parse Git remote if it exists
                const gitRemoteField = document.getElementById('GIT_REMOTE');
                if (gitRemoteField && gitRemoteField.value.trim()) {
                    gitRemoteField.dispatchEvent(new Event('input', { bubbles: true }));
                }
            });
        }

        // ===== PROJECT NAME CHANGE HANDLER =====
        const projectNameField = document.getElementById('PROJECT_NAME');
        if (projectNameField) {
            projectNameField.addEventListener('input', updatePlaceholders);
            // Set initial placeholders
            updatePlaceholders();
        }

        // ===== FORM SUBMISSION FOR TESTING =====
        const configForm = document.getElementById('configForm');
        if (configForm) {
            configForm.addEventListener('submit', function(e) {
                e.preventDefault();
                console.log('📝 Form submitted for testing');

                const formData = new FormData(this);
                const config = {};

                // Build config object
                for (let [key, value] of formData.entries()) {
                    config[key] = value;
                }

                console.log('📄 Current form values:', config);

                // Show preview
                const preview = document.getElementById('configPreview');
                const content = document.getElementById('configContent');
                if (content) {
                    content.textContent = JSON.stringify(config, null, 2);
                }
                if (preview) {
                    preview.style.display = 'block';
                    preview.scrollIntoView({ behavior: 'smooth' });
                }

                showStatus('✅ Form values displayed below', 'success');
            });
        }

        // ===== TEST FUNCTIONS =====
        function testLoadConfig() {
            const testConfig = {
                PROJECT_NAME: 'awesome-webapp',
                GITLAB_USER: 'john-doe',
                GITLAB_HOST: 'gitlab.com',
                DEV_PROJECT_DIR: 'custom-dev-dir',
                STAGE_PROJECT_DIR: 'custom-stage-dir'
            };

            console.log('🧪 Testing config load...');
            applyConfigToForm(testConfig);
        }

        function clearConfig() {
            console.log('🧹 Clearing config...');
            window.currentConfig = null;

            // Clear form
            const form = document.getElementById('configForm');
            if (form) form.reset();

            // Reset GitLab host default
            const gitlabHost = document.getElementById('GITLAB_HOST');
            if (gitlabHost) gitlabHost.value = 'gitlab.com';

            // Update placeholders with default
            updatePlaceholders();

            showStatus('🧹 Config cleared', 'info');
        }

        // ===== INITIALIZATION =====
        document.addEventListener('DOMContentLoaded', function() {
            console.log('🚀 Unified GitLab Parser initialized');

            // Force set the default GitLab host value if blank
            const gitlabHost = document.getElementById('GITLAB_HOST');
            if (gitlabHost && !gitlabHost.value) {
                gitlabHost.value = 'gitlab.com';
            }

            showStatus('Ready! Type project name to see placeholders update', 'info');
        });
</script>









<!---
<script>
    function updatePlaceholders() {
        const PROJECT_NAME = document.getElementById('PROJECT_NAME')?.value || 'my-project';

        // Clean the project name: remove extra spaces, convert to lowercase
        const cleanName = PROJECT_NAME.trim().replace(/\s+/g, '-').toLowerCase();

        // Update placeholders dynamically
        setPlaceholder('DEV_PROJECT_DIR', `${cleanName}-dev`);
        setPlaceholder('DEV_PROJECT_GITLAB_ID', `${cleanName}-dev`);
        setPlaceholder('STAGE_PROJECT_DIR', `${cleanName}-stage`);
        setPlaceholder('STAGE_PROJECT_GITLAB_ID', `${cleanName}-stage`);
        setPlaceholder('PROD_PROJECT_DIR', `${cleanName}-prod`);
        setPlaceholder('PROD_PROJECT_GITLAB_ID', `${cleanName}-prod`);
    }

    function setPlaceholder(id, text) {
        const field = document.getElementById(id);
        if (field) {
            field.placeholder = text;
        }
    }

    // Call this when PROJECT_NAME changes
    const projectNameField = document.getElementById('PROJECT_NAME');
    if (projectNameField) {
        projectNameField.addEventListener('input', updatePlaceholders);
        // Set initial placeholders
        updatePlaceholders();
    }
</script>


<script>
    // Utility functions - these were missing in your original code
    function setSelectValue(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.value = value;
            // Trigger change event to handle any dependent logic
            element.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }

    function setFieldValue(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.value = value;
        }
    }

    // ===== GITLAB HOST CHANGE HANDLER =====
    const gitlabHostSelect = document.getElementById('GITLAB_HOST');
    if (gitlabHostSelect) {
        gitlabHostSelect.addEventListener('change', function () {
            const customInput = document.getElementById('GITLAB_HOST_CUSTOM_URL');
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
            const gitRemoteValue = this.value.trim();
            const verificationDiv = document.getElementById('gitVerification');
            const parsedInfoDiv = document.getElementById('parsedInfo');

            if (!gitRemoteValue) {
                if (verificationDiv) verificationDiv.style.display = 'none';
                return;
            }

            // Parse both SSH and HTTPS formats
            let match = gitRemoteValue.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/) ||
                gitRemoteValue.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);

            if (match) {
                const [, host, groupOrUser, project] = match;

                // Set GitLab host
                setSelectValue('GITLAB_HOST', host === 'gitlab.com' ? 'gitlab.com' : 'other');

                // Handle custom GitLab host
                if (host !== 'gitlab.com') {
                    const customInput = document.getElementById('GITLAB_HOST_CUSTOM');
                    if (customInput) {
                        customInput.style.display = 'block';
                        customInput.value = host;
                        customInput.required = true;
                    }
                }

                // Get the repo type from the select
                const repoTypeSelect = document.getElementById('GITLAB_REPO_TYPE');
                const currentRepoType = repoTypeSelect ? repoTypeSelect.value : 'personal';

                // Auto-fill based on current repo type selection
                if (currentRepoType === 'group') {
                    setFieldValue('GITLAB_GROUP', groupOrUser);
                    setFieldValue('GITLAB_USER', '');
                } else {
                    setFieldValue('GITLAB_USER', groupOrUser);
                    setFieldValue('GITLAB_GROUP', '');
                }

                const gitlabHostSelect = document.getElementById('GITLAB_HOST');
                const currentGitlabHost = gitlabHostSelect ? gitlabHostSelect.value : 'gitlab.com';


                // Show success feedback
                if (parsedInfoDiv) {
                    parsedInfoDiv.innerHTML = `
                        <strong>✅ Successfully parsed Git remote:</strong><br>
                        <strong>🌐 GitLab Host:</strong> ${host}<br>
                        <strong>🏢 ${currentRepoType === 'group' ? 'Group' : 'User'}:</strong> ${groupOrUser}<br>
                        <strong>📁 Project:</strong> ${project}<br>
                    `;
                }
                if (verificationDiv) verificationDiv.style.display = 'block';

            } else {
                // Show error feedback
                if (parsedInfoDiv) {
                    parsedInfoDiv.innerHTML = `
                        <span style="color: #f44336;">❌ Could not parse Git remote URL</span><br>
                        <small><strong>Expected formats:</strong><br>
                        • SSH: <code>git@hostname:group/project.git</code><br>
                        • HTTPS: <code>https://hostname/group/project.git</code><br><br>
                        <strong>Example:</strong> <code>git@spiffydesign.com:spiffy_set/flap-dev.git</code></small>
                    `;
                }
                if (verificationDiv) verificationDiv.style.display = 'block';
            }
        });
    }

    // ===== REPO TYPE CHANGE HANDLER =====
    const repoTypeSelect = document.getElementById('GITLAB_REPO_TYPE');
    if (repoTypeSelect) {
        repoTypeSelect.addEventListener('change', function () {
            // If there's already a parsed Git remote, re-parse it with the new repo type
            const gitRemoteField = document.getElementById('GIT_REMOTE');
            if (gitRemoteField && gitRemoteField.value.trim()) {
                gitRemoteField.dispatchEvent(new Event('input', { bubbles: true }));
            }
        });
    }
</script>

-->


<!--
<script>
/*
            let userEdited = {
                DEV_PROJECT_GITLAB_ID: false,
                STAGE_PROJECT_GITLAB_ID: false,
                PROD_PROJECT_GITLAB_ID: false,
            };

            // Listen for manual user edits
            document.getElementById('DEV_PROJECT_GITLAB_ID').addEventListener('input', () => {
                userEdited.DEV_PROJECT_GITLAB_ID = true;
            });
            document.getElementById('STAGE_PROJECT_GITLAB_ID').addEventListener('input', () => {
                userEdited.STAGE_PROJECT_GITLAB_ID = true;
            });
            document.getElementById('PROD_PROJECT_GITLAB_ID').addEventListener('input', () => {
                userEdited.PROD_PROJECT_GITLAB_ID = true;
            });

            // Sync GITLAB_ID if name changes
            document.getElementById('DEV_PROJECT_DIR').addEventListener('input', (e) => {
                if (!userEdited.DEV_PROJECT_GITLAB_ID) {
                    setFieldValue('DEV_PROJECT_GITLAB_ID', e.target.value);
                }
            });
            document.getElementById('STAGE_PROJECT_DIR').addEventListener('input', (e) => {
                if (!userEdited.STAGE_PROJECT_GITLAB_ID) {
                    setFieldValue('STAGE_PROJECT_GITLAB_ID', e.target.value);
                }
            });
            document.getElementById('PROD_PROJECT_DIR').addEventListener('input', (e) => {
                if (!userEdited.PROD_PROJECT_GITLAB_ID) {
                    setFieldValue('PROD_PROJECT_GITLAB_ID', e.target.value);
                }
            });

            function setFieldValue(id, value) {
                const el = document.getElementById(id);
                if (el) el.value = value;
            }
*/
</script>

-->









