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

// === DEMO MODE CHECK  ===
function checkDemoModeAndLoad() {
  fetch('/.demo_mode', { method: 'HEAD' })
    .then(response => {
      if (response.ok) {
        loadDemoConfig();
      } else {
        getCurrent_DEV_PROJECT();  // ← FIXED: Use correct function name
      }
    })
    .catch(err => {
      console.error('Demo-mode check failed:', err);
      getCurrent_DEV_PROJECT();  // ← FIXED: Use correct function name
    });
}



// === LAUNCHER INFO  ===
async function loadLauncherInfo() {
  try {
    const response = await fetch('/dashboard/private/.accid_launcher_info.json');
    const info = await response.json();

    // Set variables HERE inside the function where `info` is defined
    window.ACCID_DIR = info.ACCID_DIR;
    window.LAUNCH_TIME = info.LAUNCH_TIME;

    console.log('📁 Loaded launcher info:', info);
  } catch (error) {
    console.log('⚠️ No launcher info found');
  }
}


  console.log('📁 ACCID_DIR:', window.ACCID_DIR);
  console.log('📁 LAUNCH_TIME:', window.LAUNCH_TIME);

  // 2. Set created date
  window.CREATED_DATE = new Date().toISOString();
  console.log('📁 CREATED_DATE:', window.CREATED_DATE);

// === STEP 1: GET CURRENT DEV_PROJECT ===
async function getCurrent_DEV_PROJECT() {
  console.log('🔍 Getting current DEV_PROJECT...');

  // Check if already loaded in memory
  if (window.DEV_PROJECT) {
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
      await getCurrent_DEV_PROJECT_Config();

    } else {
      // No .micro_dot AND no window variable = NEW USER
      console.log('🆕 No project set anywhere - new user, loading defaults');
      await loadDefaultNewProject();
    }

  } catch (error) {
    console.log('⚠️ Error getting project, loading defaults');
    await loadDefaultNewProject();
  }
}

// === STEP 2: GET PROJECT CONFIG - FIXED ===
async function getCurrent_DEV_PROJECT_Config() {
  const DEV_PROJECT = window.DEV_PROJECT;  // ← FIXED: Added missing variable declaration

  if (!DEV_PROJECT) {
    console.log('❌ No DEV_PROJECT set, setting up new project');
    setNewProjectMode();
    return;
  }

  console.log(`📖 Loading config for: ${DEV_PROJECT}`);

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
    await mostRecent_DEV_PROJECT();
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



// === LOAD DEFAULT NEW PROJECT ===
async function loadDefaultNewProject() {
  try {
    // Load the default blotter for new projects
    const response = await fetch('/dashboard/private/.accid_default_blotter.json');

    if (response.ok) {
      const defaultConfig = await response.json();
      console.log('📝 Loading default new project config');

      // Set as NEW project
      window.DEV_PROJECT = 'NEW';

      // Apply defaults to form
      populateFormFromConfig(defaultConfig);
      setNewProjectMode();
      updateDashboardElements();

    } else {
      // No defaults file - completely blank
      setNewProjectMode();
    }

  } catch (error) {
    console.log('⚠️ Could not load defaults, showing blank form');
    setNewProjectMode();
  }
}




// === GLOBAL PROJECT VARIABLES ===
/*
widow.page_DEV_PROJECT = window.DEV_PROJECT:
window.page_PROJECT_DIR = window.PROJECT_DIR;
window.page_PROJECT_CONFIG_DIR = window.PROJECT_CONFIG_DIR;
window.page_ACCID_DIR = window.ACCID_DIR;
window.page_PROJECT_BLOTTER = window.PROJECT_BLOTTER;
widow.page_CREATED_DATE = window.CREATED_DATE;
window.page_LAUNCH_TIME = window.LAUNCH_TIME;
window.page_LAST_UPDATE_TIME = window.LAST_UPDATE_TIME;
*/

// === GLOBAL PROJECT VARIABLES  ===
async function setGlobalProjectVariables(projectState, DEV_PROJECT = null) {
  if (projectState === 'NEW') {
    window.DEV_PROJECT = 'NEW';
    window.PROJECT_DIR = `${window.ACCID_DIR}/projects/NEW_trip/NEW`;  // ← FIXED: Removed window.projectState
    window.PROJECT_CONFIG_DIR = `${window.ACCID_DIR}/projects/NEW_trip/sugarcube`;
  } else if (projectState === 'DEMO') {
    window.DEV_PROJECT = projectState;
    window.PROJECT_DIR = `${window.ACCID_DIR}/projects/${projectState}_trip/${projectState}`;  // ← FIXED: Removed window.projectState
    window.PROJECT_CONFIG_DIR = `${window.ACCID_DIR}/projects/${projectState}_trip/sugarcube`;
  } else if (projectState && projectState !== 'none') {
    window.DEV_PROJECT = projectState;
    window.PROJECT_DIR = `${window.ACCID_DIR}/projects/${projectState}_trip/${projectState}`;  // ← FIXED: Removed window.projectState
    window.PROJECT_CONFIG_DIR = `${window.ACCID_DIR}/projects/${projectState}_trip/sugarcube`;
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
      const response = await fetch(`/projects/${projectState}_trip/sugarcube/.accid_blotter.json`);  // ← FIXED: Use direct path
      if (response.ok) {
        window.PROJECT_BLOTTER = await response.json();
      }
    } catch (error) {
      console.log('⚠️ Could not load project blotter config');
    }
  }

  console.log(`🌐 Global variables set: DEV_PROJECT=${window.DEV_PROJECT}, PROJECT_DIR=${window.PROJECT_DIR}, PROJECT_CONFIG_DIR=${window.PROJECT_CONFIG_DIR}`);
}

// === DEMO CONFIG LOADER ===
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


++++++++++++++++

what do we do about the new "cusotm fileds" we added? (huge deal we can hold off)


3 new fields:

 "OFFSITE_BACKUP_URL": "https://github.com/spiffy42/new-test",
  "PROJECT_NOTES": "this is a note",
  "LAST_MODIFIED": "2025-07-29 18:14:00",

changed from radio to drop down
  <select id="" name="REPO_TYPE" value="personal" selected="selected">
                        <option value="personal"> 👤 Personal repo (default)</option>
                        <option value="group">👤👤 Group Repo</option>
                    </select>

const config=window.PROJECT_BLOTTER;

function populateFormFromConfig(config) {
    console.log('�📖 Loading existing config:', config);

    // Git configuration
    const GIT_REMOTE = `git@${config.GITLAB_HOST}:${config.GITLAB_PATH}/${config.DEV_PROJECT}.git`;
    //setFieldValue('GIT_REMOTE', GIT_REMOTE);
    setFieldValue('GITLAB_USER', config.GITLAB_USER);
    setFieldValue('GITLAB_GROUP', config.GITLAB_GROUP);
    setSelectValue('GITLAB_HOST', config.GITLAB_HOST);
    setSelectValue('REPO_TYPE', config.GITLAB_GROUP ? 'group' : 'personal');

    // Project configuration
    setFieldValue('DEV_PROJECT', config.DEV_PROJECT);
    setFieldValue('STAGING_PROJECT', config.STAGING_PROJECT);
    setFieldValue('PROD_PROJECT', config.PROD_PROJECT);
    setFieldValue('STAGING_URL', config.STAGING_URL);
    setFieldValue('PROD_URL', config.PROD_URL);

    // Localhost.run configuration
    setFieldValue('LHRUN_CUSTOM_DOMAIN', config.LHRUN_CUSTOM_DOMAIN);
    setFieldValue('LHRUN_SUB_DOMAIN', config.LHRUN_SUB_DOMAIN);

    // Project type and build settings
    setRadioValue('PROJECT_TYPE', config.PROJECT_TYPE);
    setSelectValue('NODE_VERSION', config.NODE_VERSION);
    setSelectValue('PACKAGE_MANAGER', config.PACKAGE_MANAGER);

    console.log('✅ Form populated with existing config');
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





THEN LOTS OF FORM HANDER STUFF



function selectPROJECT_TYPE(type) {
  // map types to panel IDs
  const panels = {
    standard: document.getElementById('standardFields'),
    react:    document.getElementById('reactFields'),
  };

    document.querySelector(`[data-type="${type}"]`).classList.add('selected');

    setFieldValue('PROJECT_TYPE', type);

  // activate the one you want, deactivate the other
  for (const [key, el] of Object.entries(panels)) {
    if (!el) continue;
    el.classList.toggle('is-active', key === type);
  }

  // optional: also toggle your `.selected` style on the buttons
  document
    .querySelectorAll('.project-type')
    .forEach(btn => {
      btn.classList.toggle(
        'selected',
        btn.getAttribute('data-type') === type
      );
    });
}







// ===== FORM HANDLER =====
function attachFormHandler() {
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
            console.log('📊 Processing form data...');
            for (let [key, value] of formData.entries()) {
                config[key] = value;
            }

            // Handle custom GitLab host
            if (config.GITLAB_HOST === 'other') {
                config.GITLAB_HOST = config.customGITLAB_HOST;
            }
            delete config.customGITLAB_HOST;

            // Set defaults for empty fields
            //config.devTunnel = config.devTunnel || (config.DEV_PROJECT ? config.DEV_PROJECT.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev' : '');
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
            config.localFolder = config.DEV_PROJECT;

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




GIT ROUTES / HOST / GROUP / REPO SORTER


   // ===== GITLAB HOST SELECTION =====
    const GITLAB_HOSTSelect = document.getElementById('GITLAB_HOST');
    if (GITLAB_HOSTSelect) {
        GITLAB_HOSTSelect.addEventListener('change', function() {
            const customInput = document.getElementById('customGITLAB_HOST');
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
        GIT_REMOTE.addEventListener('input', function() {
            const GIT_REMOTE = this.value.trim();
            const verificationDiv = document.getElementById('gitVerification');
            const parsedInfoDiv = document.getElementById('parsedInfo');

            if (!GIT_REMOTE) {
                if (verificationDiv) verificationDiv.style.display = 'none';
                return;
            }

            let match = GIT_REMOTE.match(/git@([^:]+):([^\/]+)\/([^\/]+)\.git/) ||
                       GIT_REMOTE.match(/https:\/\/([^\/]+)\/([^\/]+)\/([^\/]+)\.git/);

            if (match) {
                const [, host, group, project] = match;

                setSelectValue('GITLAB_HOST', host === 'gitlab.com' ? 'gitlab.com' : 'other');

                if (host !== 'gitlab.com') {
                    const customInput = document.getElementById('customGITLAB_HOST');
                    if (customInput) {
                        customInput.style.display = 'block';
                        customInput.value = host;
                    }
                }


                // grab the <select> instead of checked radio
const GIT_REPO = document.getElementById('GIT_REPO');

// run your logic whenever it changes
GIT_REPO.addEventListener('change', (e) => {
  const GIT_REPO = e.target.value;           // now "user" or "group"
  if (GIT_REPO === 'group') {
    setFieldValue('GITLAB_GROUP', group);
    setFieldValue('GITLAB_USER', '');
  } else {
    setFieldValue('GITLAB_USER', group);
    setFieldValue('GITLAB_GROUP', '');
  }
});


                /*
                const repoType = document.querySelector('input[name="repoType"]:checked')?.value;
                if (repoType === 'group') {
                    setFieldValue('GITLAB_GROUP', group);
                    setFieldValue('GITLAB_USER', '');
                } else {
                    setFieldValue('GITLAB_USER', group);
                    setFieldValue('GITLAB_GROUP', '');
                }

                setFieldValue('DEV_PROJECT', project);
                */
                //setFieldValue('devTunnel', project.toLowerCase().replace(/[^a-z0-9]/g, '') + '-dev');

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

    // ===== FORM VALIDATION =====
    const requiredFields = document.querySelectorAll('input[required]');
    requiredFields.forEach(field => {
        field.addEventListener('blur', function() {
            this.style.borderColor = this.value ? '#4CAF50' : '#f44336';
        });
    });
});






STEUP STUFF FOR FORM HELPERS

// ===== HELPER FUNCTIONS =====
function showSetupInstructions(config) {
    const setupInstructions = document.getElementById('setupInstructions');
    if (setupInstructions) {
        setupInstructions.innerHTML = `
            <div class="command-box">
                <div class="command-title">Run this command in your terminal from the /ACCID root directory.</div>
                <div class="command-line">
                    <code>chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh</code>
                </div>
                 <button onclick="copyToClipboard('chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh')" class="copy-btn">Copy</button>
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
            button.innerHTML = '<span> MACOS USERS:</span> You have 1 extra step to ensure success!';
            button.onclick = showInstructions;
        }
    }
}



function showInstructionsBtm() {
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
            button.innerHTML = '<span> MACOS USERS:</span> You have 1 extra step to ensure success!';
            button.onclick = showInstructionsBtm;
        }
    }
}










INTERFACE STFUFFF




// ============================================================================
// PROJECT MANAGER - SIMPLE & CLEAN
// ============================================================================

class SimpleProjectManager {
    constructor() {
        this.projects = [];
        this.currentProject = null;
        this.accordionExpanded = false;

        this.init();
    }

    async init() {
        console.log('🚀 Loading Project Manager...');
        await this.loadProjects();
        await this.detectCurrentProject();
        this.render();
    }

    async loadProjects() {
        try {
            const response = await fetch('dashboard/private/accid_storage.json');
            if (response.ok) {
                const data = await response.json();
                this.projects = data.projects || [];
                this.showStatus(`✅ Loaded ${this.projects.length} projects`, 'success');
            } else {
                this.showStatus('No projects found. Create your first project!', 'info');
            }
        } catch (error) {
            this.showStatus('Could not load projects', 'error');
        }
    }

    async detectCurrentProject() {
        try {
            const response = await fetch('dashboard/private/.accid_blotter.json');
            if (response.ok) {
                const config = await response.json();
                const currentName = config.DEV_PROJECT;
                this.currentProject = this.projects.find(p => p.name === currentName);
            }
        } catch (error) {
            console.log('No current project detected');
        }
    }

    render() {
        this.renderDropdown();
        this.renderProjectList();
    }

    renderDropdown() {
        const dropdown = document.getElementById('projectDropdown');
        if (!dropdown) return;

        dropdown.innerHTML = '<option value="">-- Select Project to Load --</option>';

        const sorted = [...this.projects].sort((a, b) =>
            new Date(b.lastModified) - new Date(a.lastModified)
        );

        sorted.forEach(project => {
            const option = document.createElement('option');
            option.value = project.name;
            option.textContent = `${project.type === 'react' ? '⚛️' : '🌐'} ${project.name} (${this.formatDate(project.lastModified)})`;
            dropdown.appendChild(option);
        });

        // Set current project as selected
        if (this.currentProject) {
            dropdown.value = this.currentProject.name;
        }
    }

    renderProjectList() {
        const titleDiv = document.getElementById('accordionTitle');
        const contentDiv = document.getElementById('projectListContent');

        if (titleDiv) {
            titleDiv.textContent = `📂 All Projects (${this.projects.length})`;
        }

        if (!contentDiv) return;

        if (this.projects.length === 0) {
            contentDiv.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">No projects found.</div>';
            return;
        }

        const sorted = [...this.projects].sort((a, b) =>
            new Date(b.lastModified) - new Date(a.lastModified)
        );

        contentDiv.innerHTML = sorted.map(project => {
            const isCurrent = this.currentProject && project.name === this.currentProject.name;

            return `
                <div class="project-item ${isCurrent ? 'current' : ''}">
                    <div class="project-header">
                           <div class="project-meta">
                        <div>📅 ${this.formatDate(project.lastModified)}</div>
                        <div>${project.type === 'react' ? '⚛️ React Project' : '🌐 HTML Project'}</div>
                        <div>📝 ${project.description || 'No description'}</div>
                    </div>

                        <div class="project-name ${isCurrent ? 'current' : ''}">
                            ${isCurrent ? '🚀' : '🟢'} ${project.name} ${project.type === 'react' ? '⚛️' : '🌐'} ${isCurrent ? '(CURRENT)' : ''}
                        </div>

                        </div>
                         <div class="project-actions">
                            <button class="btn btn-export btn-small" onclick="exportProject('${project.name}')">📦 Export</button>
                            <button class="btn btn-remove btn-small" onclick="removeProject('${project.name}')">🗑️ Remove</button>
                        </div>


                </div>
            `;
        }).join('');
    }

    formatDate(dateString) {
        if (!dateString) return 'Unknown';
        try {
            const date = new Date(dateString);
            const now = new Date();
            const diffDays = Math.ceil((now - date) / (1000 * 60 * 60 * 24));

            if (diffDays === 1) return 'Today';
            if (diffDays === 2) return 'Yesterday';
            if (diffDays <= 7) return `${diffDays - 1} days ago`;

            return date.toLocaleDateString();
        } catch {
            return dateString;
        }
    }

    showStatus(message, type = 'info') {
        const status = document.getElementById('projectStatus');
        if (!status) return;

        status.style.display = 'block';
        status.textContent = message;
        status.className = `status-display status-${type}`;

        if (type !== 'error') {
            setTimeout(() => status.style.display = 'none', 4000);
        }
    }
}

// ============================================================================
// GLOBAL FUNCTIONS
// ============================================================================

let projectManager;

// Initialize when page loads (MODIFY YOUR EXISTING DOMContentLoaded)
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Initializing ACCID with Project Manager...');

    // Initialize project manager
    projectManager = new SimpleProjectManager();

    // Your existing initialization code...
    loadExistingConfig();
    attachFormHandler();
    // ... etc
});

// Handle dropdown change - THE MAGIC!
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const DEV_PROJECT = dropdown.value;

    if (!DEV_PROJECT) return;

    try {
        projectManager.showStatus(`Loading ${DEV_PROJECT}...`, 'info');

        // Load project config directly from archived blotter
        const response = await fetch(`dashboard/private/accid_storage/${DEV_PROJECT}_accid_blotter.json`);
        if (!response.ok) throw new Error('Config not found');

        const config = await response.json();

        // Use your existing form population function
        populateFormFromLoadedConfig(config);

        projectManager.showStatus(`✅ Loaded ${DEV_PROJECT} into form!`, 'success');

        // Update highlighting
        projectManager.currentProject = projectManager.projects.find(p => p.name === DEV_PROJECT);
        projectManager.renderProjectList();

    } catch (error) {
        projectManager.showStatus(`❌ Failed to load ${DEV_PROJECT}`, 'error');
        dropdown.value = '';
    }
}



// Create new project - clears form
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';

    // Use your existing clear form function
    if (typeof clearForm === 'function') {
        clearForm();
    }

    projectManager.currentProject = null;
    projectManager.renderProjectList();
    projectManager.showStatus('🆕 Form cleared for new project', 'info');
}

// Refresh projects
async function refreshProjects() {
    await projectManager.loadProjects();
    await projectManager.detectCurrentProject();
    projectManager.render();
}

// Toggle project list
function toggleProjectList() {
    const header = document.querySelector('.accordion-header');
    const content = document.getElementById('accordionContent');
    const icon = document.getElementById('accordionIcon');
    const btn = document.querySelector('.btn-show');

    projectManager.accordionExpanded = !projectManager.accordionExpanded;

    if (projectManager.accordionExpanded) {
        header.classList.add('expanded');
        content.classList.add('expanded');
        icon.classList.add('expanded');
        btn.textContent = '📊 Hide All';
    } else {
        header.classList.remove('expanded');
        content.classList.remove('expanded');
        icon.classList.remove('expanded');
        btn.textContent = '📊 Show All';
    }
}

// Export project (placeholder - implement with your server API)
async function exportProject(projectName) {
    projectManager.showStatus(`📦 Export ${projectName} - implement with your API`, 'info');
    // TODO: Implement with your /api/export-project endpoint
}

// Remove project (placeholder - implement with your server API)
async function removeProject(projectName) {
    if (confirm(`Remove "${projectName}"?`)) {
        projectManager.showStatus(`🗑️ Remove ${projectName} - implement with your API`, 'info');
        // TODO: Implement with your /api/remove-project endpoint
    }
}
// ============================================================================
// FIXED PROJECT APPLICATION - ADD THIS TO YOUR EXISTING SCRIPT
// ============================================================================

// Enhanced form population function (ADD THIS FUNCTION)
function populateFormFromLoadedConfig(config) {
    console.log('📖 Populating form with loaded config:', config);

    try {
        // Git configuration
        if (config.GITLAB_HOST && config.GITLAB_PATH && config.DEV_PROJECT) {
            const GIT_REMOTE = `git@${config.GITLAB_HOST}:${config.GITLAB_PATH}/${config.DEV_PROJECT}.git`;
            setFieldValue('GIT_REMOTE', GIT_REMOTE);
        }

        setFieldValue('GITLAB_USER', config.GITLAB_USER || '');
        setFieldValue('GITLAB_GROUP', config.GITLAB_GROUP || '');
        setSelectValue('GITLAB_HOST', config.GITLAB_HOST || 'gitlab.com');

        // Set repo type based on whether there's a group
        //setRadioValue('repoType', config.GITLAB_GROUP ? 'group' : 'personal');
         setSelectValue('REPO_TYPE', config.GITLAB_GROUP ? 'group' : 'personal');


        // Project configuration
        setFieldValue('DEV_PROJECT', config.DEV_PROJECT || '');
        setFieldValue('STAGING_PROJECT', config.STAGING_PROJECT || '');
        setFieldValue('PROD_PROJECT', config.PROD_PROJECT || '');
        setFieldValue('STAGING_URL', config.STAGING_URL || '');
        setFieldValue('PROD_URL', config.PROD_URL || '');

        // Localhost.run configuration
        setFieldValue('LHRUN_CUSTOM_DOMAIN', config.LHRUN_CUSTOM_DOMAIN || '');
        setFieldValue('LHRUN_SUB_DOMAIN', config.LHRUN_SUB_DOMAIN || '');

        // Project type and build settings
        const PROJECT_TYPE = config.PROJECT_TYPE || 'standard';
        setFieldValue('PROJECT_TYPE', PROJECT_TYPE);
        selectPROJECT_TYPE(PROJECT_TYPE);
        setSelectValue('NODE_VERSION', config.NODE_VERSION || '18');
        setSelectValue('PACKAGE_MANAGER', config.PACKAGE_MANAGER || 'npm');

        // Trigger git remote parsing to update verification display
        //const GIT_REMOTEField = document.getElementById('GIT_REMOTE');
       // if (GIT_REMOTEField) {
            GIT_REMOTE.dispatchEvent(new Event('input', { bubbles: true }));
        //}

        //console.log('✅ Form populated with project configuration');

    } catch (error) {
        console.error('❌ Error populating form:', error);
        projectManager.showStatus('⚠️ Loaded project but some fields may not have populated correctly', 'warning');
    }
}

// UPDATED handleProjectChange function (REPLACE YOUR EXISTING ONE)
async function handleProjectChange() {
    const dropdown = document.getElementById('projectDropdown');
    const projectName = dropdown.value;

    if (!projectName) {
        // Clear form when no project selected
        if (typeof clearForm === 'function') {
            clearForm();
        }
        projectManager.currentProject = null;
        projectManager.renderProjectList();
        return;
    }

    try {
        projectManager.showStatus(`Loading ${projectName}...`, 'info');

        // Load project config directly from archived blotter
        const response = await fetch(`dashboard/private/accid_storage/${projectName}_accid_blotter.json`);
        if (!response.ok) throw new Error('Config not found');

        const config = await response.json();
        console.log('📄 Loaded config:', config);

        // Populate the form with loaded config
        populateFormFromLoadedConfig(config);

        projectManager.showStatus(`✅ Loaded ${projectName} into form!`, 'success');

        // Update highlighting
        projectManager.currentProject = projectManager.projects.find(p => p.name === projectName);
        projectManager.renderProjectList();

        // Scroll to form so user can see the populated fields
        const configForm = document.getElementById('configForm');
        if (configForm) {
            configForm.scrollIntoView({ behavior: 'smooth' });
        }

    } catch (error) {
        console.error('❌ Failed to load project:', error);
        projectManager.showStatus(`❌ Failed to load ${projectName}: ${error.message}`, 'error');
        dropdown.value = '';
        projectManager.currentProject = null;
        projectManager.renderProjectList();
    }
}

// Helper functions that should already exist in your code (ADD IF MISSING)
function setFieldValue(id, value) {
    const field = document.getElementById(id);
    if (field) {
        field.value = value;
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

// Enhanced createNewProject function (REPLACE YOUR EXISTING ONE)
function createNewProject() {
    const dropdown = document.getElementById('projectDropdown');
    dropdown.value = '';

    // Use your existing clear form function
    if (typeof clearForm === 'function') {
        clearForm();
    } else {
        // Fallback form clearing if clearForm doesn't exist
        const form = document.getElementById('configForm');
        if (form) {
            form.reset();
            // Reset project type to default
            if (typeof selectPROJECT_TYPE === 'function') {
                selectPROJECT_TYPE('standard');
            }
        }
    }

    projectManager.currentProject = null;
    projectManager.renderProjectList();
    projectManager.showStatus('🆕 Form cleared for new project', 'info');
}

// Test function to verify everything is working (OPTIONAL - for debugging)
function testProjectApplication() {
    console.log('🧪 Testing project application...');
    console.log('Available functions:');
    console.log('- populateFormFromLoadedConfig:', typeof populateFormFromLoadedConfig);
    console.log('- clearForm:', typeof clearForm);
    console.log('- selectPROJECT_TYPE:', typeof selectPROJECT_TYPE);
    console.log('- setFieldValue:', typeof setFieldValue);
    console.log('- projectManager:', projectManager ? 'initialized' : 'not initialized');

    if (projectManager && projectManager.projects.length > 0) {
        console.log('📋 Available projects:', projectManager.projects.map(p => p.name));
    }
}
// ============================================================================
// GLOBAL FUNCTION EXPORTS (for HTML onclick handlers)
// ============================================================================

window.applyProjectConfig = applyProjectConfig;
window.clearForm = clearForm;
window.reloadProjectList = reloadProjectList;
window.showProjectInfo = showProjectInfo;
window.loadAvailableProjects = loadAvailableProjects;

console.log('✅ Project management functions loaded and ready!');



