# ACCID Shared Components Pattern

## THE GOLDEN RULE
**NEVER add files directly to project folders!**
**ALWAYS add to the MASTER source template first!**

---

## The Problem
Projects run as `{dev_project}.localhost:{accid_port}` and CANNOT access `/static/components/`
After FTP deployment, projects are standalone - no ACCID server!

## The Solution: `shared/` Folders

### Project Structure
```
accid_gallery_multi_project_source/
├── source/
│   ├── src/              ← MASTER LOCATION (edit here!)
│   │   ├── shared/       ← Reusable components
│   │   │   ├── imgbb-uploader.js
│   │   │   └── imgbb-uploader.css
│   │   └── creator/
│   │       └── index.html  ← Loads from ../shared/
│   └── dist/             ← COPY of src (what new projects get)
│       ├── shared/       ← Auto-copied during build
│       └── creator/
```

---

## Workflow for Adding New Shared Components

### ✅ CORRECT Way:
1. **Add to source template:**
   ```bash
   # Add to MASTER location
   cp new-component.js accid_gallery_multi_project_source/source/src/shared/

   # Copy to dist (what new projects will get)
   cp new-component.js accid_gallery_multi_project_source/source/dist/shared/
   ```

2. **Update template HTML to load from ../shared/:**
   ```html
   <!-- In accid_gallery_multi_project_source/source/src/creator/index.html -->
   <script src="../shared/new-component.js"></script>
   ```

3. **Copy src → dist:**
   ```bash
   cp source/src/creator/index.html source/dist/creator/index.html
   ```

4. **Create new project** - it automatically gets everything!

### ❌ WRONG Way:
```bash
# DON'T DO THIS!
cp new-component.js data/my_project_trip/shared/  # ❌ Will be lost on rebuild!
```

---

## Why This Works

### During Development (localhost):
- Project: `http://gallery12.localhost:9847/creator`
- Loads: `../shared/imgbb-uploader.js`
- Resolves to: `gallery12_trip/shared/imgbb-uploader.js` ✅

### After FTP Deployment (live site):
- Project: `https://mysite.com/creator`
- Loads: `../shared/imgbb-uploader.js`
- Resolves to: `mysite.com/shared/imgbb-uploader.js` ✅

**Works in both environments!**

---

## Current Shared Components

### Gallery Projects
- `imgbb-uploader.js` - Universal image upload (ImgBB, Direct URL)
- `imgbb-uploader.css` - Modal styles

### Tutorial Projects
- *(Coming soon - will use same pattern)*

### HTML Projects
- *(Coming soon - will use same pattern)*

---

## Configuration Files

Some components need config in `accid_blotter.json`:

```json
{
  "dev_project": "gallery12",
  "project_type": "gallery",

  // ImgBB configuration (optional - uses global key if not set)
  "imgbb_config": {
    "enabled": true,
    "use_global_key": true
  },

  // Dropbox configuration
  "dropbox_access_token": "...",
  "dropbox_refresh_token": "..."
}
```

Global ImgBB key stored in: `/security/imgbb_api_key.txt`

---

## Admin Panels Pattern (Same Concept!)

Admin panels should also be in project templates, not `/static/admin-panels/`:

```
accid_gallery_multi_project_source/source/src/
└── admin-panels/
    ├── dropbox-connector.html
    ├── seo-analyzer.html
    └── drunk-compass.js
```

---

## Quick Reference

| DO THIS | NOT THIS |
|---------|----------|
| Edit `source/src/shared/` | Edit `data/project_trip/shared/` |
| Copy `src → dist` | Manually edit dist |
| Load from `../shared/` | Load from `/static/components/` |
| Add config to source template | Add config to individual projects |

---

**Remember:** The source template is the MASTER. New projects are COPIES.
**If you edit a copy, changes are lost when you rebuild!**
