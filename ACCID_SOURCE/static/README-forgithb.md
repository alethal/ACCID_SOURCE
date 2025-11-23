# 🚀 ACCID

**AI-Assisted Complete Creative Interface Development**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.8+](https://img.shields.io/badge/python-3.8+-blue.svg)](https://www.python.org/downloads/)
[![Node 18+](https://img.shields.io/badge/node-18.14+-green.svg)](https://nodejs.org/)

> A local-first, AI-assisted project generator and development environment that creates ready-to-deploy web projects with zero configuration, enterprise-grade security, and built-in DevOps workflows.

Think: **"Create React App"** meets **"Time Machine"** meets **"Visual Editor"** — but running entirely on your local machine, because we respect your files and your data doesn't need to live in someone else's cloud.

---

## 🌐 GitLab Integration

We run a GitLab instance at **[spiffydesign.com](https://spiffydesign.com)** for complete deployment workflows. ACCID handles SSH key generation, connects your staging and live environments, and basically does all the Git stuff you were going to Google anyway.

**Reach out to get set up** — enter your project details in the index intake form and let ACCID handle the rest.

---

## 📊 Core Philosophy

### Key Principles

- **🏠 Local-first:** Your machine, your rules, your data
- **📄 JSON-based:** Simple project configuration (`accid_blotter.json`)
- **🛡️ Non-destructive:** Trash system and Time Machine snapshots protect your work
- **🔒 Progressive security:** Keyless by default → optional SSH integration
- **☁️ Optional cloud sync:** Dropbox and GitLab integration when you need them

---

## 🎯 Project Types

ACCID supports four distinct project types, each optimized for specific use cases.

*(Note: ACCID itself is built with Python/Flask, but these are what you build with it)*

### 🌐 HTML Projects

Pure web development with zero build complexity. Now with Adobe-style history panel and pre-built components.

**Features:**
- No build tools or dependencies required
- **📜 Adobe History Panel:** Visual undo/redo timeline
- **🧩 Special Pieces:** Drop in hero sections, cards, and other components
- Instant FTP deployment with automatic image gathering
- Built-in admin panel with professional tools
- SEO analyzer and health monitoring
- Dropbox image integration
- Static export capability

**Use Cases:** Portfolios, landing pages, blogs, small business sites, code examples

---

### ⚛️ React Applications

Enterprise-ready React environment in 30 seconds. We DO NOT "molest" your code — remove it from ACCID and it's just a normal React project.

**Stack:**
- Node 18.14 + React 18
- Vite 5 (fast and stable)
- Modern JavaScript ecosystem

**Features:**
- Automated testing framework
- Production builds viewable before deployment
- Hot module replacement
- Code coverage reports
- Component-based architecture
- Pre-configured SSH keys for GitLab

**Use Cases:** Complex web apps, dashboards, SaaS applications, interactive tools

---

### 📸 Gallery Projects

Media-first development with Dropbox integration. Your images stay in Dropbox, not duplicated in Git.

**Features:**
- Multiple display templates (timeline, grid, mystery dots, location-based)
- Files stay in Dropbox (OAuth 2.0 + PKCE)
- Real-time image updates
- Static HTML export with editing features preserved
- Automated image optimization
- Responsive gallery layouts
- SEO-friendly output
- ImgBB hosting option

**Use Cases:** Photography portfolios, travel blogs, event documentation, visual stories

---

### 🌌 Waypoint Builder

Connect ideas visually across images, notes, and projects. Mark regions on images and link them to other waypoints. ACCID finds visual similarities and semantic connections using **Jaccard similarity clustering**.

**Core Concept:**
A visual connection system that creates an interconnected web of your creative work. The same algorithm that discovers connections in your local Galaxy is used to create a Universe of waypoints across the entire web.

**Two Powerful Systems:**

#### 🌀 Waypoint Galaxy (Local)
Your **personal creative brain** — connects waypoints across all your local projects in real-time.

**Perfect for:**
- Linking art direction notes → asset galleries → inspiration boards
- Connecting concepts across multiple mini-sites
- Building visual knowledge graphs of your work
- Exploring relationships between projects as you create

**How it works:** As you add waypoints to any local project, Galaxy automatically finds commonalities (colors, concepts, techniques) and surfaces connections you might have missed.

#### 🌌 Waypoint Universe (Public - Optional)
The **collective creative web** — opt-in sharing that finds connections between waypoint galleries across the entire web.

**How it works:**
1. Users create galleries with waypoints using the Waypoint Builder
2. When galleries go live, they optionally connect to the Universe
3. **The more galleries that join, the more interesting cross-connections emerge**
4. Your cooking tutorial might connect to someone's repair guide through shared techniques
5. All via lightweight `.json` files — images stay hosted on user sites

**Features:**
- Visual editor with rich text and code syntax highlighting
- Smart waypoints with automatic similarity detection
- Interactive navigation across images and projects
- Multiple formats (spatial viewer, creator mode, standalone galleries)
- Standalone HTML export (deploy anywhere)
- Lightweight JSON-based architecture
- **💡 Multi-Stakeholder Decision Maps:** Track ✅/❌ agreements across different perspectives (Designer, Developer, Marketing, etc.)
- **Visual consensus/conflict mapping:** See where teams align or disagree
- **Perspective filtering:** Show only what specific roles think
- **Agreement heatmaps:** Identify consensus zones automatically

**🎁 Bonus: Waypoint Creator (Standalone Tool)**

Python CLI for creating waypoint galleries without the full ACCID app. Templates for cooking, travel, repair, tutorials. Generates portable `.json` files that import directly into ACCID or Universe. Perfect for pre-production planning.

#### 💡 Multi-Stakeholder Decision Maps

**Same project, different perspectives, opposing views — all visualized.**

This feature lets different stakeholders (Designer, Developer, Marketing, Product, etc.) mark up the same images with their perspectives using ✅ (agree) or ❌ (disagree) and attach reasoning via `infoTerms`.

**Example: New Feature Review**

```
Designer Perspective:
✅ "Beautiful UI" - infoTerms: ["aesthetics", "user-friendly", "modern"]
✅ "Smooth animations" - infoTerms: ["polished", "delightful", "engaging"]
❌ "Too much data" - infoTerms: ["cluttered", "overwhelming", "cognitive-load"]

Developer Perspective:
❌ "Beautiful UI" - infoTerms: ["performance-heavy", "render-cost", "tech-debt"]
❌ "Smooth animations" - infoTerms: ["janky-on-mobile", "battery-drain"]
✅ "Data architecture" - infoTerms: ["scalable", "maintainable", "solid-foundation"]

Marketing Perspective:
✅ "Beautiful UI" - infoTerms: ["sellable", "competitive-edge", "premium-feel"]
✅ "Smooth animations" - infoTerms: ["demo-ready", "wow-factor", "viral-potential"]
✅ "Too much data" - infoTerms: ["feature-rich", "enterprise-ready", "value-packed"]
```

**What This Enables:**

1. **Visual Consensus/Conflict Maps:**
   - Photos with all ✅ appear far apart (everyone agrees for different reasons)
   - Photos with mixed ✅❌ cluster together (shared concerns)

2. **Perspective Filtering:**
   - "Show me what Designer likes"
   - "Show me where Dev and Designer conflict"
   - "Show me Marketing's view only"

3. **Decision Support:**
   - See where alignment exists
   - Identify conflict zones
   - Understand different reasoning
   - Visual coding (green dot = agree, red dot = disagree)
   - Consensus overlay showing alignment heatmap

**Use Cases:** Educational content, product documentation, training materials, creative process mapping, visual note-taking, inspiration boards, repair guides, recipe collections, **team decision-making**, **product reviews from multiple angles**

> **Note:** The Waypoint Universe concept gets more interesting the more people use it. Try it out and contribute your waypoint galleries! 🌠

---

## ✨ Universal Features

Every ACCID project includes:

### 🔧 Development Tools
- Auto-preview on code changes
- Live syntax checking
- Code coverage reports
- Automated testing
- Hot module replacement

### 🚀 Deployment
- One-click FTP deployment
- localhost.run integration for live URLs
- Pre-configured SSH keys
- GitLab CI/CD pipeline templates
- Staging and production environment support

### 🔒 Security
- Local-first architecture (no cloud dependencies)
- Automatic SSH key generation and management
- Secure credential storage
- Optional GitLab integration
- Environment variable management

### 🗂️ Project Management
- Export/import projects as ZIP files
- Non-intrusive code handling (clean removal)
- Cross-machine portability
- Trash system for safe deletion
- Standalone project capability

---

## 🕰️ Time Machine

**Never lose work again** — ACCID's built-in version control system provides comprehensive snapshot and restore capabilities.

### System-Wide Safety Net
- 📸 **Snapshot Everything:** Capture the entire ACCID system before making changes
- 🔍 **Smart Comparisons:** See exactly what changed across all files
- ⏪ **Surgical Restores:** Restore individual files without touching others
- ↩️ **Undo Safety:** Restored the wrong version? Undo it instantly
- ⭐ **Milestone Protection:** Mark critical snapshots to prevent auto-deletion
- 📄 **Detailed Reports:** Generate diff reports for review or team sharing
- ✂️ **Smart Cleanup:** Prune old snapshots while keeping important ones

### Project-Level Version Control
- Independent tracking for each project
- Restore specific files from any snapshot
- No impact on other projects
- Complete change history

### Rock-Solid Encoding
Every file comes back pixel-perfect:
- ✅ Perfect Python indentation preserved
- ✅ HTML attributes stay clean (no escaping issues)
- ✅ JSON files restore without syntax errors
- ✅ UTF-8 encoding handled correctly every time

> Experiment fearlessly. Break things. Learn fast. Restore when needed. ⏰✨

---

## 🚀 Quick Start

### Prerequisites
- Python 3.8 or higher
- Node.js 18.14 or higher (for React projects)
- Git (optional, for GitLab integration)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/accid.git
cd accid

# Install dependencies
pip install -r requirements.txt

# Run ACCID
python app.py
```

### Create Your First Project

1. Navigate to `http://localhost:5000`
2. Choose your project type
3. Fill in project details
4. Click "Create Project"
5. Start coding!

---

## 📖 Documentation

### Project Structure

```
accid/
├── app.py                 # Main Flask application
├── static/
│   ├── css/              # Stylesheets
│   ├── js/               # JavaScript files
│   └── components/       # Reusable components
├── templates/            # HTML templates
├── projects/             # Your ACCID projects
│   └── .trash/          # Deleted projects (recoverable)
└── snapshots/           # Time Machine snapshots
```

### Configuration

Projects are configured via `accid_blotter.json` in each project directory:

```json
{
  "project_name": "my-awesome-project",
  "project_type": "react",
  "version": "1.0.0",
  "created": "2025-11-02T12:00:00Z",
  "last_modified": "2025-11-02T12:00:00Z"
}
```

---

## 🔧 Advanced Features

### FTP Deployment

Configure FTP credentials in your project settings:

```json
{
  "ftp": {
    "host": "ftp.example.com",
    "username": "your-username",
    "password": "your-password",
    "remote_path": "/public_html"
  }
}
```

### GitLab Integration

ACCID connects to our GitLab instance at **[spiffydesign.com](https://spiffydesign.com)** and automatically:
- Generate SSH keys (no more googling "how to generate ssh keys")
- Configure remote repositories
- Set up CI/CD pipelines
- Connect staging and production environments
- Handle all the Git stuff you were going to look up anyway

**This is optional but highly recommended.** Reach out to get your account set up.

### Dropbox Integration (Gallery Projects)

Connect your Dropbox account to keep images in the cloud while maintaining local editing capabilities.

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guidelines](CONTRIBUTING.md) first.

### Development Setup

```bash
# Create a virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install development dependencies
pip install -r requirements-dev.txt

# Run tests
pytest

# Run with hot reload
flask run --debug
```

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- Time Machine functionality developed with assistance from [Claude](https://www.anthropic.com/claude) (Anthropic)
- Built with [Flask](https://flask.palletsprojects.com/), [React](https://react.dev/), and [Vite](https://vitejs.dev/)
- Inspired by the simplicity of Create React App and the power of local-first software
- Powered by way too much coffee ☕

---

## 📧 Support

- **Issues:** [GitHub Issues](https://github.com/yourusername/accid/issues)
- **GitLab Instance:** [spiffydesign.com](https://spiffydesign.com)
- **Documentation:** [Wiki](https://github.com/yourusername/accid/wiki)
- **Email:** support@accid.dev

---

## 🗺️ Roadmap

- [ ] Docker container support
- [ ] VS Code extension
- [ ] Additional project templates
- [ ] Plugin system
- [ ] Team collaboration features
- [ ] Cloud backup integration (AWS S3, Azure)
- [ ] Expanded Waypoint Universe (the more people who try it, the better!)

---

**Go forth and build fearlessly!** 🚀

You're basically a time traveler now. Experiment, break things, learn fast — then restore when needed. ⏰✨

---

*ACCID - Where AI-assisted development meets local-first principles (and sanity)*
