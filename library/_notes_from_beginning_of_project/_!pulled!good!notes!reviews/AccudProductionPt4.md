Perfect! You can **absolutely** have both - a simple launcher as your "app" that users click, which then calls a more detailed setup script. This is actually the **best approach**[1][2].

## Two-Script Architecture

### Script 1: Simple Launcher (What Users Click)

This becomes your `.app` / `.bat` / clickable file - just handles quarantine, permissions, and launches the real script:

**Mac: `ACCID.app` (or launch_mac.sh)**
```bash
#!/bin/bash
set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Remove quarantine from everything
echo "🔓 Removing security blocks..."
xattr -dr com.apple.quarantine "$SCRIPT_DIR" 2>/dev/null || true

# Make setup script executable
chmod +x "$SCRIPT_DIR/setup_and_run.sh"

# Call the detailed setup script
exec "$SCRIPT_DIR/setup_and_run.sh"
```

**Windows: `ACCID.bat`**
```batch
@echo off
cd /d "%~dp0"
call setup_and_run.bat
```

**Linux: `ACCID.sh`**
```bash
#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
chmod +x "$SCRIPT_DIR/setup_and_run.sh"
exec "$SCRIPT_DIR/setup_and_run.sh"
```

### Script 2: Detailed Setup (Does All the Work)

This is your `MACos_Builder_Default_Browser.command` content, adapted for PyInstaller[1]:

**`setup_and_run.sh`** (works on Mac/Linux):
```bash
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# ============================================================================
# ACCID LAUNCHER - Production Ready with PyInstaller
# ============================================================================

# -----------------------------
# Helper Functions
# -----------------------------
say() { printf "%b\n" "$*"; }
hr()  { printf "%*s\n" "$(tput cols 2>/dev/null || echo 80)" | tr ' ' '─'; }

# -----------------------------
# Load .env (if present)
# -----------------------------
load_env() {
  if [[ -f .env ]]; then
    say "📋 Loading configuration from .env"
    set -a
    source .env
    set +a
  fi
}

# -----------------------------
# Configuration
# -----------------------------
PORT="${PORT:-9847}"
ACCID_EXEC="./executables/mac/ACCID/ACCID"  # Update for your platform
PID_FILE=".accid_pids"
SERVER_PID=""

# Detect platform and set correct executable
if [[ "$OSTYPE" == "darwin"* ]]; then
    ACCID_EXEC="./executables/mac/ACCID/ACCID"
elif [[ "$OSTYPE" == "linux"* ]]; then
    ACCID_EXEC="./executables/linux/ACCID/ACCID"
fi

# Export for app
export PORT

# -----------------------------
# Check Already Running
# -----------------------------
check_already_running() {
  if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
    if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
      say "⚠️  ACCID already running (PID: $SERVER_PID)"
      say "   Opening browser..."
      open_url "http://localhost:${PORT}"
      exit 0
    fi
    rm -f "$PID_FILE"
  fi
}

# -----------------------------
# Check Required Files
# -----------------------------
check_project_files() {
  say "📁 Checking files..."
  mkdir -p data templates static
  
  if [[ ! -f "$ACCID_EXEC" ]]; then
    say "❌ ACCID executable not found: $ACCID_EXEC"
    exit 1
  fi
  
  # Make executable
  chmod +x "$ACCID_EXEC"
  
  say "✅ Files OK"
}

# -----------------------------
# Start ACCID Server
# -----------------------------
start_app() {
  say ""
  say "🚀 Starting ACCID on http://localhost:${PORT}"
  say "📦  $(pwd)/data"
  say ""

  # Start server in background
  "$ACCID_EXEC" &
  SERVER_PID=$!

  # Store PID
  echo "SERVER_PID=$SERVER_PID" > "$PID_FILE"

  # Wait for server
  say "⏳ Waiting for server..."
  local READY=0
  for i in {1..40}; do
    if curl -fsS "http://localhost:${PORT}/" >/dev/null 2>&1; then
      READY=1
      break
    fi
    sleep 0.25
  done

  if [[ "$READY" -eq 1 ]]; then
    say "✅ Server running! (PID: $SERVER_PID)"
  else
    say "❌ Server failed to start"
    kill "$SERVER_PID" 2>/dev/null || true
    rm -f "$PID_FILE"
    exit 1
  fi
}

# -----------------------------
# Open Browser
# -----------------------------
open_url() {
  local url="$1"
  say "🌐 Opening browser to ${url}"

  case "$OSTYPE" in
    darwin*)
      open "$url"
      ;;
    linux*)
      if command -v xdg-open >/dev/null 2>&1; then
        xdg-open "$url" >/dev/null 2>&1 &
      else
        say "➡️  Open $url in your browser"
      fi
      ;;
    *)
      say "➡️  Open $url in your browser"
      ;;
  esac
}

# -----------------------------
# Graceful Shutdown
# -----------------------------
cleanup() {
  echo
  say "🛑 Shutting down ACCID..."

  if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
  fi

  if [[ -n "${SERVER_PID:-}" ]]; then
    say "   Stopping server (PID: $SERVER_PID)..."
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi

  rm -f "$PID_FILE"
  say "👋 Goodbye!"
}

trap cleanup EXIT INT TERM

# ============================================================================
# MAIN EXECUTION
# ============================================================================

hr
say "🚀 ACCID Project Generator"
hr
say ""
say "Configuration:"
say "  • Port: $PORT"
say ""
hr

check_already_running
load_env
check_project_files
start_app
open_url "http://localhost:${PORT}"

say ""
say "✨ ACCID is running! Press Ctrl+C to stop."
say ""
wait "$SERVER_PID"
```

## What Gets Removed from Your Original Script

Since you're using PyInstaller, you **don't need**[1]:

**❌ Python detection** (`find_python()`) - PyInstaller bundles Python[1]
**❌ venv setup** (`setup_env()`) - No need, executable is self-contained[1]
**❌ pip install** - Dependencies are bundled[1]
**❌ requirements.txt check** - Not needed anymore[1]

**✅ Keep** everything else[1]:
- `.env` loading
- Browser detection and opening
- PID file management
- Graceful shutdown with `trap`
- Already-running checks
- File validation
- All the user feedback/emoji

## What You Keep from Your Original

From your `MACos_Builder_Default_Browser.command`, you keep all the good UX stuff[1]:

**✓ Browser detection** - Opens default browser on all platforms[1]
**✓ PID management** - Prevents duplicate instances[1]
**✓ Graceful shutdown** - `trap cleanup EXIT INT TERM`[1]
**✓ User feedback** - All the emoji/progress messages[1]
**✓ .env loading** - Configuration flexibility[1]
**✓ Already-running check** - Just opens browser if already up[1]

## Optional: Keep Linear MCP Integration

If you want the Linear MCP stuff from your original script[1]:

```bash
# In setup_and_run.sh, add:

run_linear_mcp() {
  if [[ ! -f "${LINEAR_RUNNER:-./linear_vault/run_linear.sh}" ]]; then
    return 0
  fi

  if [[ -z "${LINEAR_API_TOKEN:-}" ]]; then
    return 0
  fi

  say "🧭 Starting Linear MCP..."
  chmod +x "$LINEAR_RUNNER"
  "$LINEAR_RUNNER" > /tmp/accid-linear.log 2>&1 &
  LINEAR_PID=$!
  echo "LINEAR_PID=$LINEAR_PID" >> "$PID_FILE"
  say "   ✓ Started (PID: $LINEAR_PID)"
}

# Call it before start_app:
run_linear_mcp
```

## Folder Structure

```
ACCID_SINGLE/
├── ACCID.app                    # macOS launcher (simple)
├── ACCID.bat                    # Windows launcher (simple)
├── ACCID.sh                     # Linux launcher (simple)
├── setup_and_run.sh             # Real work (Mac/Linux)
├── setup_and_run.bat            # Real work (Windows)
├── .env                         # Configuration
├── data/                        # Runtime data
├── templates/                   # Shared
├── static/                      # Shared
└── executables/
    ├── mac/ACCID/ACCID
    ├── windows/ACCID/ACCID.exe
    └── linux/ACCID/ACCID
```

## Why This is Better

**User-facing simplicity:** Users click `ACCID.app`, it just works[2]
**Developer-facing richness:** You get all your feedback, logging, and error handling[1]
**Platform isolation:** Simple launcher handles platform quirks (quarantine), detailed script handles logic[2][1]
**Easy updates:** Change `setup_and_run.sh` without touching the `.app` bundle[1]

## Bottom Line

Yes, absolutely use your simple 3-line launchers as the "app" that users click[2], and have them immediately call your detailed `setup_and_run.sh` script with all the feedback you want[1]. This is actually **best practice** - the entry point is simple and platform-specific, while the real logic is shared and maintainable[2][1].

Sources
[1] MACos_Builder_Default_Browser.command https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/62e112e2-c165-4012-af57-b0dd91264ca6/MACos_Builder_Default_Browser.command
[2] Mac_Launcher_Wrapper_PRODUCTION.sh https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/82895873-6811-4266-a2a6-18259c20487c/Mac_Launcher_Wrapper_PRODUCTION.sh