# HTML BUILDER - COMPLETE SYSTEM DOCUMENTATION

**Created:** 2025-10-21
**Purpose:** Understand the complete architecture before making changes
**Status:** 🔍 AUDIT & DOCUMENTATION PHASE - NO CODE CHANGES YET

---

## 📋 TABLE OF CONTENTS

1. [System Overview](#system-overview)
2. [The Blobber Pattern](#the-blobber-pattern)
3. [Complete Data Flow](#complete-data-flow)
4. [Module System](#module-system)
5. [Pattern/Template System](#pattern-template-system)
6. [Layout System (Column Classes)](#layout-system)
7. [File Structure](#file-structure)
8. [Known Issues](#known-issues)
9. [Cleanup Checklist](#cleanup-checklist)
10. [Adding New Modules](#adding-new-modules)

---

## 1. SYSTEM OVERVIEW

### What is HTML Builder?

A visual, no-code HTML page builder that allows users to:
- Drag & drop modules (text, images, buttons, etc.)
- Arrange content with column layouts
- Save their work to the server
- Export static HTML files
- Deploy via FTP/SFTP

### Core Architecture Pattern: **BLOBBER**

```
Server JSON → localStorage "Blob" → Work on Blob → Save Blob → Server JSON
```

**Why "Blobber"?**
- **Blob** = Binary Large OBject (data structure in localStorage)
- We "blob" server data to localStorage at startup
- All edits happen on the blob
- On save, blob goes back to server

---

## 2. THE BLOBBER PATTERN

### The Pattern in Detail

```
┌─────────────────────────────────────────────────────────┐
│                   BLOBBER LIFECYCLE                      │
└─────────────────────────────────────────────────────────┘

INIT: Create the Blob
─────────────────────
1. Page loads
2. HTMLModuleBlobber.blob() runs
3. Fetches accid_blotter.json and accid_dropper.json
4. Extracts dropper.html_builder.pages[currentPage].modules
5. Creates blob data structure:
   {
     metadata: { projectName, projectType, lastModified, blobVersion },
     modules: [...],           ← All page modules
     moduleRegistry: {...},    ← Quick lookup by ID
     settings: {...}
   }
6. Stores in localStorage('htmlBuilderData')

WORK: Edit the Blob
───────────────────
- All operations update localStorage directly
- addModule() → adds to blob
- updateModule() → updates blob
- deleteModule() → removes from blob
- insertPattern() → adds to blob
- NO server calls during editing

SAVE: Persist the Blob
──────────────────────
- User clicks "Save All"
- Reads from localStorage blob
- POSTs to /api/html-builder/save (content-data.json)
- POSTs to /api/html-builder/save-pages (dropper & blotter)
- Server updates:
  1. dropper.html_builder.pages
  2. Syncs to blotter.html_builder.pages

RELOAD: Restore the Blob
────────────────────────
- Page refreshes
- Blob process repeats from INIT
- Data comes from dropper (which was saved)
```

### Key Files in Blobber System

| File | Purpose | Location |
|------|---------|----------|
| `html-module-blobber.js` | Creates and manages the blob | `/dist/js/` |
| `accid_blotter.json` | Master project config | `/data/{project}/` |
| `accid_dropper.json` | Local site config (has html_builder section) | `/data/{project}_trip/` |
| `localStorage('htmlBuilderData')` | The active blob | Browser memory |

---

## 3. COMPLETE DATA FLOW

### Step-by-Step Data Journey

```
┌─────────────────────────────────────────────────────────┐
│              COMPLETE DATA FLOW MAP                      │
└─────────────────────────────────────────────────────────┘

1. PROJECT INITIALIZATION
══════════════════════════
   User visits: http://{project}.localhost:9847/
      ↓
   Python server (app.py) routes to /data/{project}_trip/
      ↓
   index.html loads
      ↓
   Scripts load in order:
      ├─ module-registry.js (defines module types)
      ├─ html-module-blobber.js (blobber class)
      ├─ All module files (text-module.js, etc.)
      ├─ page-manager.js (multi-page system)
      ├─ pattern-manager.js (user patterns)
      ├─ pattern-templates.js (built-in patterns)
      └─ creator.js (main builder UI)
      ↓
   HTMLModuleBlobber.blob() runs
      ↓
   Fetches /accid_dropper.json
      ↓
   Extracts: dropper.html_builder.pages['index'].modules
      ↓
   Creates localStorage blob
      ↓
   renderModulesForEditing() displays modules

2. USER ADDS MODULE
═══════════════════
   User drags "Text" from palette
      ↓
   Drop zone fires event
      ↓
   addModuleAtPosition(type, position)
      ├─ Gets blob: HTMLModuleBlobber.getData()
      ├─ Gets module definition: moduleRegistry.get('text')
      ├─ Creates module: TextModule.create()
      ├─ Assigns ID: 'text-{timestamp}-{random}'
      ├─ Sets order: position
      ├─ Adds to blob.modules[]
      ├─ Adds to blob.moduleRegistry[id]
      └─ Saves: localStorage.setItem('htmlBuilderData', blob)
      ↓
   renderModulesForEditing() re-renders
      ↓
   User sees new module

3. USER EDITS MODULE
════════════════════
   User clicks module
      ↓
   makeModuleEditableInline() shows editor
      ↓
   User changes content
      ↓
   Save button clicked
      ↓
   HTMLModuleBlobber.updateModule(id, changes)
      ├─ Gets blob from localStorage
      ├─ Finds module in blob.moduleRegistry[id]
      ├─ Updates module data
      ├─ ALSO updates blob.modules[] array
      └─ Saves back to localStorage
      ↓
   renderModulesForEditing() re-renders
      ↓
   User sees changes

4. USER ADDS PATTERN
════════════════════
   User clicks "Hero Section" pattern
      ↓
   insertPattern('hero', position)
      ├─ Gets pattern from PatternTemplates['hero']
      ├─ Pattern has modules: [row, image, text, button]
      ├─ For each module in pattern:
      │   ├─ Get module definition from registry
      │   ├─ Create module instance with pattern data
      │   ├─ Assign unique ID
      │   ├─ Add to blob.modules[]
      │   └─ Add to blob.moduleRegistry[id]
      ├─ Calls: HTMLModuleBlobber.saveData(blob) ← ⚠️ METHOD MISSING!
      └─ Saves to localStorage (direct write as fallback)
      ↓
   renderModulesForEditing() re-renders
      ↓
   User sees pattern modules

5. USER SAVES WORK
══════════════════
   User clicks "Save All" button
      ↓
   creator.js saveAll handler (line 2050)
      ↓
   ⚠️ CURRENT BEHAVIOR (PROBLEMATIC):
      ├─ Reads modules FROM DOM using querySelectorAll
      ├─ For each module: readModuleFromDOM(el, type)
      ├─ readModuleFromDOM() only knows: text, button, image, section, navigation
      ├─ Pattern modules (row, form, etc.) return incomplete data
      └─ POSTs incomplete data to server

   ✅ CORRECT BEHAVIOR (SHOULD BE):
      ├─ Gets blob: HTMLModuleBlobber.getData()
      ├─ blob.modules already has ALL data
      └─ POST blob.modules to server
      ↓
   POST /api/html-builder/save
      ├─ Server saves to content-data.json
      └─ Returns success
      ↓
   POST /api/html-builder/save-pages
      ├─ Gets current page modules from request
      ├─ Updates dropper.html_builder.pages[pageId].modules
      ├─ Syncs to blotter.html_builder.pages[pageId].modules
      └─ Returns success
      ↓
   Alert: "✅ Saved successfully!"

6. PAGE RELOAD
══════════════
   User refreshes browser
      ↓
   Cycle repeats from step 1
      ↓
   HTMLModuleBlobber.blob() fetches dropper
      ↓
   ⚠️ PROBLEM: If save was incomplete (step 5), data is lost!
```

---

## 4. MODULE SYSTEM

### Module Registry

**File:** `/dist/js/module-registry.js`

Manages all available module types in the system.

```javascript
class ModuleRegistry {
  loadCoreModules() {
    this.register('text', TextModule);
    this.register('image', ImageModule);
    this.register('button', ButtonModule);
    this.register('row', RowModule);
    this.register('section', SectionModule);
    this.register('navigation', NavigationModule);
    this.register('form', FormModule);
  }
}
```

### Core Module Types

| Type | File | Status | Purpose |
|------|------|--------|---------|
| `text` | `text-module.js` | ✅ Active | Rich text content |
| `image` | `image-module.js` | ✅ Active | Images with captions |
| `button` | `button-module.js` | ✅ Active | Call-to-action buttons |
| `navigation` | `navigation-module.js` | ✅ Active | Nav menus |
| `form` | `form-module.js` | ✅ Active | Contact forms |
| `row` | `row-module.js` | ⚠️ REVIEW | Container for columns - may be obsolete |
| `section` | `section-module.js` | ⚠️ REVIEW | Layout container - usage unclear |
| `hero` | `hero-module.js` | ⚠️ FOUND | Hero section - relationship to patterns unclear |
| `gallery` | `gallery-module.js` | ⚠️ FOUND | Photo gallery - needs review |

### Module Structure

Every module MUST have:

```javascript
const TextModule = {
  type: 'text',           // Unique type identifier

  create: (options = {}) => ({
    id: `text-${Date.now()}-${random}`,
    type: 'text',
    // ... module-specific fields
    order: options.order || 0,
    disabledFields: []
  }),

  render: (data, moduleRegistry, isEditMode) => {
    // Returns HTML string
    return `<div class="module-text">...</div>`;
  }
};
```

### Common Module Fields

All modules share these fields:

```javascript
{
  id: string,              // Unique ID: 'type-timestamp-random'
  type: string,            // Module type: 'text', 'image', etc.
  order: number,           // Display order (0-based)
  layoutClass: string,     // Column layout: 'r2c c1', 'r3c c2', etc.
  showOnAllPages: boolean, // Global module flag
  disabledFields: array    // Fields to hide in editor
}
```

---

## 5. PATTERN/TEMPLATE SYSTEM

### What are Patterns?

Patterns are **pre-built combinations of modules** that users can insert quickly.

**Example:** "Hero Section" pattern inserts:
1. Row module (2 columns)
2. Image module (left column)
3. Text module (right column)
4. Button module (right column)

### Pattern Files

| File | Purpose | Status |
|------|---------|--------|
| `pattern-templates.js` | Built-in patterns (hero, banner, etc.) | ✅ Active |
| `pattern-manager.js` | User-created pattern system | ✅ Active |
| `localStorage('userPatterns')` | Saved user patterns | ✅ Active |

### Built-in Patterns

**File:** `/dist/creator/pattern-templates.js`

```javascript
window.PatternTemplates = {
  hero: {
    name: '🦸 Hero Section',
    description: 'Full-width hero with image, headline, and call-to-action',
    modules: [
      { type: 'row', columnCount: 2, gap: '40px', ... },
      { type: 'image', src: '...' },
      { type: 'text', content: '<h1>...</h1>' },
      { type: 'button', text: 'Get Started' }
    ]
  },
  // ... more patterns
}
```

### Current Patterns List

| Pattern | Modules Used | Uses Row? | Status |
|---------|-------------|-----------|--------|
| `hero` | row, image, text, button | ✅ Yes | ⚠️ Needs migration to layoutClass |
| `banner` | row, text, button | ✅ Yes | ⚠️ Needs migration to layoutClass |
| `features` | text, row, text×3 | ✅ Yes | ⚠️ Needs migration to layoutClass |
| `testimonial` | row, image, text | ✅ Yes | ⚠️ Needs migration to layoutClass |
| `cta` | row, text, button | ✅ Yes | ⚠️ Needs migration to layoutClass |
| `twoColumn` | row, text×2 | ✅ Yes | ⚠️ Needs migration to layoutClass |

**⚠️ ALL PATTERNS CURRENTLY USE ROW MODULE** - should migrate to layoutClass system

---

## 6. LAYOUT SYSTEM (COLUMN CLASSES)

### The Modern Layout System

Instead of row containers, each module can specify its own width using `layoutClass`.

### Available Layout Classes

**CSS File:** `/dist/css/modules-styles.css` (lines 310-365)

| Class | Display | Width | Purpose |
|-------|---------|-------|---------|
| _(none)_ | Full width | 100% | Default - spans full page |
| `r2c c1` | 2 columns - left | 50% | Left half of 2-column layout |
| `r2c c2` | 2 columns - right | 50% | Right half of 2-column layout |
| `r3c c1` | 3 columns - left | 33% | First third |
| `r3c c2` | 3 columns - center | 33% | Middle third |
| `r3c c3` | 3 columns - right | 33% | Last third |
| `r4c c1` | 4 columns - 1st | 25% | First quarter |
| `r4c c2` | 4 columns - 2nd | 25% | Second quarter |
| `r4c c3` | 4 columns - 3rd | 25% | Third quarter |
| `r4c c4` | 4 columns - 4th | 25% | Fourth quarter |

### How It Works

```css
/* 2 COLUMNS */
.r2c.c1, .r2c.c2 {
  display: inline-block;
  width: calc(50% - var(--grid-gap) / 2);
  vertical-align: top;
}

.r2c.c1 {
  margin-right: var(--grid-gap);
}

/* Mobile - stacks automatically */
@media (max-width: 768px) {
  .r2c.c1, .r2c.c2 {
    width: 100% !important;
    display: block;
  }
}
```

### Example Usage

```javascript
// Create side-by-side layout without row container:
{
  type: 'text',
  content: '<h1>Welcome</h1>',
  layoutClass: 'r2c c1',  // Left half
  order: 0
}
{
  type: 'image',
  src: 'hero.jpg',
  layoutClass: 'r2c c2',  // Right half
  order: 1
}
```

**Benefits:**
- ✅ No container wrapper needed
- ✅ Modules are independent
- ✅ Easy to reorder
- ✅ Simpler data structure
- ✅ Mobile-responsive automatically

---

## 7. FILE STRUCTURE

### Project Directory Layout

```
/Volumes/SpiffyMagic/ACCID_SINGLE/
├── accid_html_project_source/        # Template source
│   └── source/
│       └── dist/                      # Built files (copy to _trip)
│           ├── index.html             # Main page (view mode)
│           ├── creator.html           # Builder interface
│           ├── js/
│           │   ├── html-module-blobber.js
│           │   ├── module-registry.js
│           │   ├── page-renderer.js
│           │   └── modules/
│           │       ├── text-module.js
│           │       ├── image-module.js
│           │       ├── button-module.js
│           │       ├── row-module.js
│           │       ├── section-module.js
│           │       ├── navigation-module.js
│           │       └── form-module.js
│           ├── css/
│           │   └── modules-styles.css  # Column classes here!
│           └── creator/
│               ├── creator.js          # Main builder UI logic
│               ├── page-manager.js     # Multi-page system
│               ├── pattern-manager.js  # User patterns
│               ├── pattern-templates.js # Built-in patterns
│               ├── blob-actions.js     # Module groups
│               └── action-history.js   # Undo/redo
│
├── data/
│   ├── {project}/
│   │   └── accid_blotter.json         # Master config
│   └── {project}_trip/                # Live dev site
│       ├── accid_dropper.json         # Local config
│       ├── index.html                 # (copied from source)
│       └── ...                        # (full copy of dist/)
│
└── app.py                             # Python server

```

### Key API Endpoints

**Python Server:** `app.py`

| Endpoint | Method | Purpose | Request | Response |
|----------|--------|---------|---------|----------|
| `/api/html-builder/save` | POST | Save modules | `{modules, settings}` | `{success, message}` |
| `/api/html-builder/save-pages` | POST | Save pages | `{pages, current_page}` | `{success}` |
| `/api/html-builder/export-pages` | POST | Generate HTML | `{pages, project_name}` | `{success, files_created, export_path}` |

---

## 8. KNOWN ISSUES

### 🔴 CRITICAL: Save Reads DOM Instead of Blob

**File:** `creator.js` lines 2050-2115

**Problem:**
```javascript
// Current code reads from DOM:
const moduleElements = document.querySelectorAll('.module-editable');
moduleElements.forEach((el) => {
  const moduleData = readModuleFromDOM(el, type);  // ❌ Incomplete!
});
```

**Why it's broken:**
- `readModuleFromDOM()` only knows: text, button, image, section, navigation
- Pattern modules (row, form, gallery, etc.) not in switch statement
- Returns incomplete data: `{ disabledFields: [] }`
- Pattern modules lost on save

**Fix needed:**
```javascript
// Should read from blob instead:
const blobData = HTMLModuleBlobber.getData();
const modules = blobData.modules;  // Already complete!
```

---

### 🔴 CRITICAL: Missing `saveData()` Method

**File:** `html-module-blobber.js`

**Problem:**
- `creator.js` line 853 calls `HTMLModuleBlobber.saveData(builderData)`
- This method DOES NOT EXIST in html-module-blobber.js
- File only has: `blob()`, `getData()`, `updateModule()`, `addModule()`

**Fix needed:**
Add method to html-module-blobber.js:
```javascript
static saveData(data) {
  if (!data) return false;
  data.metadata = data.metadata || {};
  data.metadata.lastModified = new Date().toISOString();
  localStorage.setItem('htmlBuilderData', JSON.stringify(data));
  return true;
}
```

---

### ⚠️ REVIEW: Row Module vs layoutClass

**Issue:**
- Row module exists and is used by patterns
- But layoutClass system does the same thing better
- Not clear which system to use

**Questions:**
- Can we deprecate row module?
- Should patterns use layoutClass instead?
- Is anything depending on row module that we'd break?

**Decision needed before cleanup.**

---

### ⚠️ REVIEW: Incomplete `readModuleFromDOM()`

**File:** `creator.js` lines 2119-2182

**Issue:**
Hard-coded switch statement with only 5 module types.

**Missing types:**
- `row`
- `form` (partially implemented at line 1867)
- `hero`
- `gallery`
- Any user-created custom modules

**Fix needed:**
Make it blob-first (no hard-coding):
```javascript
function readModuleFromDOM(moduleEl, moduleType) {
  const blobData = HTMLModuleBlobber.getData();
  const moduleId = moduleEl.dataset.moduleId;

  // Trust the blob!
  if (blobData?.moduleRegistry[moduleId]) {
    return blobData.moduleRegistry[moduleId];
  }

  // Fallback if blob missing
  return genericFallback(moduleEl, moduleType);
}
```

---

## 9. CLEANUP CHECKLIST

**⚠️ DO NOT IMPLEMENT YET - DOCUMENTATION ONLY**

### Phase 1: Critical Fixes
- [ ] Add `saveData()` method to html-module-blobber.js
- [ ] Fix save button to read from blob instead of DOM
- [ ] Make `readModuleFromDOM()` blob-first

### Phase 2: Pattern Migration
- [ ] Decide: Keep row module or deprecate?
- [ ] If deprecating row:
  - [ ] Update all patterns to use layoutClass
  - [ ] Test each pattern
  - [ ] Mark row module as deprecated
  - [ ] Add migration guide

### Phase 3: Code Cleanup
- [ ] Remove or document unused module types
- [ ] Consolidate duplicate pattern files (found multiple)
- [ ] Clean up commented code
- [ ] Add JSDoc comments to all functions

### Phase 4: Testing
- [ ] Test all 6 built-in patterns
- [ ] Test user pattern creation
- [ ] Test save/load cycle
- [ ] Test with all module types
- [ ] Test export to HTML
- [ ] Test multi-page system

---

## 10. ADDING NEW MODULES

### Step-by-Step Guide (Future Reference)

**When adding a new module type** (like "HTML Code Snippet"):

#### Step 1: Create Module Definition

Create file: `/dist/js/modules/html-module.js`

```javascript
const HtmlModule = {
  type: 'html',

  create: (options = {}) => ({
    id: `html-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'html',
    htmlContent: options.htmlContent || '<div>Custom HTML</div>',
    escapedMode: options.escapedMode || false,
    order: options.order || 0,
    layoutClass: options.layoutClass || '',
    disabledFields: []
  }),

  render: (data, moduleRegistry, isEditMode = false) => {
    const content = data.escapedMode
      ? escapeHtml(data.htmlContent)
      : data.htmlContent;

    return `
      <div class="module-html ${data.layoutClass || ''}"
           data-module-id="${data.id}"
           data-module-type="html">
        ${content}
      </div>
    `;
  }
};
```

#### Step 2: Register Module

Add to `/dist/js/module-registry.js`:

```javascript
loadCoreModules() {
  // ... existing modules
  this.register('html', HtmlModule);  // Add this line
}
```

#### Step 3: Add to Palette (Optional)

In `creator.js` `renderModulePalette()` function, icon is auto-assigned, or customize:

```javascript
// Icons are auto-assigned, but you can customize:
if (type === 'html') icon = '💻';
```

#### Step 4: Add Inline Editor (If Needed)

In `creator.js`, add edit handler:

```javascript
case 'html':
  makeHtmlEditableInline(moduleEl, module, e);
  break;
```

Create editor function:

```javascript
function makeHtmlEditableInline(moduleEl, module, event) {
  // Show code editor
  // Save changes to blob
  // Re-render
}
```

#### Step 5: Test Checklist

- [ ] Module appears in palette
- [ ] Can drag and drop
- [ ] Can edit inline
- [ ] Can delete
- [ ] Can reorder
- [ ] Saves to localStorage (blob)
- [ ] Saves to server
- [ ] Loads after page refresh
- [ ] Exports to static HTML
- [ ] Works with layoutClass
- [ ] Mobile responsive

#### Step 6: Document

Add to this documentation:
- Module type name
- Purpose
- Special fields
- Known limitations

---

## APPENDIX: Quick Reference

### Common Commands

```bash
# Start server
cd /Volumes/SpiffyMagic/ACCID_SINGLE
python app.py

# Access builder
http://{project}.localhost:9847/

# View mode
http://{project}.localhost:9847/index.html

# Edit mode
http://{project}.localhost:9847/  (auto-routes to builder if ACCID_EDIT_MODE)
```

### localStorage Keys

```javascript
// The main blob
localStorage.getItem('htmlBuilderData')

// Page structure
localStorage.getItem('htmlBuilderPages')

// User patterns
localStorage.getItem('userPatterns')

// Session blobs (temporary)
localStorage.getItem('sessionBlobs')
```

### Debug Console Commands

```javascript
// Check blob
HTMLModuleBlobber.getData()

// Check modules
window.moduleRegistry.getAll()

// Check current page
window.pageManager?.getCurrentPage()

// Check patterns
window.PatternTemplates
```

---

## VERSION HISTORY

| Date | Version | Changes |
|------|---------|---------|
| 2025-10-21 | 1.0 | Initial documentation - full system audit |

---

**END OF DOCUMENTATION**

**Next Steps:** Review this document, then proceed with adding new module type while documenting the process.
