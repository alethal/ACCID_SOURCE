# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Structure

This repository contains the complete ACCID development and build system:

- **ACCID_SOURCE/**: Primary development directory. All code changes happen here.
- **ACCID/**: Clean build folder synced from ACCID_SOURCE. Used for creating production executables (DMG, EXE, tar.gz).
- **accid_pre_scripts/**: Sync and verification scripts that keep ACCID_SOURCE and ACCID synchronized.
- **library/**: Notes, documentation, and reference materials from project development.
- **learning_center/**: Tutorial content and interactive learning materials.
- **JUNK/**: Historical versions and deprecated code (do not modify).

## Development Workflow

### Working in ACCID_SOURCE

All development work happens in `ACCID_SOURCE/`. This is where you edit Python code, templates, static files, and project sources.

**Key files:**
- `app.py` - Main FastAPI application (~437KB, all routes and logic)
- `validation.py` - System validation and pre-flight checks
- `utilities.py` - Common utility functions
- `backup_export.py` - Project backup and export functionality
- `waypoint_universe.py` - Waypoint system (shared knowledge graph for tutorials/galleries)
- `requirements.txt` - Python dependencies
- `ACCID.spec` - PyInstaller spec file (universal for Mac/Windows/Linux)
- `🍎_MACos_Builder_Default_Browser.command` - Starts the dev cycle on Mac

**Key configuration files:**
- `accid_blotter.json` - Master config with all values for a project (always in `/data/{dev_project}`)
- `accid_dropper.json` - Local config for each site (always in `/data/{dev_project}_trip`). Takes data from `gallery_data.json`, adds to it, and pushes to `accid_blotter.json`

### Project URL Structure

Files in the `/dist` folder from source templates create `/data/{dev_project}_trip`, which gets a URL at `{dev_project}.localhost:9847`. Any content with `_trip` suffix is served as if it were on the root.

### Syncing to Build Folder

When ready to build executables, sync ACCID_SOURCE to ACCID:

```bash
cd ACCID_SOURCE
../accid_pre_scripts/sync_to_clean.sh
```

This uses rsync to copy only changed files, excluding development artifacts (.venv, __pycache__, .git, etc.).

### Building Executables

ACCID uses PyInstaller to create self-contained executables. All platforms use the same onefile approach via `ACCID.spec`.

**Mac (from ACCID/):**
```bash
./build_for_dmg.sh
```
Creates `ACCID.app` (signed & notarized) and `ACCID.dmg`

**Windows (from ACCID/, on Windows machine):**
```bash
build_for_windows.bat
```
Creates `dist\ACCID.exe`

**Linux (from ACCID/, on Linux machine):**
```bash
./build_for_linux.sh
```
Creates `dist/ACCID`

See `BUILD_INSTRUCTIONS.md` and `BUILD_CHECKLIST.md` in ACCID_SOURCE for complete build documentation.

## Architecture Overview

### Application Structure

ACCID is a FastAPI application that runs a local web server (default port 9847) and auto-opens the user's browser. The application is:

- **Backend:** Python 3.12 + FastAPI + Uvicorn
- **Frontend:** Vanilla JavaScript + Tailwind CSS (no build step required)
- **Storage:** Local filesystem (JSON files, no database/SQLite)
- **Deployment:** Git-based workflows with optional Dropbox integration

### Path Configuration

The application uses two path roots:

1. **CODE_ROOT** (`get_code_root()`) - Where templates, static files, and executables live
   - PyInstaller mode: `sys._MEIPASS` (temporary extraction directory)
   - Development mode: script directory

2. **DATA_ROOT** (`get_data_root()`) - Where user data (projects, config) is stored
   - Self-contained mode: Same as CODE_ROOT
   - System install mode: Platform-specific app data directories

### Project Types

ACCID supports four project templates, each in its own source directory:

1. **accid_html_project_source/** - HTML Site Builder
   - Clean semantic HTML5 with modern CSS
   - Module-based component system (modules/*)
   - Pattern templates for rapid page building
   - Spatial mode for geographic content
   - Uses `source/dist/` for production files
   - Local source acts as temp directory and emergency backup

2. **accid_react_project_source/** - React Applications
   - Pre-configured React with routing
   - No webpack configuration needed
   - Hot reload during development
   - `source/dist/` contains the React distribution files

3. **accid_gallery_multi_project_source/** - Photo Galleries
   - EXIF data extraction from photos
   - Geographic mapping with country paths
   - Multiple layout templates (timeline, mystery-dots, grid)
   - Dropbox and imgBB integration for image hosting (images not hosted locally)
   - During FTP to live, all images are brought into the user's site
   - Client-side export system (gallery-export.js)
   - Uses `source/dist/` for gallery templates

4. **accid_tutorial_project_source/** - Interactive Tutorials (Waypoint Projects)
   - Waypoint-based navigation system
   - Step-by-step educational content
   - Connects to Waypoint Universe (shared knowledge graph)
   - Uses `source/dist/` for tutorial templates

Each project source contains:
- `project.json` - Project metadata and configuration
- `source/` - Template files copied when creating new projects
- `backup/` - Initial backup snapshots

### Static HTML Export Strategy

All projects attempt to export as static HTML while remaining editable. This is achieved by switching all functionality to JavaScript, making the exported sites fully client-side.

### Frontend Architecture

**Static Files Structure:**
- `static/js/` - Core JavaScript modules
- `static/css/` - Global styles (Tailwind-based)
- `static/components/` - Reusable UI components
- `static/admin-panels/` - Admin interface modules
- `static/fonts/` - Typography assets
- `static/img/` - Image assets
- `static/learning_center/` - Tutorial content

**Key Frontend Modules:**
- `modules/spatial-mode.js` - Geographic content editor
- `modules/*-module.js` - Component modules (form, gallery, hero, navigation, etc.)
- `waypoint-editor.js` - Interactive tutorial editor
- `page-renderer.js` - Dynamic page rendering
- `accid-image-picker.js` - Image selection interface

### Data Storage

Projects are stored in `DATA_ROOT/data/{project_name}/`:
- `project.json` - Project configuration
- `accid_blotter.json` - Project state and change tracking (master config)
- `source/` - Project source files
- `security/` - SSH keys and credentials
- `environment/` - Environment-specific settings
- `keys/` - API keys (Dropbox, etc.)
- `backup_history.json` - Backup metadata

Trip folders (`{project_name}_trip/`) contain:
- `accid_dropper.json` - Local config for the site
- Served content at `{project_name}.localhost:9847`

### Image Hosting Strategy

ACCID does not host images locally but uses:
- **imgBB** - Image hosting service
- **Dropbox** - Cloud storage integration

During FTP deployment to live servers, all images are brought into the user's site for self-contained hosting.

### Waypoint System

The Waypoint Universe (`waypoint_universe.py`) creates a shared knowledge graph across all tutorial and gallery projects:

- Waypoints are semantic markers with terms and connections
- Universe stored as JSON in DATA_ROOT
- String similarity matching finds related waypoints
- Frequency tracking shows popular concepts
- No database required - pure file-based

### Validation System

`validation.py` provides comprehensive pre-flight checks:
- System requirements (Python version, platform, commands)
- System performance metrics
- Architecture validation
- Template integrity
- Project structure validation
- SSH setup verification
- Node environment checks

### Backup & Export

`backup_export.py` manages time-machine style backups:
- Automatic backups on project changes
- Configurable retention policies
- Export to tar.gz or zip formats
- Backup history tracking in `backup_history.json`

## Common Development Tasks

### Running ACCID Locally (Development Mode)

```bash
cd ACCID_SOURCE
python3 app.py
```

Or use the Mac launcher:
```bash
cd ACCID_SOURCE
./🍎_MACos_Builder_Default_Browser.command
```

This runs in development mode with DEV_MODE environment variable support. The server starts on port 9847 and opens the browser automatically.

### Testing Without Building

During development, test changes without building by running `app.py` directly. PyInstaller builds are only needed for distribution.

### Adding New Routes

Routes are defined in `app.py` using FastAPI decorators. The main application sections:
- Project creation and management
- Git/GitLab integration
- Dropbox OAuth flow
- Gallery operations (imgBB, Dropbox image management)
- Waypoint/tutorial operations
- Backup/export operations
- FTP deployment operations

### Modifying Project Templates

Project templates are in `accid_*_project_source/source/`. Changes here affect new projects created after modification.

**Important:** Each template's `/dist` folder contains the actual served files:
- `accid_html_project_source/source/dist/` - HTML builder files
- `accid_react_project_source/source/dist/` - React app files
- `accid_gallery_multi_project_source/source/dist/` - Gallery templates
- `accid_tutorial_project_source/source/dist/` - Tutorial/waypoint files

### Frontend Changes

Edit files in `static/` and `templates/`. No build step required - changes are live on page refresh.

### Working with Image Hosting

When working on gallery features:
- Images are hosted on imgBB or Dropbox (not locally)
- During development, use the Dropbox OAuth flow or imgBB API
- FTP deployment brings images into the user's site
- Gallery data stored in `gallery-data.json` within project source

### Database-Free Design

ACCID uses JSON files for all persistence. No database setup or migrations needed. All project data is in readable JSON format.

**Key JSON files:**
- `accid_blotter.json` - Project master config
- `accid_dropper.json` - Trip-specific config
- `gallery-data.json` - Gallery metadata and image references
- `project.json` - Project configuration
- `waypoint-universe.json` - Shared knowledge graph

## Important Notes

### Build System

- The build process uses a clean ACCID folder (not ACCID_SOURCE directly)
- Always sync before building: `accid_pre_scripts/sync_to_clean.sh`
- Build artifacts stay in ACCID folder (not synced back to ACCID_SOURCE)
- Each platform creates a single self-contained executable

### PyInstaller Integration

The application detects PyInstaller mode via `sys.frozen`:
- Frozen mode: Uses `sys._MEIPASS` for code root
- Dev mode: Uses script directory

Critical for bundled static files and templates to work correctly.

### Cross-Platform Compatibility

- Path handling uses pathlib.Path for cross-platform compatibility
- Windows gets special UTF-8 encoding fixes for stdout/stderr
- Unix-only modules (like `resource`) are conditionally imported

### Security Considerations

- SSH keys stored in `{project}/security/`
- API keys in `{project}/keys/`
- `.env` files excluded from sync and builds
- Dropbox uses OAuth2 with PKCE flow

### Dropbox Integration

- Shared app key available for quick start (limited to 12 images)
- Users can provide their own app key (unlimited)
- Tokens stored per-project in `keys/tokens/dropbox_tokens.json`
- OAuth callback handled by FastAPI routes

### Image Hosting Workflow

1. User uploads images via imgBB or Dropbox
2. Image URLs stored in `gallery-data.json`
3. Gallery templates reference external image URLs
4. On FTP deployment, images are downloaded and included in site
5. Exported static sites are fully self-contained

## Testing & Validation

Before building for distribution:
1. Run validation: Application shows validation results on startup
2. Test project creation for each template type (HTML, React, Gallery, Tutorial)
3. Verify Git/SSH operations work
4. Test backup/export functionality
5. Test image hosting (imgBB and Dropbox)
6. Test FTP deployment with image download
7. Verify static export creates editable, client-side sites
8. Check build process completes without errors

Refer to `BUILD_CHECKLIST.md` for complete pre-distribution testing.
