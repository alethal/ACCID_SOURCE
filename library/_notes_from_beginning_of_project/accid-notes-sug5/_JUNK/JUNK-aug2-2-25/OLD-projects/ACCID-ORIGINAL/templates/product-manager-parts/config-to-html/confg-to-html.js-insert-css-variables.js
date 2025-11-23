

// === CSS VARIABLE INJECTION SYSTEM ===
function updateCSSVariables() {
  const root = document.documentElement;

  // Set CSS custom properties
  root.style.setProperty('--current-project', `"${window.CURRENT_PROJECT || 'None'}"`);
  root.style.setProperty('--project-title', `"${window.PROJECT_TITLE || 'No Title'}"`);
  root.style.setProperty('--project-path', `"${window.PROJECT_DIR || 'No Path'}"`);
  root.style.setProperty('--project-type', `"${window.PROJECT_TYPE || 'unknown'}"`);
  root.style.setProperty('--gitlab-user', `"${window.GITLAB_USER || 'none'}"`);
  root.style.setProperty('--staging-url', `"${window.STAGING_URL || 'Not set'}"`);
  root.style.setProperty('--prod-url', `"${window.PROD_URL || 'Not set'}"`);

  console.log('🎨 CSS variables updated');
}

// Call this after setting global variables
function setGlobalProjectVariables(projectState, config = null) {
  // ... existing code ...

  // Update CSS variables
  updateCSSVariables();
}

++++++++++++++++++++

<!-- METHOD 3: Hybrid Approach -->
<div class="project-header">
  <!-- CSS content for simple text -->
  <h2 class="project-name"><span>Project Name</span></h2>

  <!-- Data template for complex content -->
  <p data-project-template="📁 ${PROJECT_DIR}">📁 No path</p>
  <p data-project-template="🚀 http://localhost:8000/${CURRENT_PROJECT}/">🚀 No preview</p>
</div>

<!-- CONDITIONAL SECTIONS -->
<div class="has-current-project">
  <h3>Project Actions</h3>
  <button data-project-template="Deploy ${PROJECT_TITLE}">Deploy Project</button>
  <a data-project-attr="href" data-template="/exports/${CURRENT_PROJECT}/">Export</a>
</div>

<div class="new-project-mode">
  <h3>🆕 Creating New Project</h3>
  <p>Fill out the form to create your project.</p>
</div>

<!-- MIXED CONTENT -->
<div class="dashboard-summary">
  <h4>📊 Current Status</h4>
  <ul>
    <li>Project: <span class="project-name"><span>none</span></span></li>
    <li>Type: <span class="project-type"><span>unknown</span></span></li>
    <li>Path: <code data-project-template="${PROJECT_DIR}">No path</code></li>
    <li>GitLab: <span class="gitlab-user"><span>none</span></span></li>
  </ul>
</div>