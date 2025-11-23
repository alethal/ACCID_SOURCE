#!/usr/bin/env bash
set -euo pipefail

# ============================================================================
# ACCID Launcher - Production Ready
# ============================================================================

say() { printf "%b\n" "$*"; }
hr()  { printf "%*s\n" "$(tput cols 2>/dev/null || echo 80)" | tr ' ' '─'; }

# -----------------------------
# Configuration
# -----------------------------
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

PORT="${PORT:-9847}"
PID_FILE=".accid_pids"
LOG_FILE="$HOME/accid_server.log"
SERVER_PID=""

# Start logging (append to same log as .app launcher)
exec > >(tee -a "$LOG_FILE") 2>&1

echo ""
echo "========================================================================"
echo "setup_and_run.sh Started - $(date)"
echo "========================================================================"
echo "Working directory: $SCRIPT_DIR"
echo "Log file: $LOG_FILE"
echo ""

# Platform detection
if [[ "$OSTYPE" == "darwin"* ]]; then
    ACCID_EXEC="./executables/mac/ACCID/ACCID"
elif [[ "$OSTYPE" == "linux"* ]]; then
    ACCID_EXEC="./executables/linux/ACCID/ACCID"
else
    echo "❌ Unsupported platform: $OSTYPE"
    exit 1
fi

export PORT

# -----------------------------
# Load .env
# -----------------------------
load_env() {
  if [[ -f .env ]]; then
    say "📋 Loading .env"
    set -a
    source .env
    set +a
  fi
}

# -----------------------------
# Check Already Running
# -----------------------------
check_already_running() {
  if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
    if [[ -n "${SERVER_PID:-}" ]] && kill -0 "$SERVER_PID" 2>/dev/null; then
      say ""
      say "⚠️  ACCID already running (PID: $SERVER_PID)"
      say "   Opening browser..."
      open_url "http://localhost:${PORT}"
      exit 0
    fi
    rm -f "$PID_FILE"
  fi
}

# -----------------------------
# Check Files
# -----------------------------
check_project_files() {
  say "📁 Checking files..."

  mkdir -p data templates static

  if [[ ! -f "$ACCID_EXEC" ]]; then
    say "❌ Executable not found: $ACCID_EXEC"
    say ""
    say "Build it first:"
    say "  source .venv/bin/activate"
    say "  python build_executable.py"
    exit 1
  fi

  chmod +x "$ACCID_EXEC"
  say "   ✓ Ready"
}

# -----------------------------
# Start Server
# -----------------------------
start_app() {
  say ""
  hr
  say "🚀 Starting ACCID"
  hr
  say ""
  say "   URL:  http://localhost:${PORT}"
  say "   Data: $(pwd)/data"
  say ""

  # Log server output to home directory too
  SERVER_LOG="$HOME/accid_server_output.log"
  say "   Server output: $SERVER_LOG"

  "$ACCID_EXEC" > "$SERVER_LOG" 2>&1 &
  SERVER_PID=$!
  echo "SERVER_PID=$SERVER_PID" > "$PID_FILE"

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
    say "   ✅ Running (PID: $SERVER_PID)"
  else
    say "   ❌ Failed to start"
    say ""
    say "Check logs:"
    say "  tail -f $SERVER_LOG"
    say "  tail -f $LOG_FILE"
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
  say ""
  say "🌐 Opening ${url}"

  case "$OSTYPE" in
    darwin*)
      open "$url"
      ;;
    linux*)
      if command -v xdg-open >/dev/null 2>&1; then
        xdg-open "$url" >/dev/null 2>&1 &
      else
        say "   ➡️  Open manually: $url"
      fi
      ;;
  esac
}

# -----------------------------
# Cleanup
# -----------------------------
cleanup() {
  echo
  hr
  say "🛑 Shutting down..."
  hr

  if [[ -f "$PID_FILE" ]]; then
    source "$PID_FILE" 2>/dev/null || true
  fi

  if [[ -n "${SERVER_PID:-}" ]]; then
    if kill -0 "$SERVER_PID" 2>/dev/null; then
      say "   Stopping (PID: $SERVER_PID)..."
      kill -TERM "$SERVER_PID" 2>/dev/null || true

      for i in {1..10}; do
        if ! kill -0 "$SERVER_PID" 2>/dev/null; then
          break
        fi
        sleep 0.5
      done

      if kill -0 "$SERVER_PID" 2>/dev/null; then
        kill -9 "$SERVER_PID" 2>/dev/null || true
      fi

      wait "$SERVER_PID" 2>/dev/null || true
      say "   ✓ Stopped"
    fi
  fi

  rm -f "$PID_FILE"
  say ""
  say "👋 Goodbye!"
  say ""
}

trap cleanup EXIT INT TERM

# ============================================================================
# MAIN
# ============================================================================

clear
hr
say "🚀 ACCID Project Generator"
hr
say ""
say "Config:"
say "  • Port: $PORT"
say "  • Platform: $OSTYPE"
say ""
hr

check_already_running
load_env
check_project_files
start_app
open_url "http://localhost:${PORT}"

say ""
hr
say "✨ Running! Press Ctrl+C to stop"
hr

wait "$SERVER_PID"
