// === EXTENDED GLOBAL PROJECT VARIABLES ===
function setGlobalProjectVariables(projectState, config = null) {
  if (projectState === 'NEW') {
    window.CURRENT_PROJECT = 'NEW';
    window.PROJECT_DIR = `${window.PROJECT_DIR}/projects/NEW`;
    window.PROJECT_TITLE = 'New Project';
    window.PROJECT_TYPE = 'unknown';
    window.GITLAB_USER = '';
    window.STAGING_URL = '';
    window.PROD_URL = '';
  } else if (projectState === 'DEMO') {
    window.CURRENT_PROJECT = config?.DEV_PROJECT || 'DEMO';
    window.PROJECT_DIR = `${window.PROJECT_DIR}/projects/${window.CURRENT_PROJECT}`;
    window.PROJECT_TITLE = config?.PROJECT_NAME || 'Demo Project';
    window.PROJECT_TYPE = config?.PROJECT_TYPE || 'demo';
    window.GITLAB_USER = config?.GITLAB_USER || 'demo';
    window.STAGING_URL = config?.STAGING_URL || '';
    window.PROD_URL = config?.PROD_URL || '';
  } else if (projectState && projectState !== 'none') {
    window.CURRENT_PROJECT = projectState;
    window.PROJECT_DIR = `${window.PROJECT_DIR}/projects/${projectState}`;

    // Set from config if available, otherwise defaults
    window.PROJECT_TITLE = config?.PROJECT_NAME || projectState;
    window.PROJECT_TYPE = config?.PROJECT_TYPE || 'unknown';
    window.GITLAB_USER = config?.GITLAB_USER || '';
    window.STAGING_URL = config?.STAGING_URL || '';
    window.PROD_URL = config?.PROD_URL || '';
  } else {
    window.CURRENT_PROJECT = null;
    window.PROJECT_DIR = null;
    window.PROJECT_TITLE = null;
    window.PROJECT_TYPE = null;
    window.GITLAB_USER = null;
    window.STAGING_URL = null;
    window.PROD_URL = null;
  }

  console.log(`🌐 Extended globals set: ${window.CURRENT_PROJECT}, ${window.PROJECT_TITLE}, ${window.PROJECT_TYPE}`);
}

// === ENHANCED DASHBOARD ELEMENT UPDATER ===
function updateDashboardElements() {
  // Update all elements with data-project-template attribute
  const projectElements = document.querySelectorAll('[data-project-template]');

  projectElements.forEach(element => {
    const template = element.dataset.projectTemplate;
    let content = template;

    // Replace ALL template variables
    content = content.replace(/\$\{CURRENT_PROJECT\}/g, window.CURRENT_PROJECT || 'none');
    content = content.replace(/\$\{PROJECT_DIR\}/g, window.PROJECT_DIR || 'none');
    content = content.replace(/\$\{PROJECT_TITLE\}/g, window.PROJECT_TITLE || 'No Project');
    content = content.replace(/\$\{PROJECT_TYPE\}/g, window.PROJECT_TYPE || 'unknown');
    content = content.replace(/\$\{GITLAB_USER\}/g, window.GITLAB_USER || 'none');
    content = content.replace(/\$\{STAGING_URL\}/g, window.STAGING_URL || 'none');
    content = content.replace(/\$\{PROD_URL\}/g, window.PROD_URL || 'none');
    content = content.replace(/\$\{PROJECT_DIR\}/g, window.PROJECT_DIR);
    content = content.replace(/\$\{DEV_PROJECT\}/g, window.CURRENT_PROJECT || 'none');

    // Update element content
    if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
      element.value = content;
    } else {
      element.innerHTML = content;
    }
  });

  console.log('🔄 Dashboard elements updated with extended project variables');
}

EXAMPLE


<!-- METHOD 1: Data Templates (Most Flexible) -->
<h1 data-project-template="ACCID - ${PROJECT_TITLE}">ACCID - No Project</h1>
<p data-project-template="Working on: ${CURRENT_PROJECT} (${PROJECT_TYPE})">Working on: none (unknown)</p>
