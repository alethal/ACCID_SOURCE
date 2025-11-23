# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Python FastAPI Server
- **Start server**: `python app.py` or `uvicorn app:app --host 0.0.0.0 --port 9847`
- **Install dependencies**: `pip install -r requirements.txt`
- **Port**: 9847 (hardcoded in app.py)

### React Projects
- **Development**: `npm run dev` (Vite dev server)
- **Build**: `npm run build` (creates dist/ folder)
- **Test**: `npm run test` (Vitest)
- **Lint**: `npm run lint` (ESLint)
- **Lint fix**: `npm run lint:fix`
- **Preview**: `npm run preview --port 4173`
- **ACCID build**: `npm run accid` (calls build-and-deploy.js)

### Build and Deploy
- **Universal build script**: `node build-and-deploy.js <project-path>`
- **Creates**: `{project}_trip` folders in `data/` directory
- **Supports**: React (Vite), HTML, and Gallery projects

## Architecture Overview

### Core System
- **FastAPI Server** (`app.py`) - Central orchestration hub at localhost:9847
- **Blotter System** - `{project}_blotter.json` files as single source of truth
- **Trip System** - `{project}_trip/` folders for production builds
- **Subdomain Routing** - `{project}.localhost:9847` serves trip folders
- **BlotterRegistryManager** - Centralized state management

### Project Structure
```
/
├── app.py                    # Main FastAPI server
├── validation.py             # System validation utilities  
├── utilities.py              # ACCID utilities
├── build-and-deploy.js       # Universal build script
├── data/                     # Project data directory
│   ├── {project}/           # Individual project folders
│   │   ├── {project}_blotter.json
│   │   ├── keys/            # SSH keys
│   │   ├── source/          # Project source code
│   │   └── status/          # Deployment status
│   └── {project}_trip/      # Production builds
├── templates/               # Jinja2 templates
├── static/                  # Static assets
├── accid_*_project_source/  # Template projects
└── accid_gallery_project/   # Gallery templates
```

### Project Types
1. **React Projects**: Full-stack with Vite, testing, CI/CD
2. **HTML Projects**: Static sites with instant deployment  
3. **Gallery Projects**: Photo galleries with Dropbox integration and Git backup

### Blotter System
- **Naming Convention**: `{project_name}_blotter.json`
- **Role-based naming**:
  - Form inputs: camelCase (projectName, gitlabHost)
  - Internal variables: snake_case (project_name, source_dir)
  - Blotter keys: kebab-case ("project-name", "gitlab-host")
- **Contains**: All project configuration, SSH keys, deployment status
- **Registry**: `project_registry.json` tracks all projects

### Security Architecture
- **SSH Key Management**: Automated 4096-bit RSA key generation
- **Passphrase Protection**: AES-256-GCM encrypted storage
- **GitLab Integration**: Automated user/repository creation
- **Host Restrictions**: Keys limited to specific GitLab hosts
- **Gallery Users**: Enterprise-grade security with zero complexity

### Gallery System
- **Dropbox OAuth**: Users connect their own Dropbox for photo storage
- **Template System**: Timeline, Mystery Dots, Grid layouts
- **Cloud URLs**: Photos served from user's Dropbox
- **Git Backup**: Automatic repository creation with "Back It Up" messaging
- **Export**: Static HTML galleries that work offline

## Key Files and Functions

### app.py
- `get_blotter_registry()`: Loads all project data from blotter files
- `preview_root_for(pid)`: Returns path to {pid}_trip folder
- Subdomain routing: Automatically serves {project}.localhost:9847

### validation.py
- `ACCIDValidator`: System health checks and requirements validation
- Validates Python version, dependencies, SSH tools

### utilities.py  
- `ACCIDUtilities`: Common utilities for project management
- SSH key handling, file operations, project cleanup

### build-and-deploy.js
- Universal build script for all project types
- Detects React (package.json) vs HTML projects
- Creates {project}_trip folders in data/ directory
- Handles Vite builds, static file copying

## Development Workflow

1. **Start ACCID**: `python app.py` → Dashboard at localhost:9847
2. **Create Project**: Fill form → Gets {project}_blotter.json + source code
3. **Development**: Work in {project}/source/ directory
4. **Build**: Run `npm run accid` or `node build-and-deploy.js`
5. **Preview**: Visit {project}.localhost:9847 (serves _trip folder)
6. **Deploy**: SSH keys and GitLab integration handle deployment

## Important Notes

- **Port 9847**: Hardcoded throughout system - don't change without updating all references
- **Trip Folders**: Production builds automatically served via subdomain routing
- **No Database**: All state in JSON blotter files - enables portability
- **Template System**: Projects created from accid_*_project_source/ templates
- **Minimal Modifications**: ACCID enhances existing workflows without disruption
- **Security First**: All projects get enterprise-grade SSH security by default

## Gallery-Specific Features

- **OAuth Integration**: Dropbox API for photo storage
- **Template Pipeline**: Git-based template updates
- **Front-end Editing**: Direct gallery editing at {project}.localhost:9847
- **Multi-format Export**: Static HTML, full backups, GitLab archives
- **User Messaging**: "Back It Up" instead of technical Git terminology

## Troubleshooting

- **Port conflicts**: Check if 9847 is in use
- **SSH issues**: Run validation.py to check SSH tools
- **Missing blotter**: Projects need {project}_blotter.json to function
- **Build failures**: Check node_modules and package.json in project source
- **Gallery uploads**: Verify Dropbox OAuth tokens and permissions