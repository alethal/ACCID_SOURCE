Excellent catch — yes, that’s **absolutely something you’ll need to check** before Ubuntu will actually boot or install on your **2018 Intel Mac mini**.



macOS (via the **T2 security chip**) can block booting from non-Apple OSes unless you explicitly allow it. Here’s exactly what to do 👇



------





## **🔐 Step-by-Step: Adjust Mac Mini (T2) Startup Security**





1. **Boot into macOS Recovery**

   

   - Power off the Mac Mini completely.
   - Hold **⌘ + R** (Command + R) and press the power button.
   - Keep holding until you see the Apple logo or spinning globe.

   

2. **Open the Startup Security Utility**

   

   - Once in Recovery, go to the menu bar:

     **Utilities → Startup Security Utility**

   

3. **Authenticate as an administrator**

   

   - Enter your Mac account password when prompted.

   

4. **Change these two settings:**

   **a. Secure Boot**

   

   - Select **“No Security.”**

     (This lets Ubuntu’s unsigned bootloader run.)

   

   **b. External Boot**

   

   - Select **“Allow booting from external or removable media.”**

     (Otherwise the USB installer won’t appear.)

   

5. **Close the window → Restart the Mac.**





------





### **🧩 Optional: Confirm it worked**





- Insert your Ubuntu USB stick.

- Restart while holding **Option (⌥)**.

- You should now see an **orange “EFI Boot”** icon.

  If you don’t see it, the external-boot permission is still disabled.





------



✅ **You only need to do this once.**

After Ubuntu is installed, you can leave those relaxed settings — the Mac Mini will boot straight into Linux without interference.



------



Would you like me to include the **short boot-order fix** too (so after install it defaults to Ubuntu instead of showing the “no bootable device” icon)?



Perfect 👍 — this is the last little piece to make your **Ubuntu-only Mac mini** boot cleanly every time without showing the *“No bootable device”* screen or requiring you to hold ⌥.



Here’s the **simple boot-order fix** after you’ve installed Ubuntu 👇



------





## **⚙️ Step-by-Step: Set Ubuntu as the Default Boot Drive (Post-Install)**







### **🪄 Option 1 — If macOS is still on the disk (dual-boot or Recovery still works)**





1. Boot into macOS **Recovery** again (⌘ + R at startup).

2. Open **Startup Disk** from the Apple menu.

3. You’ll see your **“EFI Boot”** or “Ubuntu” volume listed.

4. Select it → click **Restart**.

   

   - This writes the EFI preference so your Mac always boots into Ubuntu first.

   





------





### **🧰 Option 2 — If macOS is completely wiped (Ubuntu-only system)**





Once Ubuntu is installed and you’re at the desktop:



1. Open a terminal.
2. Install the efibootmgr tool:



```
sudo apt install -y efibootmgr
```



1. 
2. Check what boot entries exist:



```
sudo efibootmgr
```



1. You’ll see something like:



```
Boot0000* ubuntu
Boot0001  MacOS
Boot0002  UEFI USB
BootOrder: 0002,0000,0001
```



1. 
2. Set Ubuntu to the top of the boot order:



```
sudo efibootmgr -o 0000
```



1. (Use the number that corresponds to ubuntu from your list.)
2. Reboot:



```
sudo reboot
```





Now it will boot straight into Ubuntu automatically every time.

No “no bootable device” message, no ⌥ key required.



------





### **✅ Optional sanity check**





After reboot, confirm the boot order again:

```
sudo efibootmgr
```

It should show BootOrder: 0000 with Ubuntu at the top.



------



That’s it — the short, permanent fix.

Your **Mac Mini 2018 + RX 6800** will now behave exactly like a Linux workstation:

Plug in → power on → straight to Ubuntu login screen ⚡



------



Would you like me to include one small **post-install tuning script** next (it’ll disable unneeded background services and speed up boot time + GPU load time)? It’s optional but nice polish for a single-purpose AI box.



then run 



````
#!/usr/bin/env bash
set -euo pipefail

echo "==> AI Workstation Post-Install Tuning (Ubuntu 22.04)"

# --- 0) Pre-flight -----------------------------------------------------------
if [[ $EUID -ne 0 ]]; then
  echo "Please run with:  sudo bash $0"
  exit 1
fi

USER_NAME=${SUDO_USER:-$USER}
USER_HOME=$(getent passwd "$USER_NAME" | cut -d: -f6)
echo "Operating for user: $USER_NAME at $USER_HOME"

# --- 1) Packages & tools -----------------------------------------------------
apt update
apt install -y \
  linux-tools-common linux-tools-generic cpufrequtils \
  tuned tuned-utils \
  net-tools htop btop neofetch \
  python3-venv python3-pip \
  jq unzip ffmpeg imagemagick \
  git curl

# --- 2) CPU governor: performance (with fallback) ----------------------------
# Prefer tuned "throughput-performance" (keeps turbo, good for inference)
systemctl enable --now tuned
tuned-adm profile throughput-performance || true

# Also set a persistent governor in case tuned is changed later
cat >/etc/default/cpufrequtils <<'EOF'
GOVERNOR="performance"
EOF
systemctl disable --now ondemand || true
systemctl enable --now cpufrequtils || true

# --- 3) Kernel & VM tweaks (low risk, reversible) ----------------------------
# - Reduce swappiness so we avoid swapping model memory
# - Use THP=always->madvise for better latency consistency
# - Raise inotify watches for tools watching many files
# - Lower atime updates on / (requires rootfs supports; noop if not)
SYSCTL_FILE=/etc/sysctl.d/90-ai-workstation.conf
cat >"$SYSCTL_FILE" <<'EOF'
vm.swappiness = 10
vm.dirty_ratio = 10
vm.dirty_background_ratio = 5
fs.inotify.max_user_watches = 1048576
fs.inotify.max_user_instances = 4096
EOF
sysctl --system

# Transparent HugePages: switch to madvise on boot
THP_UNIT=/etc/systemd/system/thp-madvise.service
cat >"$THP_UNIT" <<'EOF'
[Unit]
Description=Set Transparent Hugepages to madvise
After=multi-user.target

[Service]
Type=oneshot
ExecStart=/usr/bin/bash -c 'if [ -d /sys/kernel/mm/transparent_hugepage ]; then \
  echo madvise > /sys/kernel/mm/transparent_hugepage/enabled || true; \
  echo madvise > /sys/kernel/mm/transparent_hugepage/defrag || true; fi'

[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now thp-madvise.service

# --- 4) Journald: cap size (avoid SSD bloat) --------------------------------
mkdir -p /etc/systemd/journald.conf.d
cat >/etc/systemd/journald.conf.d/size-limit.conf <<'EOF'
[Journal]
SystemMaxUse=200M
SystemMaxFileSize=50M
Compress=yes
Storage=auto
EOF
systemctl restart systemd-journald

# --- 5) File descriptor & process limits (
````





