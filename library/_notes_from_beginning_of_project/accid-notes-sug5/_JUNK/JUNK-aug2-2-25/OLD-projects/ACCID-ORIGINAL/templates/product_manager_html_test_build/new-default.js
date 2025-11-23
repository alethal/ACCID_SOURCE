<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>A.C.C.I.D. Development Portal</title>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    <link rel="icon" type="image/png" href="/favicon.png" sizes="32x32">
    <link rel="icon" href="/favicon.ico" sizes="any">
    <link rel="stylesheet" href="../../style.css">
     <link rel="stylesheet" href="../../dashboard.css">
<script>

// ============================================================================
// MICRO DOT FILE SYSTEM - Multi-Page Current Project Management
// ============================================================================

// Global current project state
window.DEV_PROJECT = null;
window.ACCID_DIR = null;
window.PROJECT_DIR = null;
window.PROJECT_CONFIG_DIR = null;
window.PROJECT_BLOTTER = null;
window.CREATED_DATE = null;
window.LAUNCH_TIME = null;

document.addEventListener('DOMContentLoaded', async () => {
  // Initialize ACCID form
  console.log('🚀 Initializing ACCID form…');

  //1. Load ACCID_DIR from .accid_launcher_info.json
  await loadLauncherInfo();
 // set variables from launcher
  window.ACCID_DIR = info.ACCID_DIR;  // ✅ From the loaded info
window.LAUNCH_TIME = info.LAUNCH_TIME;
  console.log('📁 ACCID_DIR:', window.ACCID_DIR);
  console.log('📁 LAUNCH_TIME:', window.LAUNCH_TIME);

 // 2. Set created date
  window.CREATED_DATE = new Date().toISOString();
  console.log('📁 CREATED_DATE:', window.CREATED_DATE);

  // Set hidden form fields ONLY FOR INTAKE -
  /*
        function setHiddenFormFields() {
        const accidDirField = document.getElementById('ACCID_DIR');
        const createdDateField = document.getElementById('CREATED_DATE');

        if (accidDirField) accidDirField.value = window.ACCID_DIR || '';
        if (createdDateField) createdDateField.value = window.CREATED_DATE;
        }
*/
  //document.getElementById('ACCID_DIR').value = window.ACCID_DIR || '';
  //document.getElementById('CREATED_DATE').value = window.CREATED_DATE;


  // 3. Check demo mode, then load current project
  checkDemoModeAndLoad();
});


// === MAIN ENTRY POINT - Start here ===

// === STEP 1: GET CURRENT DEV_PROJECT (the main controller) ===
async function getCurrent_DEV_PROJECT() {
  console.log('🔍 Getting current DEV_PROJECT...');

  // Check if already loaded in memory
  if (window.DEV_PROJECT && window.DEV_PROJECT !== 'none' && window.DEV_PROJECT !== 'NEW') {
    console.log(`✅ DEV_PROJECT already loaded: ${window.DEV_PROJECT}`);
    await getCurrent_DEV_PROJECT_Config();
    return;
  }

  try {
    // Try to get from .micro_dot file
    const response = await fetch('/.micro_dot');

    if (response.ok) {
      // Found .micro_dot - get the project name
      const DEV_PROJECT = (await response.text()).trim();
      console.log(`🎯 Found DEV_PROJECT in .micro_dot: ${DEV_PROJECT}`);

      window.DEV_PROJECT = DEV_PROJECT;

      // Now get the config for this project
      await getCurrent_DEV_PROJECT_Config();

    } else {
      // No .micro_dot file - find most recent project
      console.log('📂 No .micro_dot found, finding most recent project');
      await mostRecent_DEV_PROJECT();
    }

  } catch (error) {
    console.log('⚠️ Error getting current project:', error);
    await mostRecent_DEV_PROJECT();
  }
}

// === STEP 2: GET PROJECT CONFIG ===
async function getCurrent_DEV_PROJECT_Config() {
  const DEV_PROJECT = window.DEV_PROJECT;

  if (!DEV_PROJECT) {
    console.log('❌ No DEV_PROJECT set, cannot get config');
    SET THEM UP WITH NEWPROJET _ setNewProjectMode();
    return;
  }

  console.log(`📖 Loading config for: ${DEV_PROJECT}`);

  why do new  / none here - wh;y not wait to see if it FAILS first?

  try {
    // Load the actual config file
    const response = await fetch(`/projects/${DEV_PROJECT}_trip/sugarcube/.accid_blotter.json`);

    if (response.ok) {
      const config = await response.json();
      console.log(`📖 Loaded ${DEV_PROJECT} config:`, config);

      // STEP 3: Apply config to page
      await applyProjectToPage(config);

    } else {
      console.log(`❌ Config not found for ${DEV_PROJECT}`);
      // Config failed - try most recent instead
      await mostRecent_DEV_PROJECT();
    }

  } catch (error) {
    console.error(`❌ Error loading config for ${DEV_PROJECT}:`, error);
    // Config failed - try most recent instead
    await mostRecent_DEV_PROJECT(); -= why twice with this ?

MAYBE HERE?
  // Handle special states
  if (DEV_PROJECT === 'NEW' || DEV_PROJECT === 'new') {
    setNewProjectMode();
    return;
  }

  if (DEV_PROJECT === 'NONE' || DEV_PROJECT === 'none' || DEV_PROJECT === '') {
    showNoCurrentProjectMessage(); - WHNY  - how about jhsut  setNewProjectMode();
    return;
  }

  }
}

// === STEP 3: APPLY PROJECT TO PAGE ===
async function applyProjectToPage(config) {
  console.log('🎨 Applying project to page...');

  // Set all global variables
  await setGlobalProjectVariables(window.DEV_PROJECT);

  // Apply config to form
  populateFormFromConfig(config);

  // Update page UI
  updatePageWithCurrentProject(config.DEV_PROJECT);
  updateDashboardElements();

  // Make sure .micro_dot is set
  updateMicroDotFile(window.DEV_PROJECT);

  console.log(`✅ Project ${window.DEV_PROJECT} fully loaded and applied`);
}

// === FALLBACK: FIND MOST RECENT PROJECT ===
async function mostRecent_DEV_PROJECT() {
  console.log('🔍 Finding most recent project...');

  try {
    const response = await fetch('dashboard/private/accid_storage.json');
    if (!response.ok) {
      throw new Error('No project storage found');
    }

    const storage = await response.json();
    const projects = storage.projects || [];

    if (projects.length > 0) {
      // Sort by lastModified and get most recent
      const mostRecent = projects
        .sort((a, b) => new Date(b.lastModified) - new Date(a.lastModified))[0];

      console.log(`🎯 Most recent project: ${mostRecent.DEV_PROJECT}`);  DIV_PROJECT will be in teh .accid_blotter -

      // Set this as current project in .micro_dot
      await updateMicroDotFile(mostRecent.DI=EV_PROJECT});

      // Clear the window variable so getCurrent_DEV_PROJECT will reload
      window.DEV_PROJECT = null;

      // NOW go back to step 1 - this time .micro_dot exists!
      await getCurrent_DEV_PROJECT();

    } else {
      console.log('📝 No projects found');
      setNewProjectMode();
    }

  } catch (error) {
    console.log('⚠️ Could not find recent project:', error);
    setNewProjectMode();
  }
}







then demo stuff
















/* DEMO NEW CODE */

// === DEMO MODE CHECK (separate function) ===
function checkDemoModeAndLoad() {
  fetch('/.demo_mode', { method: 'HEAD' })
    .then(response => {
      if (response.ok) {
        loadDemoConfig();
      } else {
        loadCurrentProjectOrAutoSelect();  // ← This is the key function
      }
    })
    .catch(err => {
      console.error('Demo-mode check failed:', err);
      loadCurrentProjectOrAutoSelect();
    });
}

// === DEMO CONFIG LOADER (separate as before) ===
async function loadDemoConfig() {
  try {
    const response = await fetch('/dashboard/private/.accid_demo_blotter.json');
    const config = await response.json();
    console.log('🎬 Loading demo config:', config);

    await setGlobalProjectVariables('DEMO', config.DEV_PROJECT);
    populateFormFromConfig(config);
    updatePageWithDemoMode();
    updateDashboardElements();
  } catch (error) {
    console.log('⚠️ No demo config found, using defaults');
    await setGlobalProjectVariables('DEMO');
  }
}

