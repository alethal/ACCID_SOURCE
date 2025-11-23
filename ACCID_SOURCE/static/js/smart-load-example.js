/**
 * EXAMPLE: How to use timestamp-aware localStorage loading
 *
 * This prevents localStorage from "locking" pages with stale data
 * while still providing auto-save and disaster recovery
 */

// PATTERN 1: Load project data with server timestamp check
async function loadProjectData(projectName) {
    // Get server data with timestamp
    const response = await fetch(`/api/project/${projectName}`);
    const serverData = await response.json();
    const serverTimestamp = new Date(serverData.updated_at || serverData.created_at).getTime();

    console.log(`🔄 Loading project ${projectName}`);
    console.log(`   Server updated: ${new Date(serverTimestamp).toLocaleString()}`);

    // Check localStorage, but ONLY use if NEWER than server
    const localData = ACCIDStorage.load(projectName, 'data', serverTimestamp);

    if (localData) {
        // localStorage is NEWER = user has unsaved work
        console.log('💾 Using localStorage (has newer changes)');
        return localData.data;
    } else {
        // Server is newer OR no localStorage = use server
        console.log('🌐 Using server data (fresher than localStorage)');
        return serverData;
    }
}

// PATTERN 2: Auto-save on edit
function onUserEdit(projectName, newData) {
    // Save to localStorage immediately
    ACCIDStorage.autoSave(projectName, newData, 'data');

    // Optionally save to server (debounced)
    debouncedServerSave(projectName, newData);
}

// PATTERN 3: Force reload from server (bypass localStorage)
function forceRefreshFromServer(projectName) {
    console.log('🔄 Force refresh - ignoring localStorage');

    // Clear localStorage for this project
    const key = `accid_project_${projectName}/data`;
    localStorage.removeItem(key);

    // Reload page to get fresh server data
    location.reload();
}

// PATTERN 4: Show warning if localStorage has unsaved changes
async function checkForUnsavedChanges(projectName) {
    const response = await fetch(`/api/project/${projectName}`);
    const serverData = await response.json();
    const serverTimestamp = new Date(serverData.updated_at).getTime();

    const localData = ACCIDStorage.load(projectName, 'data');

    if (localData && localData.timestamp > serverTimestamp) {
        const unsavedMinutes = Math.round((localData.timestamp - serverTimestamp) / 60000);
        alert(`⚠️ You have unsaved changes from ${unsavedMinutes} minutes ago!\nClick OK to use your unsaved work, or Cancel to use server version.`);
    }
}

/**
 * HOW TO USE IN YOUR PROJECT TEMPLATES:
 *
 * 1. Add this to your HTML builder/editor pages
 * 2. On page load, call loadProjectData() instead of just loading localStorage
 * 3. This ensures server data takes precedence when it's fresher
 * 4. But preserves user's work if they have newer changes
 */
