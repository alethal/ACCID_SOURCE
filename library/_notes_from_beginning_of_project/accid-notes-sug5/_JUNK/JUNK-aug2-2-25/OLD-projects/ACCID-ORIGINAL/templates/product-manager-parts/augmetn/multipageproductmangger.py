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

  // Load ACCID_DIR from .accid_launcher_info.json
  await loadLauncherInfo();

  console.log('📁 ACCID_DIR:', window.ACCID_DIR);
  console.log('📁 LAUNCH_TIME:', window.LAUNCH_TIME);

  window.CREATED_DATE = new Date().toISOString();
  console.log('📁 CREATED_DATE:', window.CREATED_DATE);

  // Set hidden form fields
  document.getElementById('ACCID_DIR').value = window.ACCID_DIR || '';
  document.getElementById('CREATED_DATE').value = window.CREATED_DATE;

  // Check for demo-mode flag first
  fetch('/.demo_mode', { method: 'HEAD' })
    .then(response => {
      if (response.ok) {
        loadDemoConfig();
      } else {
        loadCurrentProjectConfig();
      }
    })
    .catch(err => {
      console.error('Demo-mode check failed:', err);
      loadCurrentProjectConfig();
    });
});

// load info from launcher
async function loadLauncherInfo() {
    try {
        const response = await fetch('/dashboard/private/.accid_launcher_info.json');
        const info = await response.json();

        window.ACCID_DIR = info.ACCID_DIR;
        window.LAUNCH_TIME = info.LAUNCH_TIME;

        console.log('📁 Loaded launcher info:', info);
    } catch (error) {
        console.log('⚠️ No launcher info found');
    }
}

// === CURRENT PROJECT CONFIG LOADER ===
async function loadCurrentProjectConfig() {
  try {
    // Check for current project marker
    const response = await fetch('/.micro-dot');
    if (!response.ok) {
      throw new Error('No current project set');
    }

    const DEV_PROJECT = await response.text();
    const currentProject = DEV_PROJECT.trim().toLowerCase();
    console.log('🎯 Current project from .micro-dot:', currentProject);

    // Handle special states
    if (currentProject === 'new' || currentProject === 'none' || currentProject === '') {
      console.log('🆕 New project mode - clearing form');
      await setGlobalProjectVariables('NEW');
      showNewProjectMode();
      return;
    }

    // Set global variables for real project
    await setGlobalProjectVariables(currentProject);

    // Load config from existing project folder
    const configResponse = await fetch(`projects/${currentProject}_trip/sugarcube/.accid_blotter.json`);

    if (configResponse.ok) {
      const config = await configResponse.json();
      console.log('📖 Loading current project config:', config);
      populateFormFromConfig(config);
      updatePageWithCurrentProject(config.DEV_PROJECT);
      updateDashboardElements();
    } else {
      throw new Error('Project config not found');
    }
  } catch (error) {
    console.log('⚠️ No current project found, using defaults:', error.message);
    await setGlobalProjectVariables(null);
    showNoCurrentProjectMessage();
  }
}

// === DEMO CONFIG LOADER ===
async function loadDemoConfig() {
  try {
    const response = await fetch('dashboard/private/.accid_demo_blotter.json');
    const config = await response.json();
    console.log('🎬 Loading demo config:', config);

    // Set demo project variables
    await setGlobalProjectVariables('DEMO', config.DEV_PROJECT);

    populateFormFromConfig(config);
    updatePageWithDemoMode();
    updateDashboardElements();
  } catch (error) {
    console.log('⚠️ No demo config found, using defaults');
    await setGlobalProjectVariables('DEMO');
  }
}

// === GLOBAL PROJECT VARIABLES ===
// all work thie same way - left writtien out in case we need to change them later
async function setGlobalProjectVariables(projectState, DEV_PROJECT = null) {
  if (projectState === 'NEW') {
    window.DEV_PROJECT = 'NEW';
    window.PROJECT_DIR = `${window.ACCID_DIR}/projects/${window.projectState}_trip/${projectState}`;
    window.PROJECT_CONFIG_DIR = `${window.ACCID_DIR}/projects/NEW_trip/sugarcube`;
  } else if (projectState === 'DEMO') {
    window.DEV_PROJECT = projectState;
    window.PROJECT_DIR = `${window.ACCID_DIR}/projects/${projectState}_trip/${projectState}`;
    window.PROJECT_CONFIG_DIR = `${window.ACCID_DIR}/projects/${projectState}_trip/sugarcube`;
  } else if (projectState && projectState !== 'none') {
    window.DEV_PROJECT = projectState;
    window.PROJECT_DIR = `${window.ACCID_DIR}/projects/${window.projectState}_trip/${projectState}`;
    window.PROJECT_CONFIG_DIR = `${window.ACCID_DIR}/projects/${window.projectState}_trip/sugarcube`;
  } else {
    window.DEV_PROJECT = null;
    window.PROJECT_DIR = null;
    window.PROJECT_CONFIG_DIR = null;
  }

  // Reset blotter config
  window.PROJECT_BLOTTER = null;

  // Load the config file if we have a valid project
  if (window.PROJECT_CONFIG_DIR) {
    try {
      const response = await fetch(`${window.PROJECT_CONFIG_DIR}/.accid_blotter.json`);
      if (response.ok) {
        window.PROJECT_BLOTTER = await response.json();
      }
    } catch (error) {
      console.log('⚠️ Could not load project blotter config');
    }
  }

  console.log(`🌐 Global variables set: DEV_PROJECT=${window.DEV_PROJECT}, PROJECT_DIR=${window.PROJECT_DIR}, PROJECT_CONFIG_DIR=${window.PROJECT_CONFIG_DIR}`);
}

// === PROJECT MANAGER FUNCTIONS ===
function set_DEV_PROJECT(DEV_PROJECT) {
  // Write project name to .micro-dot file
  fetch('/.micro-dot', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: DEV_PROJECT
  })
  .then(response => {
    if (response.ok) {
      console.log(`✅ Set current project to: ${DEV_PROJECT}`);
      window.location.reload();
    } else {
      console.error('❌ Failed to set current project');
    }
  })
  .catch(error => {
    console.error('❌ Error setting current project:', error);
  });
}

function setNewProjectMode() {
  set_DEV_PROJECT('NEW');
}

function clearCurrentProject() {
  set_DEV_PROJECT('NONE');
}

// === UI UPDATE FUNCTIONS ===
function updatePageWithCurrentProject(DEV_PROJECT) {
  const indicators = document.querySelectorAll('.current-project-indicator');
  indicators.forEach(indicator => {
    indicator.textContent = DEV_PROJECT;
    indicator.style.display = 'inline';
  });

  document.title = `ACCID - ${DEV_PROJECT}`;
  document.body.classList.add('has-current-project');
  document.body.classList.remove('no-current-project', 'new-project-mode');
}

function showNewProjectMode() {
  if (typeof clearForm === 'function') {
    clearForm();
  }

  const indicators = document.querySelectorAll('.current-project-indicator');
  indicators.forEach(indicator => {
    indicator.textContent = 'NEW PROJECT';
    indicator.style.display = 'inline';
  });

  document.title = 'ACCID - New Project';
  document.body.classList.add('new-project-mode');
  document.body.classList.remove('has-current-project', 'no-current-project');

  console.log('🆕 New project mode activated');
}

// === DASHBOARD ELEMENT UPDATER ===
function updateDashboardElements() {
  const projectElements = document.querySelectorAll('[data-project-template]');

  projectElements.forEach(element => {
    const template = element.dataset.projectTemplate;
    let content = template;

    content = content.replace(/\$\{DEV_PROJECT\}/g, window.DEV_PROJECT || 'none');
    content = content.replace(/\$\{PROJECT_DIR\}/g, window.PROJECT_DIR || 'none');
    content = content.replace(/\$\{ACCID_DIR\}/g, window.ACCID_DIR);
    content = content.replace(/\$\{PROJECT_CONFIG_DIR\}/g, window.PROJECT_CONFIG_DIR || 'none');

    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
      element.value = content;
    } else {
      element.innerHTML = content;
    }
  });

  const attributeElements = document.querySelectorAll('[data-project-attr]');

  attributeElements.forEach(element => {
    const attrName = element.dataset.projectAttr;
    const template = element.getAttribute('data-template') || element.getAttribute(attrName);

    if (template) {
      let content = template.replace(/\$\{DEV_PROJECT\}/g, window.DEV_PROJECT || 'none');
      content = content.replace(/\$\{PROJECT_DIR\}/g, window.PROJECT_DIR || 'none');
      content = content.replace(/\$\{ACCID_DIR\}/g, window.ACCID_DIR);
      content = content.replace(/\$\{PROJECT_CONFIG_DIR\}/g, window.PROJECT_CONFIG_DIR || 'none');

      element.setAttribute(attrName, content);
    }
  });

  console.log('🔄 Dashboard elements updated with current project variables');
}

function updatePageWithDemoMode() {
  const demoIndicators = document.querySelectorAll('.demo-mode-indicator');
  demoIndicators.forEach(indicator => {
    indicator.style.display = 'inline';
  });

  document.title = 'ACCID - Demo Mode';
  document.body.classList.add('demo-mode');
}

function showNoCurrentProjectMessage() {
  document.body.classList.add('no-current-project');
  document.body.classList.remove('has-current-project', 'new-project-mode');

  const noProjectMessage = document.getElementById('noCurrentProjectMessage');
  if (noProjectMessage) {
    noProjectMessage.style.display = 'block';
  }
}

// === UTILITY FUNCTIONS ===
async function getCurrent_DEV_PROJECT() {
  try {
    const response = await fetch('/.micro-dot');
    if (response.ok) {
      return (await response.text()).trim();
    }
  } catch (error) {
    console.log('No current project set');
  }
  return null;
}

async function getCurrent_DEV_PROJECT_Config() {
  const DEV_PROJECT = await getCurrent_DEV_PROJECT();
  if (!DEV_PROJECT) return null;

  try {
    const response = await fetch(`projects/${DEV_PROJECT}_trip/sugarcube/.accid_blotter.json`);
    if (response.ok) {
      return await response.json();
    }
  } catch (error) {
    console.error('Error loading current project config:', error);
  }
  return null;
}

// === GLOBAL EXPORTS ===
window.set_DEV_PROJECT = set_DEV_PROJECT;
window.setNewProjectMode = setNewProjectMode;
window.clearCurrentProject = clearCurrentProject;
window.getCurrent_DEV_PROJECT = getCurrent_DEV_PROJECT;
window.getCurrent_DEV_PROJECT_Config = getCurrent_DEV_PROJECT_Config;