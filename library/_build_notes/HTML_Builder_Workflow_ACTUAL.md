# HTML Builder - Actual Workflow Documentation

**Date:** 2025-10-21
**Status:** 🔍 DISCOVERY & VERIFICATION PHASE
**Goal:** Understand how it actually works, then strip unnecessary code

---

## What We Know So Far

### The Hypothesis (from user)
1. Source template: `/Volumes/SpiffyMagic/ACCID_SINGLE/accid_html_project_source/source/dist/`
2. Master config: `accid_blotter.json` (should hold EVERYTHING)
3. Deployed config: `accid_dropper.json` (local site config, syncs back to blotter)
4. `_trip` suffix folders auto-serve at subdomain root
5. Port 9847 fixed to avoid CORS
6. Config page: `http://localhost:9847/projects/{dev_project}`

### What We Just Verified
- ✅ `accid_dropper.json` IS the active data file for deployed sites
- ✅ HTML Builder pages stored at `dropper.html_builder.pages.{page_id}`
- ✅ Admin panel reads from dropper correctly
- ❌ Navigation module does NOT auto-add pages (feature is broken/missing)
- ⚠️ `content-data.json` exists but is NOT used (leftover from old version?)

---

## File Structure Discovery

### Working Project: `htmlitall`

```
/data/htmlitall/                    # Master project folder
  └── accid_blotter.json           # Master config (VERIFY THIS)

/data/htmlitall_trip/               # Deployed site folder
  ├── accid_dropper.json           # ✅ CONFIRMED: Active site config
  ├── content-data.json            # ⚠️ UNUSED - delete or ignore?
  ├── index.html                   # Main entry point
  ├── admin-panels/                # Admin interface
  ├── creator/                     # HTML Builder interface
  └── [other dist files]           # Static assets
```

---

---

## ✅ DISCOVERY #15: Export to Static HTML

**Location:** `/Volumes/SpiffyMagic/ACCID_SINGLE/app.py:7826-8119`

### How Export Works

**Endpoint:** `POST /api/html-builder/{dev_project}/export-static`

**Process:**
1. Reads `accid_dropper.json` from project
2. Creates `/source/dist/upload-to-live/` folder
3. Downloads all external images (ImgBB, linked) to local `images/` folder
4. Copies local images, CSS, and JS directories
5. Generates static HTML files using server-side rendering
6. Rewrites all external image URLs to local paths

**Critical Discovery:**
The `render_module_with_images()` function at line 7996 is a **server-side duplicate** of the client-side module rendering. This means:
- ⚠️ **Every new module type must be added in TWO places:**
  1. Client-side: `js/modules/your-module.js` (for creator/view mode)
  2. Server-side: `app.py` in `render_module_with_images()` (for export)

**Currently Supported in Export:**
- ✅ text
- ✅ button
- ✅ image
- ✅ row
- ✅ navigation (just added)
- ✅ code-screenshot (just added)

**Not Yet Supported:**
- ❌ form (would need to be added when forms are exported)
- ❌ Any future custom modules

### Show On All Pages - Export Bug (FIXED)

**Issue:** Export wasn't respecting `showOnAllPages` property
**Location:** `app.py:7944` - `generate_static_html_with_images()`
**Fixed:** Added logic to gather modules from all pages where `showOnAllPages == true` and inject them into each exported page

```python
# Gather global modules (showOnAllPages) from ALL pages
global_modules = []
for page_id, page in all_pages.items():
    page_modules = page.get('modules', [])
    for module in page_modules:
        if module.get('showOnAllPages') == True:
            if not any(gm.get('id') == module.get('id') for gm in global_modules):
                global_modules.append(module)
```

### Image Download Issues

**Issue:** External images (ImgBB, etc.) sometimes timeout during export
**Timeout:** Default is 10 seconds (`urllib.request.urlopen(url, timeout=10)`)
**Result:** Image fails to download but export continues
**Log:** Shows `⚠️ Failed to download {url}: The read operation timed out`

**Current Behavior:**
- Export succeeds even if some images fail
- Failed images remain as external URLs (not localized)
- Successful images are downloaded and URLs are rewritten

**Potential Fixes:**
1. Increase timeout value
2. Add retry logic
3. Skip images that fail (current behavior)
4. Show warning to user about failed images

### ⚠️ Export Folder Confusion

**Issue:** There are TWO export endpoints that create files in different locations:

1. **`POST /api/html-builder/export-pages`** (app.py:7688)
   - Creates files in: `/data/{project}_trip/exported/`
   - Simple export, might be older/unused

2. **`POST /api/html-builder/{dev_project}/export-static`** (app.py:7826)
   - Creates files in: `/data/{project}/source/dist/upload-to-live/`
   - Full export with images, CSS, JS
   - **This is what the UI button uses**

**UI Behavior:**
- Button: "📦 Export Static Site"
- Calls: `/export-static` endpoint
- Output: `upload-to-live/` folder
- Message shows: "Files saved to: `.../exported`" ← **WRONG!**

**Status Message Bug:**
The success message says files are in `exported/` but they're actually in `upload-to-live/`. The UI message needs to be corrected to show the actual path from `result.export_path`.

**Recommendation:**
- Remove the older `/export-pages` endpoint (unused?)
- Fix UI message to show correct path
- Standardize on `upload-to-live/` as the export destination

### 🔴 CRITICAL BUG: FTP Upload Path Mismatch

**The Issue:**
- Export creates: `/data/{project}/source/dist/upload-to-live/`
- FTP looks in: `/data/{project}/upload-to-live/` ← MISSING!

**Code Locations:**
- Export: `app.py:7848` sets `export_dir = source_dist / "upload-to-live"`
- FTP: `app.py:3155` sets `upload_path = project_path / "upload-to-live"`

**Result:** FTP upload will fail with "upload-to-live folder not found"

**The Fix:**
Change line 3155 from:
```python
upload_path = project_path / "upload-to-live"
```
To:
```python
upload_path = project_path / "source" / "dist" / "upload-to-live"
```

### Other Issues Found

1. **Password visibility toggle** - UI has an eyeball icon that should show password, but it doesn't work
2. **Missing .htaccess** - Export should include .htaccess file for Apache servers
3. **Multiple Export Systems (Confusing!)** - There are THREE different export mechanisms:
   - **In-Builder Export:** Button in creator (📦 Export) → calls `/api/html-builder/export-pages` → creates `/data/{project}_trip/exported/`
   - **Project Page Export:** Button on project success page → calls `/api/html-builder/{project}/export-static` → creates `/data/{project}/source/dist/upload-to-live/`
   - **FTP Uses:** Only the second one (`upload-to-live/`)
   - **Issue:** Users might click the wrong export button and wonder why FTP fails
4. **Navigation module "Show on All Pages"** - Cannot set navigation module to appear on all pages (inline editor doesn't have the checkbox or it's not working)

### Export Output Structure

```
/data/{project}/source/dist/upload-to-live/
  ├── index.html              # Static HTML files
  ├── anotehr.html
  ├── images/                 # All images localized
  │   ├── imgbb_0.jpg
  │   ├── external_0.jpg
  │   └── origo_logo.png
  ├── css/                    # Copied from source
  │   └── modules-styles.css
  └── js/                     # Copied from source (might not be needed for static)
      └── ...
```

### FTP Upload

**Location:** `app.py:3126` - `@app.post("/api/project/{dev_project}/publish/{env}")`

- Supports both FTP and SFTP
- Uses `.ftpignore` file for exclusion patterns
- Uploads entire `upload-to-live` folder recursively
- Credentials stored in `accid_blotter.json` under `ftp.{env}`

---

## ⚠️ DISCOVERY #16: Edit Token Feature (Broken)

**Location:**
- Frontend: `templates/project_success.html:216-257`
- Backend: `app.py:8157` (current) vs `app.py:2644` (old)

### The Issue

The Edit Token feature has **two conflicting implementations**:

**Old Implementation (app.py:2644):**
- Accepts `passphrase` and `expires_in_days` from request body
- Creates secure hash: `sha256(token + passphrase + project)`
- Stores `token_hash`, `expires`, `created_at` in `accid_blotter.json`
- Supports token expiration validation

**New Implementation (app.py:8157) - CURRENTLY USED:**
- Endpoint signature: `async def generate_edit_token(dev_project: str)` - NO request parameter!
- Ignores all request body data
- Just generates random token: `secrets.token_urlsafe(16)`
- Stores plain `edit_token` in `accid_blotter.json`
- No expiration, no passphrase

### Frontend/Backend Mismatch

**Frontend UI shows:**
- Passphrase input field (minimum 8 characters)
- Expiration dropdown (days)
- Sends both values to backend

**Backend actually does:**
- Generates random token
- Ignores passphrase completely
- Ignores expiration completely
- Returns simple token

### Current State

✅ **What works:**
- Token generation creates a random string
- Token gets saved to `accid_blotter.json`
- Can be used for edit access validation

❌ **What's broken:**
- Passphrase field in UI is non-functional
- Expiration field in UI is non-functional
- No token expiration validation
- Less secure than intended design

### Fix Options

1. **Option A:** Update backend at line 8157 to accept request body and match old implementation
2. **Option B:** Remove passphrase/expiration fields from `project_success.html` UI
3. **Option C:** Remove old endpoint at 2644 and document simplified approach

### Token Usage

Tokens are used by the "Live Site Editing" feature (`app.py:2457`):
- After publishing to production, you can edit live using token
- Endpoint: `POST /api/project/{dev_project}/update-live`
- Validates token from `accid_blotter.json`

---

## Questions to Answer

### 1. Project Creation Flow
- [ ] How does a new HTML project get created?
- [ ] Where does `/accid_html_project_source/source/dist/` get copied?
- [ ] What triggers the `_trip` folder creation?
- [ ] How does blotter vs dropper get initialized?

### 2. Data Sync Pattern
- [ ] When does dropper sync to blotter?
- [ ] What triggers the sync?
- [ ] Is it one-way or two-way?
- [ ] What if they conflict?

### 3. HTML Builder Specifics
- [ ] How does creator.js load page data?
- [ ] Where is the save endpoint?
- [ ] How does export work?
- [ ] How does FTP deploy work?

### 4. Navigation Module Issue
- [ ] Where is navigation-module.js?
- [ ] Does auto-add feature exist?
- [ ] If not, should we add it or document it as missing?

---

## Next Steps

1. Trace project creation in `app.py`
2. Find and document the save/sync endpoints
3. Map the creator.js data flow
4. Identify unnecessary code to strip

---

## Discoveries (fill in as we go)

### Discovery 1: How to Add a New Module (3 Required Steps)
**Found:** 2025-10-21
**Location:** `accid_html_project_source/source/dist/js/module-registry.js:1-188`
**What:** The module system uses a registry pattern

**The 3 Required Steps:**

#### Step 1: Create the Module File
- **Location:** `/accid_html_project_source/source/dist/js/modules/{module-name}-module.js`
- **Required Structure:**
  ```javascript
  const YourModule = {
    type: 'your-module-type',  // Must match registration key

    create: (options = {}) => ({
      id: `your-module-${Date.now()}`,
      type: 'your-module-type',
      // ... your module data fields
      order: options.order || 0,
      disabledFields: []
    }),

    render: (data) => {
      // Return HTML string
      return `<div class="module-your-type">...</div>`;
    }
  };
  ```

#### Step 2: Register in module-registry.js
- **Location:** `module-registry.js:8-18` (in `loadCoreModules()` method)
- **Add line:** `this.register('your-module-type', YourModule);`
- **Alternative:** Use `custom_modules` in dropper.json (lines 105-112) - auto-loads at runtime

#### Step 3: Module File Must Be Loaded
- **Location:** Check where module files are loaded (probably in index.html or a loader script)
- **Question:** How do modules get loaded? Via script tags? Dynamic imports?
- **TODO:** Find this in next scan

**Impact:** This is NOT automated - manual steps required. Need to verify if there are other places trying to do this too.

---

### Discovery 2: TWO Module Registries! (Potential Enemy)
**Found:** 2025-10-21
**Location:** `creator/creator.js:11` and throughout creator.js

**THE CONFUSION:**
There are TWO different "module registries":

1. **`window.moduleRegistry`** - Module Type Definitions
   - Location: `module-registry.js:164` → `window.moduleRegistry = new ModuleRegistry()`
   - Purpose: Stores MODULE DEFINITIONS (the classes/objects that define module types)
   - Contains: `{ 'text': TextModule, 'image': ImageModule, ... }`
   - Used for: Creating new modules, getting render functions

2. **`data.moduleRegistry`** - Module Instance Storage
   - Location: Inside `HTMLModuleBlobber` data (localStorage blob)
   - Purpose: Stores MODULE INSTANCES (actual module data on the page)
   - Contains: `{ 'text-123': { id: 'text-123', type: 'text', content: '...' }, ... }`
   - Used for: Looking up existing modules by ID

**Files that use BOTH:**
- `creator.js` - lines 11, 346, 376, 653, 714, 730, 836, 849, 1108, 1252-1254, 1269, 1375

**Is this an enemy?**
- ❓ UNCLEAR - might be intentional dual-purpose naming
- ⚠️ CONFUSING - same name for two different things
- 🔍 NEEDS REVIEW - could cause bugs if developers mix them up

**Next Question:** Is `data.moduleRegistry` actually needed, or is `data.modules[]` array enough?

---

### Discovery 3: THE PATHS CONVERGE! (They're Both Needed)
**Found:** 2025-10-21
**Location:** `index.html:198-211` - the `window.renderModule()` function

**HERE'S HOW IT WORKS:**

```
window.renderModule(moduleData, moduleRegistry, isEditMode)
                        ↓             ↓
                   [instance]    [definitions]
```

**The Render Function (index.html:205-210):**
```javascript
const moduleDef = moduleRegistry.get(moduleData.type);
//                     ↑                    ↑
//              window.moduleRegistry   data.moduleRegistry
//              (TYPE DEFINITIONS)      (INSTANCE DATA)
//
return moduleDef.render(moduleData, moduleRegistry, isEditMode);
```

**The Flow:**
1. `moduleData` = A module instance (e.g., `{ id: 'text-123', type: 'text', content: '...' }`)
2. `moduleRegistry.get(moduleData.type)` = Get the TEXT MODULE DEFINITION
3. `moduleDef.render()` = Call the render function with the instance data

**CONFUSING PART - Line 202-210:**
```javascript
// If called with old 2-param style: renderModule(moduleData, isEditMode)
if (typeof moduleRegistry === 'boolean') {
    isEditMode = moduleRegistry;
    moduleRegistry = window.moduleRegistry;  // Use TYPE registry
}

const moduleDef = moduleRegistry.get(moduleData.type);
return moduleDef.render(moduleData, moduleRegistry, isEditMode);
```

**Wait... Line 210 passes `moduleRegistry` to render!**
This is where it gets mixed up - the render function gets passed EITHER:
- `window.moduleRegistry` (type definitions) - for looking up child modules
- `data.moduleRegistry` (instance storage) - for looking up child instances by ID

**BOTH ARE NEEDED:**
- `window.moduleRegistry` → Look up how to render a type
- `data.moduleRegistry` → Look up child module instances (for rows, sections, etc.)

**The Right Path:** BOTH! They serve different purposes and work together.

---

### Discovery 4: 🚨 CLEANUP OPPORTUNITY - Confusing Naming
**Found:** 2025-10-21
**Status:** ⚠️ DOCUMENT FOR LATER CLEANUP

**The Problem:**
Using the SAME NAME (`moduleRegistry`) for two completely different things is a recipe for bugs!

**Current Mess:**
```javascript
// Sometimes moduleRegistry means TYPE DEFINITIONS
const moduleDef = window.moduleRegistry.get('text');

// Sometimes moduleRegistry means INSTANCE STORAGE
const instance = data.moduleRegistry['text-123'];

// Sometimes it gets passed around and who knows which one it is!
moduleDef.render(moduleData, moduleRegistry, isEditMode);
//                              ↑ WHICH ONE IS THIS???
```

**Suggested Cleanup (DO NOT IMPLEMENT YET):**
```javascript
// Better naming:
window.moduleTypeRegistry = new ModuleRegistry();     // Type definitions
data.moduleInstanceMap = {};                          // Instance lookup

// Or even simpler - just use the array!
data.modules = [];  // Already have this!
// Find instances: data.modules.find(m => m.id === 'text-123')
```

**Why Keep `data.moduleRegistry` for now?**
- Used in lots of places (see Discovery 2)
- O(1) lookup vs O(n) array search
- Might have performance reasons
- DON'T BREAK IT until we understand the full picture

**Future Questions:**
- Is the instance map even needed? Could we just use `data.modules.find()`?
- How many places would we have to change?
- Are there performance concerns with linear search?
- Could we add helper functions like `findModuleById(id)` instead?

**Decision:** Document it, leave it alone for now, maybe clean up later when we're not learning the system. Or add 5 more registries just for fun! 😂

---

### Discovery 5: 🚨 CRITICAL SAVE ISSUE - Reads DOM Instead of Blob!
**Found:** 2025-10-21
**Location:** `creator.js:2050-2115` (saveAll button handler)
**Status:** 🔴 CRITICAL BUG

**The Flow:**
1. User works on page → changes stored in **localStorage blob** (HTMLModuleBlobber)
2. User clicks "Save All" → reads from **DOM** (lines 2052-2070)
3. Calls `readModuleFromDOM()` to extract data (lines 2118-2180)
4. POSTs to `/api/html-builder/save` endpoint

**THE PROBLEM:**
```javascript
// Line 2052: Reads from DOM, NOT from blob!
const modules = [];
const moduleElements = document.querySelectorAll('.module-editable');

moduleElements.forEach((el, index) => {
    const moduleData = readModuleFromDOM(el, moduleType);  // ⚠️ READS DOM
    modules.push(moduleData);
});
```

**Why This is Bad:**
- `readModuleFromDOM()` only handles 5 module types (lines 2120-2180):
  - text
  - button
  - image
  - section
  - navigation
- **Patterns, galleries, heroes, rows, forms** → Return incomplete data or fail!
- **Custom modules (like code-screenshot)** → Will fail completely!

**User's Note:** "pattern and base are handed differently"

**What SHOULD Happen:**
```javascript
// Should read from blob instead:
const data = HTMLModuleBlobber.getData();
const modules = data.modules;  // Already has everything!

// OR use the moduleRegistry:
const modules = Object.values(data.moduleRegistry);
```

**Impact on New Modules:**
- To add a code-screenshot module, we MUST either:
  - A) Add it to `readModuleFromDOM()` switch statement
  - B) Fix save to read from blob instead of DOM

**Recommended Fix:** Option B - read from blob. It's already there and has all the data!

---

### Discovery 6: 🚨 SAVE Goes to Wrong File!
**Found:** 2025-10-21
**Location:** `app.py:7560-7606` (save endpoint)
**Status:** 🔴 CRITICAL - Data mismatch!

**The Problem:**
```python
# Line 7574: Saves to content-data.json
project_path = DATA / f"{dev_project}_trip" / "content-data.json"
project_path.write_text(json.dumps(content_data, indent=2))
```

**But we discovered:**
- `content-data.json` is NOT used by the system!
- The REAL data file is `accid_dropper.json` → `html_builder.pages.{page_id}.modules[]`

**So what's happening:**
1. User edits in HTML Builder
2. Clicks "Save All"
3. Data gets saved to `content-data.json`
4. **But the system loads from `accid_dropper.json`!**
5. On refresh → changes are LOST!

**Wait... then how does it work at all?**

FOUND IT! There are TWO saves:

**Save #1:** `/api/html-builder/save` (content-data.json) - LEGACY/UNUSED
**Save #2:** `/api/html-builder/save-pages` (accid_dropper.json) - ACTUALLY USED

**The REAL Save Flow (page-manager.js:97-125):**
```javascript
async savePagesToDropper() {
    // 1. Get current page's modules from BLOB
    const builderData = HTMLModuleBlobber.getData();  // ✅ READS FROM BLOB!
    this.pages[this.currentPageId].modules = builderData.modules || [];

    // 2. Send to server
    const response = await fetch('/api/html-builder/save-pages', {
        method: 'POST',
        body: JSON.stringify({
            pages: this.pages,
            current_page: this.currentPageId
        })
    });
}
```

**So the ACTUAL save flow is:**
1. localStorage blob → `HTMLModuleBlobber.getData()`
2. Extract `data.modules` array
3. POST to `/api/html-builder/save-pages`
4. Server saves to `accid_dropper.json` → `html_builder.pages.{page_id}.modules[]`
5. Also syncs to `accid_blotter.json` (master file)

**KEY INSIGHT:** The pageManager DOES read from blob! The broken part is just the legacy content-data.json save.

---

### Discovery 7: DELETE and MODIFY Flows
**Found:** 2025-10-21
**Locations:**
- DELETE: `creator.js:1370-1388`
- MODIFY: `creator.js:1390-1503` (text example)

**DELETE Flow:**
```javascript
function deleteModuleDirectly(moduleId) {
    if (!confirm('Delete this module?')) return;

    const data = HTMLModuleBlobber.getData();
    data.modules = data.modules.filter(m => m.id !== moduleId);  // Remove from array
    delete data.moduleRegistry[moduleId];                         // Remove from registry

    localStorage.setItem('htmlBuilderData', JSON.stringify(data)); // Save to blob

    renderModulesForEditing(data);  // Re-render UI
}
```

**MODIFY/UPDATE Flow:**
```javascript
function makeTextEditableInline(moduleEl, module) {
    // 1. Show inline edit form
    // 2. On save:
    module.content = document.getElementById('inline-text-content').value;
    module.layoutClass = document.getElementById('field-layoutClass').value;
    module.showOnAllPages = document.getElementById('field-showOnAllPages').checked;

    // 3. Update in blob
    HTMLModuleBlobber.updateModule(module.id, module);  // ✅ Updates blob!

    // 4. Re-render
    renderModulesForEditing(builderData);
}
```

**Both flows:**
1. ✅ Read from blob (`HTMLModuleBlobber.getData()`)
2. ✅ Modify the data
3. ✅ Save back to blob (localStorage)
4. ✅ Re-render UI
5. ✅ Changes persist until "Save All" button syncs to server

**For code-screenshot module:**
- DELETE: Works automatically (just needs module ID)
- MODIFY: Need to create inline editor (or use generic field editor)

---

### Discovery 8: When Data Writes to Dropper & Blotter
**Found:** 2025-10-21
**Location:** `app.py:7609-7685`

**WHEN:** Only when user clicks "Save All" button!

**The Write Flow (app.py save-pages endpoint):**
```python
# 1. Receive pages data from client
pages = request.json().get('pages', {})

# 2. Write to DROPPER (deployed site)
dropper_path = DATA / f"{dev_project}_trip" / "accid_dropper.json"
dropper_data['html_builder']['pages'] = pages
dropper_path.write_text(json.dumps(dropper_data, indent=2))

# 3. Sync to BLOTTER (master config)
blotter_path = DATA / f"{dev_project}" / "accid_blotter.json"
blotter_data['html_builder']['pages'] = pages
blotter_path.write_text(json.dumps(blotter_data, indent=2))
```

**Timeline:**
1. User edits → localStorage blob updated
2. User keeps editing → blob keeps updating (no server calls)
3. User clicks "Save All" →
   - Reads from blob
   - POSTs to server
   - Server writes to BOTH dropper AND blotter
4. Page refresh → Loads from dropper

**Files Updated:**
- `/data/{project}_trip/accid_dropper.json` (deployed site config)
- `/data/{project}/accid_blotter.json` (master project config)

**Both get updated at the same time!**

---

### Discovery 9: EXPORT and Deployment
**Found:** 2025-10-21
**Locations:**
- Export endpoint: `app.py:7688-7732`
- Export UI: `admin-panels/export-dialog.html`
- FTP processor: `admin-panels/export-processor.js`

**EXPORT Flow:**
1. User clicks export button
2. POSTs to `/api/html-builder/export-pages`
3. Server generates static HTML for each page
4. Saves to `/data/{project}_trip/exported/` folder
5. Each page becomes a standalone .html file

**FTP/Deployment:**
- Handled by export-processor.js admin panel
- Uses FTP credentials from project config
- Uploads exported HTML files to remote server
- (Details in export-processor.js - not critical for module creation)

---

## COMPLETE WORKFLOW SUMMARY

### The Full Lifecycle:

**1. LOAD (Page Refresh)**
- Server: dropper.json → HTML Builder pages data
- Client: HTMLModuleBlobber.blob() → localStorage
- Render: Read from blob → Display modules

**2. EDIT (User Actions)**
- Add: Create module → Save to blob → Re-render
- Modify: Edit inline → Update blob → Re-render
- Delete: Remove from blob → Re-render
- Move: Drag/drop → Update order in blob → Re-render

**3. SAVE (Save All Button)**
- Read from blob (HTMLModuleBlobber.getData())
- POST to /api/html-builder/save-pages
- Server writes to dropper.json AND blotter.json
- Both files updated simultaneously

**4. EXPORT (Optional)**
- Generate static HTML files
- Save to exported/ folder
- Optional FTP upload to live server

### For Adding Code-Screenshot Module:

**What we need:**
1. ✅ Create module definition (type, create(), render())
2. ✅ Register in module-registry.js
3. ✅ Add inline editor for modify (optional - can use generic editor)
4. ✅ Module data structure (JSON with hotspots)

**What works automatically:**
- ✅ Add to blob
- ✅ Delete from blob
- ✅ Save to dropper/blotter
- ✅ Load on refresh
- ✅ Export to HTML (if render() returns proper HTML)

**We're ready to build it!**

---

### Discovery 10: Edit Token System (Security for Live Sites)
**Found:** 2025-10-21
**Locations:**
- Token generation: `app.py:2644-2694` and `app.py:8074-8095`
- Token validation: `index.html:230-295`
- Admin UI: Template files (project_success*.html)

**How It Works:**

**On Localhost:**
- Just add `?edit=1` to URL → Edit mode enabled
- No token needed (you're the owner)

**On Live Site:**
1. Generate token via admin panel:
   - POST to `/api/project/{project}/generate-edit-token`
   - Provide passphrase + expiration days
   - Gets back a random token (base64 encoded)
2. Token stored in `accid_blotter.json` → `edit_token`
3. To edit live site: `https://yoursite.com/?edit={token}`
4. System validates token via `/api/project/{project}/check-edit-access?edit_token={token}`
5. If valid → Edit mode enabled
6. If invalid/expired → View mode only

**Security Flow (index.html:246-289):**
```javascript
const editToken = urlParams.get('edit');

if (isLocalhost && editToken) {
    // Localhost owner - enable editing
    isEditMode = true;
} else if (!isLocalhost && editToken) {
    // Live site - validate token with server
    fetch(`/api/project/${projectName}/check-edit-access?edit_token=${editToken}`)
        .then(res => res.json())
        .then(data => {
            if (data.has_access) {
                // Valid token - enable editing
                enableEditMode();
            } else {
                // Invalid token - read-only
                viewModeOnly();
            }
        });
}
```

**Token Properties:**
- Random 32-byte base64 string
- Stored in blotter (master config)
- Can have expiration date
- Protected by passphrase during generation

**For Code-Screenshot Module:**
- No special handling needed
- Works automatically if token is valid
- Module will be editable same as other modules

---

### Discovery 11: upload-to-live Folder (Export Staging Area)
**Found:** 2025-10-21
**Location:** `app.py:7826-7855` and `app.py:3155-3157`

**Purpose:**
Staging folder for static HTML export before FTP upload

**The Export Flow:**
1. User clicks "Export" in HTML Builder
2. System generates static HTML files from builder pages
3. Copies all assets (CSS, JS, images)
4. Places everything in `/data/{project}_trip/upload-to-live/`
5. Ready for FTP upload to live server

**File Structure:**
```
/data/{project}_trip/
  ├── accid_dropper.json        # Builder data
  ├── index.html                 # Builder interface
  ├── creator/                   # Edit mode UI
  └── upload-to-live/            # ← EXPORT TARGET
      ├── index.html             # Static export
      ├── page2.html             # Static export
      ├── css/                   # Copied assets
      ├── js/                    # Copied assets
      └── images/                # Copied images
```

**Export Process (app.py:7848-7855):**
```python
# 1. Clear old exports
export_dir = source_dist / "upload-to-live"
if export_dir.exists():
    shutil.rmtree(export_dir)
export_dir.mkdir(exist_ok=True)

# 2. Generate static HTML for each page
# 3. Copy all assets
# 4. Ready for FTP
```

**FTP Upload (app.py:3155-3157):**
```python
# When deploying, upload from this folder
upload_path = project_path / "upload-to-live"
if not upload_path.exists():
    return error("upload-to-live folder not found")
# ... FTP upload logic
```

**For Code-Screenshot Module:**
- Export automatically includes module HTML
- Images/assets in module need to be in static paths
- Image map coordinates work in static export

---

### Discovery 12: Form Module Structure
**Found:** 2025-10-21
**Location:** `js/modules/form-module.js`

**Form Module Pattern:**
```javascript
window.FormModule = {
  type: 'form',
  name: 'Form',
  icon: '📝',

  create: (options = {}) => ({
    id: `form-${Date.now()}-${random}`,
    type: 'form',
    action: '',  // User sets form endpoint URL
    method: 'POST',
    fields: [    // Array of field definitions
      { type: 'text', name: 'name', label: 'Name', required: true },
      { type: 'email', name: 'email', label: 'Email', required: true },
      { type: 'textarea', name: 'message', label: 'Message', required: true }
    ],
    submitText: 'Send Message',
    successMessage: 'Thank you!',
    layoutClass: '',
    order: 0
  }),

  render: (data, moduleRegistry, isEditMode) => {
    // Generates HTML form with all fields
    // Disables submission in edit mode
    // Shows warning if no action URL set
  }
}
```

**Key Features:**
- **Dynamic Fields:** Array of field objects (text, email, textarea, etc.)
- **Edit Mode Protection:** Form disabled in edit mode (prevents accidental submission)
- **Validation:** Required fields marked with `*`
- **Warning System:** Shows alert if no action URL configured
- **Inline Styling:** All styles included (no external CSS needed)

**Field Types Supported:**
- `text` - Single line input
- `email` - Email validation
- `textarea` - Multi-line text
- (Can extend with: `number`, `tel`, `url`, `checkbox`, `radio`, `select`)

**For Code-Screenshot Module:**
We can follow this same pattern!

---

### Discovery 13: Admin Module System
**Found:** 2025-10-21
**Locations:**
- Registry adapter: `module-registry.js:119-160`
- Admin panels: `/admin-panels/*.html`
- Config: `accid_dropper.json` → `admin_modules`

**Admin Modules Available:**
1. **seo-analyzer** - Edit meta tags, social media tags, responsive breakpoints
2. **folder-size** - Track project storage usage
3. **accid-health** - System validation dashboard
4. **accid-health-helper** - Self-service diagnostics
5. **dropbox-connector** - Import from Dropbox
6. **accid-next-steps** - Getting started guide

**How Admin Modules Work:**

**1. Configuration (accid_dropper.json):**
```json
{
  "admin_modules": {
    "seo-analyzer": {
      "enabled": true,
      "version": "1.0.0",
      "name": "SEO Analyzer",
      "description": "Edit page meta tags...",
      "type": "admin-seo-analyzer"
    }
  }
}
```

**2. Auto-Loading (module-registry.js:94-102):**
```javascript
// On page load, registry checks dropper for admin_modules
if (dropper.admin_modules) {
  for (const [moduleId, config] of Object.entries(dropper.admin_modules)) {
    if (config.enabled) {
      await this.loadAdminModule(moduleId, `/admin-panels/${moduleId}.js`, config);
    }
  }
}
```

**3. Adapter Pattern (module-registry.js:126-151):**
```javascript
// Admin modules render as iframes (they're standalone HTML files)
const adminModule = {
  type: `admin-${moduleId}`,

  create: (options) => ({
    id: `admin-${moduleId}-${Date.now()}`,
    type: `admin-${moduleId}`,
    config: config
  }),

  render: (data) => `
    <div class="module-admin">
      <h3>${config.name}</h3>
      <p>${config.description}</p>
      <iframe src="/admin-panels/${moduleId}.html"
              style="width: 100%; min-height: 400px;">
      </iframe>
    </div>
  `
};
```

**4. Admin Panel Structure (example: seo-analyzer.html):**
- Standalone HTML file
- Self-contained JavaScript
- Reads project data from page/API
- Makes updates via fetch() calls
- Cleanup on destroy (removes event listeners)

**Key Differences from Regular Modules:**
- **Rendered as iframe** (not direct HTML)
- **Standalone files** (complete HTML documents)
- **Auto-loaded** from dropper config
- **No inline editing** (they have their own UI)
- **Config-driven** (enabled/disabled per project)

**For Code-Screenshot Module:**
- We're building a REGULAR module (not admin)
- No iframe needed
- Direct HTML rendering
- Inline editing support

---

### Discovery 14: "Show on All Pages" Feature
**Found:** 2025-10-21
**Locations:**
- Page rendering: `page-renderer.js:44-53`
- Page switching: `page-manager.js:271-297`
- Inline editors: `creator.js:1445-1450, 1563-1568, 1766-1771`

**How It Works:**

**1. Module Property:**
Every module can have a `showOnAllPages` boolean property:
```javascript
{
  id: 'text-123',
  type: 'text',
  content: 'Header text',
  showOnAllPages: true,  // ← This module appears on every page
  order: 0
}
```

**2. Multi-Page Injection (page-manager.js:271-297):**
When switching pages, the system:
```javascript
// 1. Gather ALL modules marked as global from ALL pages
let globalModules = [];
Object.values(this.pages).forEach(page => {
  const pageGlobals = page.modules.filter(m => m.showOnAllPages === true);
  globalModules.push(...pageGlobals);
});

// 2. Combine current page modules + global modules
let allModules = [...page.modules];
globalModules.forEach(gm => {
  if (!allModules.find(m => m.id === gm.id)) {
    allModules.push(gm);  // Add if not already present
  }
});

// 3. Render the combined set
renderModules(allModules);
```

**3. UI Checkbox (inline editors):**
Every module's inline editor includes this checkbox:
```html
<div style="padding: 12px; background: #f0f8ff; border: 1px solid #667eea;">
    <label style="display: flex; align-items: center; cursor: pointer;">
        <input type="checkbox"
               id="field-showOnAllPages"
               ${module.showOnAllPages ? 'checked' : ''}>
        <span>🌐 Show on All Pages</span>
    </label>
    <span style="font-size: 12px; color: #666;">
        This module will appear on all new pages (great for headers/footers)
    </span>
</div>
```

**4. Saving the Property:**
When user saves the inline edit form:
```javascript
module.showOnAllPages = document.getElementById('field-showOnAllPages').checked;
HTMLModuleBlobber.updateModule(module.id, module);
```

**Common Use Cases:**
- **Navigation menus** - Same nav on every page
- **Headers/Footers** - Consistent branding
- **Contact buttons** - Persistent CTA
- **Analytics scripts** - Track all pages

**The Issue from Yesterday:**
- **Problem:** When creating a new module via `create()`, need to include `showOnAllPages: false` in the returned object
- **Solution:** Add this property to ALL new modules:

```javascript
create: (options = {}) => ({
  id: `module-${Date.now()}`,
  type: 'my-module',
  // ... other fields
  showOnAllPages: options.showOnAllPages || false,  // ← REQUIRED!
  order: options.order || 0
})
```

**For Code-Screenshot Module:**
```javascript
create: (options = {}) => ({
  id: `code-screenshot-${Date.now()}`,
  type: 'code-screenshot',
  screenshot: options.screenshot || {},
  hotspots: options.hotspots || [],
  layoutClass: options.layoutClass || '',
  showOnAllPages: options.showOnAllPages || false,  // ← Add this!
  order: options.order || 0,
  disabledFields: []
})
```

**And add the checkbox to the inline editor:**
- Include the "Show on All Pages" checkbox in edit UI
- Save the value when user clicks save
- Module will then appear on all pages when checked

---

## 🔴 DISCOVERY #17: FTP Upload Verification Bug (CRITICAL)

**Found:** 2025-10-21
**Location:** `app.py:3324-3343` (FTP upload section)
**Status:** 🔴 CRITICAL - Files report as uploaded but don't actually update on server

### The Problem

When publishing via FTP, the upload verification shows success for all files, but only `index.html` actually updates on the remote server. Other HTML files show old timestamps despite "verified" uploads.

**Symptoms:**
```
📤 Uploading file: index.html (3725 bytes)
✅ Uploaded: index.html (verified 3725 bytes)
📤 Uploading file: andanother.html (3407 bytes)
✅ Uploaded: andanother.html (verified 3407 bytes)  ← LIES!
📤 Uploading file: third.html (3104 bytes)
✅ Uploaded: third.html (verified 3104 bytes)       ← LIES!
```

**But on FTP server:**
- `index.html` - Today at 3:37 PM ✅ (actually uploaded)
- `andanother.html` - Today at 3:15 PM ❌ (old timestamp from manual upload)
- `third.html` - Today at 3:15 PM ❌ (old timestamp from manual upload)

### Current Code

```python
if item.is_file():
    try:
        print(f"📤 Uploading file: {item.name} ({item.stat().st_size} bytes)")
        with open(item, 'rb') as f:
            ftp.storbinary(f"STOR {item.name}", f)

        # Verify file was uploaded by checking size
        try:
            remote_size = ftp.size(item.name)
            local_size = item.stat().st_size
            if remote_size == local_size:
                print(f"✅ Uploaded: {item.name} (verified {remote_size} bytes)")
                uploaded_files.append(item.name)
            else:
                print(f"⚠️  Size mismatch for {item.name}: local={local_size}, remote={remote_size}")
        except Exception as verify_error:
            print(f"⚠️  Could not verify {item.name}: {verify_error}")
    except Exception as e:
        print(f"⚠️  Failed to upload {item.name}: {str(e)}")
```

### Why `ftp.size()` Returns Correct Value

The `ftp.size()` command returns the size of the file that EXISTS on the server, not necessarily the file we just tried to upload. If:
1. File already exists from previous manual upload
2. `STOR` command fails silently (server rejects overwrite)
3. `ftp.size()` still returns the size of the OLD file
4. Sizes match → verification passes ✅
5. But file wasn't actually overwritten!

### Evidence

- ✅ Manual FTP upload works fine (files update successfully)
- ✅ Export creates all 3 files correctly with proper content
- ❌ Only first file in upload loop actually updates on server
- ❌ Subsequent files fail silently despite verification passing

**Theory:** FTP connection state issue, or server rejecting overwrites after first file, or permission issue that only affects programmatic uploads.

### Next Steps

1. **Test with fresh project** - Create new project with new pages to eliminate state/cache issues
2. **Add timestamp verification** - Check file modification time, not just size:
   ```python
   # After upload, check timestamp changed
   remote_mdtm = ftp.sendcmd(f'MDTM {item.name}')
   # Compare to pre-upload timestamp
   ```
3. **Check FTP response codes** - Log the response from `STOR` command:
   ```python
   response = ftp.storbinary(f"STOR {item.name}", f)
   print(f"FTP Response: {response}")
   ```
4. **Test binary mode** - Verify `STOR` is actually writing (might need `TYPE I` explicitly)
5. **Test connection reuse** - Try reconnecting between each file upload

### Workaround

User can manually upload files via FTP client as a temporary workaround - this works consistently.

---

