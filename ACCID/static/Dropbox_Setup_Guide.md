# Dropbox Gallery Sync Setup Guide

## Quick Start (Shared Key)

ACCID Gallery projects work out of the box with Dropbox sync using a shared app key. This is **perfect for demos and small galleries** with up to **12 images**.

### Benefits of the Shared Key
- ✅ **Zero setup** - works immediately
- ✅ **Secure** - stored locally on your machine, no remote keys needed
- ✅ **Great for demos** - 12 images is plenty for testing
- ✅ **No Dropbox account configuration** required

### Limitations
- Limited to **12 images per gallery**
- Shared rate limits across all ACCID users

---

## Unlimited Images (Your Own Dropbox App)

For galleries with more than 12 images or for production use, create your own free Dropbox app. This gives you **full control** and **unlimited images**.

### Benefits of Your Own Key
- ✅ **Unlimited images** (up to 999+ per gallery)
- ✅ **Dedicated rate limits** - not shared with other users
- ✅ **Full control** - you own the integration
- ✅ **Still free** - Dropbox apps are free to create

### Setup Steps (5 minutes)

#### 1. Create a Dropbox App

1. Go to [Dropbox App Console](https://www.dropbox.com/developers/apps)
2. Click **"Create app"**
3. Choose these settings:
   - **API**: Scoped access
   - **Access type**: Full Dropbox (or App folder if you prefer)
   - **Name**: Choose a unique name (e.g., "MyACCIDGallery")
4. Click **"Create app"**

#### 2. Configure Permissions

1. In your new app's settings, go to the **"Permissions"** tab
2. Enable these scopes:
   - ✅ `files.metadata.read`
   - ✅ `files.content.read`
   - ✅ `sharing.write`
   - ✅ `account_info.read`
3. Click **"Submit"** at the bottom

#### 3. Set OAuth Redirect URI

1. Go to the **"Settings"** tab
2. Scroll to **"OAuth 2"** section
3. Under **"Redirect URIs"**, add:
   ```
   http://localhost:9847/auth/dropbox/callback
   ```
   (Change `9847` if you're using a different PORT)
4. Click **"Add"**

#### 4. Get Your App Key

1. On the **"Settings"** tab, find **"App key"** at the top
2. Copy the app key (it looks like: `abc123xyz456def789`)

#### 5. Configure ACCID

**Option A: Environment Variable (Recommended)**

Add to your shell profile (`~/.zshrc`, `~/.bashrc`, etc.):
```bash
export DROPBOX_APP_KEY="your_app_key_here"
```

Then restart your terminal or run:
```bash
source ~/.zshrc  # or ~/.bashrc
```

**Option B: Configuration File**

Create or edit `.accid/security/dropbox_app_key.txt`:
```bash
your_app_key_here
```

⚠️ **Note**: This file is automatically excluded from git for security.

#### 6. Restart ACCID

Stop and restart your ACCID server. You'll now have unlimited image support!

---

## Security & Privacy

### Local Storage First
Both the shared key and your own key work with **local storage** by default:
- OAuth tokens stored locally in `data/{project}/keys/tokens/`
- No remote server required
- No exposure of your Dropbox credentials
- You maintain full control

### Git Exclusions
ACCID automatically excludes sensitive files from git:
- `.accid/security/` (Dropbox app keys)
- `data/*/keys/` (OAuth tokens)
- `data/*/backup/` (Local backups)
- `data/*/change_tracking/` (Change tracking reports)

### What Dropbox Can See
- **Dropbox (the company)** monitors content for violations of their Acceptable Use Policy
- **Your app key** is tied to your Dropbox developer account
- If using your own key: violations are your responsibility
- If using the shared key: violations could affect all ACCID users

---

## Troubleshooting

### "Dropbox not connected" error
1. Make sure your app key is set (check env variable or config file)
2. Restart ACCID after setting the key
3. Try connecting to Dropbox again from the Gallery editor

### "Invalid app key" error
1. Verify you copied the entire app key correctly
2. Check for extra spaces or newlines
3. Make sure you set the OAuth redirect URI correctly

### "Permission denied" error
1. Go to your Dropbox app's **Permissions** tab
2. Ensure all required scopes are enabled
3. Click **Submit** to save changes
4. Disconnect and reconnect Dropbox in ACCID

### Still limited to 12 images?
1. Verify your app key is different from the shared key
2. Check that ACCID is reading your key (not falling back to shared)
3. Restart ACCID server completely

---

## FAQ

**Q: Is creating a Dropbox app free?**
A: Yes! Dropbox apps are completely free to create and use.

**Q: Will my photos be public?**
A: Only if you explicitly share links. Dropbox OAuth tokens give access only to your connected account.

**Q: Can I switch from shared to my own key later?**
A: Yes! Just set your app key and restart ACCID. Existing galleries will work with the new key.

**Q: What happens if I exceed rate limits?**
A: Dropbox will temporarily throttle requests. With your own key, you get dedicated limits (much higher than shared).

**Q: Can I use Dropbox Business accounts?**
A: Yes, but test with a personal account first to ensure it works.

---

## Need Help?

- [Dropbox Developer Docs](https://www.dropbox.com/developers/documentation)
- [ACCID Documentation](./ACCID_Handbook.md)
- [Report an Issue](https://github.com/anthropics/claude-code/issues)
