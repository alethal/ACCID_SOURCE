// ===== SHARED UTILITY FUNCTIONS =====
function setFieldValue(id, value) {
    const field = document.getElementById(id);
    if (field) {
        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }
    return false;
}

function setRadioValue(name, value) {
    const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
    if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }
    return false;
}

function setSelectValue(id, value) {
    const select = document.getElementById(id);
    if (select) {
        const option = select.querySelector(`option[value="${value}"]`);
        if (option) {
            select.value = value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }
    }
    return false;
}

// ===== PROJECT TYPE SELECTION =====
function selectProjectType(type) {
    document.querySelectorAll('.project-type').forEach(el => {
        el.classList.remove('selected');
    });
    document.querySelector(`[data-type="${type}"]`).classList.add('selected');

    setFieldValue('projectType', type);

    const reactFields = document.getElementById('reactFields');
    if (reactFields) {
        reactFields.style.display = type === 'react' ? 'block' : 'none';
    }

    console.log('Project type selected:', type);
}



// In your form submission JavaScript
function fillFormWithDemoValues() {
    // All your existing demo filling...

    // Add hidden demo flag to form
    const demoField = document.createElement('input');
    demoField.type = 'hidden';
    demoField.name = 'isDemoMode';
    demoField.value = DEMO_MODE ? 'true' : 'false';
    document.getElementById('configForm').appendChild(demoField);
}

// In form submission
const config = {
    // ... all normal fields ...
    isDemoMode: formData.get('isDemoMode') || 'false'
};


// ===== DEMO VALUES FUNCTION =====
function fillFormWithDemoValues() {
    console.log('Filling form with demo values...');

    setRadioValue('repoType', 'group');
    setFieldValue('gitRemote', 'git@gitlab.com:awesome-group/my-awesome-project.git');
    setSelectValue('gitlabHost', 'gitlab.com');
    setFieldValue('GITLAB_USER', 'demo-user');
    setFieldValue('gitlabGroup', 'awesome-group');
    setFieldValue('devProject', 'my-awesome-project');
    setFieldValue('stagingProject', 'my-awesome-project-stage');
    setFieldValue('prodProject', 'my-awesome-project-prod');
    setFieldValue('devTunnel', 'awesome-project-dev');
    setFieldValue('stagingUrl', 'https://staging.awesome-project.com');
    setFieldValue('prodUrl', 'https://awesome-project.com');
    setFieldValue('pythonServerPort', '8000');
    setSelectValue('nodeVersion', '18');
    setSelectValue('packageManager', 'npm');
    setFieldValue('projectType', 'react');

    selectProjectType('react');

    setTimeout(() => {
        const gitRemoteField = document.getElementById('gitRemote');
        if (gitRemoteField) {
            gitRemoteField.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }, 100);

    console.log('Demo values filled successfully!');
}

// ===== MAIN INITIALIZATION =====
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing ACCID form...');

    // ===== GITLAB HOST SELECTION =====
    const gitlabHostSelect = document.getElementById('gitlabHost');
    if (gitlabHostSelect) {
        gitlabHostSelect.addEventListener('change', function() {
            const customInput = document.getElementById('customGitlabHost');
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

    // ===== GITLAB REMOTE PARSING (SINGLE EVENT LISTENER) =====
    const gitRemoteField = document.getElementById('gitRemote');
    if (gitRemoteField) {
        gitRemoteField.addEventListener('input', function() {
            const gitRemote = this.value.trim();
            const verificationDiv = document.getElementById('gitVerification');
            const parsedInfoDiv = document.getElementById('parsedInfo');

            if (!gitRemote) {
                if (verificationDiv) verificationDiv.style.display = 'none';
                return;
            }

            let match = gitRemote.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/) ||
                       gitRemote.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);

            if (match) {
                const [, host, group, project] = match;

                setSelectValue('gitlabHost', host === 'gitlab.com' ? 'gitlab.com' : 'other');

                if (host !== 'gitlab.com') {
                    const customInput = document.getElementById('customGitlabHost');
                    if (customInput) {
                        customInput.style.display = 'block';
                        customInput.value = host;
                    }
                }

                const repoType = document.querySelector('input[name="repoType"]:checked')?.value;
                if (repoType === 'group') {
                    setFieldValue('gitlabGroup', group);
                    setFieldValue('GITLAB_USER', '');
                } else {
                    setFieldValue('GITLAB_USER', group);
                    setFieldValue('gitlabGroup', '');
                }

                setFieldValue('devProject', project);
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

    // ===== AUTO-FILL BASED ON DEV PROJECT =====
    const devProjectField = document.getElementById('devProject');
    if (devProjectField) {
        devProjectField.addEventListener('input', function() {
            const projectName = this.value;
            const tunnelField = document.getElementById('devTunnel');
            const stagingField = document.getElementById('stagingProject');
            const prodField = document.getElementById('prodProject');

            if (tunnelField && !tunnelField.value) {
                tunnelField.value = projectName.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev';
            }

            if (stagingField && !stagingField.value) {
                stagingField.value = projectName.includes('-dev') ?
                    projectName.replace('-dev', '-stage') : projectName + '-stage';
            }

            if (prodField && !prodField.value) {
                prodField.value = projectName.includes('-dev') ?
                    projectName.replace('-dev', '-prod') : projectName + '-prod';
            }
        });
    }

    // ===== FORM SUBMISSION =====
    const configForm = document.getElementById('configForm');
    if (configForm) {
        console.log('✅ Form found, attaching submit handler');

        configForm.addEventListener('submit', function(e) {
            console.log('🛑 Form submission intercepted!');
            e.preventDefault();
            e.stopPropagation();

            const formData = new FormData(this);
            const config = {};

            // Build config object from form data
            for (let [key, value] of formData.entries()) {
                config[key] = value;
            }

            // Handle custom GitLab host
            if (config.gitlabHost === 'other') {
                config.gitlabHost = config.customGitlabHost;
            }
            delete config.customGitlabHost;

            // Set defaults for empty fields
            config.devTunnel = config.devTunnel || (config.devProject ? config.devProject.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev' : '');
            config.stagingUrl = config.stagingUrl || '';
            config.prodUrl = config.prodUrl || '';
            config.gitlabGroup = config.gitlabGroup || '';
            config.projectType = config.projectType || 'standard';

            // Auto-generate staging/prod project names
            if (!config.stagingProject && config.devProject) {
                config.stagingProject = config.devProject.includes('-dev') ?
                    config.devProject.replace('-dev', '-stage') : config.devProject + '-stage';
            }
            if (!config.prodProject && config.devProject) {
                config.prodProject = config.devProject.includes('-dev') ?
                    config.devProject.replace('-dev', '-prod') : config.devProject + '-prod';
            }

            // Add localFolder field that your backend expects
            config.localFolder = config.devProject;

            console.log('📄 Generated config:', config);

            // Show preview
            const preview = document.getElementById('configPreview');
            const content = document.getElementById('configContent');
            if (content) content.textContent = JSON.stringify(config, null, 2);
            if (preview) preview.style.display = 'block';

            // Create and download JSON file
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

            console.log('💾 Config file downloaded!');

            // Show setup instructions
            showSetupInstructions(config);

            return false; // Extra prevention
        });
    } else {
        console.error('❌ Form not found! Check if ID is "configForm"');
    }

    // ===== FORM VALIDATION =====
    const requiredFields = document.querySelectorAll('input[required]');
    requiredFields.forEach(field => {
        field.addEventListener('blur', function() {
            this.style.borderColor = this.value ? '#4CAF50' : '#f44336';
        });
    });
});

// ===== HELPER FUNCTIONS =====
function showSetupInstructions(config) {
    const setupInstructions = document.getElementById('setupInstructions');
    if (setupInstructions) {
        setupInstructions.innerHTML = `
            <h3>🚀 Next Steps:</h3>
            <p>Your <strong>${config.projectType === 'react' ? '⚛️ React' : '🌐 Standard'}</strong> configuration has been downloaded.</p>
            <div class="command-box">
                <div class="command-title">Run this in Terminal:</div>
                <div class="command-line">
                    <code>chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh</code>
                    <button onclick="copyToClipboard('chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh')" class="copy-btn">Copy</button>
                </div>
            </div>
        `;
        setupInstructions.style.display = 'block';
        setupInstructions.scrollIntoView({ behavior: 'smooth' });
    }
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        alert('Command copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy: ', err);
    });
}

function showInstructions() {
    const instructionsDiv = document.getElementById('instructions');
    if (instructionsDiv) {
        instructionsDiv.style.display = 'block';
        const button = document.querySelector('.macos-button');
        if (button) {
            button.innerHTML = '✨ HIDE INSTRUCTIONS ✨';
            button.onclick = closeInstructions;
        }
    }
}

function closeInstructions() {
    const instructionsDiv = document.getElementById('instructions');
    if (instructionsDiv) {
        instructionsDiv.style.display = 'none';
        const button = document.querySelector('.macos-button');
        if (button) {
            button.innerHTML = '🍎 CLICK HERE macOS users: You have 1 extra step to ensure success!';
            button.onclick = showInstructions;
        }
    }
}

function showInstructionsBtm(event) {
    event.preventDefault();
    const instructionsDiv = document.getElementById('instructionsBtm');
    if (instructionsDiv) {
        instructionsDiv.style.display = 'block';
        const button = document.querySelector('.macos-button-bottom');
        if (button) {
            button.innerHTML = '✨ HIDE INSTRUCTIONS ✨';
            button.onclick = closeInstructionsBtm;
        }
    }
}

function closeInstructionsBtm() {
    const instructionsDiv = document.getElementById('instructionsBtm');
    if (instructionsDiv) {
        instructionsDiv.style.display = 'none';
        const button = document.querySelector('.macos-button-bottom');
        if (button) {
            button.innerHTML = '🍎 CLICK HERE macOS users: You have 1 extra step to ensure success!';
            button.onclick = function(event) { showInstructionsBtm(event); };
        }
    }
}