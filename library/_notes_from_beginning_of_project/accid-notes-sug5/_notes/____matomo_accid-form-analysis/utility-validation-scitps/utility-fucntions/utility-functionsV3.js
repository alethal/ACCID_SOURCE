

<script>
        // ===== ENHANCED UTILITY FUNCTIONS =====
        function setFieldValue(elementId, value, force = false) {
            const element = document.getElementById(elementId);
            if (element) {
                // Only set if field is empty OR force is true
                if (!element.value.trim() || force) {
                    element.value = value;
                    console.log(`✅ Set ${elementId} = ${value}`);
                } else {
                    console.log(`⏭️ Skipped ${elementId} (has user value: "${element.value}")`);
                }
            } else {
                console.warn(`❌ Element not found: ${elementId}`);
            }
        }

        function setSelectValue(elementId, value) {
            const element = document.getElementById(elementId);
            if (element) {
                element.value = value;
                element.dispatchEvent(new Event('change', { bubbles: true }));
                console.log(`✅ Set select ${elementId} = ${value}`);
            } else {
                console.warn(`❌ Select element not found: ${elementId}`);
            }
        }

        function setPlaceholder(id, text) {
            const field = document.getElementById(id);
            if (field) {
                field.placeholder = text;
                console.log(`📝 Updated placeholder ${id} = ${text}`);
            }
        }

        function showStatus(message, type = 'info') {
            const status = document.getElementById('status');
            if (status) {
                status.textContent = message;
                status.className = `status ${type}`;
                status.style.display = 'block';

                if (type !== 'error') {
                    setTimeout(() => status.style.display = 'none', 4000);
                }
            }
            console.log(`📊 ${type.toUpperCase()}: ${message}`);
        }

        // ===== SMART PROJECT NAME RESOLVER =====
        function getProjectName() {
            // Priority order: 1. Config value, 2. Form field, 3. Default

            // 1. First check if we have a loaded config value
            if (window.currentConfig && window.currentConfig.PROJECT_NAME) {
                console.log(`📋 Using config PROJECT_NAME: ${window.currentConfig.PROJECT_NAME}`);
                return window.currentConfig.PROJECT_NAME;
            }

            // 2. Then check the form field
            const fieldValue = document.getElementById('PROJECT_NAME')?.value;
            if (fieldValue && fieldValue.trim()) {
                console.log(`📝 Using form PROJECT_NAME: ${fieldValue}`);
                return fieldValue.trim();
            }

            // 3. Finally use default
            console.log(`🔧 Using default PROJECT_NAME: my-project`);
            return 'my-project';
        }

        // ===== SMART PLACEHOLDER UPDATER =====
        function updatePlaceholders() {
            const PROJECT_NAME = getProjectName();

            // Clean the project name: remove extra spaces, convert to lowercase
            const cleanName = PROJECT_NAME.replace(/\s+/g, '-').toLowerCase();

            console.log(`🔄 Updating placeholders for project: ${cleanName}`);

            // Update placeholders dynamically (this preserves user input)
            setPlaceholder('DEV_PROJECT_DIR', `${cleanName}-dev`);
            setPlaceholder('DEV_PROJECT_GITLAB_ID', `${cleanName}-dev`);
            setPlaceholder('STAGE_PROJECT_DIR', `${cleanName}-stage`);
            setPlaceholder('STAGE_PROJECT_GITLAB_ID', `${cleanName}-stage`);
            setPlaceholder('PROD_PROJECT_DIR', `${cleanName}-prod`);
            setPlaceholder('PROD_PROJECT_GITLAB_ID', `${cleanName}-prod`);
            setPlaceholder('READONLY_PROJECT_NAME', `${cleanName}.com`);
             setPlaceholder('PAGE_TITLE_PROJECT_NAME', `${cleanName}.com`);

            showStatus(`Updated placeholders for "${cleanName}"`, 'info');
        }

        // ===== CONFIG LOADER (EXAMPLE) =====
        function loadConfigValue(key, defaultValue = '') {
            // This checks config first, then form field, then default
            if (window.currentConfig && window.currentConfig[key]) {
                return window.currentConfig[key];
            }

            const fieldValue = document.getElementById(key)?.value;
            if (fieldValue && fieldValue.trim()) {
                return fieldValue.trim();
            }

            return defaultValue;
        }

        // ===== APPLY CONFIG TO FORM =====
        function applyConfigToForm(config) {
            console.log('📥 Applying config to form:', config);
            window.currentConfig = config;

            // Apply all config values to form fields
            Object.keys(config).forEach(key => {
                setFieldValue(key, config[key], true); // Force update with config values
            });

            // Update placeholders after config is loaded
            updatePlaceholders();

            showStatus('✅ Config loaded and applied to form', 'success');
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
                        customInput.focus();
                    } else {
                        customInput.style.display = 'none';
                        customInput.required = false;
                        customInput.value = '';
                    }
                }
            });
        }



</script>