<!-- *********************
 PROJECT MANAGEMENT SECTION
 ***************************-->


<!-- ADD THIS RIGHT AFTER YOUR HEADER AND BEFORE THE FORM -->
<!-- PROJECT MANAGER COMPONENT -->
  <div id="accid-project-manager-console" class="accid-project-manager"> <h3 style="color: #1976D2; margin-bottom: 15px;">📁 Project Manager</h3>
  <!-- Simple Dropdown + Buttons -->
  <div class="project-selector">
    <select id="projectDropdown" class="project-dropdown" onchange="handleProjectChange()">
      <option value="">-- Select Project to Load --</option>
    </select>
    <button class="btn btn-new" onclick="createNewProject()">🆕 Create New</button>
    <button class="btn btn-refresh" onclick="refreshProjects()">🔄 Refresh</button>
    <button class="btn btn-show" onclick="toggleProjectList()">📊 Show All</button>
  </div>
  <!-- Collapsible Project List -->
  <div class="project-accordion">
    <div class="accordion-header" onclick="toggleProjectList()">
      <div id="accordionTitle" style="font-weight: bold;">📂 All Projects (0)</div>
      <div id="accordionIcon" class="accordion-icon">▼</div>
    </div>
    <div id="accordionContent" class="accordion-content">
      <div
        id="projectListContent"><!-- Projects populated by JavaScript -->
      </div>
    </div>
  </div>
  <!-- Status Display -->
  <div id="projectStatus" class="status-display" style="display: none;"></div>
</div>





<!--

  Radio version of tabs.

  Requirements:
  - not rely on specific IDs for CSS (the CSS shouldn't need to know specific IDs)
  - flexible for any number of unkown tabs [2-6]
  - accessible

  Caveats:
  - since these are checkboxes the tabs not tab-able, need to use arrow keys

  Also worth reading:
  http://simplyaccessible.com/article/danger-aria-tabs/
-->



<!-- ****** END PROJECT MANAGEMENT SECTION *********-->





  <button class="macos-button" onclick="showInstructions()"><span> MACOS USERS</span> -  You have 1 extra step to ensure success!</button>

            <div id="instructions" style="display: none;">

                           <!-- Close Button -->
                           <button type="button" class="close-btn" onclick="closeInstructions()" title="Close Instructions">×</button>
                    <h2 style="color: rgba(76, 175, 80, 1); font-weight: bold;"><span> MACOS USERS</span>  - Please Create A "deploy" User</h2>
                <div style="background: #e8f5e8; padding: 15px; border-radius: 8px;">
                    <h4>Creating a new user is easy:</h4><br>
                    <ul style="list-style: none; padding-left: 20px; line-height: 1.5; max-width: 300px; margin: 0 auto; text-align: left;">
                        <li>✅ Open System Preferences</li>
                        <li>✅ Users &amp; Groups</li>
                        <li>✅ Add User</li>
                        <li>✅ Use these settings:<ul style=" padding-left: 30px;">
                                <li>Username: deploy</li>
                                <li>Password: ***** (your choice)</li>
                                <li>Account Type: Administrator</li>
                                </ul>
                            </li><br>
                            <h4>That's it!</h4>
                    </ul>
                    <br>
                    <p class="mac_sec">Due to mac's security settings and limits on creating users with command line, we would like to request that you make a new admin user with the name "deploy". This user will ONLY be used to move files from your local machine to the cloud. <strong>Creating this user bumps our chances of getting you and your code up into the cloud to 94%.</strong> </p>
               </div>
            </div>
<script>
const PROJECTNAMETITLE = document.getElementById('header-page-title')?.textContent;
console.log(PROJECT_NAME);
</script>
<h1 id="header-page-title" class="page-title"></h1>

<!--
    <h2>📋 Project Configuration + Management</h2>
    <p style="margin-bottom: 20px; color: #666;">Get a working developemnt environment up and running in seconds.</p>
-->






<script>



    function selectPROJECT_TYPE(type) {
        // map types to panel IDs
        const panels = {
            standard: document.getElementById('standardFields'),
            react: document.getElementById('reactFields'),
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
</script>

