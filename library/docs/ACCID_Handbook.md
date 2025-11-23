# ACCID Handbook (v0)

A practical, lightweight guide for building on ACCID without touching internals. Patterns over axes.


## 1) What ACCID is

- Local-first project generator and dashboard
- No database; the blotter (JSON per project) is the source of truth
- Trip folders provide deploy-like snapshots for local subdomain previews
- Progressive security: keyless by default → optional SSH upgrade
- Trash is non-destructive; permanent delete is explicit
- Optional Dropbox for Gallery; optional GitLab backup for all projects


## 2) Core Concepts

- Blotter: data/{pid}/accid_blotter.json
  - A single JSON describing the project and all computed paths
- Source: data/{pid}/source/
  - Put your code here (HTML files, React app, gallery assets)
- Trip: data/{pid}_trip/
  - Snapshot (copy of dist) used for subdomain previews and export
- Preview: http://{pid}.localhost:{PORT}/
  - Subdomain router serves from Trip > dist > source
- Security: data/{pid}/security/
  - ssh_config and .txt copies of keys (permissions enforced)
- Registry: data/project_registry.json (cached); rebuilt from blotters on demand


## 3) v0 Contract (stable surface you can depend on)

Files
- data/{pid}/accid_blotter.json: contains project_type, dev_project, folder_name, source_dir, preview_url, trip_folder
- data/{pid}/source/: your project files
- data/{pid}_trip/: snapshot for preview/export (created when dist exists)
- For Gallery only: data/{pid}/source/gallery-data.json

Endpoints
- POST /create-project → creates project; returns { pid, dev_project, dashboard_url, preview_url }
- GET /project/{pid} → dashboard view (project_success)
- GET /api/projects/current → registry payload used by dashboard
- Trash: GET /api/trash, DELETE /api/project/{pid}/permanent, DELETE /api/trash/empty
- Backup (keyless): POST /api/project/{pid}/backup-via-api
- SSH upgrade: POST /api/project/{pid}/upgrade-to-ssh (on-demand keys)
- Keys encryption (optional): POST /api/project/{pid}/lock-keys, /unlock-keys, GET /keys-status
- Gallery templates: GET /api/gallery/{pid}/template/{template_type}
- Gallery data: GET /api/gallery/{pid}/photos, PUT /api/gallery/{pid}/photos/reorder
- Dropbox (optional): GET /auth/dropbox/start?pid=..., GET /api/project/{pid}/dropbox/status, GET /api/project/{pid}/dropbox/list

Conventions
- Trip suffix: _trip
- Template types (Gallery): timeline, mystery-dots, grid-gallery
- .htaccess: copied from template folders (including dotfiles); no dynamic generator endpoints


## 4) Quickstarts

HTML Project
1. Create via dashboard (type=html)
2. Put index.html and assets in data/{pid}/source/
3. Preview at http://{pid}.localhost:{PORT}/
4. Build step optional; if you produce dist/, ACCID will snapshot to {pid}_trip

React Project
1. Create via dashboard (type=react)
2. Use data/{pid}/source as your project root (your package.json lives here)
3. Build → dist/; ACCID copies dist/ into {pid}_trip for subdomain preview
4. Optional: configure project dev server port and use subdomain proxy (future)

Gallery Project
1. Create via dashboard (type=gallery)
2. data/{pid}/source/gallery-data.json is created with empty photos[]
3. View templates:
   - /api/gallery/{pid}/template/timeline
   - /api/gallery/{pid}/template/mystery-dots
   - /api/gallery/{pid}/template/grid-gallery
4. Optional presets (MVP plan): use query params like `grid-gallery?layout=even&ratio=4:3&gutter=12&cols=5,4,3,2,1`


## 5) Patterns

Project Creation Pattern (Builder/Copy/Preview)
- Builder computes paths/IDs, writes blotter, creates folders
- Template files copied to source/
- If dist/ exists, it is copied to {pid}_trip immediately
- Subdomain preview favors {pid}_trip > source/dist > source

Trip Snapshot Pattern
- Build your project → dist/
- ACCID copies dist/ to {pid}_trip
- Subdomain preview serves {pid}_trip

Backup Pattern (API-first GitLab)
- Use a global service config (recommended):
  - .accid/security/gitlab_service.json
  - Keys: { "host": "https://gitlab.example.com", "namespace": "myspace", "token": "..." }
- POST /api/project/{pid}/backup-via-api initializes a private repo with README
- Works without SSH

SSH Upgrade Pattern (when needed)
- Trigger when you need staging/prod deploys or advanced git flows
- POST /api/project/{pid}/upgrade-to-ssh → generates keys and ssh_config
- .txt copies placed in data/{pid}/security (600 for priv, 644 for pub)

Trash/Restore Pattern
- Deleting a project moves it to internal trash
- List: GET /api/trash
- Permanently delete: DELETE /api/project/{pid}/permanent
- Empty all: DELETE /api/trash/empty

Time Machine Pattern (internal)
- Snapshot endpoints exist for internal testing; not user-facing yet
- When exposing to users, treat snapshots as read-only history + selective restore


## 6) Configuration

GitLab service defaults (preferred)
- File: .accid/security/gitlab_service.json (or data/security/gitlab_service.json)
```json
{
  "host": "https://spiffydesign.com",
  "namespace": "accid",
  "token": "<admin-or-service-token>",
  "force_namespace": true
}
```
Environment fallbacks
- GITLAB_API_TOKEN, GITLAB_HOST

Dropbox App Key (optional for Gallery)
- Read order: env DROPBOX_APP_KEY → .accid/security/dropbox_app_key.txt → security/dropbox_app_key.txt → data/security/dropbox_app_key.txt

Ports/Preview
- PORT defaults to 9847; subdomain preview: http://{pid}.localhost:{PORT}/


## 7) Troubleshooting

- “Template not found”: ensure accid_html_project_source, accid_react_project_source, accid_gallery_project_source exist
- “No dist folder” warning: harmless; build when ready
- “Trip not found” warning: first-run only; created on first dist copy
- GitLab backup fails: check gitlab_service.json (host/namespace/token) or env; ensure namespace is accessible
- SSH generation: requires ssh-keygen installed
- Permissions: security/ dir 700, private .txt 600, public .txt 644

Logs
- Project logs appear on the project page; server prints events on start and actions


## 8) Gallery Notes (MVP)

- Three starting templates: timeline, mystery-dots, grid-gallery
- We will add parameterized control for grid (layout/ratio/cols/gutter) via query params on the template route; persistence can come later
- Dropbox integration is optional; connect via /auth/dropbox/start?pid=...


## 9) Glossary

- dev_project - pid - all spaces / odd characters removed - shoudl be used
- PID: project ID; also the folder name under data/
- Blotter: JSON file describing a project’s configuration and computed paths
- Trip: sibling folder {pid}_trip used for snapshots and previews
- Keyless: GitLab backups via API without SSH
- SSH Ready: SSH keys generated; advanced workflows enabled


## 10) Appendices

Minimal file layout for a project {pid}
```
data/
  {pid}/
    accid_blotter.json
    project.json
    source/
      index.html | package.json | gallery-data.json
    security/
      ssh_config
      accid_<keys>.txt / _pub.txt
  {pid}_trip/
project_registry.json
```

Endpoint cheat sheet
- Create: POST /create-project
- Project Page: GET /project/{pid}
- Preview: http://{pid}.localhost:{PORT}/
- Backup: POST /api/project/{pid}/backup-via-api
- SSH Upgrade: POST /api/project/{pid}/upgrade-to-ssh
- Trash: GET /api/trash, DELETE /api/project/{pid}/permanent, DELETE /api/trash/empty
- Gallery: GET /api/gallery/{pid}/template/{t}, GET /api/gallery/{pid}/photos, PUT /api/gallery/{pid}/photos/reorder
- Dropbox: GET /auth/dropbox/start?pid=... / GET status


---
This is the v0 handbook: intentionally compact, stable, and designed so teams can dock into ACCID without touching internals. Gallery “dessert” controls will layer on top without changing this contract.
