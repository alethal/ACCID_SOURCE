You can still give your users the friendly GUI steps, **but adding a one-line Terminal command or a small “double-click” script will make it much easier** for anyone comfortable in Terminal—and for power users you save them a bunch of clicks.

## **1. GUI Instructions (for mac-novices)**

1. > Open **System Preferences** → **Users & Groups**

2. > Click the **lock** 🔒 and authenticate

3. > Hit the **+** below the user list

4. > Choose **Administrator**,

   

   - > **Username:** deploy

   - > **Password:** (whatever you like)

   

5. > Click **Create User**

## **2. One-Line Terminal Shortcut**

Paste this into Terminal (it will prompt you for your password and for the new user’s password twice):

```
sudo sysadminctl -addUser deploy -fullName "Deploy User" -password "" -admin && \
sudo dscl . -passwd /Users/deploy && \
sudo createhomedir -c -u deploy
```

- The first command makes an admin account named deploy
- The second asks you to set its password
- The third creates its home folder

You can wrap that in a .command file so people can just double-click it:

```
#!/usr/bin/env bash
echo "🔐 Creating deploy user…"
sudo sysadminctl -addUser deploy -fullName "Deploy User" -password "" -admin && \
sudo dscl . -passwd /Users/deploy && \
sudo createhomedir -c -u deploy
echo "✅ deploy user created."
read -p "Press Enter to close this window…"
```

Save it as create_deploy_user.command, chmod +x it, and shipping that alongside your tool means zero typing—just double-click and follow the password prompts.

## **3. Automator App (GUI + Script)**

If you prefer a clickable “app”:

1. Open **Automator** → **New Document** → **Application**
2. Add a **“Run Shell Script”** action containing exactly the same three lines above.
3. Save as **“Create Deploy User.app”** and ship that.

End users just launch the app and enter their passwords in the dialogs Automator will pop up.

### **Which to Pick?**

- **GUI steps** are simplest to document.
- **Terminal one-liner** is fastest for people who can copy/paste.
- **.command file** or **Automator app** is the most friction-free: double-click, set passwords, done.

By providing both GUI and one of these automated options, you cover beginners and power users—**no more “please click around in System Preferences” confusion.**

