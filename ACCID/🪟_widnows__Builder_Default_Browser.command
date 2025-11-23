#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# ============================================================================
# ACCID LAUNCHER - Production Ready
# ============================================================================
# Starts ACCID server with optional Linear MCP integration
# Loads configuration from .env, handles dependencies, and manages processes
# ============================================================================

# -----------------------------
# Helper Functions
# -----------------------------
say() { printf "%b\n" "$*"; }
hr()  { printf "%*s\n" "$(tput cols 2>/dev/null || echo 80)" | tr ' ' '─'; }

# -----------------------------
# Load .env FIRST (before anything else)
# -----------------------------
load_env() {
  if [[ -f .env ]]; then
    say "📋 Loading configuration from .env"
    set -a  # auto-export all variables
    # shellcheck disable=SC1091
    source .env
    set +a
    local count
    count=$(grep -c '^[^#]' .env 2>/dev/null || echo 0)
    say "   ✓ Loaded $count configuration variables"
  else
    say "⚠️  No .env file found (using defaults)"
  fi
}

# -----------------------------
# Configuration (with .env fallbacks)
# -----------------------------
PORT="${PORT:-9847}"
DEV_MODE="${DEV_MODE:-true}"
APP_ENTRY="${APP_ENTRY:-app.py}"
REQ_FILE="${REQ_FILE:-requirements.txt}"
VENV_DIR="${VENV_DIR:-.venv}"
LINEAR_RUNNER="${LINEAR_RUNNER:-./linear_vault/run_linear.sh}"
PID_FILE=".accid_pids"
LINEAR_PID=""
SERVER_PID=""

# Export for Python
export PORT DEV_MODE

# -----------------------------
# Python Version Check (actually checks version!)
# -----------------------------
find_python() {
  local min_major=3 min_minor=10
  local pybin=""

  for c in python3.12 python3.11 python3.10 python3 python; do
    if command -v "$c" >/dev/null 2>&1; then
      local ver_major ver_minor
      read -r ver_major ver_minor < <(
        "$c" -c 'import sys; print(sys.version_info.major, sys.version_info.minor)' 2>/dev/null || echo "0 0"
      )
      if [[ "$ver_major" -ge "$min_major" ]] && [[ "$ver_minor" -ge "$min_minor" ]]; then
        echo "$c"
        return 0
      fi
    fi
  done

  # No suitable Python found
  say "❌ Python ${min_major}.${min_minor}+ not found"

  if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS - offer Homebrew install
    if command -v osascript >/dev/null 2>&1; then
      if osascript -e 'display dialog "Python 3.10+ is required.\n\nInstall via Homebrew?" buttons {"Cancel", "Install"} default button "Install"' >/dev/null 2>&1; then
        if ! command -v brew >/dev/null 2>&1; then
          say "🍺 Installing Homebrew (administrator password may be required)…"
          /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
          # shellcheck disable=SC2016
          eval "$(/opt/homebrew/bin/brew shellenv 2>/dev/null || /usr/local/bin/brew shellenv 2>/dev/null || true)"
        fi
        say "🐍 Installing Python via Homebrew…"
        brew install python@3.12
        echo "python3"
        return 0
      fi
    fi
    say "➡️  Please install Python 3.10+ and re-run"
    say "   - https://www.python.org/downloads/"
    say "   - or: brew install python@3.12"
  else
    say "➡️  Install Python 3.10+ and re-run"
    say "   Debian/Ubuntu: sudo apt-get install -y python3 python3-venv python3-pip"
    say "   RHEL/Alma:     sudo dnf install -y python3 python3-virtualenv python3-pip"
  fi

  exit 1
}

# -----------------------------
# Setup Python Environment
# -----------------------------
setup_env() {
  local PYBIN
  PYBIN="$(find_python)"
  local VER
  VER="$("$PYBIN" -c 'import sys; print(".".join(map(str, sys.version_info[:3])))')"
  say "🐍 Using $PYBIN (v$VER)"

  if [[ ! -d "$VENV_DIR" ]]; then
    say "📦 Creating virtualenv in $VENV_DIR"
    "$PYBIN" -m venv "$VENV_DIR"
  fi

  # shellcheck disable=SC1091
  source "$VENV_DIR/bin/activate"

  say "📦 Upgrading pip, wheel, setuptools..."
  python -m pip install --quiet --upgrade pip wheel setuptools

  if [[ -f "$REQ_FILE" ]]; then
    say "📚 Installing requirements from $REQ_FILE"
    pip install --quiet --no-cache-dir -r "$REQ_FILE"
  else
    say "⚠️  $REQ_FILE not found; skipping dependency install"
  fi
}

# -----------------------------
# Linear MCP Integration (with credentials check)
# -----------------------------
run_linear_mcp() {
  if [[ ! -f "$LINEAR_RUNNER" ]]; then
    say "ℹ️  Linear runner not found: $LINEAR_RUNNER (skipping)"
    return 0
  fi

  # Check if Linear credentials are present
  if [[ -z "${LINEAR_API_TOKEN:-}" ]]; then
    say "ℹ️  LINEAR_API_TOKEN not set in .env, skipping Linear MCP"
    return 0
  fi

  if [[ -z "${LINEAR_WEBHOOK_URL:-}" ]]; then
    say "⚠️  LINEAR_WEBHOOK_URL not set in .env, skipping Linear MCP"
    return 0
  fi

  say "🧭 Starting Linear MCP integration…"
  say "   API Token: ${LINEAR_API_TOKEN:0:10}...***"
  say "   Team: ${LINEAR_TEAM_KEY:-SPI}"
  say "   Workspace: ${LINEAR_WORKSPACE:-default}"

  chmod +x "$LINEAR_RUNNER" || true

  # Run in background with logging
  "$LINEAR_RUNNER" > /tmp/accid-linear.log 2>&1 &
  LINEAR_PID=$!

  # Store PID for cleanup
  echo "LINEAR_PID=$LINEAR_PID" > "$PID_FILE"

  say "   ✓ Started (PID: $LINEAR_PID, logs: /tmp/accid-linear.log)"
}

# -----------------------------
# Check Required Files
# -----------------------------
check_project_files() {
  say "📁 Ensuring folders exist…"
  mkdir -p templates static data

  local missing=()
  [[ -f "$APP_ENTRY" ]] || missing+=("$APP_ENTRY")
  [[ -f "$REQ_FILE"  ]] || missing+=("$REQ_FILE")
  [[ -f "templates/index.html" ]] || missing+=("templates/index.html")
  [[ -f "templates/project_success.html" ]] || missing+=("templates/project_success.html")
  [[ -f "static/styles.css" ]] || missing+=("static/styles.css")

  if (( ${#missing[@]} )); then
    say "❌ Missing required files:"
    for m in "${missing[@]}"; do say "   - $m"; done
    exit 1
  fi

  say "✅ Required files found"
}

# -----------------------------
# Check if Already Running
# -----------------------------
check_already_running() {
  if [[ -f "$PID_FILE" ]]; then
    # shellcheck disable=SC1090
    source "$PID_FILE"
    if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
      say "⚠️  ACCID server already running (PID: $SERVER_PID)"
      say "   Stop it first: kill $SERVER_PID"
      say "   Or run: rm $PID_FILE && $0"
      exit 1
    fi
    # Stale PID file, clean it up
    rm -f "$PID_FILE"
  fi
}

# -----------------------------
# Start ACCID Server
# -----------------------------
start_app() {
  say ""
  say "🚀 Starting ACCID on http://localhost:${PORT}"
  if [[ "$DEV_MODE" == "true" ]]; then
    say "🔥 DEV MODE: Live reload enabled"
  fi
  say "🔒 venv: $(pwd)/$VENV_DIR"
  say "📦 data: $(pwd)/data"
  say ""

  # Start server
  python "$APP_ENTRY" &
  SERVER_PID=$!

  # Store PID
  echo "SERVER_PID=$SERVER_PID" >> "$PID_FILE"

  # Wait for server to be ready
  say "⏳ Waiting for server to start…"
  local READY=0
  for i in {1..40}; do
    if curl -fsS "http://localhost:${PORT}/" >/dev/null 2>&1; then
      READY=1
      break
    fi
    sleep 0.25
  done

  if [[ "$READY" -eq 1 ]]; then
    say "✅ Server is running! (PID: $SERVER_PID)"
  else
    say "❌ Server failed to start"
    say "   Check errors above. Stopping process…"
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
      # macOS - try to open in default browser
      open "$url"
      ;;
    linux*)
      if command -v xdg-open >/dev/null 2>&1; then
        xdg-open "$url" >/dev/null 2>&1 &
      elif command -v gio >/dev/null 2>&1; then
        gio open "$url" >/dev/null 2>&1 &
      else
        say "➡️  Please open $url in your browser"
      fi
      ;;
    cygwin*|msys*)
      start "$url"
      ;;
    *)
      say "➡️  Please open $url in your browser"
      ;;
  esac
}

# -----------------------------
# Graceful Shutdown
# -----------------------------
cleanup() {
  echo
  say "🛑 Shutting down ACCID…"

  # Load PIDs from file if they exist
  if [[ -f "$PID_FILE" ]]; then
    # shellcheck disable=SC1090
    source "$PID_FILE"
  fi

  # Stop server
  if [[ -n "${SERVER_PID:-}" ]]; then
    say "   Stopping server (PID: $SERVER_PID)…"
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi

  # Stop Linear MCP
  if [[ -n "${LINEAR_PID:-}" ]]; then
    say "   Stopping Linear MCP (PID: $LINEAR_PID)…"
    kill "$LINEAR_PID" 2>/dev/null || true
  fi

  # Clean up PID file
  rm -f "$PID_FILE"

  say "👋 Goodbye!"
}

trap cleanup EXIT INT TERM

# ============================================================================
# MAIN EXECUTION
# ============================================================================

hr
say "🚀 ACCID Project Generator - Launcher"
hr
say ""
say "Configuration:"
say "  • Port: $PORT"
say "  • Dev Mode: $DEV_MODE"
say "  • Linear MCP: ${LINEAR_API_TOKEN:+enabled}${LINEAR_API_TOKEN:-disabled}"
say ""
hr

# Check if already running
check_already_running

# Load environment
load_env

# Start Linear MCP (if configured)
run_linear_mcp

# Setup Python environment
setup_env

# Verify project files
check_project_files

# Start ACCID server
start_app

# Open browser
open_url "http://localhost:${PORT}"

# Keep script alive while server runs
say ""
say "✨ ACCID is running! Press Ctrl+C to stop."
say ""
wait "$SERVER_PID"
