

        <script>


            /*==================================
                POPULATE FORM WITH CONFIG VALUES
                =============================+*/



            function populateFormFromConfig(config) {
                console.log('📖 Loading existing config:', config);



                // Hidden fields
                setFieldValue('ACCID_DIR', config.ACCID_DIR || '');
                setFieldValue('CREATED_DATE', config.CREATED_DATE || '');
                setFieldValue('LAUNCHER_VERSION', config.LAUNCHER_VERSION || '1.0');
                setFieldValue('LAST_MODIFIED', config.LAST_MODIFIED || '');

                // Project basics
                setFieldValue('PROJECT_NAME', config.PROJECT_NAME || '');
                setFieldValue('PROJECT_NOTE', config.PROJECT_NOTE || '');

                window.PROJECT_NAME =  config.PROJECT_NAME || '';


                setFieldValue('PROJECT_TYPE', config.PROJECT_TYPE || 'standard');
                selectPROJECT_TYPE(config.PROJECT_TYPE || 'standard');

                // Repository type
                setSelectValue('GITLAB_REPO_TYPE', config.GITLAB_REPO_TYPE || 'personal');

                // GitLab configuration
                setFieldValue('GIT_REMOTE', config.GIT_REMOTE || '');
                setFieldValue('GITLAB_USER', config.GITLAB_USER || '');
                setFieldValue('GITLAB_GROUP', config.GITLAB_GROUP || '');
                setSelectValue('GITLAB_HOST', config.GITLAB_HOST || 'gitlab.com');
                setFieldValue('GITLAB_HOST_CUSTOM_URL', config.GITLAB_HOST_CUSTOM_URL || '');

                // Environment configuration
                setFieldValue('DEV_PROJECT_DIR', config.DEV_PROJECT_DIR || '');
                setFieldValue('DEV_PROJECT_GITLAB_ID', config.DEV_PROJECT_GITLAB_ID || '');
                setFieldValue('STAGE_PROJECT_DIR', config.STAGE_PROJECT_DIR || '');
                setFieldValue('STAGE_PROJECT_GITLAB_ID', config.STAGE_PROJECT_GITLAB_ID || '');
                setFieldValue('PROD_PROJECT_DIR', config.PROD_PROJECT_DIR || '');
                setFieldValue('PROD_PROJECT_GITLAB_ID', config.PROD_PROJECT_GITLAB_ID || '');
                setFieldValue('STAGE_URL', config.STAGE_URL || '');
                setFieldValue('PROD_URL', config.PROD_URL || '');

                // Localhost.run configuration
                setFieldValue('LHRUN_CUSTOM_DOMAIN', config.LHRUN_CUSTOM_DOMAIN || '');
                setFieldValue('LHRUN_SUB_DOMAIN', config.LHRUN_SUB_DOMAIN || '');

                // React settings (only shown when React is selected)
                setSelectValue('NODE_VERSION', config.NODE_VERSION || '18');
                setSelectValue('PACKAGE_MANAGER', config.PACKAGE_MANAGER || 'npm');

                // Backup and grouping
                setFieldValue('OFFSITE_BACKUP_URL', config.OFFSITE_BACKUP_URL || '');
                setFieldValue('PROJECT_GROUP_NAME', config.PROJECT_GROUP_NAME || '');
                setFieldValue('PROJECT_GROUP_NOTE', config.PROJECT_GROUP_NOTE || '');

                // Handle custom fields
                populateCustomFields(config.customFields || []);

                // Trigger git remote parsing if field exists
                const gitRemoteField = document.getElementById('GIT_REMOTE');
                if (gitRemoteField && gitRemoteField.value) {
                    gitRemoteField.dispatchEvent(new Event('input', { bubbles: true }));
                }

                console.log('✅ Form populated with existing config');
            }

            // Custom fields handling
            function populateCustomFields(customFields) {
                console.log('📝 Populating custom fields:', customFields);

                // Clear existing custom fields
                const container = document.getElementById('custom-fields-container');
                if (!container) return;

                container.innerHTML = '';

                // Add each custom field
                customFields.forEach((field, index) => {
                    addCustomField(field.name, field.value);
                });
            }

            function addCustomField(name = '', value = '') {
                const container = document.getElementById('custom-fields-container');
                if (!container) return;

                const fieldIndex = container.children.length;
                const fieldDiv = document.createElement('div');
                fieldDiv.className = 'custom-field-row';
                fieldDiv.innerHTML = `
                <div class="form-grid">
                    <div class="form-group">
                        <input type="text"
                            name="customField_${fieldIndex}_name"
                            placeholder="Field name"
                            value="${name}"
                            class="custom-field-name">
                    </div>
                    <div class="form-group">
                        <input type="text"
                            name="customField_${fieldIndex}_value"
                            placeholder="Field value"
                            value="${value}"
                            class="custom-field-value">
                    </div>
                    <div class="form-group">
                        <button type="button"   type="button" onclick="removeCustomField(this)" class="btn btn-remove">
                            ❌ Remove
                        </button>
                    </div>
                </div>
                `;
                container.appendChild(fieldDiv);
            }

            function removeCustomField(button) {
                const fieldRow = button.closest('.custom-field-row');
                if (fieldRow) {
                    fieldRow.remove();
                }
            }

            // Collect custom fields when saving config
            function getCustomFields() {
                const customFields = [];
                const nameFields = document.querySelectorAll('.custom-field-name');
                const valueFields = document.querySelectorAll('.custom-field-value');

                for (let i = 0; i < nameFields.length; i++) {
                    const name = nameFields[i].value.trim();
                    const value = valueFields[i].value.trim();

                    if (name) { // Only include fields with names
                        customFields.push({ name, value });
                    }
                }

                return customFields;
            }

            // ===== SHARED UTILITY FUNCTIONS =====
            function setFieldValue(id, value) {
                const field = document.getElementById(id);
                if (field) {
                    field.value = value || '';
                    field.dispatchEvent(new Event('input', { bubbles: true }));
                    field.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                }
                console.warn(`Field not found: ${id}`);
                return false;
            }

            function setRadioValue(name, value) {
                const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
                if (radio) {
                    radio.checked = true;
                    radio.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                }
                console.warn(`Radio not found: ${name}=${value}`);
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
                    console.warn(`Option not found: ${id}=${value}`);
                }
                console.warn(`Select not found: ${id}`);
                return false;
            }



        </script>


