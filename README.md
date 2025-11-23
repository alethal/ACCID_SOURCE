# ACCID - Automated Code Creation, Integration & Deployment

> Local-first web development platform for designers, photographers, and educators

![ACCID Screenshot](https://i.imgur.com/ab1T2Zw.jpeg)

## What is ACCID?

ACCID is a standalone desktop application that eliminates setup friction for creating web projects. No installations, no dependencies, no cloud accounts required.

**Built for:**
- 🎨 Designers who want clean HTML/CSS sites without technical complexity
- 📸 Photographers needing galleries with geographic mapping
- 👨‍🏫 Educators creating interactive tutorials and waypoint systems
- 🏢 Small businesses requiring quick web projects

## Features

- **Zero Configuration** - Double-click and start building
- **Project Templates** - HTML sites, React apps, photo galleries
- **Local-First** - All your data stays on your machine
- **Clean Export** - Production-ready code, no framework bloat
- **Interactive Tutorials** - Built-in waypoint system for documentation
- **Color Theory Tools** - Automated palette generation
- **Backup System** - Time-machine style project versioning

## Download

**[Download from accid.cloud →](https://accid.cloud)**
## Download from [accid.cloud](https://accid.cloud):
- [Windows 10 +(240MB)](https://accid.cloud/ACCID_Windows.zip)
- [macOS 10.13+ Silicon (255MB)](https://accid.cloud/ACCID.dmg)
- [Linux Ubuntu 20.04+ (265MB)](https://accid.cloud/ACCID_v1.0_LINUX.tar.gz)

## Quick Start

### Windows
1. Download from [accid.cloud](https://accid.cloud)
2. Extract and double-click `ACCID.exe`
3. Browser opens to `localhost:9847`
4. Create your first project

### macOS
1. Download from [accid.cloud](https://accid.cloud)
2. Open DMG and drag ACCID to Applications
3. Double-click to launch
4. Browser opens to `localhost:9847`

## System Requirements

- **Windows:** Windows 10 or later
- **macOS:** macOS 10.13+ with Apple Silicon
- **Linux:** Ubuntu 20.04+ / Fedora 35+ / Debian 11+
- **RAM:** 2GB minimum, 4GB recommended
- **Disk:** 500MB for application + space for projects

## Project Types

### HTML Site Builder
Clean, semantic HTML5 with modern CSS. Perfect for portfolios, landing pages, and documentation sites.

### React Application
Pre-configured React setup with routing, state management, and hot reload. No webpack configuration needed.

### Photo Gallery
Geographic mapping, EXIF data extraction, responsive layouts. Ideal for travel photography and location-based storytelling.

### Interactive Tutorials
Waypoint-based navigation system for creating step-by-step guides and educational content.

## Architecture

ACCID is a self-contained FastAPI application compiled with PyInstaller:

- **Backend:** Python 3.12 + FastAPI + Uvicorn
- **Frontend:** Vanilla JS + Tailwind CSS (no build step)
- **Storage:** Local filesystem (SQLite for metadata)
- **Deployment:** Git-based workflows with optional Dropbox integration

## Documentation

- [Learning Center](https://accid.cloud/learning_center) - Interactive tutorials
- [Website](https://accid.cloud) - Full documentation
- [Build Process](https://accid.cloud/ACCID-build-process.md) - How to build from source

## Source Code

Development happens on [GitLab](https://spiffydesign.com/spiffy_set/accid)

## License

MIT License

## Support

- **Website:** [accid.cloud](https://accid.cloud)
- **Issues:** [GitHub Issues](https://github.com/alethal/ACCID/issues)

## Credits

Created by [Spiffy Design](https://spiffydesign.com)

Built with: Python, FastAPI, PyInstaller, Tailwind CSS

---

**Star this repo if ACCID helps your workflow!** ⭐