// Safe field setting function with event triggering
function setFieldValue(id, value) {
    const field = document.getElementById(id);
    if (field) {
        field.value = value;
        // Trigger events for validation and change detection
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }
    console.warn(`Field '${id}' not found`);
    return false;
}

// Safe radio button selection
function setRadioValue(name, value) {
    const radio = document.querySelector(`input[name="${name}"][value="${value}"]`);
    if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }
    console.warn(`Radio button '${name}' with value '${value}' not found`);
    return false;
}

// Safe select option setting
function setSelectValue(id, value) {
    const select = document.getElementById(id);
    if (select) {
        // Check if the option exists
        const option = select.querySelector(`option[value="${value}"]`);
        if (option) {
            select.value = value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }
        console.warn(`Option '${value}' not found in select '${id}'`);
    }
    console.warn(`Select field '${id}' not found`);
    return false;
}

function fillFormWithDemoValues() {
    console.log('Filling form with demo values...');

    // 1. Repository type (radio button) - set to group
    setRadioValue('repoType', 'group');

    // 2. GitLab Remote URL (this triggers parsing)
    setFieldValue('gitRemote', 'git@gitlab.com:awesome-group/my-awesome-project.git');

    // 3. GitLab Host selection
    setSelectValue('gitlabHost', 'gitlab.com');

    // 4. GitLab User and Group
    setFieldValue('GITLAB_USER', 'demo-user');
    setFieldValue('gitlabGroup', 'awesome-group');

    // 5. Project names (note: no localFolder field in your form)
    setFieldValue('devProject', 'my-awesome-project');
    setFieldValue('stagingProject', 'my-awesome-project-stage');
    setFieldValue('prodProject', 'my-awesome-project-prod');

    // 6. Tunnel name
    setFieldValue('devTunnel', 'awesome-project-dev');

    // 7. URLs
    setFieldValue('stagingUrl', 'https://staging.awesome-project.com');
    setFieldValue('prodUrl', 'https://awesome-project.com');

    // 8. Python server port
    setFieldValue('pythonServerPort', '8000');

    // 9. React-specific fields
    setSelectValue('nodeVersion', '18');
    setSelectValue('packageManager', 'npm');

    // 10. Project type (hidden field and visual selection)
    setFieldValue('projectType', 'react');

    // 11. Visual project type selection (if function exists)
    if (typeof selectProjectType === 'function') {
        selectProjectType('react');
    } else {
        // Manual project type visual selection
        const standardType = document.querySelector('.project-type[data-type="standard"]');
        const reactType = document.querySelector('.project-type[data-type="react"]');

        if (standardType && reactType) {
            standardType.classList.remove('selected');
            reactType.classList.add('selected');
        }

        // Show React fields if they exist
        const reactFields = document.getElementById('reactFields');
        if (reactFields) {
            reactFields.style.display = 'block';
        }
    }

    // 12. Trigger the GitLab remote parsing to show verification
    // Do this last so all fields are populated when parsing runs
    setTimeout(() => {
        const gitRemoteField = document.getElementById('gitRemote');
        if (gitRemoteField) {
            gitRemoteField.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }, 100);

    console.log('Demo values filled successfully!');
}

// Optional: Function to clear all form fields
function clearFormFields() {
    const form = document.getElementById('configForm');
    if (form) {
        form.reset();

        // Reset visual project type selection
        const projectTypes = document.querySelectorAll('.project-type');
        projectTypes.forEach(type => type.classList.remove('selected'));

        const standardType = document.querySelector('.project-type[data-type="standard"]');
        if (standardType) {
            standardType.classList.add('selected');
        }

        // Hide React fields
        const reactFields = document.getElementById('reactFields');
        if (reactFields) {
            reactFields.style.display = 'none';
        }
    }
}