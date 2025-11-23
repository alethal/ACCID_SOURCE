# 🆘 ACCID Troubleshooting Guide

## Quick Check First

Before doing anything else, run this to see what's working:

```bash
./CHECK_SYSTEM.sh
```

This will show you a friendly report of your system. **Send a screenshot of this to the developer if something is wrong.**

---

## Common Issues & Fixes

### ❌ "Site cannot be reached" in browser

**What it means:** The server started but your browser can't connect.

**Quick fixes:**
1. Try opening http://localhost:9847 manually in your browser
2. Wait 10 seconds - the server takes time to start
3. Check if port 9847 is blocked by your firewall:
   - System Preferences → Security & Privacy → Firewall
   - If firewall is ON, you may need to allow ACCID

**Still not working?**
- Run `./CHECK_SYSTEM.sh` and send the output to the developer

---

### ❌ "Python not found" error

**What it means:** Your computer doesn't have Python 3.10 or newer.

**Fix:**
1. Install Homebrew (if not already installed):
   ```bash
   /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
   ```

2. Install Python 3.12:
   ```bash
   brew install python@3.12
   ```

3. Try running ACCID again

---

### ❌ "Permission denied" when running the launcher

**What it means:** The launcher script doesn't have permission to run.

**Fix:**
```bash
chmod +x Mac_Launcher_Wrapper.sh
chmod +x __MACos_click_me.command
chmod +x CHECK_SYSTEM.sh
```

Then try again.

---

### ❌ Terminal closes immediately

**What it means:** Something went wrong but the window closed before you could see it.

**Fix:**
1. Open Terminal
2. Navigate to the ACCID folder
3. Run: `./Mac_Launcher_Wrapper.sh`
4. Watch the output - it will tell you what's wrong

---

### ⚠️ "Virtual environment" errors

**What it means:** The Python environment got corrupted.

**Fix:**
```bash
rm -rf .venv
./Mac_Launcher_Wrapper.sh
```

This will recreate the environment from scratch.

---

### ⚠️ Server starts but nothing loads

**What it means:** The server is running but pages won't load.

**Try:**
1. Wait 30 seconds - sometimes it takes time to initialize
2. Refresh the browser (Cmd+R)
3. Try a different browser (Safari, Chrome, Firefox)
4. Check if you have a VPN running - disable it and try again

---

## Getting Help

If none of these work:

1. **Run the system check:**
   ```bash
   ./CHECK_SYSTEM.sh
   ```

2. **Take a screenshot** of the output

3. **Send it to the developer** with a description of what happened

---

## Advanced Diagnostics

If you're comfortable with Terminal, you can get more detailed info:

```bash
# Check Python version
python3 --version

# Check if port 9847 is in use
lsof -i :9847

# Check firewall status
sudo pfctl -s info

# See server logs
tail -f .accid_pids
```

---

## Still Stuck?

**Don't worry!** Just:
1. Run `./CHECK_SYSTEM.sh`
2. Take a screenshot
3. Send it to the developer with a description of what you see

The developer can usually figure it out from the system check output.

