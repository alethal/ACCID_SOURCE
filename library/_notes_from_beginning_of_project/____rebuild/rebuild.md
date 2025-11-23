## this is what we are staring with 2877 lines as oppposed to current 5063 lines in current app.py

# app_lastversion.py current vesion - we take featuers from here and 

## app_rebuilt.py  add them into this one

will occasionlaly save app_rebuilt.py over app.py to make ti checkable. 

````

````

Keep this in mind: breaking up the script - at first we can keep it as 1 big app.py but we WILL break it up once it is working  

https://linear.app/spiffydesigner/issue/SPI-71/roadmap-modular-architecture-plan-security-first-then-break-up-apppy - this was our previous plan to break up app

````
accid/
├── app.py (main FastAPI app, routes only)
├── blotter.py (simple blotter functions)
├── projects.py (project creation/management)
├── ssh_keys.py (SSH key generation)
├── git_utils.py (Git operations)
├── templates.py (template handling)
└── security.py (encryption features)
````



ISSUES WITH THIS CODE THAT WE SHOULD FIX FIRST :

1. (2x check should be fixed) micoe-ot bug https://linear.app/spiffydesigner/issue/SPI-50/micro-dot-to-mega-bug-always-use-absolute-paths-for-critical-system

2. Make all functions blotter based - https://linear.app/spiffydesigner/issue/SPI-94/blotter-and-registry-manager-single-update-tool-for-all-processes

   1. related: : Look for accid_blotter.json in projects https://linear.app/spiffydesigner/issue/SPI-55/architectural-improvement-embed-base-blotter-in-source-templates

3. Check dashboard: http://localhost:9847/dashboard - make sure all functioanlity is ok 

4. No registry - just rebuilt it 

5. (2x check - this shojld be ok) we also need to get user projects to work off the project_name -> cleaned up (nocaptials - no odd characters)-> dev_propject 

   

6. 2x check intake - but it looks like it is workign correctly -

## SET UP TIME MACHINE

let's get this in place before we start building other features: https://linear.app/spiffydesigner/issue/SPI-88/accid-time-machine-v1-smart-change-tracking-and-selective-reversal

## Remove featues we dop not need / add some back



1. remove the blotter manager 

2. Check the trash / dashboard / update code -to be sure it is optimxied and workgin correctly (we mgiht ahve  to remve all fo it and put new back in)

3. get local host run integharted - https://linear.app/spiffydesigner/issue/SPI-64/localhostrun-urls

4. Create a small "deploy" system for HTML projects to move src file to /dist and /dist to "_trip" we had a button but need to make ti more easily accessible

5. ADD Galleries - https://linear.app/spiffydesigner/issue/SPI-70/epic-untangle-html-and-gallery-template-systems

6. add backend page support

    New API Endpoints:

   - GET /api/html/{pid}/htaccess - Dynamic .htaccess generation
   - gitlabci.yml

Then - we start to bring back featues - 

## Security and Gitlab

1. Let's discuss what we need to keep fomr the ssh key generation - when a user request it

2. Ticket 1: SSH Key Generation Foundation**

   ```
   Acceptance Criteria:
   - [ ] Generate ed25519 keys for dev environment (personal + deploy)
   - [ ] Handle key conflicts (backup existing keys)
   - [ ] Set proper permissions (600 private, 644 public)
   - [ ] Create keys directory structure
   - [ ] Log generation success/failure
   - [ ] Test on system without existing keys
   ```

   **Ticket 2: Multi-Environment Key Generation**

   ```
   Acceptance Criteria:
   - [ ] Generate staging keys if staging fields provided
   - [ ] Generate production keys if prod fields provided
   - [ ] Skip environments with missing configuration
   - [ ] Generate server keys for deployment environments
   - [ ] Create .txt versions in status/ directory
   - [ ] Test with all environment combinations
   ```

   **Ticket 3: SSH Config File Creation**

   ```
   Acceptance Criteria:
   - [ ] Generate project-specific ssh_config
   - [ ] Include all generated key references
   - [ ] Add usage instructions in comments
   - [ ] Create host aliases for each environment
   - [ ] Test config syntax is valid
   - [ ] Verify keys load correctly with config
   ```

   **Ticket 4: Global SSH Integration**

   ```
   Acceptance Criteria:
   - [ ] Append to ~/.ssh/accid_config
   - [ ] Add Include directive to ~/.ssh/config (if missing)
   - [ ] Backup existing user config before modification
   - [ ] Handle duplicate project entries
   - [ ] Test SSH connections work with global config
   - [ ] Verify no conflicts with existing SSH setup
   ```

   **Ticket 5: Git Repository Integration**

   ```
   Acceptance Criteria:
   - [ ] Initialize git repository in source directory
   - [ ] Add GitLab remote with generated SSH keys
   - [ ] Configure git to use project SSH config
   - [ ] Create .gitignore appropriate for project type
   - [ ] Test git operations (clone, push, pull)
   - [ ] Handle missing remote repositories gracefully
   ```

   **Ticket 6: Error Handling & Polish**

   ```
   Acceptance Criteria:
   - [ ] Handle missing ssh-keygen gracefully
   - [ ] Provide clear error messages for failures
   - [ ] Skip SSH setup when tools unavailable
   - [ ] Create fallback instructions for manual setup
   - [ ] Test on systems without SSH tools
   - [ ] Document troubleshooting steps
   ```

   

- Current app_rebuilt.py has some encryption functions  - we shoald remove them - other secirty feateus that can be remofed BEFOER we repalce with upddated code?
- once we made Gitlab (for 90% of users) keyless  I feel like we mreged teh secrity and giltab portions together 
- what do we need to move from app_latest.py to app_rebult.py

# HTML Projects

* Check current implementation and see if any featues are missing

## React Projects

* Check current implementation and see if any featues are missing

## Galleries

* then lets' add in the galleries back in

