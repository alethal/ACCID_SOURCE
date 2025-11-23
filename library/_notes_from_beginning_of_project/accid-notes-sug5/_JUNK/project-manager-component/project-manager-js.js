// Handle dropdown change - loads/switches project
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const projectName = dropdown.value;
    
    if (!projectName) {
        // Clear selection
        clearAllHighlighting();
        return;
    }
    
    // Update visual highlighting
    updateProjectHighlighting(projectName);
    
    // Load or switch project
    if (currentPage === 'dropper') {
        await loadProjectIntoForm(projectName);
    } else {
        await switchProject(projectName);
    }
}

// Create new project - clears form
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';
    
    clearAllHighlighting();
    
    if (typeof clearForm === 'function') {
        clearForm();
    }
    
    showStatus('🆕 Form cleared for new project', 'info');
}

// Update visual highlighting in project list
function updateProjectHighlighting(selectedProjectName) {
    // Remove all current highlighting
    document.querySelectorAll('.project-item').forEach(item => {
        item.classList.remove('current');
        const nameEl = item.querySelector('.project-name');
        nameEl.classList.remove('current');
        nameEl.textContent = nameEl.textContent.replace(' (CURRENT)', '').replace('🚀', '🟢');
    });
    
    // Add highlighting to selected project
    document.querySelectorAll('.project-item').forEach(item => {
        const nameEl = item.querySelector('.project-name');
        if (nameEl.textContent.includes(selectedProjectName)) {
            item.classList.add('current');
            nameEl.classList.add('current');
            nameEl.textContent = nameEl.textContent.replace('🟢', '🚀') + ' (CURRENT)';
        }
    });
}
