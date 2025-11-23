# 🎯 Tutorial Builder - Dropbox Setup Guide

## 🚀 Quick Start (Shared Key)

**You're already set up!** The tutorial builder uses a secure shared Dropbox key that:

- ✅ **Works immediately** - No setup required
- ✅ **Secure local storage** - Your Dropbox key stays on your machine
- ✅ **Perfect for demos** - 3 background limit ideal for testing
- ✅ **Zero configuration** - Just start creating tutorials

## 🔓 Unlimited Backgrounds (5-Minute Setup)

Want unlimited tutorial backgrounds? Create your own Dropbox app:

### Step 1: Create Dropbox App
1. Go to [Dropbox App Console](https://www.dropbox.com/developers/apps)
2. Click **"Create app"**
3. Choose **"Scoped access"**
4. Choose **"Full Dropbox"**
5. Name your app (e.g., "My Tutorial Builder")
6. Click **"Create app"**

### Step 2: Configure Permissions
In your new app settings:
1. Go to **"Permissions"** tab
2. Enable these permissions:
   - ✅ `files.metadata.read`
   - ✅ `files.content.read`
   - ✅ `sharing.write`
3. Click **"Submit"**

### Step 3: Get Your App Key
1. Go to **"Settings"** tab
2. Copy your **"App key"** (starts with letters/numbers)

### Step 4: Add to Tutorial Builder
**Option A: Environment Variable**
```bash
export DROPBOX_APP_KEY="your_app_key_here"
```

**Option B: Config File**
1. Create file: `.accid/security/dropbox_app_key.txt`
2. Paste your app key (one line, no spaces)
3. Save the file

### Step 5: Restart Tutorial Builder
Restart your tutorial builder server - you now have unlimited backgrounds!

## 🔐 Security & Privacy

### Your Data is Safe
- **Local Storage**: All keys and tokens stay on your machine
- **Git Excluded**: Security files automatically excluded from version control
- **No Remote Keys**: Shared key provides local-only access
- **User Control**: Your own app = your own rules

### Content Guidelines
- **Your Responsibility**: With your own app, you control content moderation
- **Dropbox Terms**: Follow Dropbox's terms of service
- **Educational Use**: Tutorial builder designed for educational content

## 🛠️ Troubleshooting

### "Dropbox not connected" Error
1. Check if you have a Dropbox account
2. Try the OAuth connection flow again
3. Verify your app key is correct (if using own app)

### Upload Fails
1. Check file size (keep backgrounds under 50MB)
2. Verify file format (JPG, PNG, MP4, PDF)
3. Check your Dropbox storage space

### Limit Still Shows After Setup
1. Restart the tutorial builder server
2. Clear browser cache
3. Verify your app key is in the right location

## ❓ FAQ

**Q: Why only 3 backgrounds with shared key?**
A: Security and abuse prevention. The shared key protects the service while giving you full functionality for demos and small tutorials.

**Q: Is my own Dropbox app free?**
A: Yes! Dropbox apps are completely free to create and use.

**Q: Can I switch back to shared key?**
A: Yes, just remove your app key file or environment variable and restart.

**Q: What happens to my backgrounds if I switch?**
A: All backgrounds stay accessible - they're stored in your Dropbox regardless of which app key you use.

**Q: Can I use this for commercial tutorials?**
A: With your own Dropbox app, yes! The shared key is for personal/educational use only.

## 🎯 Next Steps

1. **Start Creating**: Use the shared key to build your first tutorial
2. **Upgrade When Needed**: Set up your own app when you hit the 3-background limit
3. **Share Tutorials**: Export and share your interactive tutorials anywhere

---

**Need help?** The tutorial builder is designed to work great with both shared and personal Dropbox apps!
