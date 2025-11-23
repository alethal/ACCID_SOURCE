# 🚀 ACCID: Complete Feature Overview

**ACCID** is a local-first, AI-assisted project generator and development environment that creates ready-to-deploy web projects with zero configuration, enterprise-grade security, and built-in DevOps workflows.

---

## 📊 Core Concept

Think: **"Create React App" meets "Time Machine" meets "Visual Editor"** — but for multiple project types, running entirely on your local machine.

**Key Philosophy:**
- Local-first (no cloud required)
- JSON-based project files (`.accid_blotter.json`<- accid_dropper.json )
- Non-destructive operations (trash system)
- Progressive security (keyless by default → optional SSH)
- Optional cloud sync (Dropbox, GitLab)



### Gitlab instance available at: https://spiffydesign.com - if you want to do a complete deployment please reach out and we will get you set up. You can enter your project detail in the index - intake form - and let ACCID take it from there.

---

## 🎯 Four Project Types

<img src="https://i.imgur.com/Kvzxxy1.png" alt="image-20251031212603585" style="zoom: 33%;" />

### 1. **HTML Projects** 🌐

<img src="/Users/spiffy/Library/Application Support/typora-user-images/image-20251101173504370.png" alt="image-20251101173504370" style="zoom:25%;" />

Simple HTML, CSS, JavaScript websites with zero build complexity.

**Features:**
- Pure web development (no build tools needed)
- Instant deployment just enter your ftp info - we gather all images (stored out of project when then moved to your url)
- Built-in admin panel with professional tools
- SEO analyzer
- Folder size tracker
- Health monitoring
- Dropbox image integration
- Static export capability

**Use Cases:** Portfolios, landing pages, blogs, small business sites, coding examples/explanation

---

### 2. **React Applications** ⚛️

<img src="/Users/spiffy/Library/Application Support/typora-user-images/image-20251101173540879.png" alt="image-20251101173540879" style="zoom:25%;" />

Modern React apps with full build processes and automation. 30 seconds your base react starter app is up and running.

**Features:**
- Node.js & npm ready
- Automated testing support
- Production builds viewable on url before you push
- Hot reload development
- Component-based architecture
- Full JavaScript ecosystem access

**Use Cases:** Complex web apps, dashboards, interactive tools

---

### 3. **Photo Galleries** 📸

![teaser_gallery](https://i.imgur.com/pF9yAVs.jpeg)

Beautiful photo galleries with cloud storage integration.

**Features:**
- **Multiple Display Templates:**
  - Timeline view (chronological)
  - Mystery dots (interactive discovery)
  - Grid gallery (classic layout)
  - Location based (pick a country - mark where you traveled organize your trip)
- **Dropbox Integration:**
  - Keep your photos on your Dropbox
  - Smart usage tracking (12 images on shared key, 999 on custom key)
  - Secure OAuth 2.0 + PKCE authentication
- **Image Hosting Options:**
  - Dropbox (free, built-in)
  - ImgBB (free image hosting)
  - Custom URLs
- **Static Export:**
  - Export as standalone HTML
  - Fully editable after export
  - No server required for deployment
- **Drag-and-drop Reordering:**
  - Persist changes instantly
  - Visual feedback

**Use Cases:** Travel blogs, photography portfolios, event documentation

---

### 4. Waypoint Builder  🌌

![teaser-waypoint](https://i.imgur.com/EMiDsqI.jpeg)



Interactive learning experiences and documentation with waypoint system.

**Features:**
- **Visual Editor:**
  - Drag-and-drop step creation
  - Rich text editing
  - Code syntax highlighting
- **Waypoint System:**
  - Mark specific parts of uploaded images
  - Link waypoints to other points in gallery 
  - Interactive image navigation that finds commonalites and links them visually 
- **Progress Tracking:**
  - User progress persistence
  - Step-by-step navigation
  - Completion indicators
- **Deployment Options:**
  - ACCID-integrated (add to existing project)
  - Standalone mode (independent deployment)
  - Cloud ready (Heroku, AWS, GCP, etc.)
  - Local development with full editing

**Use Cases:** Educational content, product documentation, training materials

---

## 🎁 Bonus: Waypoint Standalone Module

Create waypoint `.json` files without the full ACCID app.

**Features:**
- Independent waypoint creator
- Generates portable JSON files
- Can be imported into ACCID projects
- Perfect for pre-production planning

**Creates the Waypoint Universe**

* as users add more waypoint galleris 
* the .json fies are brought bakcand added to teh waypoint uniiverse  
* the mroe files the more intersting the coonectoins we can find. 



---

## ⏱️ Time Machine (Built-in Versioning)

Every project has built-in snapshot/version control.

**Features:**
- **Project-Level Snapshots:**
  - Take snapshots at any time
  - Label snapshots (e.g., "before-redesign")
  - Automatic timestamping
  - Visual diffs between versions
- **System-Level Snapshots:**
  - Snapshot entire ACCID system
  - Track all projects at once
  - Restore to any point in time
- **Smart Exclusions:**
  - Ignores node_modules, .venv, etc.
  - Tracks only essential files (.html, .css, .js, .json, .md, .py, .ts, .tsx)
  - Excludes system trash and temporary files

**Use Cases:** Version control without git, rollback capability, change tracking

---

## 📱 Dashboard

Central hub for managing all projects.

**Features:**
- **Project Registry:**
  - View all projects at a glance
  - Quick access to each project
  - Project type indicators
- **Admin Modules (per project):**
  - SEO Analyzer (HTML projects)
  - Folder Size Tracker
  - Health Monitor
  - Dropbox Connector
  - Getting Started Guide
- **Project Management:**
  - Create new projects
  - Delete projects (to trash)
  - Restore from trash
  - Permanent deletion
- **System Status:**
  - Overall health
  - Storage usage
  - Active projects count

---

## 🖼️ Image Integration

Multiple ways to source and manage images.

**Features:**
- **Dropbox Integration:**
  - OAuth 2.0 + PKCE secure authentication
  - Browse Dropbox folders
  - Import photos directly
  - Usage tracking and limits
  - Shared key (12 images) or custom key (999 images)
- **ImgBB Integration:**
  - Free image hosting
  - Direct upload
  - Get shareable URLs
- **Custom URLs:**
  - Use any image URL
  - Self-hosted images
  - Third-party CDNs

---

## 🚀 FTP Deployment

Deploy projects to live servers.

**Features:**
- **FTP Upload:**
  - Traditional FTP with username/password
  - SFTP support (SSH-based)
  - Automatic directory creation
  - Smart file filtering (.ftpignore support)
- **Image Migration:**
  - Gather images from Dropbox/ImgBB
  - Move to live server URLs
  - Update all references automatically
- **Configuration:**
  - Per-project FTP settings
  - Remote path specification
  - Selective file upload

**Use Cases:** Deploy to shared hosting, move from Dropbox to CDN, live site updates

---

## 🌐 localhost.run Integration

Instant public URL for local projects.

**Features:**
- Generate public URLs for local development
- Share work-in-progress with clients
- No port forwarding needed
- Temporary public access

---

## 💾 Backup & Recovery

Multiple backup strategies.

**Features:**
- **Local Backups:**
  - Easy local backup creation
  - Restore from backup files
  - Compress for storage
- **API-Based Backup:**
  - Keyless backup (no SSH keys needed)
  - POST to `/api/project/{pid}/backup-via-api`
  - Automatic compression
- **GitLab Integration (Optional):**
  - Backup to GitLab repository
  - SSH key management
  - On-demand key generation
  - Key encryption support

---

## 🔐 Security Features

**Progressive Security Model:**
- **Keyless by Default:**
  - No SSH keys required
  - API-based operations
  - Safe for beginners
- **Optional SSH Upgrade:**
  - Generate SSH keys on-demand
  - Encrypt keys with password
  - Lock/unlock keys as needed
  - GitLab integration
- **Local-First:**
  - All data stays on your machine
  - No cloud required
  - Optional cloud sync only

---

## 📦 Project Portability

**The `.accid_blotter.json` File:**

With just the project's `.accid_blotter.json` file, you can:
- Recreate the entire project
- Restore all settings
- Recover from any state
- Share project configuration
- Version control the project

**Process:**
1. Export `.accid_blotter.json`
2. Share or backup the file
3. Plug it back into ACCID
4. Watch it spool up automatically

---

## 🛠️ Admin Panel System

Modular, universal admin interface across all project types.

**Features:**
- **Consistent UI:**
  - Same experience across HTML, React, Gallery, Tutorial
  - Familiar controls
  - Intuitive navigation
- **Configurable per Environment:**
  - Different panels for dev/staging/production
  - Environment-specific settings
  - Deployment options per environment
- **Modular Modules:**
  - SEO Analyzer
  - Folder Size Tracker
  - Health Monitor
  - Dropbox Connector
  - Getting Started Guide
  - Custom modules can be added

---

## 🎨 Export & Deployment

**Export Options:**
- **Static HTML Export:**
  - Standalone HTML files
  - No server required
  - Fully editable after export
  - Perfect for galleries and tutorials
- **Build Artifacts:**
  - React production builds
  - Optimized assets
  - Ready for CDN deployment
- **FTP Direct Upload:**
  - Deploy directly to live server
  - Automatic image migration
  - Smart file filtering

---

## 🔄 Workflow

**Typical User Journey:**

1. **Create Project** → Choose type (HTML/React/Gallery/Tutorial) + Pick a name - that's it!
2. **Edit Content** → Use visual editors or code directly
3. **Preview** → Local subdomain preview (e.g., `myproject.localhost:9847`)
4. **Snapshot** → Take Time Machine snapshot before major changes
5. **Export/Deploy** → Static export or FTP upload to live server
6. **Backup** → Create backup via API or GitLab
7. **Restore** → Use `.accid_blotter.json` to recreate anytime

---

## 💡 Key Differentiators

✅ **Zero Configuration** - Works out of the box no code is installed on your machine - just the ACCID folder  
✅ **Local-First** - No cloud required  
✅ **Multiple Project Types** - HTML, React, Gallery, Tutorial  
✅ **Built-in Versioning** - Time Machine snapshots  
✅ **Visual Editors** - For non-developers  
✅ **Full Code Access** - For developers  
✅ **Dropbox Integration** - Easy image management  
✅ **FTP Deployment** - Deploy to any server  
✅ **Portable Projects** - JSON-based configuration  
✅ **Progressive Security** - Keyless to SSH  

---

## 🎯 Perfect For

- **Developers:** Quick project scaffolding, multiple project types
- **Designers:** Visual editors, image galleries, portfolio sites
- **Agencies:** Client deliverables, professional admin panels
- **Teams:** Shared templates, consistent structure
- **Educators:** Tutorial builder, interactive learning
- **Photographers:** Gallery system with Dropbox integration
- **Bloggers:** HTML projects with admin panel
- **Small Business:** Landing pages, portfolios, galleries

---

**Status:** ✨ Production Ready | 🚀 Actively Developed | 💪 Enterprise-Grade
