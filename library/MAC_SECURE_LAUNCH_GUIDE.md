# 🍎 ACCID Mac Secure Launch Guide

## Problem Solved ✅

This guide solves the following Mac issues:

- ❌ **Files moved during quarantine** → ✅ Automatically removed
- ❌ **Files marked as quarantined** → ✅ Automatically cleared
- ❌ **Security approval required** → ✅ Handled automatically
- ❌ **Multiple clicks needed** → ✅ One-click launch

---

## Quick Start (Recommended)

### Option 1: Create Mac App (Easiest)

```bash
cd /path/to/ACCID_SINGLE
python3 create_mac_app.py
```

This creates: **🍎_ACCID_Secure_Launch.app**

Then:
1. **Double-click** the app
2. Click **"Start"** in the dialog
3. Approve security if prompted
4. Browser opens automatically ✨

---

### Option 2: Use Command File Directly

```bash
cd /path/to/ACCID_SINGLE
chmod +x __MACos_click_me_SECURE.command
./__MACos_click_me_SECURE.command
```

---

## What Each File Does

### 🍎_ACCID_Secure_Launch.app
- **Best for:** End users, one-click launch
- **What it does:**
  - Shows friendly dialogs
  - Removes quarantine automatically
  - Launches the secure command script
  - Opens browser when ready
- **How to use:** Double-click it

### __MACos_click_me_SECURE.command
- **Best for:** Terminal users, automation
- **What it does:**
  - Removes quarantine from all files
  - Makes scripts executable
  - Sets up Python environment
  - Starts ACCID server
  - Opens browser
- **How to use:** `chmod +x` then double-click or run in terminal

### create_mac_app.py
- **What it does:** Generates the Mac app bundle
- **How to use:** `python3 create_mac_app.py`

---

## Security & Quarantine Explained

### What is Quarantine?

When you download a file from the internet, macOS marks it as "quarantined":

```bash
# Check if file is quarantined
xattr -l filename

# Output might show:
# com.apple.quarantine: 0083;...
```

### Why It Matters

Quarantined files:
- ❌ Cannot be executed directly
- ❌ Trigger security warnings
- ❌ May be moved/deleted by macOS

### How We Fix It

Our launcher automatically removes quarantine:

```bash
# Remove quarantine from this script
xattr -d com.apple.quarantine "$0"

# Remove from all files recursively
find . -type f -exec xattr -d com.apple.quarantine {} \;
```

---

## Step-by-Step Setup

### Step 1: Prepare Files

```bash
cd /path/to/ACCID_SINGLE

# Make the secure launcher executable
chmod +x __MACos_click_me_SECURE.command

# Optional: Create the Mac app
python3 create_mac_app.py
```

### Step 2: First Launch

**Option A: Using the Mac App**
```bash
# Double-click: 🍎_ACCID_Secure_Launch.app
# OR run from terminal:
open 🍎_ACCID_Secure_Launch.app
```

**Option B: Using the Command File**
```bash
./__MACos_click_me_SECURE.command
```

### Step 3: Approve Security (if prompted)

If macOS shows a security dialog:
1. Click **"Open"** or **"Allow"**
2. Enter your password if prompted
3. The app will start automatically

### Step 4: Access ACCID

Browser opens automatically to: **http://localhost:9847**

---

## Troubleshooting

### Issue: "Permission denied"

```bash
# Fix: Make the file executable
chmod +x __MACos_click_me_SECURE.command
```

### Issue: "Cannot be opened because it is from an unidentified developer"

This is normal for unsigned apps. Fix:

```bash
# Remove quarantine
xattr -d com.apple.quarantine __MACos_click_me_SECURE.command

# Or for the app:
xattr -d com.apple.quarantine 🍎_ACCID_Secure_Launch.app
```

### Issue: "Port 9847 already in use"

```bash
# Kill the old process
lsof -ti:9847 | xargs kill -9

# Or use a different port
export PORT=9848
./__MACos_click_me_SECURE.command
```

### Issue: Python not found

The launcher will offer to install Python via Homebrew. Click "Install" and it will:
1. Install Homebrew (if needed)
2. Install Python 3.12
3. Continue automatically

### Issue: Browser doesn't open

Manually open: **http://localhost:9847**

---

## Advanced Usage

### Custom Port

```bash
export PORT=8080
./__MACos_click_me_SECURE.command
```

### Custom Python

```bash
export PYTHON_BIN=/usr/local/bin/python3.12
./__MACos_click_me_SECURE.command
```

### Disable Dev Mode

```bash
export DEV_MODE=false
./__MACos_click_me_SECURE.command
```

### Load from .env File

Create `.env` in ACCID_SINGLE:

```bash
PORT=9847
DEV_MODE=true
PYTHON_BIN=python3.12
```

Then run the launcher - it will load these automatically.

---

## For Distribution

### Package for Users

```bash
# Create the app
python3 create_mac_app.py

# Create a DMG (optional)
hdiutil create -volname "ACCID" -srcfolder . -ov -format UDZO accid.dmg
```

### Users Just Need To:

1. Download the DMG or folder
2. Double-click **🍎_ACCID_Secure_Launch.app**
3. Done! ✨

---

## What Gets Removed

The launcher removes quarantine from:

- ✅ The launcher script itself
- ✅ All files in the current directory
- ✅ All subdirectories (recursively)

This ensures nothing is blocked by macOS.

---

## Security Notes

- ✅ No files are deleted
- ✅ No system files are modified
- ✅ Only quarantine attributes are removed
- ✅ You can undo by re-downloading
- ✅ Safe to run multiple times

---

## One-Click Workflow

```
User double-clicks app
    ↓
Quarantine removed automatically
    ↓
Security dialog shown (if needed)
    ↓
User clicks "Start"
    ↓
Python environment set up
    ↓
Server starts
    ↓
Browser opens automatically
    ↓
ACCID ready to use! 🎉
```

---

## Comparison: Old vs New

| Feature | Old | New |
|---------|-----|-----|
| Quarantine handling | ❌ Manual | ✅ Automatic |
| Security approval | ❌ Confusing | ✅ Clear dialogs |
| Clicks needed | ❌ 3-5 | ✅ 1-2 |
| Mac app | ❌ No | ✅ Yes |
| File movement issues | ❌ Breaks | ✅ Handled |
| User experience | ❌ Frustrating | ✅ Smooth |

---

## Questions?

Check the troubleshooting section above or run:

```bash
# See detailed output
./__MACos_click_me_SECURE.command

# Check quarantine status
xattr -l __MACos_click_me_SECURE.command
```

---

## Summary

✅ **One-click launch** for Mac users  
✅ **Automatic quarantine removal**  
✅ **Security approval handled**  
✅ **No file movement issues**  
✅ **Professional Mac app included**  

**You're ready to ship!** 🚀

