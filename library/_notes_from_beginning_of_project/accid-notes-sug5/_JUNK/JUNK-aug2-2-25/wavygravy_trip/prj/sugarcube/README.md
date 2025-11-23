# 📦 prj - A.C.C.I.D. Portable Setup

**Complete Development Environment - Ready Anywhere!**

---

## 🎯 What is this?

This entire **prj** folder is completely portable! You can:
- Copy it to USB drives, cloud storage, or any macOS/Linux machine
- No installation required - just Python 3 (pre-installed on most systems)
- Works instantly anywhere!

## 🚀 Quick Start (30 seconds)

1. **Copy this ACCID folder anywhere**
2. **Open terminal in this folder**
3. **Run one of these commands:**

```bash
# Enhanced server (recommended)
cd /Volumes/SpiffyMagic/ACCID
python3 start_server.py

# OR - Basic server (universal)
cd /Volumes/SpiffyMagic/ACCID
python3 -m http.server 8000
```

4. **Open:** http://localhost:8000/

**That's it!** Your prj development environment is running.

## 📁 What's Included

```
/Volumes/SpiffyMagic/ACCID/
├── index.html              # Main dashboard
├── styles.css              # Dashboard styles
├── .htaccess               # Apache Config
├── .gitignore              # Git ignore file
├── .gitlab-ci.yml          # A.C.C.I.D CI/CD Pipeline Config
├── start_server.py         # Python server script
├── PORTABLE_README.md      # This guide (markdown)
├── PORTABLE_README.html    # This guide (html)
├── prj/         # Your prj project
│   ├── index.html
|   ├── .gitlab-ci.yml      # Per-Project CI/CD Pipeline Config
│   ├── styles.css
│   └── project.js
├── status/                 # SSH keys & config
│   ├── deploy_key.txt
│   ├── personal_key.txt
│   └── *.json files
├── private/                # Config backups
├── backups/                # SSH backups
└── documentation/          # Personalized Project docs
```

## 🌐 Access Points

### 🏠 Local Development
- **Dashboard:** http://localhost:8000/
- **prj:** http://localhost:8000/prj/
- **Status Files:** http://localhost:8000/status/

### 🦊 GitLab Repository
- **Repo:** https://gitlab.com/spiffy/prj
- **Pipelines:** https://gitlab.com/spiffy/prj/-/pipelines
- **Settings:** https://gitlab.com/spiffy/prj/-/settings

## 📱 Mobile & Remote Access

### 🔗 Share with localhost.run
```bash
# Make your prj accessible from anywhere
ssh -R :80:localhost:8000 localhost.run
```
**Creates:** https://.localhost.run

### 📱 Mobile Testing
1. Find your computer's IP: `ifconfig | grep inet`
2. On phone/tablet: `http://YOUR_IP:8000/prj/`

## 🔑 GitLab SSH Keys Setup

Your SSH keys are ready! Copy these to GitLab for automatic deployment:

### 👤 Development Environment
1. **Personal Key:** [status/personal_key.txt](status/personal_key.txt) → [Add to GitLab Profile](https://gitlab.com/-/user_settings/ssh_keys)
2. **Deploy Key:** [status/dev_deploy_key.txt](status/dev_deploy_key.txt) → [Add to Dev Repository](https://gitlab.com/spiffy/prj/-/settings/repository#js-deploy-keys-settings)

${#STAGING_CHOSEN}
### 🎭 Staging Environment
1. **Personal Key:** [status/staging_personal_key.txt](status/staging_personal_key.txt) → [Add to GitLab Profile](https://gitlab.com/-/user_settings/ssh_keys)
2. **Deploy Key:** [status/staging_deploy_key.txt](status/staging_deploy_key.txt) → [Add to Staging Repository](https://gitlab.com/spiffy//-/settings/repository#js-deploy-keys-settings)
3. **Server Key:** [status/staging_server_key.txt](status/staging_server_key.txt) → [Add to Staging CI/CD Variables](https://gitlab.com/spiffy//-/settings/ci_cd#js-cicd-variables-settings)
${/STAGING_CHOSEN}

${#PROD_CHOSEN}
### 🏭 Production Environment
1. **Personal Key:** [status/prod_personal_key.txt](status/prod_personal_key.txt) → [Add to GitLab Profile](https://gitlab.com/-/user_settings/ssh_keys)
2. **Deploy Key:** [status/prod_deploy_key.txt](status/prod_deploy_key.txt) → [Add to Production Repository](https://gitlab.com/spiffy//-/settings/repository#js-deploy-keys-settings)
3. **Server Key:** [status/prod_server_key.txt](status/prod_server_key.txt) → [Add to Production CI/CD Variables](https://gitlab.com/spiffy//-/settings/ci_cd#js-cicd-variables-settings)
${/PROD_CHOSEN}

## 🕺 Git Commands for prj


${#STAGING_KEY_EXISTS}
### 🎭 Staging Deploy Key
1. **Copy key:** [status/staging_key.txt](status/staging_key.txt)
2. **Add to GitLab:** https://gitlab.com/spiffy/prj/-/settings/repository#js-deploy-keys-settings
${/STAGING_KEY_EXISTS}

${#PRODUCTION_KEY_EXISTS}
### 🏭 Production Deploy Key
1. **Copy key:** [status/production_key.txt](status/production_key.txt)
2. **Add to GitLab:** https://gitlab.com/spiffy/prj/-/settings/repository#js-deploy-keys-settings
${/PRODUCTION_KEY_EXISTS}



```bash
# Initialize git (if not done already)
cd /Volumes/SpiffyMagic/ACCID/prj
git init

# Add GitLab remote
git remote add origin git@gitlab.com:spiffy/prj.git

# Set main branch (modern GitLab)
git branch -m master main

# Add, commit, and push
git add .
git commit -m 'initial prj setup'
git push -u origin main
```


## Production Control Build & Deployment
** You control what goes to production!**
✅ GitLab pipeline with clickable deploy button
✅ Deploy history (who, what, when)
✅ Same tested build: staging → production
✅ No custom infrastructure needed
Your CI templates automatically create professional deployment controls with manual approval gates - just like enterprise systems, but built into GitLab for free!

## 🛑 Stopping & Starting

### Stop Server
In the terminal where the server is running, press **Ctrl+C**

### Restart Server
```bash
# Kill any existing servers first
pkill -f 'python.*http.server'

# Then start fresh
cd /Volumes/SpiffyMagic/ACCID
python3 start_server.py
```

## 🔧 Troubleshooting

### ⚠️ Port 8000 already in use?
```bash
pkill -f 'python.*http.server'
python3 start_server.py
```

### 💡 Python not found?
- **macOS:** Python 3 is pre-installed
- **Linux:** `sudo apt install python3` or `sudo yum install python3`

### 🔍 Check Status
```bash
# Check if server is running
lsof -i :8000

# View all ACCID processes
ps aux | grep python
```

## 📦 Portability Features

### ✅ Copy Anywhere
- USB drives
- Cloud storage
- Any macOS/Linux machine
- Email/share folder

### ✅ No Installation
- Just Python 3 (pre-installed)
- No Apache/nginx setup
- No admin rights needed
- Works instantly

## 🎯 Project Details

- **Project:** prj
- **User:** spiffy
- **GitLab Host:** gitlab.com
- **ACCID Path:** /Volumes/SpiffyMagic/ACCID
- **Created:** 
- **OS:** Darwin

---

**🚀 A.C.C.I.D. - Accessible Cross-Cloud Infrastructure & Deployment**

*Making development portable and accessible everywhere!*

Project: prj • User: spiffy • Generated: 