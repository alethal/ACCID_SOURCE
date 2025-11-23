#!/usr/bin/env python3
# ============================================================================
# KILL PORT - Always start fresh
# ============================================================================
import sys
import os
import subprocess
import time

PORT = int(os.getenv("PORT", "9847"))

print()
print("="*60)
print("  ACCID - Automated Code Creation, Integration & Deployment")
print("="*60)
print()
print(f"🔄 Clearing port {PORT}...")

# Just kill it - don't ask questions
try:
    if sys.platform == "darwin":
        subprocess.run(["lsof", "-ti", f":{PORT}"],
                      capture_output=True, text=True, timeout=5,
                      stdout=subprocess.PIPE)
        subprocess.run(f"lsof -ti :{PORT} | xargs kill -9",
                      shell=True, capture_output=True, timeout=5)
        time.sleep(1)
except:
    pass  # Don't care if it failed

print(f"✅ Port ready")
print()

# ============================================================================
# HEAVY IMPORTS
# ============================================================================
import webbrowser
import socket
import threading
import asyncio
import json
import shlex
import uuid
import re
import shutil
import base64
import hashlib
import tarfile
import tempfile
import platform
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, Optional, List, Union
from contextlib import contextmanager

from fastapi import FastAPI, Request, Form, Body, Query, HTTPException, UploadFile, File
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel
import urllib.parse
import urllib.error
import httpx
import io

from validation import ACCIDValidator
from utilities import ACCIDUtilities
from backup_export import create_backup_export_manager
from waypoint_universe import WaypointUniverse

# Fix stdout/stderr for PyInstaller (only needed for Windows dev)
if sys.platform == 'win32' and not getattr(sys, 'frozen', False):
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

print("✅ Modules loaded")

# Tutorial Builder - Integrated directly in app.py
TUTORIAL_AVAILABLE = True
print("✅ Tutorial builder ready")
print("✅ Waypoint Universe ready")


# Vars from Python
DEV_MODE = os.getenv("DEV_MODE", "false").lower() in ("true", "1", "yes")


# ============================================================================
# DROPBOX OAUTH INTEGRATION
# ============================================================================
DROPBOX_AUTH_URL = "https://www.dropbox.com/oauth2/authorize"
DROPBOX_TOKEN_URL = "https://api.dropboxapi.com/oauth2/token"
DROPBOX_SCOPES = "files.metadata.read files.content.read account_info.read sharing.write"

# Shared Dropbox app key (for quick start) and its limits
SHARED_DROPBOX_APP_KEY = "995fvgsc1mgahec"
MAX_IMAGES_SHARED_KEY = 12  # Limit for shared key usage
MAX_IMAGES_OWN_KEY = 999    # Effectively unlimited for user's own key

_pkce_store: Dict[str, Dict] = {}

def _read_dropbox_app_key(dev_project: Optional[str] = None) -> Optional[str]:
    """Resolve Dropbox app key from project-specific, ENV, or .accid/security/ location."""
    import os

    # 1. Check for project-specific key first (highest priority for custom keys)
    if dev_project:
        project_key_path = DATA / dev_project / "keys" / "dropbox_app_key.txt"
        if project_key_path.exists():
            try:
                key = project_key_path.read_text(encoding="utf-8").strip().replace('\n', '').replace('\r', '')
                if key:
                    return key
            except Exception:
                pass

    # 2. Check environment variable
    key = os.environ.get("DROPBOX_APP_KEY")
    if key:
        return key.strip()

    # 3. Check global .accid/security/ location
    key_path = DATA_ROOT / ".accid" / "security" / "dropbox_app_key.txt"
    if key_path.exists():
        try:
            return key_path.read_text(encoding="utf-8").strip().replace('\n', '').replace('\r', '')
        except Exception:
            pass

    # 4. Fallback to shared key
    return None

def _is_using_shared_dropbox_key() -> bool:
    """Check if the current app key is the shared ACCID key"""
    current_key = _read_dropbox_app_key()
    return current_key == SHARED_DROPBOX_APP_KEY if current_key else False

def _get_max_images_limit() -> int:
    """Get the max images limit based on whether using shared or own key"""
    return MAX_IMAGES_SHARED_KEY if _is_using_shared_dropbox_key() else MAX_IMAGES_OWN_KEY

def _dropbox_tokens_path(dev_project: str) -> Path:
    return DATA / dev_project / "keys" / "tokens" / "dropbox_tokens.json"

def _pkce_pair() -> tuple[str, str]:
    import os, hashlib
    verifier = base64.urlsafe_b64encode(os.urandom(32)).decode().rstrip("=")
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    return verifier, challenge

def _save_tokens(dev_project: str, tokens: dict):
    p = _dropbox_tokens_path(dev_project)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(tokens, indent=2, ensure_ascii=False), encoding='utf-8')

def _load_tokens(dev_project: str) -> Optional[dict]:
    p = _dropbox_tokens_path(dev_project)
    if p.exists():
        try:
            return json.loads(p.read_text(encoding='utf-8'))
        except Exception:
            return None
    return None

def _now_ts() -> int:
    #import time
    return int(time.time())

def _get_access_token(dev_project: str) -> Optional[str]:
    app_key = _read_dropbox_app_key()
    if not app_key:
        return None
    tok = _load_tokens(dev_project)
    if not tok:
        return None
    if tok.get("expires_at", 0) - 60 > _now_ts():
        return tok.get("access_token")
    # refresh
    try:
        data = urllib.parse.urlencode({
            "grant_type": "refresh_token",
            "refresh_token": tok.get("refresh_token"),
            "client_id": app_key,
        }).encode()
        req = urllib.request.Request(DROPBOX_TOKEN_URL, data=data)
        with urllib.request.urlopen(req, timeout=20) as resp:
            j = json.loads(resp.read().decode())
        new_tok = tok
        new_tok["access_token"] = j.get("access_token")
        new_tok["expires_at"] = _now_ts() + int(j.get("expires_in", 14400))
        _save_tokens(dev_project, new_tok)
        return new_tok.get("access_token")
    except Exception:
        return None

# ============================================================================
# GALLERY CONFIGURATION FUNCTIONS
# ============================================================================
async def configure_gallery_template(config, source_dir: Path):
    """Configure Gallery template with project settings (no-op if template already contains metadata)."""
    dev_project = config.dev_project

    # If the template already includes gallery-data.json, skip writing
    gallery_file = source_dir / "gallery-data.json"
    if gallery_file.exists():
        log_message(dev_project, " Gallery metadata present in template")
        return

    # Create minimal gallery metadata once
    gallery_metadata = {
        "dev_project": config.dev_project,
        "dev_project": config.dev_project,
        "gallery_type": "standard",
        "created_at": datetime.now().isoformat(),
        "available_templates": ["timeline", "mystery-dots", "grid-gallery"],
        "default_template": "timeline",
        "photos": [],
        "locations": {},
        "dropbox_connected": False,
        "gitlab_info": {
            "host": config.gitlab_host,
            "path": config.gitlab_path,
            "staging_url": config.staging_url,
            "prod_url": config.prod_url,
        },
    }
    with open(gallery_file, 'w', encoding='utf-8') as f:
        json.dump(gallery_metadata, f, indent=2, ensure_ascii=False)
    log_message(dev_project, " Gallery metadata created")

def _find_gallery_data_file(project_data: dict) -> Optional[Path]:
    """Helper: resolve gallery-data.json from common locations within source_dir"""
    source_dir = Path(project_data.get("source_dir", ""))
    candidates = [
        source_dir / "gallery-data.json",
        source_dir / "src" / "gallery-data.json",
        source_dir / "dist" / "gallery-data.json",
    ]
    for p in candidates:
        if p.exists():
            return p
    return None



# ============================================================================
# GALLERY TEMPLATE GENERATORS - DEPRECATED
# ============================================================================
# OLD server-side template generators removed - now using client-side export system
# Templates are served from the accid_gallery_multi_project_source/dist/ directory
# Export functionality is handled by gallery_export.js for CORS-free standalone galleries
# REMOVED: generate_timeline_gallery_html() - see client-side system

# REMOVED: All old template generators - see client-side system
# - generate_mystery_dots_gallery_html()
# - generate_grid_gallery_html()
# - generate_default_gallery_html()

# ============================================================================
# PATH CONFIGURATION - PyInstaller Compatible
# ============================================================================

# ============================================================================
# 2. APP CONFIGURATION (Cross-Platform + PyInstaller Support)
# ============================================================================

    """
    Determine where ACCID stores runtime data.

    PyInstaller mode: Launcher sets working dir to ACCID_SINGLE/, use cwd
    Development mode: Use script location

    - Default: self-contained (inside the repo)
    - If ACCID_SELF_CONTAINED=false  use system app-data paths
    """
def get_code_root() -> Path:
    """Where ACCID code lives (templates, static, executables) - always with the app"""
    if getattr(sys, 'frozen', False):
        return Path(sys._MEIPASS)  # PyInstaller temp extraction directory
    else:
        return Path(__file__).parent.resolve()

def get_data_root() -> Path:
    """Where ACCID stores user data (projects, config, etc.)"""
    if os.getenv("ACCID_SELF_CONTAINED", "false").lower() in ("1","true","yes"):
        return get_code_root()  # Self-contained: data with code



    # Separate data location for system installs
    system = platform.system()
    home = Path.home()
    if system == "Darwin":
        return home / "Library" / "Application Support" / "ACCID"
    elif system == "Windows":
        return Path(os.getenv("LOCALAPPDATA", home / "AppData" / "Local")) / "ACCID"
    else:
        return home / ".accid"


        # --- Helper function ---
def _mkdir_safe(path: Path) -> Path:
    """Create directory if it doesn't exist, return the path"""
    path.mkdir(parents=True, exist_ok=True)
    return path

# --- Active configuration ---
CODE_ROOT = get_code_root()
DATA_ROOT = get_data_root()

TEMPLATES = CODE_ROOT / "templates"
STATIC = CODE_ROOT / "static"
DATA = _mkdir_safe(DATA_ROOT / "data")

# Time machine / change tracking also goes in DATA_ROOT
CHANGE_TRACKING = _mkdir_safe(DATA_ROOT / "change_tracking")

print(f" CODE ROOT:  {CODE_ROOT}")
print(f" DATA ROOT:  {DATA_ROOT}")
print(f" TEMPLATES:  {TEMPLATES}")
print(f" STATIC:     {STATIC}")
print(f" TRACKING:   {CHANGE_TRACKING}")

#_mkdir_safe(DATA_ROOT / ".accid" / "security")

# ============================================================================
# WAYPOINT UNIVERSE INITIALIZATION
# ============================================================================
UNIVERSE_DIR = DATA / "waypoint-universe"
UNIVERSE_DIR.mkdir(exist_ok=True)
waypoint_universe = WaypointUniverse(UNIVERSE_DIR)
print(f" Waypoint Universe initialized at {UNIVERSE_DIR}")

# ============================================================================
# BETA TESTER HOOKS (easy to remove later!)
# ============================================================================
try:
    from beta_tester import init_beta_tester
    beta_tester = init_beta_tester(DATA_ROOT)
except ImportError:
    beta_tester = None  # No beta tester module

# Generate unique session ID on server startup (for tester banner reset)
import uuid
SERVER_SESSION_ID = str(uuid.uuid4())
print(f" Server session: {SERVER_SESSION_ID[:8]}...")

app = FastAPI(title="Project Generator")

# Cache-busting middleware for development
@app.middleware("http")
async def add_no_cache_headers(request: Request, call_next):
    response = await call_next(request)

    # In dev mode, prevent caching of JS/CSS/HTML/JSON files
    if DEV_MODE:
        path = request.url.path.lower()
        # Check if it's a file that should not be cached
        if any(path.endswith(ext) for ext in ['.js', '.css', '.html', '.json']):
            response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, max-age=0"
            response.headers["Pragma"] = "no-cache"
            response.headers["Expires"] = "0"

    return response

app.mount("/static", StaticFiles(directory=str(STATIC)), name="static")
app.mount("/files", StaticFiles(directory=str(DATA), html=False), name="files")

# Tutorial Builder - Routes integrated directly in main app
# Tutorial API endpoints are defined in the TUTORIAL API ENDPOINTS section below
print(" Tutorial builder routes integrated in main app")

# Jinja2 Templates Configuration
templates = Jinja2Templates(directory=str(TEMPLATES))

# Add custom Jinja2 globals for cache-busting
def get_file_version(file_path: str, project_dir: Path = None) -> str:
    """Get file modification time for cache-busting. Returns timestamp or 'dev' if file not found."""
    try:
        if project_dir:
            full_path = project_dir / file_path
        else:
            full_path = Path(file_path)

        if full_path.exists():
            return str(int(full_path.stat().st_mtime))
        else:
            return "dev"
    except:
        return "dev"

templates.env.globals['file_version'] = get_file_version

# Global State
projects: Dict[str, Dict[str, Any]] = {}
logs: Dict[str, List] = {}

# Encryption imports removed - encryption system eliminated for security reasons

# ============================================================================
# STEP 2:  BLOTTERBUILDER CLASS
# ============================================================================

class BlotterBuilder:
    """
    Clean BlotterBuilder - Creates complete project configuration
    100% compatible with your existing ProjectConfig interface
    """

    def __init__(self, root_dir: Path, port: int = 9847):
        self.root_dir = Path(root_dir)
        self.port = port
        self.data_dir = self.root_dir / "data"
        self.base_config = self._load_or_create_base_config()

    def _load_or_create_base_config(self) -> Dict[str, Any]:
        """Load or create base system configuration"""
        base_config_file = self.root_dir / "accid_base_config.json"

        if base_config_file.exists():
            with open(base_config_file, 'r', encoding='utf-8') as f:
                return json.load(f)

        # Create base config with system defaults
        base_config = {
            "accid_version": "2.0",
            "accid_port": str(self.port),
            "accid_host": "localhost",
            "accid_dir": str(self.root_dir),
            "node_version_recommended": "20",
            "package_manager_default": "npm",
            "trip_suffix": "_trip",
            "os_type": os.name,
            "current_user": os.getenv("USER", "unknown"),
            "hostname": socket.gethostname(),
            "base_config_created": datetime.now().isoformat()
        }

        with open(base_config_file, 'w', encoding='utf-8') as f:
            json.dump(base_config, f, indent=2, ensure_ascii=False)

        print(f" Created base config: {base_config_file}")
        return base_config

    def build_project_blotter(self, form_data: Dict[str, Any]) -> Dict[str, Any]:
        """Build complete project blotter - single source of truth"""

        # Start with base config
        blotter = self.base_config.copy()

        # Add user data
        user_data = self._extract_user_data(form_data)
        blotter.update(user_data)

        # Calculate all paths and values
        calculated = self._calculate_project_values(blotter)
        blotter.update(calculated)

        # Add metadata
        blotter.update({
            "blotter_version": "2.0",
            "created_at": datetime.now().isoformat(),
            "last_modified": datetime.now().isoformat(),
            "status": "initialized"
        })

        return blotter

    def _extract_user_data(self, form_data: Dict[str, Any]) -> Dict[str, Any]:
        """Extract form data - compatible field names"""

        user_data = {}

        print(f" FORM DEBUG: Raw form_data keys: {list(form_data.keys())}")
        print(f" FORM DEBUG: projectName value: '{form_data.get('projectName', 'NOT_FOUND')}'")
        print(f" FORM DEBUG: devProject value: '{form_data.get('devProject', 'NOT_FOUND')}'")

        # Save projectName as project_name (user's display name)
        if "projectName" in form_data:
            user_data["project_name"] = str(form_data["projectName"]).strip()
            print(f" FORM DEBUG: Set project_name='{user_data['project_name']}')")
        if "projectType" in form_data:
            user_data["project_type"] = str(form_data["projectType"]).strip()
        # Use cleaned devProject from frontend (no re-cleaning)
        if "devProject" in form_data:
            user_data["dev_project"] = str(form_data["devProject"]).strip()
            print(f" FORM DEBUG: Set dev_project='{user_data['dev_project']}')")
        if "gitlabHost" in form_data:
            user_data["gitlab_host"] = str(form_data["gitlabHost"]).strip()
        if "gitlabUser" in form_data:
            user_data["gitlab_user"] = str(form_data["gitlabUser"]).strip()
        if "gitlabGroup" in form_data:
            user_data["gitlab_group"] = str(form_data["gitlabGroup"]).strip()
        if "stagingProject" in form_data:
            user_data["staging_project"] = str(form_data["stagingProject"]).strip()
        if "stagingUrl" in form_data:
            user_data["staging_url"] = str(form_data["stagingUrl"]).strip()
        if "prodProject" in form_data:
            user_data["prod_project"] = str(form_data["prodProject"]).strip()
        if "prodUrl" in form_data:
            user_data["prod_url"] = str(form_data["prodUrl"]).strip()
        if "repoType" in form_data:
            user_data["repo_type"] = str(form_data["repoType"]).strip()
        if "gitRemote" in form_data:
            user_data["git_remote"] = str(form_data["gitRemote"]).strip()
        if "ownerEmail" in form_data:
            user_data["owner_email"] = str(form_data["ownerEmail"]).strip()


        # localhost.run fields - always populate with free defaults, allow user input to overwrite

        # Set FREE localhost.run defaults for everyone
        user_data["lhrun_account_type"] = "free"
        user_data["lhrun_user"] = "nokey"
        user_data["lhrun_share_mode"] = "live"  # Default to live mode
        user_data["lhrun_live_url"] = "yourapp.localhost.run (auto-generated)"
        user_data["lhrun_built_url"] = "yourapp.localhost.run (auto-generated)"
        user_data["lhrun_live_command"] = "ssh -R 80:localhost:5173 nokey@localhost.run"
        user_data["lhrun_built_command"] = "ssh -R 80:localhost:9847 nokey@localhost.run"

        # Allow user input to overwrite defaults
        if "lhrunSubdomain" in form_data:
            user_data["lhrun_sub_domain"] = str(form_data["lhrunSubdomain"]).strip()
        if "lhrunCustomDomain" in form_data:
            user_data["lhrun_custom_domain"] = str(form_data["lhrunCustomDomain"]).strip()
        if "lhrunShareMode" in form_data:
            user_data["lhrun_share_mode"] = str(form_data["lhrunShareMode"]).strip()

        # User-configured preview content overwrites defaults
        if "lhrunLiveUrl" in form_data:
            user_data["lhrun_live_url"] = str(form_data["lhrunLiveUrl"]).strip()
        if "lhrunBuiltUrl" in form_data:
            user_data["lhrun_built_url"] = str(form_data["lhrunBuiltUrl"]).strip()
        if "lhrunLiveCommand" in form_data:
            user_data["lhrun_live_command"] = str(form_data["lhrunLiveCommand"]).strip()
        if "lhrunBuiltCommand" in form_data:
            user_data["lhrun_built_command"] = str(form_data["lhrunBuiltCommand"]).strip()

        # Advanced user settings overwrite defaults
        if "lhrunAccountType" in form_data:
            user_data["lhrun_account_type"] = str(form_data["lhrunAccountType"]).strip()
        if "lhrunUser" in form_data:
            user_data["lhrun_user"] = str(form_data["lhrunUser"]).strip()
        if "lhrunOriginalCommand" in form_data:
            user_data["lhrun_original_command"] = str(form_data["lhrunOriginalCommand"]).strip()

        # Set defaults
        user_data.setdefault("git_remote", "origin")
        user_data.setdefault("node_version", "18")
        user_data.setdefault("package_manager", "npm")
        user_data.setdefault("repo_type", "personal")

        # Auto-generate owner email if not provided
        if not user_data.get("owner_email"):
            gh = (user_data.get('gitlab_host') or '').strip()
            gu = (user_data.get('gitlab_user') or '').strip()
            if gh and gu:
                user_data["owner_email"] = f"{gu}@{gh}"

        return user_data

    def _calculate_project_values(self, blotter: Dict[str, Any]) -> Dict[str, Any]:
        """Calculate all project paths and derived values"""

        dev_project = blotter.get("dev_project", "")
        print(f" CALC DEBUG: Got dev_project from blotter='{dev_project}'")

        if not dev_project:
                raise ValueError("dev_project is required - user must restart signup")

        # Clean dev_project to create dev_project (if not already provided)
        dev_project = blotter.get("dev_project")
        staging_project = blotter.get("staging_project")
        prod_project = blotter.get("prod_project")
        if not dev_project:
            dev_project = self._clean_dev_project(dev_project)
            #Handle collisions with existing projects
            dev_project = self._ensure_unique_dev_project(dev_project)

        staging_project = dev_project + "-staging"
        prod_project = dev_project + "-prod"

        calculated = {
            # Core identity
            # Keep original display name unchange#
            "dev_project": dev_project,

            # Technical names (cleaned)
            "dev_project": dev_project,
            "staging_project": staging_project,
            "prod_project": prod_project,

             # Use dev_project for all paths and technical references
            "dev_project": dev_project,
            # All directory paths (compatible with get_project_paths)
            "project_dir": str(self.data_dir / dev_project),
            "keys_dir": str(self.data_dir / dev_project / "keys"),
            "config_dir": str(self.data_dir / dev_project / "config"),
            "environment_dir": str(self.data_dir / dev_project / "environment"),
            "source_dir": str(self.data_dir / dev_project / "source"),

            # Trip folder (your concept)
            "trip_folder": f"{dev_project}_trip",
            "trip_dir": str(self.data_dir / f"{dev_project}_trip"),

            # URLs
            "preview_url": f"http://{dev_project}.localhost:{self.port}/",
            "dashboard_url": f"/project/{dev_project}",

            # File paths
            "ssh_config_path": str(self.data_dir / dev_project / "config" / "ssh_config"),
            "project_file": str(self.data_dir / f"{dev_project}_trip" / "project.json"),
            "blotter_file": str(self.data_dir / dev_project / f"accid_blotter.json"),

            # GitLab logic (your existing logic)
            "gitlab_path": blotter.get("gitlab_group") or blotter.get("gitlab_user", ""),
            "repo_url": f"git@{blotter.get('gitlab_host', '')}:{blotter.get('gitlab_group') or blotter.get('gitlab_user', '')}/{blotter.get('dev_project', '')}.git"
        }

        return calculated

    def _clean_dev_project(self, dev_project: str) -> str:
        """Generate clean folder name - your existing logic"""
        import re

        print(f" CLEAN DEBUG: Input dev_project='{dev_project}'")

        dev_project = dev_project.lower().strip()
        print(f" CLEAN DEBUG: After lower/strip='{dev_project}'")

        dev_project = re.sub(r'[^\w-]', '-', dev_project)
        print(f" CLEAN DEBUG: After char replacement='{dev_project}'")

        dev_project = re.sub(r'-+', '-', dev_project)
        print(f" CLEAN DEBUG: After dash collapse='{dev_project}'")

        dev_project = dev_project.strip('-')
        print(f" CLEAN DEBUG: After strip dash='{dev_project}'")

        if not dev_project:
            dev_project = "project-no-name"
            print(f" CLEAN DEBUG: Used fallback name='{dev_project}'")

        print(f" CLEAN DEBUG: Final result='{dev_project}'")
        return dev_project

    def _ensure_unique_dev_project(self, dev_project: str) -> str:
        """Check for collisions against both filesystem and project registry"""

        def name_exists(name: str) -> bool:
            # Check filesystem
            if (self.data_dir / name).exists():
                return True

            # Check project registry
            try:
                registry = load_project_registry()
                if name in registry.get("projects", {}):
                    return True
            except Exception:
                pass  # If registry doesn't exist or can't be read, just check filesystem

            return False

        # If name is unique, return as-is
        if not name_exists(dev_project):
            return dev_project

        # Find unique name by adding counter
        counter = 2
        while name_exists(f"{dev_project}-{counter}"):
            counter += 1

        return f"{dev_project}-{counter}"


    # should this be FURTHER DOWN script?
    def save_project_blotter(self, blotter: Dict[str, Any]) -> Path:
        """Save the complete blotter to project folder"""

        project_dir = Path(blotter["project_dir"])
        project_dir.mkdir(parents=True, exist_ok=True)
        # UPDATE to only use accid_blotter.json
        #blotter_file = project_dir / f"{blotter['folder_name']}_blotter.json"
        blotter_file = project_dir / f"accid_blotter.json"
        with open(blotter_file, 'w', encoding='utf-8') as f:
            json.dump(blotter, f, indent=2 , ensure_ascii=False)

        print(f" Saved project blotter: {blotter_file}")
        return blotter_file

# ============================================================================
# FUNCTIONAL UTILITIES - .micro-dot, add_to_recent_projects, add_to_trashed_projects, remove_trashed_project, update_blotter_trash_status
# ============================================================================

def read_micro_dot() -> Dict[str, Any]:
    """Read and parse .micro-dot file, with backwards compatibility"""
    micro_dot_file = DATA_ROOT / ".micro-dot"

    # Default structure
    default_state = {
        "current_project": None,
        "trashed_projects": [],
        "user_preferences": {
            "default_project_type": "react",
            "auto_preview": True,
            "show_debug_logs": False
        },
        "recent_projects": [],
        "project_favorites": [],
        "last_cleanup": None,
        "accid_version": "1.0.0"
    }

    if not micro_dot_file.exists():
        return default_state

    try:
        content = micro_dot_file.read_text(encoding='utf-8').strip()

        # Backwards compatibility: if it's just a project name, convert it
        if content and not content.startswith('{'):
            default_state["current_project"] = content
            default_state["recent_projects"] = [content]
            return default_state

        # Parse JSON
        if content:
            parsed = json.loads(content)
            # Merge with defaults to handle missing keys
            for key, value in default_state.items():
                if key not in parsed:
                    parsed[key] = value
            return parsed

        return default_state

    except Exception as e:
        print(f" Error reading .micro-dot: {e}")
        return default_state

def write_micro_dot(state: Dict[str, Any]) -> bool:
    """Write state to .micro-dot file"""
    try:
        micro_dot_file = DATA_ROOT / ".micro-dot"
        with open(micro_dot_file, 'w', encoding='utf-8') as f:
            json.dump(state, f, indent=2 , ensure_ascii=False)
        return True
    except Exception as e:
        print(f" Error writing .micro-dot: {e}")
        return False

def add_to_recent_projects(dev_project: str, max_recent: int = 10) -> None:
    """Add project to recent list (most recent first)"""
    state = read_micro_dot()
    recent = state.get("recent_projects", [])

    # Remove if already exists
    if dev_project in recent:
        recent.remove(dev_project)

    # Add to front
    recent.insert(0, dev_project)

    # Limit size
    state["recent_projects"] = recent[:max_recent]
    write_micro_dot(state)

def add_trashed_project(dev_project: str, display_name: str, trash_path: str) -> None:
    """Add project to trash tracking"""
    state = read_micro_dot()
    trashed = state.get("trashed_projects", [])

    # Remove if already exists (avoid duplicates)
    trashed = [item for item in trashed if item.get("dev_project") != dev_project]

    # Add new trash entry
    trashed.append({
        "dev_project": dev_project,
        "name": display_name,
        "trashed_at": datetime.now().isoformat(),
        "trash_path": trash_path
    })

    state["trashed_projects"] = trashed
    write_micro_dot(state)

def remove_trashed_project(dev_project: str) -> None:
    """Remove project from trash tracking (when restored or permanently deleted)"""
    state = read_micro_dot()
    trashed = state.get("trashed_projects", [])

    # Remove the project
    trashed = [item for item in trashed if item.get("dev_project") != dev_project]

    state["trashed_projects"] = trashed
    write_micro_dot(state)

def update_blotter_trash_status(project_dir: Path, status: str, **extra_fields) -> bool:
    """Update trash status in project blotter"""
    dev_project = project_dir.name
    blotter_file = project_dir / f"accid_blotter.json"

    if not blotter_file.exists():
        return False

    try:
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        # Update trash status
        blotter["trash-status"] = status

        # Add timestamp and extra fields
        if status == "trashed":
            blotter["trashed-at"] = datetime.now().isoformat()
        elif status == "active":
            blotter["restored-at"] = datetime.now().isoformat()
            blotter.pop("trashed-at", None)  # Remove trashed timestamp

        # Add any extra fields
        blotter.update(extra_fields)

        # Add to trash history
        if "trash-history" not in blotter:
            blotter["trash-history"] = []

        blotter["trash-history"].append({
            "action": status,
            "timestamp": datetime.now().isoformat()
        })

        # Write back
        with open(blotter_file, 'w', encoding='utf-8') as f:
            json.dump(blotter, f, indent=2 , ensure_ascii=False)

        return True

    except Exception as e:
        print(f" Error updating blotter trash status: {e}")
        return False

# GETTING # of TRASHED ITEMS

def project_is_trashed(p: dict) -> bool:
    if p.get("is_trashed") is True:
        return True
    status = str(p.get("trash_status") or p.get("trash-status") or "").strip().lower()
    return status == "trashed"

@app.get("/api/projects/trashed")
async def get_trashed_projects():
    """Get trashed projects"""
    try:
        registry = load_project_registry()
        all_projects = list(registry.get("projects", {}).values())
        trashed = [p for p in all_projects if project_is_trashed(p)]
        # keep your existing response shape
        return JSONResponse({"trash_items": trashed, "count": len(trashed)})
    except Exception as e:
            return JSONResponse({"error": str(e)}, status_code=500)


# ============================================================================
# 4: COMPATIBILITY WRAPPER - MAKES BLOTTER WORK WITH YOUR EXISTING CODE
# ============================================================================

class BlotterProjectConfig:
    """
    Compatibility wrapper - makes BlotterBuilder work with your existing functions
    Provides the exact same interface as your original ProjectConfig
    """

    def __init__(self, form_data: dict):
        # Create blotter using BlotterBuilder
        builder = BlotterBuilder(DATA_ROOT, PORT)
        self.blotter = builder.build_project_blotter(form_data)
        builder.save_project_blotter(self.blotter)

        # Validate required fields
        self._validate()

        # Expose attributes for compatibility with your existing code
        self.dev_project = self.blotter.get("dev_project", "")
        self.project_type = self.blotter.get("project_type", "")
        self.dev_project = self.blotter.get("dev_project", "")
        self.gitlab_host = self.blotter.get("gitlab_host", "")
        self.gitlab_user = self.blotter.get("gitlab_user", "")
        self.owner_email = self.blotter.get("owner_email", "")
        self.dev_project = self.blotter.get("dev_project", "")
        self.staging_project = self.blotter.get("staging_project", "")
        self.prod_project = self.blotter.get("prod_project", "")
        self.staging_url = self.blotter.get("staging_url", "")
        self.prod_url = self.blotter.get("prod_url", "")
        self.repo_type = self.blotter.get("repo_type", "personal")
        self.git_remote = self.blotter.get("git_remote", "origin")
        self.gitlab_group = self.blotter.get("gitlab_group", "")
        self.node_version = self.blotter.get("node_version", "20")
        self.package_manager = self.blotter.get("package_manager", "npm")
        self.dev_project = self.blotter.get("dev_project", "")
        self.trip_dir = self.blotter.get("trip_dir", "")

    def _validate(self):
        """Validate required fields"""
        required = ["dev_project", "project_type"]

        # Only require GitLab fields if GitLab host is specified
        gitlab_host = self.blotter.get("gitlab_host", "").strip()
        if gitlab_host and gitlab_host != "":
            required.append("gitlab_user")

        missing = [field for field in required if not self.blotter.get(field)]
        if missing:
            raise ValueError(f"Missing required fields: {missing}")

        if self.blotter.get("project_type") not in ["react", "html", "gallery", "tutorial"]:
            raise ValueError(f"Invalid project type: {self.blotter.get('project_type')}")

    @property
    def gitlab_path(self) -> str:
        """Get GitLab namespace (group or user)"""
        return self.blotter.get("gitlab_path", "")

    @property
    def repo_url(self) -> str:
        """Get SSH repository URL"""
        return self.blotter.get("repo_url", "")

    def to_dict(self) -> dict:
        """Convert to dictionary - returns the full blotter"""
        return self.blotter.copy()

# ============================================================================
# 5. LOG MESSAGES
# ============================================================================

def log_message(dev_project: str, message: str, status: str = "info"):
    """Add a log message for a project"""
    if dev_project not in logs:
        logs[dev_project] = []

    log_entry = {
        "message": message,
        "status": status,
        "timestamp": datetime.now().isoformat()
    }

    logs[dev_project].append(log_entry)

    # Also log to console with better formatting
    status_icon = {"info": "", "error": "", "warning": ""}.get(status, "")
    print(f"{status_icon} [{dev_project}] {message}")

# ============================================================================
# 6. RUN COMMAND
# ============================================================================

async def run_command(cmd: str, cwd: Path = None, timeout: int = 30) -> tuple[bool, str]:
    """Run a shell command and return success status and output"""
    try:
        process = await asyncio.wait_for(
            asyncio.create_subprocess_shell(
                cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
                cwd=str(cwd) if cwd else None
            ),
            timeout=timeout
        )
        stdout, _ = await process.communicate()
        output = stdout.decode('utf-8').strip()

        success = process.returncode == 0
        if not success:
            error_msg = f"Command failed (exit code {process.returncode}): {cmd}\nOutput: {output}"
            return False, error_msg

        return True, output

    except asyncio.TimeoutError:
        return False, f"Command timed out after {timeout}s: {cmd}"
    except Exception as e:
        return False, f"Command execution error: {cmd}\nError: {str(e)}"

# ============================================================================
# 7. GET PROJECT PATHS
# ============================================================================

def get_project_paths(dev_project: str) -> dict:
    """Get all project directory paths"""
    project_dir = DATA / dev_project
    return {
        "project_dir": project_dir,
        "keys_dir": project_dir / "keys",
        "config_dir": project_dir / "config",
        "environment_dir": project_dir / "environment",
        "source_dir": project_dir / "source",
        "trip_dir": DATA / f"{dev_project}_trip"
    }

# ============================================================================
# STEP 8: REPLACE YOUR PROJECTCONFIG CLASS WITH THIS SINGLE LINE:
# ============================================================================

# FIND your ProjectConfig class (around lines 350-430) and REPLACE THE ENTIRE CLASS with:

ProjectConfig = BlotterProjectConfig


# ============================================================================
# 9. ENCRYPTION FUNCTIONS - READY FOR PHASE 2
# ============================================================================


# ============================================================================
# ENCRYPTION SYSTEM REMOVED - PROVIDED FALSE SECURITY
# ============================================================================
# Password-based folder encryption was removed because:
# 1. Weak passwords make encryption easily breakable via brute force
# 2. Creates false sense of security - users think keys are protected when vulnerable
# 3. Better approaches: HSMs, OS keychain, agent-based systems, or keyless architecture
# 4. ACCID's keyless approach eliminates attack surface entirely
# See Linear ticket SPI-129 for detailed security analysis

# ============================================================================
# 8. PROJECT REGISTRY & DASHBOARD MANAGEMENT
# ============================================================================

def rebuild_registry_from_blotters() -> dict:
    """Rebuild project registry by scanning all project blotter files in /data/

    Scans filesystem for accid_blotter.json files and rebuilds the registry.
    Uses blotter data as single source of truth for project metadata and trash status.
    """
    print(" Rebuilding registry from project blotter files...")

    registry = {
        "projects": {},
        "total_projects": 0,
        "stats": {
            "active": 0,
            "trashed": 0
        },
        "created_at": datetime.now().isoformat(),
        "updated_at": datetime.now().isoformat(),
        "accid_version": "2.0"
    }

    if not DATA.exists():
        print("  /data/ directory not found - creating empty registry")
        return registry

    # Scan all directories in /data/ for accid_blotter.json files
    rebuilt_count = 0
    for item in DATA.iterdir():
        if not item.is_dir() or item.name.endswith('_trip') or item.name.startswith('.'):
            continue

        blotter_file = item / "accid_blotter.json"
        if not blotter_file.exists():
            print(f"     No blotter found for {item.name} - skipping")
            continue

        try:
            with open(blotter_file, 'r', encoding='utf-8') as f:
                blotter_data = json.load(f)

            dev_project = blotter_data.get("dev_project", item.name)

            # GHOST CHECK: Only add if _trip folder exists (deployed project)
            trip_folder = DATA / f"{dev_project}_trip"
            if not trip_folder.exists():
                print(f"    GHOST detected: {dev_project} (no _trip folder) - skipping")
                continue

            # Add to registry (blotter is the source of truth)
            registry["projects"][dev_project] = blotter_data

            # Update stats - check both old and new trash field names
            trash_status = blotter_data.get('trash-status', 'active')
            is_trashed = (trash_status == 'trashed') or blotter_data.get('is_trashed', False)

            if is_trashed:
                registry["stats"]["trashed"] += 1
            else:
                registry["stats"]["active"] += 1

            rebuilt_count += 1
            trash_marker = "" if is_trashed else ""
            print(f"   {trash_marker} Loaded: {dev_project}")

        except Exception as e:
            print(f"    Failed to load blotter from {item.name}: {e}")
            continue

    registry["total_projects"] = len(registry["projects"])
    print(f" Rebuilt registry: {rebuilt_count} projects ({registry['stats']['active']} active, {registry['stats']['trashed']} trashed)")

    return registry

def save_project_registry(registry: dict = None):
    """Save registry to JSON file - SINGLE SOURCE OF TRUTH

    Args:
        registry: The registry dict to save. If None, builds from global projects cache (backward compatibility).
    """
    registry_file = DATA / "project_registry.json"

    # If no registry provided, build from global projects cache (backward compatibility)
    if registry is None:
        if registry_file.exists():
            with open(registry_file, 'r', encoding='utf-8') as f:
                registry = json.load(f)
        else:
            registry = {"projects": {}}

        # Update with current global projects cache
        for dev_project, project in projects.items():
            registry["projects"][dev_project] = {
                **project,
                "dashboard_url": project.get('preview_url', f"http://{dev_project}.localhost:{PORT}/"),
                "folder_path": str(DATA / project.get("dev_project", dev_project)),
                "last_accessed": project.get("last_accessed", project.get("created_at"))
            }

    # Update metadata
    registry.update({
        "updated_at": datetime.now().isoformat(),
        "accid_version": "2.0",
        "total_projects": len(registry.get("projects", {}))
    })

    # Write registry
    with open(registry_file, 'w', encoding='utf-8') as f:
        json.dump(registry, f, indent=2 , ensure_ascii=False)

    print(f" Updated project registry: {registry_file}")

# ============================================================================
# 9. CHECK PROJECT SERVER STATUS
# ============================================================================


def check_project_server_status(port: Optional[int]) -> bool:
    """Check if a project server is currently running"""
    if not port:
        return False

    try:
        import socket
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            result = s.connect_ex(('localhost', port))
            return result == 0
    except (OSError, socket.error):
        return False

# ============================================================================
# 10. LOAD PROJECT REGISTRY ENHANCED
# ============================================================================
def load_project_registry() -> dict:
    """Load and enhance project registry with blotter data and computed fields"""
    registry_file = DATA / "project_registry.json"

    if not registry_file.exists():
        # Auto-rebuild from blotter files if registry is missing
        print(" Registry file missing - rebuilding from project blotters...")
        registry = rebuild_registry_from_blotters()
        # Save the rebuilt registry
        with open(registry_file, 'w', encoding='utf-8') as f:
            json.dump(registry, f, indent=2 , ensure_ascii=False)
        print(f" Registry rebuilt and saved to {registry_file}")

    try:
        with open(registry_file, 'r', encoding='utf-8') as f:
            registry = json.load(f)

        # Enhance each project with additional computed data
        enhanced_projects = {}

        for dev_project, project_data in registry.get("projects", {}).items():
            project_dir = DATA / dev_project

            if not project_dir.exists():
                continue  # Skip projects that no longer exist

            # Get blotter info if it exists
            blotter_file = project_dir / f"accid_blotter.json"
            blotter_data = {}
            if blotter_file.exists():
                try:
                    with open(blotter_file, 'r', encoding='utf-8') as f:
                        blotter_data = json.load(f)
                except Exception:
                    pass

            # Calculate additional fields
            trip_dir = DATA / f"{dev_project}_trip"
            has_trip = trip_dir.exists()

            # Determine if project is ready/exportable
            # For gallery projects, files are in the source directory
            source_dir = project_dir / "source"
            if project_data.get("project_type") == "gallery" and source_dir.exists():
                check_dir = source_dir
            else:
                check_dir = project_dir

            package_json = check_dir / "package.json"
            index_html = check_dir / "index.html"
            node_modules = check_dir / "node_modules"

            if package_json.exists():
                is_ready = node_modules.exists()
                needs_install = not node_modules.exists()
            elif index_html.exists():
                is_ready = True
                needs_install = False
            else:
                is_ready = False
                needs_install = False

            # Calculate folder size
            try:
                folder_size = sum(f.stat().st_size for f in project_dir.rglob('*') if f.is_file())
            except Exception:
                folder_size = 0

            # Get trash status (check both old and new fields)
            trash_status = blotter_data.get('trash-status', 'active')
            is_trashed = (trash_status == 'trashed') or blotter_data.get('is_trashed', False)

            # Enhance the existing project data with new fields
            enhanced_data = {
                **project_data,  # Keep all existing fields

                # Core identification
                #'dev_project': dev_project,
                #'dev_project': dev_project,  # For backward compatibility

                # Status flags
                'is_ready': is_ready,
                'is_exportable': is_ready and not is_trashed,
                'is_deployable': is_ready and has_trip and not is_trashed,
                'is_trashed': is_trashed,
                'needs_install': needs_install,

                # Additional info
                'has_trip': has_trip,
                'trip_path': str(trip_dir) if has_trip else None,
                'folder_size': folder_size,
                'folder_size_mb': round(folder_size / (1024 * 1024), 2),
                'trash_status': trash_status,

                # Timestamps from blotter
                'trashed_at': blotter_data.get('trashed-at'),
                'created_at': blotter_data.get('created-at'),
                'last_modified': blotter_file.stat().st_mtime if blotter_file.exists() else project_dir.stat().st_mtime,

                # Preview URLs
                'preview_urls': {
                    'subdomain': f"http://{dev_project}.localhost:{PORT}/",
                    'path_based': f"http://localhost:{PORT}/p/{dev_project}/",
                },

                # Server status (keep your existing logic)
                # 'is_running': check_project_server_status(project_data.get('server_port'))
            }

            enhanced_projects[dev_project] = enhanced_data

        # Update registry with enhanced projects
        registry["projects"] = enhanced_projects

        # Calculate comprehensive stats
        all_projects = list(enhanced_projects.values())
        trashed_list = [p for p in all_projects if project_is_trashed(p)]
        registry["stats"] = {
            "total": len(all_projects),
            "active": len([p for p in all_projects if not p.get('is_trashed', False)]),
            "trashed": len([p for p in all_projects if p.get('is_trashed', False)]),
            "react": len([p for p in all_projects if p.get('project_type') == 'react']),
            "html": len([p for p in all_projects if p.get('project_type') == 'html']),
            "gallery": len([p for p in all_projects if p.get('project_type') == 'gallery']),
            "tutorial": len([p for p in all_projects if p.get('project_type') == 'tutorial']),
            "exportable": len([p for p in all_projects if p.get('is_exportable', False)]),
            "deployable": len([p for p in all_projects if p.get('is_deployable', False)]),
            "trips": len([p for p in all_projects if p.get('has_trip', False)]),
            "needs_install": len([p for p in all_projects if p.get('needs_install', False)]),
            "ready": len([p for p in all_projects if p.get('is_ready', False)]),
            "total_size_mb": round(sum(p.get('folder_size_mb', 0) for p in all_projects), 2)
        }

        # Keep backward compatibility
        registry["total_projects"] = registry["stats"]["total"]
        registry["trash_count"] = registry["stats"]["trashed"]
        return registry

    except Exception as e:
        print(f" Error loading project registry: {e}")
        return {"projects": {}, "total_projects": 0, "stats": {}}

# ============================================================================
# 11. SETUP PROJECT PREVIEW
# ============================================================================

async def setup_project_preview(config: ProjectConfig) -> bool:
    """Setup project preview via subdomain routing (no separate server needed)"""
    dev_project = config.dev_project

    # Store preview info
    projects[dev_project]["preview_url"] = f"http://{dev_project}.localhost:{PORT}/"
    projects[dev_project]["trip_folder"] = f"{dev_project}{TRIP_SUFFIX}"

    log_message(dev_project, f" Preview ready at {projects[dev_project]['preview_url']}")
    return True
# ============================================================================
# 13. GENERATE PROJECT DASHBOARD INTEGRATION
# ============================================================================

async def generate_project_dashboard_integration(config: ProjectConfig) -> bool:
    """Generate dashboard integration for the project"""
    dev_project = config.dev_project
    paths = get_project_paths(config.dev_project)
    source_dir = paths["source_dir"]

    # Create project metadata file
    project_meta = source_dir / "project_meta.json"
    meta_data = {
        "dev_project": config.dev_project,
        "project_type": config.project_type,
        "preview_url": projects[dev_project]["preview_url"],
        "created_at": datetime.now().isoformat(),
        "accid_parent": str(DATA_ROOT),
        "dev_project": config.dev_project,
        "dev_project": dev_project,
        "dashboard_features": {
            "has_admin": config.project_type == "react",
            "has_logs": True,
            "has_deployment": True,
            "has_git": projects[dev_project].get("git_status") == "configured"
        }
    }

    with open(project_meta, 'w', encoding='utf-8') as f:
        json.dump(meta_data, f, indent=2 , ensure_ascii=False)

    log_message(dev_project, " Dashboard integration created")
    return True



# ============================================================================
# 14. MIDDLEWARE
# ============================================================================

def dev_project_for(dev_project: str) -> str:
    return projects.get(dev_project, {}).get("dev_project", dev_project)

def copy_tree(src: Path, dst: Path):
    dst.mkdir(parents=True, exist_ok=True)
    shutil.copytree(src, dst, dirs_exist_ok=True)

TRIP_SUFFIX = "_trip"

def trip_dir_for(dev_project: str) -> Path:
    return DATA / f"{dev_project}{TRIP_SUFFIX}"

async def replace_current_project_placeholders(directory: Path, dev_project: str, project_type: str = None):
    """Replace CURRENT_PROJECT placeholder in HTML and JS files, and inject type-specific next steps HTML"""
    try:
        # Find all HTML and JS files
        for file_path in directory.rglob("*.html"):
            if file_path.is_file():
                content = file_path.read_text(encoding='utf-8')
                updated = False

                # First: Inject type-specific next steps HTML using placeholder divs (if project_type provided)
                if project_type and file_path.name == "index.html":
                    # Inject module loaders for HTML projects
                    modules_placeholder = f'<div id="accid-modules-loader_{project_type}"></div>'
                    if modules_placeholder in content:
                        modules_injection_file = CODE_ROOT / "static" / f"accid_modules_loader_injection_{project_type}.html"
                        if modules_injection_file.exists():
                            modules_html = modules_injection_file.read_text(encoding='utf-8')
                            content = content.replace(modules_placeholder, modules_html)
                            updated = True
                            print(f" Injected {project_type} module loaders into {file_path.relative_to(directory)}")
                        else:
                            print(f" Module loaders injection file not found: {modules_injection_file}")

                    # Look for project-type-specific placeholder
                    placeholder = f'<div id="accid-next-steps_{project_type}"></div>'
                    if placeholder in content:
                        # Load the type-specific injection HTML
                        injection_file = CODE_ROOT / "static" / f"accid_next_steps_injection_{project_type}.html"
                        if injection_file.exists():
                            next_steps_html = injection_file.read_text(encoding='utf-8')
                            # Replace the placeholder div with the injection HTML (still has CURRENT_PROJECT placeholders)
                            content = content.replace(placeholder, next_steps_html)
                            updated = True
                            print(f" Injected {project_type} next steps into {file_path.relative_to(directory)}")
                        else:
                            print(f" Next steps injection file not found: {injection_file}")

                # Second: Replace ALL CURRENT_PROJECT placeholders in one pass (original + injected content)
                if "CURRENT_PROJECT" in content:
                    content = content.replace("CURRENT_PROJECT", dev_project)
                    updated = True

                if updated:
                    file_path.write_text(content, encoding='utf-8')
                    print(f" Updated {file_path.relative_to(directory)}")

        for file_path in directory.rglob("*.js"):
            if file_path.is_file():
                content = file_path.read_text(encoding='utf-8')
                if "CURRENT_PROJECT" in content:
                    updated_content = content.replace("CURRENT_PROJECT", dev_project)
                    file_path.write_text(updated_content, encoding='utf-8')
                    print(f" Updated {file_path.relative_to(directory)}")

        for file_path in directory.rglob("*.jsx"):
            if file_path.is_file():
                content = file_path.read_text(encoding='utf-8')
                if "CURRENT_PROJECT" in content:
                    updated_content = content.replace("CURRENT_PROJECT", dev_project)
                    file_path.write_text(updated_content, encoding='utf-8')
                    print(f" Updated {file_path.relative_to(directory)}")

    except Exception as e:
        print(f" Error replacing placeholders: {e}")

def preview_root_for(dev_project: str) -> Path:
    """
    Preference:
      1) data/{dev_project}_trip/
      2) data/{dev_project}/source/dist/
      3) data/{dev_project}/source/   (last resort)
    """
    project_dir = DATA / dev_project

    # 1) sibling snapshot
    dev_project_trip = trip_dir_for(dev_project)
    if dev_project_trip.is_dir():
        return dev_project_trip

    # 2) production build
    src_dist = project_dir / "source" / "dist"
    if src_dist.is_dir():
        return src_dist

    # 3) fallback to source
    src = project_dir / "source"
    return src if src.exists() else project_dir

def _safe(root: Path, rel: str) -> Path | None:
    p = (root / rel).resolve()
    return p if (p == root or root in p.parents) else None

def _file_response_no_cache(file_path: Path) -> FileResponse:
    """Create FileResponse with cache-busting headers in dev mode"""
    response = FileResponse(file_path)
    if DEV_MODE:
        # Add cache-busting headers for all files in dev mode
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, max-age=0"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response

@app.middleware("http")
async def rooted_preview(request: Request, call_next):
    host = request.headers.get("host","")
    # Match {dev_project}.localhost(:port)
    m = re.match(r"^(?P<dev_project>[a-z0-9-]+)\.localhost(?::\d+)?$", host)
    if not m:
        return await call_next(request)

    dev_project = m.group("dev_project")

    # Allow API endpoints and admin panels to pass through to normal routing
    if request.url.path.startswith("/api/") or \
       request.url.path.startswith("/static/admin-panels/") or \
       request.url.path.startswith("/static/components/"):
        return await call_next(request)

    root = preview_root_for(dev_project)
    if not root.exists() or not any(root.iterdir()):
        return HTMLResponse(
            f"""<!doctype html><h1>{dev_project_for(dev_project)}</h1>
            <p>No build at <code>{root}</code>.</p>
            <ol><li>npm install</li><li>npm run build first!</li><li>refresh</li></ol>""",
            status_code=200
        )

    path = request.url.path.lstrip("/")

    # Check if this is a gallery project with gallery-style routing
    project_dir = DATA / dev_project
    blotter_file = project_dir / "accid_blotter.json"
    project_data = {}
    if blotter_file.exists():
        try:
            with open(blotter_file, 'r', encoding='utf-8') as f:
                project_data = json.load(f)
        except Exception:
            pass

    if project_data and project_data.get("project_type") == "gallery":
        # Handle gallery sub-paths: /timeline/, /mystery/, /grid/
        gallery_styles = ["timeline", "mystery", "grid"]
        for style in gallery_styles:
            if path.startswith(f"{style}/") or path == style:
                # Serve from the style subdirectory
                sub_path = path[len(style):].lstrip("/") or "index.html"
                target = _safe(root / style, sub_path)
                if target and target.exists():
                    if target.is_dir():
                        target = target / "index.html"
                    if target.exists():
                        if target.suffix.lower() in {".html", ".htm"}:
                            return HTMLResponse(target.read_text("utf-8", errors="ignore"))
                        return _file_response_no_cache(target)

        # If no style match, check if it's a root-level gallery file
        if not path or path == "index.html":
            # Default to timeline for gallery root
            timeline_index = root / "timeline" / "index.html"
            if timeline_index.exists():
                return HTMLResponse(timeline_index.read_text("utf-8", errors="ignore"))

    if project_data and project_data.get("project_type") == "tutorial":
        # Handle tutorial sub-paths: /location/, /grid/, /timeline/, /mystery/
        tutorial_templates = ["location", "grid", "timeline", "mystery"]
        for template in tutorial_templates:
            if path.startswith(f"{template}/") or path == template:
                # Serve from the template subdirectory
                sub_path = path[len(template):].lstrip("/") or "index.html"
                target = _safe(root / template, sub_path)
                if target and target.exists():
                    if target.is_dir():
                        target = target / "index.html"
                    if target.exists():
                        if target.suffix.lower() in {".html", ".htm"}:
                            return HTMLResponse(target.read_text("utf-8", errors="ignore"))
                        return _file_response_no_cache(target)

        # If no template match, check if it's a root-level tutorial file
        if not path or path == "index.html":
            # Default to white room view for tutorial root (clean aesthetic)
            white_room_index = root / "location" / "white-room.html"
            if white_room_index.exists():
                return HTMLResponse(white_room_index.read_text("utf-8", errors="ignore"))
            # Fallback to regular location view
            location_index = root / "location" / "index.html"
            if location_index.exists():
                return HTMLResponse(location_index.read_text("utf-8", errors="ignore"))

    # Standard routing for non-gallery and non-tutorial projects
    rel = path or "index.html"
    target = _safe(root, rel)
    if not target: raise HTTPException(404)
    if target.is_dir(): target = target / "index.html"
    if not target.exists():
        idx = DATA_ROOT / "index.html"
        return HTMLResponse(idx.read_text("utf-8")) if idx.exists() else HTMLResponse("Not found", 404)

    if target.suffix.lower() in {".html", ".htm"}:
        return HTMLResponse(target.read_text("utf-8", errors="ignore"))
    return _file_response_no_cache(target)



    # ============================================================================
    # 15. PROJECT CREATION STEPS
    # ============================================================================

async def create_project_structure(config: ProjectConfig) -> bool:
    """Store project config - directories now included in templates"""
    dev_project = config.dev_project
    log_message(dev_project, f" Initializing project: {config.dev_project}")

    try:
        # Store project config (directories created by template copying)
        projects[dev_project] = config.to_dict()
        log_message(dev_project, " Project initialized successfully")
        return True

    except Exception as e:
        log_message(dev_project, f" Failed to initialize project: {e}", "error")
        projects[dev_project]["status"] = "failed"
        return False

async def setup_project_template(config: ProjectConfig) -> bool:
    """Copy and configure project template"""
    dev_project = config.dev_project
    paths = get_project_paths(config.dev_project)

    log_message(dev_project, f" Setting up {config.project_type} template")

    # Determine template source
    if config.project_type == "gallery":
        # For gallery projects, use the multi-style template (contains all 3 styles)
        template_name = "accid_gallery_multi_project_source"
    else:
        template_name = f"accid_{config.project_type}_project_source"

    template_source = CODE_ROOT / template_name

    if not template_source.exists():
        log_message(dev_project, f" Template not found: {template_source}", "error")
        projects[dev_project]["status"] = "failed"
        return False

    try:
        # Copy entire template to project directory
        project_dir = paths["project_dir"]

        try:
            # Use Python's shutil for cross-platform compatibility (works on Windows, Mac, Linux)
            shutil.copytree(template_source, project_dir, dirs_exist_ok=True)
            log_message(dev_project, " Complete template copied")
        except Exception as e:
            log_message(dev_project, f" Template copy failed: {str(e)}", "error")
            projects[dev_project]["status"] = "failed"
            return False

        # Replace CURRENT_PROJECT placeholders in source files
        log_message(dev_project, f" Updating CURRENT_PROJECT placeholders in source")
        source_dir = project_dir / "source"
        if source_dir.exists():
            await replace_current_project_placeholders(source_dir, dev_project, config.project_type)
    # ============================================================================
    # 15A. COPY  DIST to _trip
    # ============================================================================

        # Copy dist folder to trip folder for preview
        project_dir = paths["project_dir"]
        dist_dir = project_dir / "source" / "dist"
        trip_dir = trip_dir_for(dev_project)  # This creates data/{dev_project}_trip

        if dist_dir.exists():
            log_message(dev_project, f" Copying dist to trip folder for preview")
            copy_tree(dist_dir, trip_dir)

            # Replace CURRENT_PROJECT placeholder in trip files
            log_message(dev_project, f" Updating CURRENT_PROJECT placeholders")
            await replace_current_project_placeholders(trip_dir, dev_project, config.project_type)

            log_message(dev_project, f" Trip folder ready: {trip_dir}")
        else:
            log_message(dev_project, f" No dist folder found: {dist_dir}")

            # Configure gallery metadata for Gallery projects
            if config.project_type == "gallery":
                await configure_gallery_template(config, project_dir / "source")

            projects[dev_project]["template_configured"] = True
            log_message(dev_project, " Template configured successfully")
            if not await setup_project_preview(config):
                return False
            if not await generate_project_dashboard_integration(config):
                return False
            save_project_registry()

        return True

    except Exception as e:
        log_message(dev_project, f" Template setup failed: {e}", "error")
        projects[dev_project]["status"] = "failed"
        return False
# ============================================================================
# 16. CONFIGURE REACT TEMPLATE
# ============================================================================

async def configure_react_template(config: ProjectConfig, source_dir: Path):
    """Configure React template with project settings"""
    dev_project = config.dev_project

    # Update package.json
    package_json = source_dir / "package.json"
    if package_json.exists():
        with open(package_json, 'r', encoding='utf-8') as f:
            package_data = json.load(f)

        package_data["name"] = config.dev_project
        package_data["description"] = f"{config.dev_project} - Generated by ACCID"

        with open(package_json, 'w', encoding='utf-8') as f:
            json.dump(package_data, f, indent=2, ensure_ascii=False)

        log_message(dev_project, " React package.json configured")

# ============================================================================
# 17. CONFIGURE HTML TEMPLATE
# ============================================================================

async def configure_html_template(config: ProjectConfig, source_dir: Path):
    """Configure HTML template with project settings"""
    dev_project = config.dev_project
    log_message(dev_project, " HTML template ready (no processing needed)")

# ============================================================================
# 18. GENERATE SSH KEYS
# ============================================================================

async def generate_ssh_keys(config: ProjectConfig) -> bool:
    """Generate SSH keys for the project (multi-environment, battle-tested approach)"""
    dev_project = config.dev_project
    paths = get_project_paths(config.dev_project)

    log_message(dev_project, " Checking SSH key generation")

    # Test SSH availability using proven method
    try:
        success, output = await run_command("command -v ssh-keygen")
        ssh_available = success
        if not success:
            log_message(dev_project, f" SSH command check failed: {output}")
    except Exception as e:
        log_message(dev_project, f" SSH test exception: {e}")
        ssh_available = False

    if not ssh_available:
        log_message(dev_project, " SSH tools not available - skipping SSH key generation", "warning")
        log_message(dev_project, " Install ssh-keygen if you plan to use GitLab integration", "info")

        # Create placeholder instructions
        ssh_config = paths["config_dir"] / "ssh_config"
        with open(ssh_config, 'w', encoding='utf-8') as f:
            f.write(f"""# SSH Config for {config.dev_project}
#
# SSH tools not installed when project was created.
# To generate SSH keys for GitLab:
# 1. Install openssh: brew install openssh (Mac) or apt install openssh-client (Ubuntu)
# 2. Run the ACCID generator again to create keys automatically
#
# Manual key generation:
# ssh-keygen -t ed25519 -C "{config.owner_email}" -f accid_{config.dev_project}_personal
# ssh-keygen -t ed25519 -C "{config.owner_email}" -f accid_{config.dev_project}_deploy
""")

        projects[dev_project]["ssh_status"] = "skipped"
        projects[dev_project]["files"] = {
            "ssh_config": str(ssh_config),
            "ssh_instructions": "SSH tools not available - install openssh for GitLab integration"
        }

        return True  # Not a failure - just skipped

    # Build list of keys to generate (like your original battle-tested approach)
    keys_to_generate = []

    # Development keys (always needed)
    keys_to_generate.extend([
        f"accid_{config.dev_project}_personal",
        f"accid_{config.dev_project}_deploy"
    ])

    # Staging keys (if staging is configured)
    if config.staging_project and config.staging_project.strip():
        keys_to_generate.extend([
            f"accid_{config.staging_project}_personal",
            f"accid_{config.staging_project}_deploy",
            f"accid_{config.staging_project}_server"
        ])

    # Production keys (if production is configured)
    if config.prod_project and config.prod_project.strip():
        keys_to_generate.extend([
            f"accid_{config.prod_project}_personal",
            f"accid_{config.prod_project}_deploy",
            f"accid_{config.prod_project}_server"
        ])

    log_message(dev_project, f" Generating {len(keys_to_generate)} SSH keys for all environments")

    # Generate all keys
    generated_keys = {}
    failed_keys = []

    for key_name in keys_to_generate:
        try:
            key_path = paths["keys_dir"] / key_name

            # Check if key already exists
            if key_path.exists():
                log_message(dev_project, f" Key exists, backing up: {key_name}", "warning")
                backup_path = key_path.with_suffix(f'.backup_{datetime.now().strftime("%Y%m%d_%H%M%S")}')
                key_path.rename(backup_path)
                if key_path.with_suffix('.pub').exists():
                    key_path.with_suffix('.pub').rename(backup_path.with_suffix('.pub'))

            # Generate SSH key with timestamp comment
            timestamp = datetime.now().strftime("%Y%m%d")
            cmd = f"ssh-keygen -t ed25519 -f {shlex.quote(str(key_path))} -N '' -C '{key_name}@accid-{timestamp}'"

            success, output = await run_command(cmd)

            if success:
                # Set proper permissions
                await run_command(f"chmod 600 {key_path}")
                await run_command(f"chmod 644 {key_path}.pub")

                generated_keys[key_name] = {
                    "private_key": str(key_path),
                    "public_key": str(key_path) + ".pub"
                }
                log_message(dev_project, f"   Generated: {key_name}")
            else:
                failed_keys.append(key_name)
                log_message(dev_project, f"   Failed: {key_name} - {output}", "error")

        except Exception as e:
            failed_keys.append(key_name)
            log_message(dev_project, f"   Exception generating {key_name}: {e}", "error")

    # Check results
    if failed_keys:
        log_message(dev_project, f" Some SSH keys failed to generate: {failed_keys}", "warning")
        if len(failed_keys) == len(keys_to_generate):
            log_message(dev_project, " All SSH key generation failed", "error")
            return False

# ============================================================================
# 19. GENERATE SSH CONFIG
# ============================================================================

    # Generate comprehensive SSH config (using your proven include approach)
    ssh_config_path = paths["config_dir"] / "ssh_config"
    accid_config_path = Path.home() / ".ssh" / "accid_config"

    # Create the project-specific config
    with open(ssh_config_path, 'w', encoding='utf-8') as f:
        f.write(f"""# SSH Config for {config.dev_project}
# Generated by ACCID Project Generator - {datetime.now().strftime("%Y-%m-%d %H:%M:%S")}
# Project: {config.dev_project}
# GitLab Host: {config.gitlab_host}
#
# USAGE INSTRUCTIONS:
# To use these keys with git in your project:
# cd {paths["source_dir"]}
# git config core.sshCommand 'ssh -F {ssh_config_path}'
""")

        # Add development hosts only if gitlab_host is provided
        if config.gitlab_host and config.gitlab_host.strip():
            f.write(f"""
# ============================================================================
# DEVELOPMENT ENVIRONMENT
# ============================================================================
Host {config.gitlab_host}-dev-personal
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.dev_project}_personal
    IdentitiesOnly yes

Host {config.gitlab_host}-dev-deploy
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.dev_project}_deploy
    IdentitiesOnly yes
""")

        # Add staging config if staging keys were generated
        if any(key.startswith(f"accid_{config.staging_project}") for key in generated_keys.keys()):
            f.write(f"""
# ============================================================================
# STAGING ENVIRONMENT
# ============================================================================""")

            # Only add GitLab staging hosts if gitlab_host is provided
            if config.gitlab_host and config.gitlab_host.strip():
                f.write(f"""
Host {config.gitlab_host}-staging-personal
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.staging_project}_personal
    IdentitiesOnly yes

Host {config.gitlab_host}-staging-deploy
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.staging_project}_deploy
    IdentitiesOnly yes
""")

            # Only add staging server host if staging_url is provided
            if config.staging_url and config.staging_url.strip():
                f.write(f"""
Host {config.staging_url}
    HostName {config.staging_url}
    User deploy
    IdentityFile {paths["keys_dir"]}/accid_{config.staging_project}_server
    IdentitiesOnly yes
""")

        # Add production config if production keys were generated
        if any(key.startswith(f"accid_{config.prod_project}") for key in generated_keys.keys()):
            f.write(f"""
# ============================================================================
# PRODUCTION ENVIRONMENT
# ============================================================================""")

            # Only add GitLab production hosts if gitlab_host is provided
            if config.gitlab_host and config.gitlab_host.strip():
                f.write(f"""
Host {config.gitlab_host}-prod-personal
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.prod_project}_personal
    IdentitiesOnly yes

Host {config.gitlab_host}-prod-deploy
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.prod_project}_deploy
    IdentitiesOnly yes
""")

            # Only add production server host if prod_url is provided
            if config.prod_url and config.prod_url.strip():
                f.write(f"""
Host {config.prod_url}
    HostName {config.prod_url}
    User deploy
    IdentityFile {paths["keys_dir"]}/accid_{config.prod_project}_server
    IdentitiesOnly yes
""")

        # Add usage instructions
        f.write(f"""
# ============================================================================
# GITLAB SETUP INSTRUCTIONS
# ============================================================================
#
# 1. ADD PERSONAL KEYS TO YOUR GITLAB ACCOUNT:
#    - Copy: {paths["keys_dir"]}/accid_{config.dev_project}_personal.pub
#    - Go to: GitLab  Settings  SSH Keys
#    - Title: "ACCID Personal - {config.dev_project}"
#
# 2. ADD DEPLOY KEYS TO YOUR GITLAB PROJECTS:
#    - Copy: {paths["keys_dir"]}/accid_{config.dev_project}_deploy.pub
#    - Go to: GitLab Project  Settings  Repository  Deploy Keys
#    - Title: "ACCID Deploy - {config.dev_project}"
#    -  Check "Write access allowed" if you need push access
""")

        if config.staging_project and config.staging_project.strip():
            f.write(f"""#
#    - Copy: {paths["keys_dir"]}/accid_{config.staging_project}_deploy.pub
#    - Add to GitLab Project: {config.staging_project}
#    - Title: "ACCID Deploy - {config.staging_project}"
""")

        if config.prod_project and config.prod_project.strip():
            f.write(f"""#
#    - Copy: {paths["keys_dir"]}/accid_{config.prod_project}_deploy.pub
#    - Add to GitLab Project: {config.prod_project}
#    - Title: "ACCID Deploy - {config.prod_project}"
""")

    # Create/update the global ACCID config (your proven approach)
    try:
        # Ensure ~/.ssh directory exists
        ssh_dir = Path.home() / ".ssh"
        ssh_dir.mkdir(mode=0o700, exist_ok=True)

        # Create or append to ~/.ssh/accid_config
        log_message(dev_project, " Setting up global SSH configuration")

        # Read existing accid_config if it exists
        existing_config = ""
        if accid_config_path.exists():
            existing_config = accid_config_path.read_text(encoding='utf-8')

        # Check if this project's config is already in there
        project_marker = f"# Project: {config.dev_project}"
        if project_marker not in existing_config:
            # Append this project's configuration
            with open(accid_config_path, 'a', encoding='utf-8') as f:
                f.write(f"\n# ============================================================================\n")
                f.write(f"# {project_marker}\n")
                f.write(f"# Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
                f.write(f"# ============================================================================\n")

                # Add development hosts (only if gitlab_host is provided)
                if config.gitlab_host and config.gitlab_host.strip():
                    f.write(f"""
# Development - {config.dev_project}
Host {config.gitlab_host}-{config.dev_project}-personal
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.dev_project}_personal
    IdentitiesOnly yes

Host {config.gitlab_host}-{config.dev_project}-deploy
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.dev_project}_deploy
    IdentitiesOnly yes
""")

                # Add staging hosts if configured
                if any(key.startswith(f"accid_{config.staging_project}") for key in generated_keys.keys()):
                    f.write(f"\n# Staging - {config.staging_project}\n")

                    # Only add GitLab staging hosts if gitlab_host is provided
                    if config.gitlab_host and config.gitlab_host.strip():
                        f.write(f"""Host {config.gitlab_host}-{config.staging_project}-personal
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.staging_project}_personal
    IdentitiesOnly yes

Host {config.gitlab_host}-{config.staging_project}-deploy
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.staging_project}_deploy
    IdentitiesOnly yes

""")

                    # Only add staging server host if staging_url is provided
                    if config.staging_url and config.staging_url.strip():
                        f.write(f"""Host staging-{config.dev_project}
    HostName {config.staging_url}
    User deploy
    IdentityFile {paths["keys_dir"]}/accid_{config.staging_project}_server
    IdentitiesOnly yes

""")

                # Add production hosts if configured
                if any(key.startswith(f"accid_{config.prod_project}") for key in generated_keys.keys()):
                    f.write(f"\n# Production - {config.prod_project}\n")

                    # Only add GitLab production hosts if gitlab_host is provided
                    if config.gitlab_host and config.gitlab_host.strip():
                        f.write(f"""Host {config.gitlab_host}-{config.prod_project}-personal
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.prod_project}_personal
    IdentitiesOnly yes

Host {config.gitlab_host}-{config.prod_project}-deploy
    HostName {config.gitlab_host}
    User git
    IdentityFile {paths["keys_dir"]}/accid_{config.prod_project}_deploy
    IdentitiesOnly yes

""")

                    # Only add production server host if prod_url is provided
                    if config.prod_url and config.prod_url.strip():
                        f.write(f"""Host prod-{config.dev_project}
    HostName {config.prod_url}
    User deploy
    IdentityFile {paths["keys_dir"]}/accid_{config.prod_project}_server
    IdentitiesOnly yes

""")

            log_message(dev_project, f" Added project config to ~/.ssh/accid_config")
        else:
            log_message(dev_project, " Project config already exists in ~/.ssh/accid_config")

        # Check if Include directive exists in ~/.ssh/config
        user_config_path = Path.home() / ".ssh" / "config"
        include_line = "Include ~/.ssh/accid_config"

        needs_include = True
        if user_config_path.exists():
            user_config = user_config_path.read_text(encoding='utf-8')
            if "Include ~/.ssh/accid_config" in user_config or "Include accid_config" in user_config:
                needs_include = False

        if needs_include:
            log_message(dev_project, " Adding Include directive to ~/.ssh/config")

            # Create backup of user's config
            if user_config_path.exists():
                backup_path = user_config_path.with_suffix(f'.backup_{datetime.now().strftime("%Y%m%d_%H%M%S")}')
                user_config_path.rename(backup_path)
                log_message(dev_project, f" Backed up existing SSH config to {backup_path}")
                existing_user_config = backup_path.read_text(encoding='utf-8')
            else:
                existing_user_config = ""

            # Write new config with Include at the top
            with open(user_config_path, 'w', encoding='utf-8') as f:
                f.write("# ACCID SSH Configuration Include\n")
                f.write("Include ~/.ssh/accid_config\n\n")
                if existing_user_config:
                    f.write("# Original user configuration below:\n")
                    f.write(existing_user_config)

            # Set proper permissions
            user_config_path.chmod(0o600)
            log_message(dev_project, " Added 'Include ~/.ssh/accid_config' to ~/.ssh/config")
        else:
            log_message(dev_project, " Include directive already exists in ~/.ssh/config")

    except Exception as e:
        log_message(dev_project, f" Global SSH config setup failed: {e}", "warning")
        log_message(dev_project, " You can manually add 'Include ~/.ssh/accid_config' to ~/.ssh/config")

    # Store all generated keys in project data
    projects[dev_project]["ssh_status"] = "generated"
    projects[dev_project]["ssh_keys_generated"] = len(generated_keys)
    projects[dev_project]["ssh_keys_failed"] = len(failed_keys)

    # Flatten keys for the files display
    files_dict = {"ssh_config": str(ssh_config_path)}
    for key_name, key_paths in generated_keys.items():
        files_dict[f"{key_name}_private"] = key_paths["private_key"]
        files_dict[f"{key_name}_public"] = key_paths["public_key"]

    projects[dev_project]["files"] = files_dict

    # Create .txt versions of keys for easy download
    await create_ssh_key_txt_files(config, generated_keys)

    # Success logging
    log_message(dev_project, f" SSH key generation complete!")
    log_message(dev_project, f" Generated {len(generated_keys)} keys successfully")
    if failed_keys:
        log_message(dev_project, f" Failed: {len(failed_keys)} keys", "warning")
    log_message(dev_project, f" SSH config: {ssh_config_path}")

    return True



# ============================================================================
# 19A. CREATE SSH KEY TXT FILES
# ============================================================================

async def create_ssh_key_txt_files(config: ProjectConfig, generated_keys: dict) -> bool:
    """Create .txt versions of SSH keys for easy download"""
    dev_project = config.dev_project
    paths = get_project_paths(config.dev_project)

    # Create status directory for .txt files
    status_dir = paths["keys_dir"] / "status"
    status_dir.mkdir(exist_ok=True)

    try:
        # Create .txt files for each key type
        for key_name, key_paths in generated_keys.items():
            # Read the private key content
            private_key_path = Path(key_paths["private_key"])
            public_key_path = Path(key_paths["public_key"])



            if public_key_path.exists():
                public_content = public_key_path.read_text(encoding='utf-8')
                # Create .txt version of public key
                txt_public_path = status_dir / f"{key_name}_pub.txt"
                txt_public_path.write_text(public_content, encoding='utf-8')

        log_message(dev_project, f" Created .txt versions of SSH keys in status/")
        return True

    except Exception as e:
        log_message(dev_project, f" Failed to create .txt key files: {e}", "warning")
        return False

# ============================================================================
# ENCRYPTION STATUS AND UTILITIES
# ============================================================================

# Encryption endpoints removed - password-based key encryption provides false security
# See Linear ticket SPI-129 for detailed explanation of why this approach is dangerous


# ============================================================================
# 21. CONFIGURE GIT
# ============================================================================

async def configure_git(config: ProjectConfig) -> bool:
    """Configure Git repository (optional - skipped if Git not available)"""
    dev_project = config.dev_project
    paths = get_project_paths(config.dev_project)
    source_dir = paths["source_dir"]

    log_message(dev_project, " Checking Git configuration")

    # Check if Git is available
    try:
        success, _ = await run_command("git --version")
        git_available = success
    except (OSError, subprocess.SubprocessError):
        git_available = False

    if not git_available:
        log_message(dev_project, " Git not available - skipping Git repository setup", "warning")
        log_message(dev_project, " Install Git if you plan to use version control", "info")

        # Create instructions for later Git setup
        git_instructions = source_dir / "GIT_SETUP.md"
        git_instructions.write_text(f"""# Git Setup Instructions for {config.dev_project}

Git was not available when this project was created. To set up Git:

## 1. Install Git
- **Ubuntu/Debian:** `sudo apt install git`
- **macOS:** `brew install git` or install Xcode Command Line Tools
- **Windows:** Download from https://git-scm.com/

## 2. Initialize Repository
```bash
cd {source_dir}
git init
git add .
git commit -m "Initial commit"
```

## 3. Connect to GitLab (optional)
```bash
git remote add origin {config.repo_url}
git push -u origin main
```

## 4. SSH Setup
If you have SSH keys generated, configure Git to use them:
```bash
git config core.sshCommand 'ssh -F {paths['config_dir']}/ssh_config'
```
    """, encoding='utf-8')

        projects[dev_project]["git_status"] = "skipped"
        projects[dev_project]["git_instructions"] = str(git_instructions)
        return True  # Not a failure - just skipped

    log_message(dev_project, " Configuring Git repository")

    try:
        # Remove any existing git history
        await run_command("rm -rf .git", cwd=source_dir)

        # Initialize new repository
        success, output = await run_command("git init", cwd=source_dir)
        if not success:
            log_message(dev_project, f" Git init failed: {output}", "error")
            return False

        # Add remote (but don't push yet)
        success, output = await run_command(
            f"git remote add {config.git_remote} {config.repo_url}",
            cwd=source_dir
        )
        if not success:
            log_message(dev_project, f" Git remote add failed (GitLab repo may not exist yet): {output}", "warning")
            # Not a critical failure - repo might not exist yet

        # Configure SSH if keys are available
        ssh_config_path = paths["config_dir"] / "ssh_config"
        if ssh_config_path.exists() and projects[dev_project].get("ssh_status") == "generated":
            success, output = await run_command(
                f"git config core.sshCommand 'ssh -F {ssh_config_path}'",
                cwd=source_dir
            )
            if success:
                log_message(dev_project, " Git configured with SSH keys")
            else:
                log_message(dev_project, f" Git SSH config failed: {output}", "warning")

        projects[dev_project]["git_status"] = "configured"
        log_message(dev_project, " Git repository configured successfully")
        return True

    except Exception as e:
        log_message(dev_project, f" Git configuration failed: {e}", "error")
        return False


# ============================================================================
# 23. MAIN PROJECT CREATION ORCHESTRATOR
# ============================================================================

async def create_complete_project(form_data: dict) -> tuple[bool, str, dict]:
    """
    Main orchestrator function - creates complete project
    Returns: (success, dev_project, project_data)
    """
    try:
        # 1. Parse and validate project configuration
        config = ProjectConfig(form_data)
        dev_project = config.dev_project

        log_message(dev_project, f" Starting project creation: {config.dev_project}")

        # 2. Create project directory structure
        if not await create_project_structure(config):
            return False, dev_project, projects.get(dev_project, {})

        # 3. Setup project template
        if not await setup_project_template(config):
            return False, dev_project, projects.get(dev_project, {})

        # 4. SSH keys generated on-demand via project success page

        # 5. Configure Git repository (optional - continues if skipped)
        await configure_git(config)

        # 5.5. Save complete project metadata to blotter (single source of truth)
        blotter_file = DATA / dev_project / "accid_blotter.json"
        with open(blotter_file, 'w', encoding='utf-8') as f:
            json.dump(projects[dev_project], f, indent=2, ensure_ascii=False)
        log_message(dev_project, f" Complete project metadata saved to {blotter_file}")

        # Also ensure trip directory exists for preview
        trip_dir = Path(config.trip_dir)
        trip_dir.mkdir(parents=True, exist_ok=True)

        # 6. Mark as completed
        projects[dev_project]["status"] = "completed"
        projects[dev_project]["completed_at"] = datetime.now().isoformat()

        log_message(dev_project, " Project creation completed successfully!")

        return True, dev_project, projects[dev_project]

    except ValueError as e:
        # Validation error
        return False, "", {"error": str(e)}
    except Exception as e:
        # Unexpected error
        dev_project = getattr(config, 'dev_project', 'unknown') if 'config' in locals() else 'unknown'
        if dev_project != 'unknown' and dev_project in projects:
            projects[dev_project]["status"] = "failed"
            log_message(dev_project, f" Unexpected error: {e}", "error")
        return False, dev_project, {"error": str(e)}

# ============================================================================
# 24. API ROUTES - CLEAN TEMPLATE SERVING
# ============================================================================

@app.get("/", response_class=HTMLResponse)
async def home(request: Request):
    """Main form page using Jinja2 template"""
    return templates.TemplateResponse("index.html", {"request": request})

@app.get("/projects", response_class=HTMLResponse)
async def list_projects_page(request: Request):
    """Projects list page using Jinja2 template"""
    return templates.TemplateResponse("project_list.html", {
        "request": request,
        "projects": list(projects.values())
    })

@app.get("/galleries", response_class=HTMLResponse)
async def gallery_index_page(request: Request):
    """Gallery index page using Jinja2 template"""
    return templates.TemplateResponse("gallery_index.html", {"request": request})

@app.get("/image-picker", response_class=HTMLResponse)
async def image_picker_page(request: Request):
    """Universal ACCID Image Picker - popup window for selecting images from ImgBB, Dropbox, or Direct URL"""
    return templates.TemplateResponse("image_picker.html", {"request": request})

# Removed duplicate /api/projects route - using get_all_projects in switcher section

@app.post("/create-project")
async def create_project_endpoint(request: Request):
    """Create new project with dashboard integration - captures ALL form data"""

    # Run quick validation before project creation
    try:
        validator = ACCIDValidator(CODE_ROOT, DATA_ROOT)
        validation_report = await validator.run_all_validations()

        # If validation score is too low, warn but don't block
        if validation_report["score"] < 50:
            log_message("validation", f" Low validation score ({validation_report['score']}%) - proceeding anyway", "warning")
    except Exception as e:
        log_message("validation", f" Validation check failed: {e} - proceeding anyway", "warning")

    # Capture ALL form data including dynamic localhost.run fields
    form = await request.form()
    form_data = dict(form)

    # Convert MultiDict values to strings and handle defaults
    for key, value in form_data.items():
        if hasattr(value, 'read'):  # Handle file uploads
            form_data[key] = await value.read()
        else:
            form_data[key] = str(value) if value else ""

    # Ensure required fields have defaults
    form_data.setdefault("repoType", "personal")
    form_data.setdefault("gitRemote", "origin")
    form_data.setdefault("gitlabGroup", "")

    # Auto-generate owner email if not provided
    if not form_data.get("ownerEmail") and form_data.get("gitlabUser") and form_data.get("gitlabHost"):
        form_data["ownerEmail"] = f"{form_data['gitlabUser']}@{form_data['gitlabHost']}"

    # Clean up any dead registry entries before creating new project
    sync_registry_with_filesystem()

    success, dev_project, project_data = await create_complete_project(form_data)

    if success:
        # Save to registry after successful creation
        save_project_registry()

        # Update micro-dot to set this as current project
        state = read_micro_dot()
        state["current_project"] = dev_project
        write_micro_dot(state)
        add_to_recent_projects(dev_project)  # Also add to recent list

        #  BETA TESTER: Auto-snapshot new projects
        if beta_tester:
            beta_tester.on_project_created(
                dev_project, _tm_paths, _load_snapshot_ignore_patterns,
                _should_ignore_path, _tm_snapshot_file, _tm_hashlib
            )

        # Decide preview_url once and use it everywhere
        preview_url = project_data.get('preview_url', f"http://{dev_project}.localhost:{PORT}/")

        return JSONResponse({
            "success": True,
            "dev_project": dev_project,
            "message": "Project created successfully",
            "project": project_data,
            "redirect_url": preview_url,
            "dashboard_url": f"/project/{dev_project}",
            "preview_url": preview_url
        })
    else:
        return JSONResponse({
            "success": False,
            "dev_project": dev_project,
            "error": project_data.get("error", "Unknown error"),
            "logs": logs.get(dev_project, [])
        }, status_code=400)

@app.get("/project/{dev_project}", response_class=HTMLResponse)
async def get_project_page(request: Request, dev_project: str):
    """Project details page using Jinja2 template"""
    if dev_project not in projects:
        return templates.TemplateResponse("project_not_found.html", {
            "request": request,
            "dev_project": dev_project
        })

    # Load registry to get all projects for switching
    registry = load_project_registry()

    # Update current project status
    #projects[dev_project]["is_running"] = check_project_server_status(projects[dev_project].get('server_port'))
    projects[dev_project]["last_accessed"] = datetime.now().isoformat()
    save_project_registry()

    return templates.TemplateResponse("project_success.html", {
        "request": request,
        "project": projects[dev_project],  # Use original project data with blotter info
        "logs": logs.get(dev_project, []),
        "registry": registry,  # Add registry for project switching
        "current_dev_project": dev_project,    # Current project ID
        "current_pid": dev_project,            # For Dropbox API calls
        "accid_port": PORT     # ACCID server port
    })

@app.get("/api/project/{dev_project}/download")
async def download_project_zip(dev_project: str):
    """Download project as ZIP file"""
    try:
        backup_export = create_backup_export_manager(DATA_ROOT, DATA, PORT)
        result = await backup_export.create_download_zip(dev_project)

        if result.get("success"):
            zip_path = Path(result["zip_path"])
            zip_filename = result["zip_filename"]

            log_message(dev_project, f" Project exported: {zip_filename}")

            # Return file download response
            from fastapi.responses import FileResponse
            return FileResponse(
                path=zip_path,
                filename=zip_filename,
                media_type='application/zip'
            )
        else:
            errors = result.get("errors", ["Unknown error"])
            return JSONResponse({"error": f"Export failed: {', '.join(errors)}"}, status_code=500)

    except Exception as e:
        return JSONResponse({"error": f"Download failed: {str(e)}"}, status_code=500)

@app.get("/api/project/{dev_project}")
async def get_project_api(dev_project: str):
    """API endpoint - Get specific project details as JSON"""
    if dev_project not in projects:
        return JSONResponse({"error": "Project not found"}, status_code=404)

    return JSONResponse({
        "project": projects[dev_project],
        "logs": logs.get(dev_project, [])
    })

@app.get("/project/{dev_project}/logs")
async def get_project_logs(dev_project: str):
    """Get project logs"""
    return JSONResponse({
        "dev_project": dev_project,
        "logs": logs.get(dev_project, [])
    })


# ============================================================================
# 24B. LIVE SITE EDITING & FTP PUBLISH SYSTEM
# ============================================================================

@app.get("/api/project/{dev_project}/check-edit-access")
async def check_edit_access(dev_project: str, request: Request, edit_token: str = Query(None)):
    """
    Check if user has edit access - either as owner OR with valid token
    This is THE endpoint that validates tokens for local editing!
    """
    try:
        project_path = DATA / dev_project
        config_path = project_path / f"{dev_project}.json"

        if not config_path.exists():
            return JSONResponse({"can_edit": False, "reason": "project_not_found"})

        # Check 1: Is user the owner? (localhost-based - always works locally)
        # If accessing from localhost, you're the owner - PERIOD!
        hostname = str(request.url.hostname) if request.url.hostname else ""
        is_localhost = "localhost" in hostname or "127.0.0.1" in hostname

        if is_localhost:
            # Local owner - ALWAYS allowed on localhost, no matter what token is provided
            return JSONResponse({
                "can_edit": True,
                "reason": "owner",
                "user": "local_dev"
            })

        # Check 2: Token provided? Validate it!
        if edit_token:
            with open(config_path, 'r', encoding='utf-8') as f:
                project_config = json.load(f)

            edit_config = project_config.get("edit_config", {})
            stored_hash = edit_config.get("token_hash")
            expires = edit_config.get("expires")

            if not stored_hash or not expires:
                return JSONResponse({
                    "can_edit": False,
                    "reason": "not_configured"
                })

            # Check expiration
            from datetime import datetime
            if datetime.fromisoformat(expires) < datetime.now():
                return JSONResponse({
                    "can_edit": False,
                    "reason": "token_expired"
                })

            # For simple token validation (without passphrase check for now)
            # We'll do full validation when they try to save
            # This just checks if the token format is correct
            if len(edit_token) > 10:  # Basic sanity check
                return JSONResponse({
                    "can_edit": True,
                    "reason": "token",
                    "message": "Valid token format - will validate fully on save"
                })
            else:
                return JSONResponse({
                    "can_edit": False,
                    "reason": "invalid_token_format"
                })

        # No owner session, no token
        return JSONResponse({
            "can_edit": False,
            "reason": "no_credentials"
        })

    except Exception as e:
        print(f" Error checking edit access: {str(e)}")
        return JSONResponse({
            "can_edit": False,
            "reason": "error",
            "error": str(e)
        })


@app.post("/api/project/{dev_project}/save-and-publish")
async def save_and_publish(dev_project: str, request: Request):
    """
    Receives updated JSON from live site, validates token, saves locally, and FTPs to server.
    This is the magic endpoint that makes live editing work!
    """
    try:
        data = await request.json()

        # Validate token
        token = data.get("token")
        passphrase = data.get("passphrase")
        updated_json = data.get("project_data")

        if not token or not passphrase or not updated_json:
            return JSONResponse({"error": "Missing required fields"}, status_code=400)

        # Load project config to check token
        project_path = DATA / dev_project
        config_path = project_path / f"{dev_project}.json"

        if not config_path.exists():
            return JSONResponse({"error": "Project not found"}, status_code=404)

        with open(config_path, 'r', encoding='utf-8') as f:
            project_config = json.load(f)

        # Validate token (check hash and expiration)
        edit_config = project_config.get("edit_config", {})
        stored_hash = edit_config.get("token_hash")
        expires = edit_config.get("expires")

        if not stored_hash or not expires:
            return JSONResponse({"error": "Project not configured for live editing"}, status_code=403)

        # Check expiration
        from datetime import datetime
        if datetime.fromisoformat(expires) < datetime.now():
            return JSONResponse({"error": "Edit token has expired"}, status_code=403)

        # Validate hash (SHA256 of token + passphrase + project name)
        computed_hash = hashlib.sha256(f"{token}{passphrase}{dev_project}".encode()).hexdigest()
        if computed_hash != stored_hash:
            return JSONResponse({"error": "Invalid token or passphrase"}, status_code=403)

        # Token is valid! Save the updated JSON locally
        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(updated_json, f, indent=2, ensure_ascii=False)

        # FTP upload to live server
        ftp_config = edit_config.get("ftp")
        if ftp_config:
            try:
                from ftplib import FTP

                ftp = FTP()
                ftp.connect(ftp_config["host"], ftp_config.get("port", 21))
                ftp.login(ftp_config["username"], ftp_config["password"])

                # Change to remote directory
                if ftp_config.get("remote_path"):
                    ftp.cwd(ftp_config["remote_path"])

                # Upload the JSON file
                from io import BytesIO
                json_bytes = json.dumps(updated_json, indent=2, ensure_ascii=False).encode('utf-8')
                ftp.storbinary(f"STOR {dev_project}.json", BytesIO(json_bytes))

                ftp.quit()

                return JSONResponse({
                    "success": True,
                    "message": "Changes saved and published successfully!",
                    "published_at": datetime.now().isoformat()
                })

            except Exception as ftp_error:
                # Save succeeded locally but FTP failed
                return JSONResponse({
                    "success": True,
                    "warning": f"Saved locally but FTP failed: {str(ftp_error)}",
                    "saved_at": datetime.now().isoformat()
                })
        else:
            # No FTP configured - just saved locally
            return JSONResponse({
                "success": True,
                "message": "Changes saved locally (no FTP configured)",
                "saved_at": datetime.now().isoformat()
            })

    except Exception as e:
        return JSONResponse({"error": f"Failed to save: {str(e)}"}, status_code=500)


@app.post("/api/project/{dev_project}/ftp-credentials/{env}")
async def save_ftp_credentials(dev_project: str, env: str, request: Request):
    """Store FTP credentials for a project"""
    try:
        if env != "prod":
            return JSONResponse({"error": "Environment must be 'prod'"}, status_code=400)

        data = await request.json()

        project_path = DATA / dev_project
        config_path = project_path / "accid_blotter.json"

        if not config_path.exists():
            return JSONResponse({"error": "Project not found"}, status_code=404)

        with open(config_path, 'r', encoding='utf-8') as f:
            project_config = json.load(f)

        # Store FTP config per environment
        if "ftp" not in project_config:
            project_config["ftp"] = {}

        protocol = data.get("protocol", "ftp")

        project_config["ftp"][env] = {
            "protocol": protocol,
            "host": data.get("host"),
            "port": data.get("port", 21 if protocol == "ftp" else 22),
            "username": data.get("username"),
            "password": data.get("password"),  # Only used for FTP, not SFTP
            "remote_path": data.get("remote_path", "/"),  # Actual path on server (e.g., /public_html/mysite)
            "prod_url": data.get("prod_url", "")
        }

        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(project_config, f, indent=2, ensure_ascii=False)

        return JSONResponse({"success": True, "message": f"{env.upper()} FTP credentials saved"})

    except Exception as e:
        return JSONResponse({"error": f"Failed to save credentials: {str(e)}"}, status_code=500)


@app.get("/api/project/{dev_project}/ftp-credentials/{env}")
async def get_ftp_credentials(dev_project: str, env: str):
    """Get FTP credentials for a project (without password)"""
    try:
        if env != "prod":
            return JSONResponse({"error": "Environment must be 'prod'"}, status_code=400)

        project_path = DATA / dev_project
        config_path = project_path / "accid_blotter.json"

        if not config_path.exists():
            return JSONResponse({"error": "Project not found"}, status_code=404)

        with open(config_path, 'r', encoding='utf-8') as f:
            project_config = json.load(f)

        ftp_config = project_config.get("ftp", {}).get(env, {})

        # Return without password
        return JSONResponse({
            "protocol": ftp_config.get("protocol", "ftp"),
            "host": ftp_config.get("host", ""),
            "port": ftp_config.get("port", 21),
            "username": ftp_config.get("username", ""),
            "remote_path": ftp_config.get("remote_path", "/"),
            "prod_url": ftp_config.get("prod_url", ""),
            "has_credentials": bool(ftp_config)
        })

    except Exception as e:
        return JSONResponse({"error": f"Failed to get credentials: {str(e)}"}, status_code=500)


@app.get("/api/project/{dev_project}/sftp-public-key/{env}")
async def get_sftp_key(dev_project: str, env: str):
    """Get or generate SFTP public key for project"""
    try:
        if env != "prod":
            return JSONResponse({"error": "Environment must be 'prod'"}, status_code=400)

        public_key = get_sftp_public_key(dev_project, env)

        return JSONResponse({
            "success": True,
            "public_key": public_key,
            "key_name": f"{dev_project}_{env}_sftp"
        })

    except Exception as e:
        return JSONResponse({"error": f"Failed to get SFTP key: {str(e)}"}, status_code=500)


@app.post("/api/project/{dev_project}/generate-edit-token")
async def generate_edit_token(dev_project: str, request: Request):
    """Generate a new edit token with expiration"""
    try:
        data = await request.json()

        passphrase = data.get("passphrase")
        expires_in_days = data.get("expires_in_days", 30)

        if not passphrase:
            return JSONResponse({"error": "Passphrase required"}, status_code=400)

        project_path = DATA / dev_project
        config_path = project_path / "accid_blotter.json"

        if not config_path.exists():
            return JSONResponse({"error": "Project not found"}, status_code=404)

        # Generate random token
        token = base64.urlsafe_b64encode(os.urandom(32)).decode().rstrip("=")

        # Calculate expiration
        from datetime import timedelta
        expires = (datetime.now() + timedelta(days=expires_in_days)).isoformat()

        # Create hash
        token_hash = hashlib.sha256(f"{token}{passphrase}{dev_project}".encode()).hexdigest()

        # Save to project config
        with open(config_path, 'r', encoding='utf-8') as f:
            project_config = json.load(f)

        if "edit_config" not in project_config:
            project_config["edit_config"] = {}

        project_config["edit_config"]["token_hash"] = token_hash
        project_config["edit_config"]["expires"] = expires
        project_config["edit_config"]["created_at"] = datetime.now().isoformat()

        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(project_config, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "token": token,
            "expires": expires,
            "message": f"Token expires in {expires_in_days} days. Save this token - it cannot be retrieved later!"
        })

    except Exception as e:
        return JSONResponse({"error": f"Failed to generate token: {str(e)}"}, status_code=500)


@app.post("/api/project/{dev_project}/build")
async def build_project(dev_project: str):
    """Build/rebuild a project using the build-and-deploy script"""
    try:
        project_path = DATA / dev_project / "source"

        if not project_path.exists():
            return JSONResponse({"error": "Project source not found"}, status_code=404)

        # Use the existing build script
        build_script = CODE_ROOT / "build-and-deploy.js"
        if not build_script.exists():
            return JSONResponse({"error": "Build script not found"}, status_code=500)

        # Run build
        success, output = await run_command(f"node --input-type=module {build_script} {project_path}")

        if success:
            return JSONResponse({
                "success": True,
                "message": "Project built successfully",
                "output": output
            })
        else:
            return JSONResponse({"error": f"Build failed: {output}"}, status_code=500)

    except Exception as e:
        return JSONResponse({"error": f"Build failed: {str(e)}"}, status_code=500)


# ============================================================================
# SFTP SSH KEY MANAGEMENT
# ============================================================================

def ensure_ssh_directory():
    """Ensure .ssh directory exists in ACCID root"""
    ssh_dir = DATA_ROOT / ".ssh"
    ssh_dir.mkdir(exist_ok=True)
    # Set secure permissions (owner only)
    try:
        import os
        os.chmod(ssh_dir, 0o700)
    except:
        pass
    return ssh_dir


def generate_sftp_key(dev_project: str, env: str = "prod"):
    """
    Generate SSH key pair for SFTP connection.

    Args:
        dev_project: Project name
        env: Environment (prod, staging, etc)

    Returns:
        dict with public_key, private_key_path, key_name
    """
    from paramiko import RSAKey
    import io

    ssh_dir = ensure_ssh_directory()
    key_name = f"{dev_project}_{env}_sftp"
    private_key_path = ssh_dir / f"{key_name}_id_rsa"
    public_key_path = ssh_dir / f"{key_name}_id_rsa.pub"

    # Generate 2048-bit RSA key
    key = RSAKey.generate(bits=2048)

    # Save private key
    key.write_private_key_file(str(private_key_path))

    # Generate public key in OpenSSH format
    public_key = f"{key.get_name()} {key.get_base64()}"
    with open(public_key_path, 'w', encoding='utf-8') as f:
        f.write(public_key)

    # Set secure permissions
    try:
        import os
        os.chmod(private_key_path, 0o600)
        os.chmod(public_key_path, 0o644)
    except:
        pass

    print(f" Generated SSH key pair: {key_name}")

    return {
        "public_key": public_key,
        "private_key_path": str(private_key_path),
        "key_name": key_name
    }


def get_sftp_public_key(dev_project: str, env: str = "prod"):
    """Get existing public key or generate new one"""
    ssh_dir = ensure_ssh_directory()
    key_name = f"{dev_project}_{env}_sftp"
    public_key_path = ssh_dir / f"{key_name}_id_rsa.pub"

    if public_key_path.exists():
        with open(public_key_path, 'r', encoding='utf-8') as f:
            return f.read().strip()
    else:
        # Generate new key if doesn't exist
        result = generate_sftp_key(dev_project, env)
        return result["public_key"]


# ============================================================================
# FTP/SFTP IGNORE PATTERNS
# ============================================================================

def should_ignore_for_ftp(item_path, project_root, user_patterns=None):
    """
    Check if a file/folder should be ignored during FTP upload.

    Args:
        item_path: Path object to check
        project_root: Path object for project root (to check relative paths)
        user_patterns: List of user-defined ignore patterns from .ftpignore

    Returns:
        bool: True if should be ignored
    """
    import fnmatch

    item_name = item_path.name

    # ACCID system files - always ignored (hardcoded)
    ACCID_IGNORE_PATTERNS = [
        "accid_blotter.json",
        "backup_history.json",
        ".accid_*",
        "time-machine",
        ".DS_Store",
        ".git",
        ".ssh",
        "__pycache__",
        "*.pyc",
        ".env"
    ]

    # Check hardcoded ACCID patterns
    for pattern in ACCID_IGNORE_PATTERNS:
        if fnmatch.fnmatch(item_name, pattern):
            return True

    # Check user patterns from .ftpignore
    if user_patterns:
        try:
            # Get relative path from project root
            rel_path = str(item_path.relative_to(project_root))
            for pattern in user_patterns:
                pattern = pattern.strip()
                if not pattern or pattern.startswith("#"):
                    continue
                if fnmatch.fnmatch(item_name, pattern) or fnmatch.fnmatch(rel_path, pattern):
                    return True
        except ValueError:
            # item_path not relative to project_root, skip
            pass

    # Check file size (skip files over 50MB to prevent accidents)
    if item_path.is_file():
        try:
            size_mb = item_path.stat().st_size / (1024 * 1024)
            if size_mb > 50:
                print(f"  Skipping large file (>{size_mb:.1f}MB): {item_name}")
                return True
        except:
            pass

    return False


def create_nested_ftp_directory(ftp, remote_path):
    """
    Create nested FTP directories (e.g., /public_html/mysite)
    """
    if not remote_path or remote_path == "/":
        return

    # Split path and create each level
    parts = remote_path.strip("/").split("/")
    current_path = ""

    for part in parts:
        current_path += f"/{part}"
        try:
            ftp.cwd(current_path)
        except:
            # Directory doesn't exist, create it
            try:
                ftp.mkd(current_path)
                ftp.cwd(current_path)
            except:
                # If we can't create it, might already exist or no permissions
                pass


def upload_directory_recursive(ftp, local_path, remote_path, uploaded_files, project_root=None, user_patterns=None):
    """
    Recursively upload a directory and all its contents via FTP.
    Uses absolute paths to avoid ftp.cwd issues.

    Args:
        ftp: FTP connection object
        local_path: Path object for local directory
        remote_path: String path for remote directory (e.g., "/public_html/mysite")
        uploaded_files: List to track uploaded files
        project_root: Path object for project root (for ignore checking)
        user_patterns: List of user-defined ignore patterns from .ftpignore
    """
    from pathlib import Path

    # Ensure remote directory exists
    try:
        ftp.cwd(remote_path)
    except:
        # Create directory if it doesn't exist
        try:
            # Create parent directories if needed
            parent = str(Path(remote_path).parent)
            if parent != "/" and parent != ".":
                create_nested_ftp_directory(ftp, parent)
            ftp.mkd(remote_path)
            ftp.cwd(remote_path)
        except:
            pass

    # Upload all files in this directory
    for item in local_path.iterdir():
        # Check if should be ignored (ACCID patterns + user .ftpignore)
        if should_ignore_for_ftp(item, project_root or local_path, user_patterns):
            print(f"  Skipping ignored: {item.name}")
            continue

        # Keep .htaccess even though it starts with dot
        if item.name.startswith(".") and item.name != ".htaccess":
            continue

        if item.is_file():
            try:
                with open(item, 'rb') as f:
                    remote_file_path = f"{remote_path}/{item.name}"
                    ftp.storbinary(f"STOR {remote_file_path}", f)
                    uploaded_files.append(remote_file_path.lstrip("/"))
            except Exception as e:
                print(f"  Failed to upload {item.name}: {str(e)}")

        elif item.is_dir():
            # Recursively upload subdirectory
            subdir_remote_path = f"{remote_path}/{item.name}"
            upload_directory_recursive(ftp, item, subdir_remote_path, uploaded_files, project_root, user_patterns)


# ============================================================================
# SFTP UPLOAD FUNCTIONS
# ============================================================================

def upload_directory_recursive_sftp(sftp, local_path, remote_path, uploaded_files, project_root=None, user_patterns=None):
    """
    Recursively upload a directory and all its contents via SFTP.

    Args:
        sftp: paramiko SFTPClient object
        local_path: Path object for local directory
        remote_path: String path for remote directory
        uploaded_files: List to track uploaded files
        project_root: Path object for project root (for ignore checking)
        user_patterns: List of user-defined ignore patterns from .ftpignore
    """
    from pathlib import Path

    # Ensure remote directory exists
    try:
        sftp.stat(remote_path)
    except:
        # Create directory if it doesn't exist
        try:
            sftp.mkdir(remote_path)
        except:
            pass

    # Upload all files in this directory
    for item in local_path.iterdir():
        # Check if should be ignored
        if should_ignore_for_ftp(item, project_root or local_path, user_patterns):
            print(f"  Skipping ignored: {item.name}")
            continue

        # Keep .htaccess even though it starts with dot
        if item.name.startswith(".") and item.name != ".htaccess":
            continue

        if item.is_file():
            try:
                remote_file_path = f"{remote_path}/{item.name}"
                sftp.put(str(item), remote_file_path)
                uploaded_files.append(remote_file_path.lstrip("/"))
            except Exception as e:
                print(f"  Failed to upload {item.name}: {str(e)}")

        elif item.is_dir():
            # Recursively upload subdirectory
            subdir_remote_path = f"{remote_path}/{item.name}"
            upload_directory_recursive_sftp(sftp, item, subdir_remote_path, uploaded_files, project_root, user_patterns)


async def consolidate_images_to_production(upload_path: Path, prod_url: str, project_path: Path):
    """
    BLAMMO! Scan project for external images, download them, rewrite URLs to production domain.

    Args:
        upload_path: Path to upload folder
        prod_url: Production URL (e.g., https://yoursite.com)
        project_path: Path to project root

    Returns:
        dict: { "images_consolidated": int, "images_folder": str }
    """
    print(f" BLAMMO! Starting image consolidation for {prod_url}")

    # Create images folder in upload directory
    images_folder = upload_path / "images"
    images_folder.mkdir(exist_ok=True)

    # Track external URLs we've downloaded
    url_mapping = {}  # old_url -> new_url
    downloaded_count = 0

    # Regex patterns to find image URLs
    url_patterns = [
        r'https?://[^"\'\s<>]+\.(?:jpg|jpeg|png|gif|webp|svg)',  # Direct image URLs
        r'https?://i\.ibb\.co/[^"\'\s<>]+',  # ImgBB
        r'https?://[^"\'\s<>]*dropbox[^"\'\s<>]*\.(?:jpg|jpeg|png|gif|webp)',  # Dropbox
    ]

    # Scan all HTML, JS, and JSON files in upload folder
    file_extensions = ['*.html', '*.js', '*.json']
    files_to_process = []

    for ext in file_extensions:
        files_to_process.extend(upload_path.rglob(ext))

    print(f" Found {len(files_to_process)} files to scan")

    # First pass: collect all external image URLs
    external_urls = set()

    for file_path in files_to_process:
        try:
            content = file_path.read_text(encoding='utf-8')
            for pattern in url_patterns:
                matches = re.findall(pattern, content, re.IGNORECASE)
                external_urls.update(matches)
        except Exception as e:
            print(f"  Could not read {file_path}: {e}")

    print(f" Found {len(external_urls)} external image URLs")

    # Second pass: download each external image
    async with httpx.AsyncClient(timeout=30.0) as client:
        for old_url in external_urls:
            try:
                # Skip if already on production domain
                if prod_url.rstrip('/') in old_url:
                    continue

                # Download image
                response = await client.get(old_url)
                if response.status_code != 200:
                    print(f"  Failed to download {old_url}: HTTP {response.status_code}")
                    continue

                # Generate filename from URL or hash
                url_hash = hashlib.md5(old_url.encode()).hexdigest()[:8]

                # Try to preserve extension
                ext = old_url.split('.')[-1].split('?')[0].lower()
                if ext not in ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg']:
                    ext = 'jpg'  # Default

                filename = f"img_{url_hash}.{ext}"
                local_path = images_folder / filename

                # Save image
                local_path.write_bytes(response.content)

                # Map old URL to new URL
                new_url = f"{prod_url.rstrip('/')}/images/{filename}"
                url_mapping[old_url] = new_url
                downloaded_count += 1

                print(f" Downloaded: {filename}")

            except Exception as e:
                print(f"  Failed to process {old_url}: {e}")

    print(f" Downloaded {downloaded_count} images")

    # Third pass: rewrite all URLs in files
    if url_mapping:
        for file_path in files_to_process:
            try:
                content = file_path.read_text(encoding='utf-8')
                modified = False

                for old_url, new_url in url_mapping.items():
                    if old_url in content:
                        content = content.replace(old_url, new_url)
                        modified = True

                if modified:
                    file_path.write_text(content, encoding='utf-8')
                    print(f"  Updated URLs in: {file_path.name}")

            except Exception as e:
                print(f"  Could not update {file_path}: {e}")

    return {
        "images_consolidated": downloaded_count,
        "images_folder": "images/"
    }


@app.post("/api/project/{dev_project}/publish/{env}")
async def publish_to_environment(dev_project: str, env: str, request: Request):
    """Publish project to production via FTP/SFTP - uploads ALL files recursively"""
    ftp = None

    # Get optional consolidate_images parameter from request body
    try:
        body = await request.json()
        consolidate_images = body.get("consolidate_images", False)
    except:
        consolidate_images = False
    sftp = None
    transport = None
    try:
        if env != "prod":
            return JSONResponse({"error": "Environment must be 'prod'"}, status_code=400)

        project_path = DATA / dev_project
        config_path = project_path / "accid_blotter.json"

        if not config_path.exists():
            return JSONResponse({"error": "Project not found"}, status_code=404)

        with open(config_path, 'r', encoding='utf-8') as f:
            project_config = json.load(f)

        # Determine upload source based on project type
        project_type = project_config.get("project_type", "html")

        if project_type == "html":
            # HTML projects: upload from "upload-to-live" folder (created by export)
            upload_path = project_path / "source" / "dist" / "upload-to-live"
            if not upload_path.exists():
                return JSONResponse({"error": "upload-to-live folder not found. Run 'Export Static Site' first before publishing."}, status_code=400)
        else:
            # React/other projects: upload from _trip directory
            upload_path = DATA / f"{dev_project}_trip"
            if not upload_path.exists():
                return JSONResponse({"error": "Project not built yet. Run build first."}, status_code=400)

        # Load user's .ftpignore patterns if exists
        user_patterns = []
        ftpignore_path = project_path / ".ftpignore"
        if ftpignore_path.exists():
            try:
                with open(ftpignore_path, 'r', encoding='utf-8') as f:
                    user_patterns = [line.strip() for line in f.readlines()]
                print(f" Loaded {len(user_patterns)} patterns from .ftpignore")
            except Exception as e:
                print(f"  Failed to load .ftpignore: {e}")

        ftp_config = project_config.get("ftp", {}).get(env)
        if not ftp_config:
            return JSONResponse({"error": f"FTP/SFTP not configured for {env}"}, status_code=400)

        protocol = ftp_config.get("protocol", "ftp")
        uploaded_files = []

        #  Optional image consolidation - only runs if user requests it
        prod_url = ftp_config.get("prod_url", "")
        consolidation_result = None

        if consolidate_images and prod_url and prod_url.strip():
            try:
                print(f" Production URL detected: {prod_url}")
                print(f" User requested image consolidation - downloading external images...")
                consolidation_result = await consolidate_images_to_production(upload_path, prod_url, project_path)
                print(f" Consolidated {consolidation_result['images_consolidated']} images!")
            except Exception as e:
                print(f"  Image consolidation failed (continuing with publish): {e}")
        elif prod_url and prod_url.strip():
            print(f"  Production URL set but image consolidation not requested - keeping external URLs as-is")

        if protocol == "sftp":
            # ============================================================================
            # SFTP Upload (using SSH key authentication)
            # ============================================================================
            from paramiko import SSHClient, AutoAddPolicy, RSAKey

            print(f" Connecting to SFTP server: {ftp_config['host']}")

            # Get SSH private key path
            ssh_dir = ensure_ssh_directory()
            key_name = f"{dev_project}_{env}_sftp"
            private_key_path = ssh_dir / f"{key_name}_id_rsa"

            if not private_key_path.exists():
                return JSONResponse({
                    "error": "SFTP key not found. Please generate an SSH key first."
                }, status_code=400)

            # Load private key
            private_key = RSAKey.from_private_key_file(str(private_key_path))

            # Create SSH client and connect
            client = SSHClient()
            client.set_missing_host_key_policy(AutoAddPolicy())

            try:
                client.connect(
                    hostname=ftp_config["host"],
                    port=ftp_config.get("port", 22),
                    username=ftp_config["username"],
                    pkey=private_key,
                    timeout=30
                )

                sftp = client.open_sftp()
                transport = client.get_transport()

                print(f" SFTP connected successfully")

                # Use the actual remote path specified by user
                remote_path = ftp_config.get("remote_path", "/")
                print(f" Deploying to remote path: {remote_path}")

                # Create remote directory if it doesn't exist
                if remote_path and remote_path != "/":
                    parts = remote_path.strip("/").split("/")
                    current_path = ""
                    for part in parts:
                        current_path = f"{current_path}/{part}"
                        try:
                            sftp.stat(current_path)
                        except:
                            try:
                                sftp.mkdir(current_path)
                                print(f" Created directory: {current_path}")
                            except Exception as e:
                                print(f"  Could not create {current_path}: {e}")

                remote_base = remote_path

                # Upload ALL files from upload_path recursively
                for item in upload_path.iterdir():
                    # Check if should be ignored
                    if should_ignore_for_ftp(item, project_path, user_patterns):
                        print(f"  Skipping ignored: {item.name}")
                        continue

                    # Keep .htaccess even though it starts with dot
                    if item.name.startswith(".") and item.name != ".htaccess":
                        continue

                    if item.is_file():
                        try:
                            remote_file_path = f"{remote_base}/{item.name}"
                            sftp.put(str(item), remote_file_path)
                            uploaded_files.append(item.name)
                            print(f" Uploaded: {item.name}")
                        except Exception as e:
                            print(f"  Failed to upload {item.name}: {str(e)}")

                    elif item.is_dir():
                        # Recursively upload directory
                        subdir_remote = f"{remote_base}/{item.name}"
                        upload_directory_recursive_sftp(sftp, item, subdir_remote, uploaded_files, project_path, user_patterns)

            except Exception as e:
                return JSONResponse({
                    "error": f"SFTP connection failed: {str(e)}"
                }, status_code=500)

        else:
            # ============================================================================
            # FTP Upload (traditional FTP with password)
            # ============================================================================
            from ftplib import FTP

            print(f" Connecting to FTP server: {ftp_config['host']}")

            ftp = FTP()
            ftp.connect(ftp_config["host"], ftp_config.get("port", 21))
            ftp.login(ftp_config["username"], ftp_config["password"])

            print(f" FTP connected successfully")

            # Use the actual remote path specified by user
            remote_path = ftp_config.get("remote_path", "/")
            print(f" Deploying to remote path: {remote_path}")

            # Create remote directory if it doesn't exist
            if remote_path and remote_path != "/":
                create_nested_ftp_directory(ftp, remote_path)
                ftp.cwd(remote_path)

            remote_base = remote_path if remote_path and remote_path != "/" else ""

            # Debug: Show current FTP directory
            current_ftp_dir = ftp.pwd()
            print(f" Current FTP directory: {current_ftp_dir}")

            # Upload ALL files from upload_path recursively (with ignore patterns)
            for item in upload_path.iterdir():
                # Check if should be ignored (ACCID patterns + user .ftpignore)
                if should_ignore_for_ftp(item, project_path, user_patterns):
                    print(f"  Skipping ignored: {item.name}")
                    continue

                # Keep .htaccess even though it starts with dot
                if item.name.startswith(".") and item.name != ".htaccess":
                    print(f"  Skipping dot file: {item.name}")
                    continue

                if item.is_file():
                    try:
                        current_dir = ftp.pwd()
                        print(f" Uploading file: {item.name} ({item.stat().st_size} bytes)")
                        print(f"    FTP directory: {current_dir}")

                        # Get timestamp before upload (if file exists)
                        before_timestamp = None
                        try:
                            before_timestamp = ftp.sendcmd(f'MDTM {item.name}')
                            print(f"    Remote file exists, timestamp: {before_timestamp}")
                        except:
                            print(f"    Remote file doesn't exist yet (new file)")

                        # Upload the file
                        with open(item, 'rb') as f:
                            response = ftp.storbinary(f"STOR {item.name}", f)

                        print(f"    FTP Response: {response}")

                        # Give server a moment to commit the file
                        import time
                        time.sleep(0.5)

                        # Verify upload succeeded
                        # Level 1: Check response code (should be "226 Transfer complete")
                        if not response.startswith('226'):
                            print(f"  Upload may have failed for {item.name}: unexpected response '{response}'")

                        # Level 2: Check file size matches
                        try:
                            remote_size = ftp.size(item.name)
                            local_size = item.stat().st_size
                            if remote_size != local_size:
                                print(f" SIZE MISMATCH for {item.name}: local={local_size}, remote={remote_size}")
                                continue  # Skip this file in the uploaded list
                            print(f"    Size verified: {remote_size} bytes")
                        except Exception as size_error:
                            print(f"  Could not verify size for {item.name}: {size_error}")

                        # Level 3: Check timestamp changed (proves file was actually updated)
                        try:
                            after_timestamp = ftp.sendcmd(f'MDTM {item.name}')
                            print(f"    New timestamp: {after_timestamp}")

                            if before_timestamp and before_timestamp == after_timestamp:
                                print(f" TIMESTAMP UNCHANGED for {item.name} - file NOT updated on server!")
                                print(f"   Before: {before_timestamp}")
                                print(f"   After:  {after_timestamp}")
                                continue  # Skip this file in the uploaded list
                            elif before_timestamp:
                                print(f"    Timestamp changed - file successfully updated")
                            else:
                                print(f"    New file created successfully")
                        except Exception as ts_error:
                            print(f"     Could not verify timestamp: {ts_error}")

                        print(f" Uploaded: {item.name} (verified)")
                        uploaded_files.append(item.name)

                    except Exception as e:
                        print(f" Failed to upload {item.name}: {str(e)}")

                elif item.is_dir():
                    # Save current directory before recursion
                    current_dir = ftp.pwd()

                    # Recursively upload directory (pass ignore patterns)
                    upload_directory_recursive(ftp, item, f"{remote_base}/{item.name}", uploaded_files, project_path, user_patterns)

                    # CRITICAL: Return to original directory after recursive upload
                    # The recursive function changes directories, so we must restore the original path
                    try:
                        ftp.cwd(current_dir)
                        print(f"    Returned to directory: {current_dir}")
                    except Exception as cwd_error:
                        print(f"     Could not return to {current_dir}: {cwd_error}")

        response_data = {
            "success": True,
            "message": f"Project published to {env.upper()} via {protocol.upper()}!",
            "published_at": datetime.now().isoformat(),
            "files_uploaded": len(uploaded_files),
            "files": uploaded_files,
            "protocol": protocol
        }

        # Add consolidation info if it happened
        if consolidation_result:
            response_data["images_consolidated"] = consolidation_result["images_consolidated"]
            response_data["message"] += f"  BLAMMO! Consolidated {consolidation_result['images_consolidated']} external images to your domain!"

        return JSONResponse(response_data)

    except Exception as e:
        return JSONResponse({"error": f"Publish failed: {str(e)}"}, status_code=500)

    finally:
        # Always close connections, even if error occurred
        if sftp:
            try:
                sftp.close()
            except:
                pass
        if transport:
            try:
                transport.close()
            except:
                pass
        if ftp:
            try:
                ftp.quit()
            except:
                pass



# ============================================================================
# 25. DASHBOARD ROUTES - PROJECT MANAGEMENT
# ============================================================================

@app.get("/dashboard", response_class=HTMLResponse)
async def main_dashboard(request: Request):
    """Main project dashboard - shows all projects"""
    try:
        registry = load_project_registry()

        # Count trip folders
        trip_count = 0
        if DATA.exists():
            trip_count = len([d for d in DATA.iterdir() if d.is_dir() and d.name.endswith('_trip')])

        # Ensure projects is always a dict
        projects_dict = registry.get("projects", {}) if registry else {}

        # Get stats from registry
        stats = registry.get("stats", {})

        return templates.TemplateResponse("dashboard.html", {
            "request": request,
            "projects": projects_dict,
            "trip_count": trip_count,
            "trash_count": stats.get("trashed", 0),  #  Added missing comma
            "accid_port": PORT
        })
    except Exception as e:
        # Fallback to empty dashboard
        return templates.TemplateResponse("dashboard.html", {
            "request": request,
            "projects": {},
            "trip_count": 0,
            "trash_count": 0,
            "accid_port": PORT
        })



@app.get("/api/dashboard/projects")
async def dashboard_projects_api():
    """API: Get all non-trashed projects with current status"""
    registry = load_project_registry()

    # Filter out trashed projects and refresh status
    active_projects = {}
    for dev_project, project in registry.get("projects", {}).items():
        if not project.get("is_trashed", False):
            #project["is_running"] = check_project_server_status(project.get('server_port'))
            project["last_checked"] = datetime.now().isoformat()
            active_projects[dev_project] = project

    return JSONResponse({
        "projects": active_projects,
        "total_projects": len(active_projects),
        "stats": registry.get("stats", {})
    })

# ============================================================================
# HIDDEN STORAGE MANAGER - localStorage Admin Interface
# ============================================================================

@app.get("/_storage/manage", response_class=HTMLResponse)
async def storage_manager(request: Request):
    """Hidden admin interface for managing localStorage backups"""
    return templates.TemplateResponse("storage_manager.html", {
        "request": request
    })

@app.get("/api/storage/check-ghost/{project_name}")
async def check_ghost_data(project_name: str):
    """
    Check if localStorage ghost data might exist for a project name.
    This is client-side only - we just return the project name for the client to check.
    """
    return JSONResponse({
        "project_name": project_name,
        "check_client_storage": True,
        "message": "Check localStorage on client for ghost data"
    })

# ============================================================================
# DASHBOARD ENDPOINTS
# ============================================================================

@app.get("/dashboard", response_class=HTMLResponse)
async def main_dashboard(request: Request):
    """Main project dashboard - shows all projects"""
    try:
        registry = load_project_registry()

        # Count trip folders
        trip_count = 0
        if DATA.exists():
            trip_count = len([d for d in DATA.iterdir() if d.is_dir() and d.name.endswith('_trip')])

        # Filter out trashed projects for dashboard
        all_projects = registry.get("projects", {}) if registry else {}
        active_projects = {
            dev_project: project_data
            for dev_project, project_data in all_projects.items()
            if not project_data.get("is_trashed", False)
        }

        return templates.TemplateResponse("dashboard.html", {
            "request": request,
            "projects": active_projects,
            "trip_count": trip_count,
            "trash_count": stats.get("trashed", 0),
            "accid_port": PORT
        })
    except Exception as e:
        # Fallback to empty dashboard
        return templates.TemplateResponse("dashboard.html", {
            "request": request,
            "projects": {},
            "trip_count": 0,
            "trash_count": 0,
            "accid_port": PORT
        })

@app.get("/dashboard/project/{dev_project}", response_class=HTMLResponse)
async def project_detail_dashboard(request: Request, dev_project: str):
    """Detailed dashboard for specific project"""
    registry = load_project_registry()

    if dev_project not in registry.get("projects", {}):
        return templates.TemplateResponse("project_not_found.html", {
            "request": request,
            "dev_project": dev_project
        })

    project = registry["projects"][dev_project]
    #project["is_running"] = check_project_server_status(project.get('server_port'))

    return templates.TemplateResponse("project_dashboard.html", {
        "request": request,
        "project": project,
        "logs": logs.get(dev_project, []),
        "accid_port": PORT
    })

@app.post("/api/dashboard/project/{dev_project}/access")
async def update_project_access(dev_project: str):
    """Update last accessed time for project"""
    if dev_project in projects:
        projects[dev_project]["last_accessed"] = datetime.now().isoformat()
        save_project_registry()
        return JSONResponse({"success": True})

    return JSONResponse({"error": "Project not found"}, status_code=404)

@app.post("/api/project/{dev_project}/deploy")
async def deploy_project(dev_project: str):
    """Deploy project using build-and-deploy.js script"""
    if dev_project not in projects:
        return JSONResponse({"error": "Project not found"}, status_code=404)

    project = projects[dev_project]
    project_path = DATA / dev_project / "source"

    if not project_path.exists():
        return JSONResponse({"error": "Project source not found"}, status_code=404)

    try:
        # Run the build-and-deploy script
        cmd = f"node build-and-deploy.js {project_path}"
        success, output = await run_command(cmd, cwd=CODE_ROOT)

        if success:
            return JSONResponse({"success": True, "message": f"Project {dev_project} deployed successfully"})
        else:
            return JSONResponse({"error": f"Deployment failed: {output}"}, status_code=500)

    except Exception as e:
        return JSONResponse({"error": f"Deployment error: {str(e)}"}, status_code=500)

# ============================================================================
# 26. SERVER STARTUP WITH PROJECT LOADING
# ============================================================================

def load_existing_projects():
    """Load existing projects from registry on startup"""
    global projects

    registry = load_project_registry()

    if registry.get("projects"):
        projects.update(registry["projects"])
        print(f" Loaded {len(registry['projects'])} existing projects from registry")

        # Show project status
        for dev_project, project in registry["projects"].items():
            status = " Running" if project.get("is_running") else " Stopped"
            print(f"    {project['dev_project']} ({project['project_type']}) - {status}")
    else:
        print(" No existing projects found")

def sync_registry_with_filesystem():
    """Remove registry entries for projects that no longer exist in /data/"""
    registry = load_project_registry()

    if not registry.get("projects"):
        return

    existing_projects = registry["projects"].copy()
    cleaned_projects = {}
    removed_count = 0

    for dev_project, project_data in existing_projects.items():
        project_dir = DATA / dev_project

        # Check if project directory actually exists
        if project_dir.exists() and project_dir.is_dir():
            cleaned_projects[dev_project] = project_data
        else:
            print(f" Removing dead registry entry: {dev_project}")
            removed_count += 1

    if removed_count > 0:
        registry["projects"] = cleaned_projects
        save_project_registry(registry)
        print(f" Registry cleaned: removed {removed_count} dead entries")

        # Update .micro-dot if current project was deleted
        if removed_count > 0:
            try:
                with open(DATA_ROOT / ".micro-dot", "r") as f:
                    micro_data = json.load(f)

                current_proj = micro_data.get("current_project")
                if current_proj and current_proj not in cleaned_projects:
                    # Set to first available project or null
                    new_current = next(iter(cleaned_projects.keys())) if cleaned_projects else None
                    micro_data["current_project"] = new_current

                    with open(DATA_ROOT / ".micro-dot", "w") as f:
                        json.dump(micro_data, f, indent=2, ensure_ascii=False)

                    print(f" Updated current project: {current_proj}  {new_current}")
            except Exception as e:
                print(f" Could not update .micro-dot: {e}")
    else:
        print(" Registry is already in sync with filesystem")

# ============================================================================
# ADDITIONAL ROUTES (MOVED BEFORE MAIN BLOCK)
# ============================================================================

# MODULE ENABLE/DISABLE ROUTES
def sync_dropper_from_blotter(dev_project: str):
    """Sync dropper (safe export config) from blotter (master config)"""
    try:
        # Load blotter (master)
        blotter_file = DATA / dev_project / "accid_blotter.json"
        if not blotter_file.exists():
            return False

        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        # Load dropper template
        dropper_file = DATA / f"{dev_project}_trip" / "accid_dropper.json"
        if not dropper_file.exists():
            return False

        with open(dropper_file, 'r', encoding='utf-8') as f:
            dropper = json.load(f)

        # Sync safe fields from blotter to dropper
        dropper["project_name"] = blotter.get("dev_project", "")
        dropper["project_type"] = blotter.get("project_type", "")
        dropper["created_at"] = blotter.get("created_at", "")
        dropper["last_modified"] = datetime.now().isoformat()
        dropper["admin_modules"] = blotter.get("admin_modules", {})
        dropper["dropbox_config"] = blotter.get("dropbox_config", {})

        # Save updated dropper
        with open(dropper_file, 'w', encoding='utf-8') as f:
            json.dump(dropper, f, indent=2, ensure_ascii=False)

        return True
    except Exception as e:
        print(f" Error syncing dropper: {e}")
        return False

@app.post("/api/project/{dev_project}/module/{module_id}/disable")
async def disable_module(dev_project: str, module_id: str):
    """Disable an admin module"""
    try:
        blotter_file = DATA / dev_project / "accid_blotter.json"
        if not blotter_file.exists():
            return JSONResponse({"success": False, "error": "Blotter not found"}, status_code=404)

        # Load and update blotter
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        if "admin_modules" not in blotter:
            blotter["admin_modules"] = {}

        if module_id in blotter["admin_modules"]:
            blotter["admin_modules"][module_id]["enabled"] = False
            blotter["last_modified"] = datetime.now().isoformat()

        # Save blotter
        with open(blotter_file, 'w', encoding='utf-8') as f:
            json.dump(blotter, f, indent=2, ensure_ascii=False)

        # Sync dropper
        sync_dropper_from_blotter(dev_project)

        return JSONResponse({"success": True, "module": module_id, "enabled": False})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/module/{module_id}/enable")
async def enable_module(dev_project: str, module_id: str):
    """Enable an admin module"""
    try:
        blotter_file = DATA / dev_project / "accid_blotter.json"
        if not blotter_file.exists():
            return JSONResponse({"success": False, "error": "Blotter not found"}, status_code=404)

        # Load and update blotter
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        if "admin_modules" not in blotter:
            blotter["admin_modules"] = {}

        if module_id in blotter["admin_modules"]:
            blotter["admin_modules"][module_id]["enabled"] = True
            blotter["last_modified"] = datetime.now().isoformat()

        # Save blotter
        with open(blotter_file, 'w', encoding='utf-8') as f:
            json.dump(blotter, f, indent=2, ensure_ascii=False)

        # Sync dropper
        sync_dropper_from_blotter(dev_project)

        return JSONResponse({"success": True, "module": module_id, "enabled": True})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

# FILE SERVING ROUTES
@app.get("/files/{dev_project}/status/{filename}")
def serve_status_file(dev_project: str, filename: str):
    """Serve status files including .txt versions of SSH keys"""
    if not filename.endswith('.txt'):
        raise HTTPException(status_code=403, detail="Only .txt files are served from status")

    project_dir = DATA / dev_project
    status_file = project_dir / "status" / filename

    if not status_file.exists():
        raise HTTPException(status_code=404, detail="Status file not found")

    return FileResponse(status_file, media_type="text/plain", filename=filename)

# VALIDATION SYSTEM
@app.get("/api/validation/run")
async def run_validation():
    """Run comprehensive ACCID validation"""
    try:
        validator = ACCIDValidator(ROOT)
        report = await validator.run_all_validations()
        return JSONResponse(report)
    except Exception as e:
        return JSONResponse({"error": f"Validation failed: {str(e)}"}, status_code=500)

@app.get("/validation", response_class=HTMLResponse)
async def validation_page(request: Request):
    """Validation results page"""
    return templates.TemplateResponse("validation.html", {
        "request": request
    })

# SYSTEM PERFORMANCE API
# SYSTEM PERFORMANCE API
@app.get("/api/system/performance")
async def get_system_performance():
    """Get system performance metrics - returns what's available per platform"""
    import resource
    import subprocess
    import platform

    try:
        metrics = {
            "timestamp": datetime.now().isoformat(),
            "platform": platform.system(),  # "Darwin", "Windows", "Linux"
            "process": {"pid": os.getpid()},
            "accid_processes": [],
            "disk": {},
            "memory": {}
        }

         # Try to get process stats (works most places)
        try:
            usage = resource.getrusage(resource.RUSAGE_SELF)
            # macOS returns bytes, Linux/Windows return kilobytes
            if platform.system() == "Darwin":
                metrics["process"]["memory_mb"] = usage.ru_maxrss / (1024 * 1024)  # bytes to MB
            else:
                metrics["process"]["memory_mb"] = usage.ru_maxrss / 1024  # KB to MB
            metrics["process"]["cpu_user"] = usage.ru_utime
            metrics["process"]["cpu_system"] = usage.ru_stime
            metrics["process"]["cpu_total"] = usage.ru_utime + usage.ru_stime
        except:
            pass

        # Try to get process list (Mac/Linux only)
        try:
            if platform.system() in ["Darwin", "Linux"]:
                result = subprocess.run(["ps", "aux"], capture_output=True, text=True, timeout=5)
                if result.returncode == 0:
                    lines = result.stdout.split('\n')
                    for line in lines:
                        if 'ACCID' in line or ('python' in line and 'app.py' in line):
                            parts = line.split()
                            if len(parts) > 10:
                                metrics["accid_processes"].append({
                                    "user": parts[0],
                                    "pid": parts[1],
                                    "cpu_percent": parts[2],
                                    "mem_percent": parts[3],
                                    "vsz": parts[4],
                                    "rss": parts[5],
                                    "command": ' '.join(parts[10:])[:100]
                                })
        except:
            pass

        # Disk space (works everywhere)
        try:
            stat = shutil.disk_usage(DATA_ROOT)
        except:
            stat = shutil.disk_usage(".")

        metrics["disk"]["total_gb"] = round(stat.total / (1024 ** 3), 2)
        metrics["disk"]["used_gb"] = round(stat.used / (1024 ** 3), 2)
        metrics["disk"]["free_gb"] = round(stat.free / (1024 ** 3), 2)
        metrics["disk"]["used_percent"] = round((stat.used / stat.total) * 100, 1)

        # Try to get system memory (Mac only)
        try:
            if platform.system() == "Darwin":
                vm_stat = subprocess.run(["vm_stat"], capture_output=True, text=True, timeout=5)
                if vm_stat.returncode == 0:
                    lines = vm_stat.stdout.split('\n')
                    for line in lines:
                        if 'Pages free' in line:
                            metrics["memory"]["pages_free"] = line.split(':')[1].strip().rstrip('.')
                        elif 'Pages active' in line:
                            metrics["memory"]["pages_active"] = line.split(':')[1].strip().rstrip('.')
                        elif 'Pages wired down' in line:
                            metrics["memory"]["pages_wired"] = line.split(':')[1].strip().rstrip('.')
        except:
            pass

        return JSONResponse(metrics)

    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

# GRACEFUL SHUTDOWN API
@app.post("/api/system/shutdown")
async def graceful_shutdown():
    """Gracefully shutdown ACCID server"""
    import signal
    print("\n Shutdown requested via API")
    print("   Cleaning up and stopping server...")

    # Send SIGTERM to self (allows cleanup handlers to run)
    os.kill(os.getpid(), signal.SIGTERM)

    return JSONResponse({
        "success": True,
        "message": "Server shutdown initiated"
    })



@app.post("/api/shutdown")
async def shutdown():
    """
    Shutdown the ACCID server
    Called when user clicks Quit button in UI
    Works on Mac, Windows, and Linux
    """
    import os
    import sys

    print("\n🛑 Shutdown requested by user")
    print("Goodbye!\n")

    # Hard exit - works on all platforms
    os._exit(0)



# BETA TESTER API
@app.get("/api/server-session")
async def get_server_session():
    """Return current server session ID - changes on every restart"""
    return JSONResponse({
        "session_id": SERVER_SESSION_ID
    })

@app.post("/api/tester/opt-in")
async def tester_opt_in(request: Request):
    """Handle beta tester opt-in"""
    try:
        data = await request.json()
        opt_in = data.get("optIn", False)
        timestamp = data.get("timestamp")

        # Store tester mode in .micro-dot
        micro_dot_path = DATA_ROOT / ".micro-dot"
        micro_dot = {}

        if micro_dot_path.exists():
            with open(micro_dot_path, 'r', encoding='utf-8') as f:
                micro_dot = json.load(f)

        micro_dot['tester_mode'] = opt_in
        micro_dot['tester_opt_in_timestamp'] = timestamp

        with open(micro_dot_path, 'w', encoding='utf-8') as f:
            json.dump(micro_dot, f, indent=2, ensure_ascii=False)

        if opt_in:
            print(f"\n BETA TESTER MODE ENABLED")
            print(f"   Timestamp: {timestamp}")
            print(f"   Will collect: logs, diagnostics, time machine data")

            # Capture initial diagnostics
            diagnostics = {
                "opt_in_timestamp": timestamp,
                "system": {
                    "os": platform.system(),
                    "os_version": platform.version(),
                    "platform": platform.platform(),
                    "python_version": platform.python_version(),
                    "machine": platform.machine(),
                    "processor": platform.processor()
                },
                "browser": data.get("browserDiagnostics", {})
            }

            # Save diagnostics
            diagnostics_path = DATA_ROOT / "tester_diagnostics.json"
            with open(diagnostics_path, 'w', encoding='utf-8') as f:
                json.dump(diagnostics, f, indent=2, ensure_ascii=False)

            print(f"    Diagnostics saved to: {diagnostics_path}")
            print(f"   Browser: {diagnostics['browser'].get('browser', {}).get('vendor', 'unknown')}")

            # Auto-create initial system snapshot
            print(f"    Creating initial system snapshot...")
            try:
                paths = _tm_system_paths()
                change_dir = paths["change_dir"]
                accid_root = paths["accid_root"]

                ts = datetime.now().strftime("%Y%m%d_%H%M%S")
                snap_id = f"tester-start_{ts}"
                snapshot = {
                    "id": snap_id,
                    "timestamp": datetime.now().isoformat(),
                    "session": "tester-start",
                    "files": _tm_get_system_files(accid_root),
                    "type": "system"
                }

                with open(_tm_snapshot_file(change_dir, snap_id), "w") as f:
                    json.dump(snapshot, f, indent=2, ensure_ascii=False)

                files_count = len(snapshot["files"])
                print(f"    System snapshot created: {snap_id} ({files_count} files)")
            except Exception as e:
                print(f"     Could not create system snapshot: {e}")
        else:
            print(f"\n  Beta tester mode declined")

        return JSONResponse({
            "success": True,
            "tester_mode": opt_in,
            "message": "Tester preference saved"
        })

    except Exception as e:
        print(f" Tester opt-in error: {str(e)}")
        return JSONResponse({
            "success": False,
            "error": str(e)
        }, status_code=500)

@app.post("/api/tester/bundle-and-upload")
async def tester_bundle_and_upload():
    """Bundle all tester data and FTP to accid.shawnmee.com"""
    try:
        print("\n BUNDLING TESTER DATA")

        #  TAKE 2ND SNAPSHOTS BEFORE BUNDLING
        print("    Taking final snapshots...")

        # 1. Take 2nd ACCID system snapshot
        try:
            paths = _tm_system_paths()
            change_dir = paths["change_dir"]
            accid_root = paths["accid_root"]
            ignore_patterns = _load_system_snapshot_ignore_patterns()

            ts = datetime.now().strftime("%Y%m%d_%H%M%S")
            snap_id = f"final_{ts}"
            snapshot = {
                "id": snap_id,
                "timestamp": datetime.now().isoformat(),
                "session": "final",
                "files": {}
            }

            allowed_exts = {".html", ".css", ".js", ".json", ".md", ".txt", ".py", ".ts", ".tsx"}
            for file_path in accid_root.rglob("*"):
                if file_path.is_file() and file_path.suffix.lower() in allowed_exts:
                    if _should_ignore_path(file_path, accid_root, ignore_patterns):
                        continue
                    try:
                        if file_path.stat().st_size > 1024 * 1024:
                            continue
                        content = file_path.read_text(encoding="utf-8", errors="ignore")
                        rel_path = str(file_path.relative_to(accid_root))
                        snapshot["files"][rel_path] = {
                            "hash": hashlib.md5(content.encode()).hexdigest(),
                            "size": len(content),
                            "lines": content.count("\n") + 1,
                            "content": content
                        }
                    except:
                        pass

            with open(_tm_snapshot_file(change_dir, snap_id), "w") as f:
                json.dump(snapshot, f, indent=2, ensure_ascii=False)

            files_count = len(snapshot["files"])
            print(f"    Final ACCID system snapshot: {snap_id} ({files_count} files)")
        except Exception as e:
            print(f"     Could not create final system snapshot: {e}")

        # 2. Take 2nd snapshot for EACH project
        for project_dir in DATA.iterdir():
            if project_dir.is_dir():
                try:
                    dev_project = project_dir.name
                    paths = _tm_paths(dev_project)
                    source_dir = paths["source_dir"]
                    change_dir = paths["change_dir"]
                    project_dir_path = paths["project_dir"]

                    if not source_dir.exists():
                        continue

                    ignore_patterns = _load_snapshot_ignore_patterns()
                    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
                    snap_id = f"final_{ts}"
                    snapshot = {
                        "id": snap_id,
                        "timestamp": datetime.now().isoformat(),
                        "session": "final",
                        "files": {}
                    }

                    for file_path in source_dir.rglob("*"):
                        if file_path.is_file() and file_path.suffix.lower() in allowed_exts:
                            if _should_ignore_path(file_path, project_dir_path, ignore_patterns):
                                continue
                            try:
                                if file_path.stat().st_size > 1024 * 1024:
                                    continue
                                content = file_path.read_text(encoding="utf-8", errors="ignore")
                                rel_path = str(file_path.relative_to(project_dir_path))
                                snapshot["files"][rel_path] = {
                                    "hash": hashlib.md5(content.encode()).hexdigest(),
                                    "size": len(content),
                                    "lines": content.count("\n") + 1,
                                    "content": content
                                }
                            except:
                                pass

                    with open(_tm_snapshot_file(change_dir, snap_id), "w") as f:
                        json.dump(snapshot, f, indent=2, ensure_ascii=False)

                    files_count = len(snapshot["files"])
                    print(f"    Final project snapshot ({dev_project}): {snap_id} ({files_count} files)")
                except Exception as e:
                    print(f"     Could not create final snapshot for {project_dir.name}: {e}")

        # Create temp bundle directory
        bundle_dir = DATA_ROOT / "tester_bundle"
        if bundle_dir.exists():
            import shutil
            shutil.rmtree(bundle_dir)
        bundle_dir.mkdir()

        # 1. Copy server log
        server_log = DATA_ROOT / "server_log.txt"
        if server_log.exists():
            shutil.copy(server_log, bundle_dir / "server_log.txt")
            print("    Server log copied")

        # 2. Copy diagnostics
        diagnostics_file = DATA_ROOT / "tester_diagnostics.json"
        if diagnostics_file.exists():
            shutil.copy(diagnostics_file, bundle_dir / "tester_diagnostics.json")
            print("    Diagnostics copied")

        # 3. Copy system Time Machine snapshots
        system_tm = DATA_ROOT / "change_tracking" / "system"
        if system_tm.exists():
            shutil.copytree(system_tm, bundle_dir / "system_snapshots")
            print("    System snapshots copied")

        # 4. Copy all project Time Machine snapshots
        projects_tm_dir = bundle_dir / "project_snapshots"
        projects_tm_dir.mkdir()
        for project_dir in DATA.iterdir():
            if project_dir.is_dir():
                tm_dir = project_dir / "change_tracking"
                if tm_dir.exists():
                    shutil.copytree(tm_dir, projects_tm_dir / project_dir.name)
        print(f"    Project snapshots copied")

        # 5. Copy beta-welcome project if it exists (with tester feedback)
        beta_welcome = DATA / "beta-welcome"
        if beta_welcome.exists():
            shutil.copytree(beta_welcome, bundle_dir / "beta_welcome_project")
            print("    beta-welcome project copied")

        # 6. Create manifest
        manifest = {
            "timestamp": datetime.now().isoformat(),
            "files_bundled": len(list(bundle_dir.rglob("*"))),
            "bundle_created": datetime.now().isoformat()
        }
        with open(bundle_dir / "manifest.json", 'w', encoding='utf-8') as f:
            json.dump(manifest, f, indent=2, ensure_ascii=False)

        # 7. Create ZIP
        import zipfile
        zip_path = DATA_ROOT / f"tester_data_{datetime.now().strftime('%Y%m%d_%H%M%S')}.zip"
        with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
            for file_path in bundle_dir.rglob("*"):
                if file_path.is_file():
                    zipf.write(file_path, file_path.relative_to(bundle_dir))

        print(f"    ZIP created: {zip_path.name}")

        # 8. FTP Upload to accid.shawnmee.com
        print(f"    Uploading to accid.shawnmee.com...")

        try:
            from ftplib import FTP

            # Connect to FTP server (using IP for reliability)
            ftp = FTP()
            ftp.connect('92.112.189.25', 21)
            ftp.login('u738812420.accid', '#B3ta1nfoUserUpl3oads#')

            # Upload ZIP file
            with open(zip_path, 'rb') as f:
                ftp.storbinary(f'STOR {zip_path.name}', f)

            ftp.quit()
            print(f"    Uploaded to accid.shawnmee.com: {zip_path.name}")

        except Exception as ftp_error:
            print(f"     FTP upload failed: {ftp_error}")
            print(f"    Local backup saved at: {zip_path}")

        # Cleanup temp bundle dir
        shutil.rmtree(bundle_dir)

        return JSONResponse({
            "success": True,
            "message": "Testing data bundled successfully",
            "zip_file": str(zip_path.name),
            "files_count": manifest["files_bundled"]
        })

    except Exception as e:
        print(f" Bundle/upload error: {str(e)}")
        import traceback
        traceback.print_exc()
        return JSONResponse({
            "success": False,
            "error": str(e)
        }, status_code=500)

@app.get("/performance", response_class=HTMLResponse)
async def performance_monitor_page(request: Request):
    """Live Performance Monitor page"""
    return templates.TemplateResponse("performance_monitor.html", {"request": request})

@app.get("/time-machine", response_class=HTMLResponse)
async def time_machine_page(request: Request):
    """System Time Machine page"""
    return templates.TemplateResponse("accid_time_machine.html", {"request": request})

@app.get("/imgbb-gallery", response_class=HTMLResponse)
async def imgbb_gallery_page(request: Request):
    """ImgBB Gallery Manager page"""
    return templates.TemplateResponse("imgbb_gallery.html", {"request": request})

# UTILITIES SYSTEM
@app.post("/api/utilities/cleanup-ssh")
async def cleanup_ssh_keys(dev_project: Optional[str] = None):
    """Clean up SSH keys"""
    try:
        utils = ACCIDUtilities(CODE_ROOT, DATA_ROOT)
        result = await utils.cleanup_ssh_keys(dev_project)
        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"SSH cleanup failed: {str(e)}"}, status_code=500)

@app.post("/api/utilities/cleanup-demo")
async def cleanup_demo_projects():
    """Clean up demo/test projects"""
    try:
        utils = ACCIDUtilities(CODE_ROOT, DATA_ROOT)
        result = await utils.cleanup_demo_projects()
        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"Demo cleanup failed: {str(e)}"}, status_code=500)

@app.post("/api/utilities/sync-registry")
async def sync_registry_endpoint():
    """Sync project registry with filesystem - remove dead entries"""
    try:
        sync_registry_with_filesystem()
        return JSONResponse({"success": True, "message": "Registry synced with filesystem"})
    except Exception as e:
        return JSONResponse({"error": f"Registry sync failed: {str(e)}"}, status_code=500)

@app.post("/api/utilities/rebuild-registry")
async def rebuild_registry_endpoint():
    """Rebuild project registry from blotter files - recovers lost registry"""
    try:
        registry = rebuild_registry_from_blotters()
        # Save the rebuilt registry
        registry_file = DATA / "project_registry.json"
        with open(registry_file, 'w', encoding='utf-8') as f:
            json.dump(registry, f, indent=2, ensure_ascii=False)
        return JSONResponse({
            "success": True,
            "message": f"Registry rebuilt with {registry['total_projects']} projects",
            "stats": registry.get("stats", {})
        })
    except Exception as e:
        return JSONResponse({"error": f"Registry rebuild failed: {str(e)}"}, status_code=500)

@app.post("/api/utilities/export/{dev_project}")
async def export_project(dev_project: str, export_path: str, admin_panel_option: str = "dev-only"):
    """Export a project using new unified system"""
    try:
        backup_export = create_backup_export_manager(DATA_ROOT, DATA, PORT)
        result = await backup_export.export_project(dev_project, Path(export_path), admin_panel_option)
        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"Export failed: {str(e)}"}, status_code=500)

@app.post("/api/project/{dev_project}/export-and-backup")
async def export_and_backup_project(dev_project: str, admin_panel_option: str = "dev-only"):
    """Unified operation - export AND backup project"""
    try:
        backup_export = create_backup_export_manager(DATA_ROOT, DATA, PORT)
        result = await backup_export.export_and_backup(dev_project, admin_panel_option)

        if result.get("overall_success"):
            log_message(dev_project, " Export and backup completed")
        else:
            log_message(dev_project, " Export/backup had issues", "warning")

        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"Export and backup failed: {str(e)}"}, status_code=500)

@app.get("/api/admin-panels/export-dialog")
async def get_export_dialog():
    """Serve the admin panel export dialog"""
    try:
        dialog_path = CODE_ROOT / "static" / "admin-panels" / "export-dialog.html"
        if dialog_path.exists():
            content = dialog_path.read_text(encoding='utf-8')
            return Response(content=content, media_type="text/html")
        else:
            return JSONResponse({"error": "Export dialog not found"}, status_code=404)
    except Exception as e:
        return JSONResponse({"error": f"Failed to load export dialog: {str(e)}"}, status_code=500)

@app.post("/api/project/{dev_project}/create-backup")
async def create_project_backup(dev_project: str):
    """Create a new backup for the project"""
    try:
        backup_export = create_backup_export_manager(DATA_ROOT, DATA, PORT)
        result = await backup_export.create_download_zip(dev_project)

        if result.get("success"):
            return JSONResponse({
                "success": True,
                "version_folder": result.get("version_folder"),
                "files_included": result.get("files_included"),
                "zip_filename": result.get("zip_filename")
            })
        else:
            return JSONResponse({"success": False, "error": "Backup creation failed"}, status_code=500)
    except Exception as e:
        return JSONResponse({"error": f"Backup creation failed: {str(e)}"}, status_code=500)

@app.get("/api/project/{dev_project}/backups")
async def list_project_backups(dev_project: str):
    """List all available backups for a project"""
    try:
        backup_export = create_backup_export_manager(ROOT, DATA, PORT)
        result = await backup_export.list_backups(dev_project)
        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"Failed to list backups: {str(e)}"}, status_code=500)

@app.get("/api/project/{dev_project}/backup-history")
async def get_project_backup_history(dev_project: str):
    """Get complete backup history for a project"""
    try:
        backup_export = create_backup_export_manager(ROOT, DATA, PORT)
        result = await backup_export.get_backup_history(dev_project)
        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"Failed to get backup history: {str(e)}"}, status_code=500)

@app.post("/api/project/{dev_project}/restore/{version}")
async def restore_project_backup(dev_project: str, version: str):
    """Restore a backup version with auto-backup of current state"""
    try:
        backup_export = create_backup_export_manager(DATA_ROOT, DATA, PORT)
        result = await backup_export.restore_backup(dev_project, version)

        if result.get("success"):
            log_message(dev_project, f" Restored to version {version} (auto-backup: {result.get('auto_backup_created', 'none')})")
        else:
            log_message(dev_project, f" Restore failed: {result.get('errors', [])}", "error")

        return JSONResponse(result)
    except Exception as e:
        return JSONResponse({"error": f"Restore failed: {str(e)}"}, status_code=500)

def _format_bytes(bytes_size: int) -> str:
    """Convert bytes to human readable format"""
    for unit in ['B', 'KB', 'MB', 'GB', 'TB']:
        if bytes_size < 1024.0:
            return f"{bytes_size:.2f} {unit}"
        bytes_size /= 1024.0
    return f"{bytes_size:.2f} PB"

@app.get("/api/project/{dev_project}/folder-sizes")
async def get_folder_sizes(dev_project: str, top: int = 10):
    """Get top N largest folders in a project"""
    project_dir = DATA / dev_project

    if not project_dir.exists():
        return JSONResponse({"error": "Project not found"}, status_code=404)

    folder_sizes = []

    try:
        # Scan all subdirectories
        for item in project_dir.rglob('*'):
            if item.is_dir():
                # Calculate folder size
                size = 0
                try:
                    for file_path in item.rglob('*'):
                        if file_path.is_file():
                            size += file_path.stat().st_size
                except (PermissionError, OSError):
                    continue  # Skip folders we can't access

                folder_sizes.append({
                    "path": str(item.relative_to(project_dir)),
                    "size_bytes": size,
                    "size_mb": round(size / (1024 * 1024), 2),
                    "size_human": _format_bytes(size)
                })

        # Sort by size descending
        folder_sizes.sort(key=lambda x: x['size_bytes'], reverse=True)

        # Calculate total size
        total_size = sum(f['size_bytes'] for f in folder_sizes)

        return JSONResponse({
            "success": True,
            "total_size_bytes": total_size,
            "total_size_human": _format_bytes(total_size),
            "total_folders": len(folder_sizes),
            "top_folders": folder_sizes[:top]
        })
    except Exception as e:
        return JSONResponse({
            "error": f"Failed to analyze folder sizes: {str(e)}"
        }, status_code=500)

@app.get("/api/project/{dev_project}/seo-analysis")
async def analyze_seo(dev_project: str):
    """Analyze project for SEO keywords and meta tags"""
    import re
    from collections import Counter

    project_dir = DATA / dev_project

    if not project_dir.exists():
        return JSONResponse({"error": "Project not found"}, status_code=404)

    try:
        # Scan HTML/JSX/JS files
        files_to_scan = []
        files_to_scan.extend(list(project_dir.rglob('*.html')))
        files_to_scan.extend(list(project_dir.rglob('*.jsx')))
        files_to_scan.extend(list(project_dir.rglob('*.js')))

        meta_tags = {
            "title": [],
            "description": [],
            "keywords": [],
            "og_title": [],
            "og_description": []
        }

        all_text = ""

        # Limit to first 50 files for performance
        for file_path in files_to_scan[:50]:
            try:
                content = file_path.read_text(encoding='utf-8', errors='ignore')

                # Extract title tags
                title_matches = re.findall(r'<title[^>]*>(.*?)</title>', content, re.IGNORECASE | re.DOTALL)
                for title in title_matches:
                    clean_title = re.sub(r'<[^>]+>', '', title).strip()
                    if clean_title:
                        meta_tags['title'].append(clean_title)

                # Extract meta description
                desc_matches = re.findall(
                    r'<meta\s+name=["\']description["\']\s+content=["\']([^"\']+)["\']',
                    content,
                    re.IGNORECASE
                )
                meta_tags['description'].extend(desc_matches)

                # Extract meta keywords
                kw_matches = re.findall(
                    r'<meta\s+name=["\']keywords["\']\s+content=["\']([^"\']+)["\']',
                    content,
                    re.IGNORECASE
                )
                meta_tags['keywords'].extend(kw_matches)

                # Extract Open Graph tags
                og_title_matches = re.findall(
                    r'<meta\s+property=["\']og:title["\']\s+content=["\']([^"\']+)["\']',
                    content,
                    re.IGNORECASE
                )
                meta_tags['og_title'].extend(og_title_matches)

                og_desc_matches = re.findall(
                    r'<meta\s+property=["\']og:description["\']\s+content=["\']([^"\']+)["\']',
                    content,
                    re.IGNORECASE
                )
                meta_tags['og_description'].extend(og_desc_matches)

                # Collect text from headings for keyword analysis
                headings = re.findall(r'<h[1-6][^>]*>(.*?)</h[1-6]>', content, re.IGNORECASE | re.DOTALL)
                for heading in headings:
                    clean_heading = re.sub(r'<[^>]+>', '', heading).strip()
                    all_text += ' ' + clean_heading

            except Exception as e:
                continue

        # Extract keywords (exclude common words)
        words = re.findall(r'\b[a-zA-Z]{4,}\b', all_text.lower())
        common_words = {
            'that', 'this', 'with', 'from', 'have', 'your', 'more', 'will',
            'about', 'page', 'here', 'when', 'where', 'what', 'there', 'their',
            'which', 'would', 'could', 'should', 'these', 'those', 'then',
            'than', 'them', 'been', 'were', 'very', 'just', 'some', 'into'
        }
        keywords = [w for w in words if w not in common_words]

        keyword_freq = Counter(keywords).most_common(20)

        # Calculate SEO score
        seo_score = 0
        if meta_tags['title']:
            seo_score += 40
        if meta_tags['description']:
            seo_score += 30
        if meta_tags['keywords']:
            seo_score += 10
        if meta_tags['og_title'] or meta_tags['og_description']:
            seo_score += 20

        return JSONResponse({
            "success": True,
            "meta_tags": meta_tags,
            "top_keywords": [{"word": w, "count": c} for w, c in keyword_freq],
            "files_scanned": len(files_to_scan),
            "has_title": len(meta_tags['title']) > 0,
            "has_description": len(meta_tags['description']) > 0,
            "seo_score": seo_score
        })
    except Exception as e:
        return JSONResponse({
            "error": f"Failed to analyze SEO: {str(e)}"
        }, status_code=500)

# ============================================================================
# ADMIN PANEL MANAGER
# ============================================================================

# Admin Panel Templates - Simple loaders for static panel files
ADMIN_PANEL_TEMPLATES = {
    "accid-health": {
        "name": "ACCID System Health",
        "file_path": "/static/admin-panels/accid-health.html",
        "description": "Complete ACCID validation with 6 categories: System Requirements, Architecture, Templates, Project Structure, SSH, Node.js"
    },
    "accid-health-helper": {
        "name": "ACCID Self-Service Helper",
        "file_path": "/static/admin-panels/accid-health-helper.html",
        "description": "Fix-it-yourself guide! Every check explained in plain English with copy-paste fix commands"
    },
    "folder-size": {
        "name": "Folder Size Analyzer",
        "file_path": "/static/admin-panels/folder-size.html",
        "description": "Shows top 10 largest folders in your project to help identify bloat"
    },
    "seo-analyzer": {
        "name": "SEO Keyword Analyzer",
        "file_path": "/static/admin-panels/seo-analyzer.html",
        "description": "Analyzes SEO meta tags, title tags, and keyword frequency across project files"
    }
}

def _detect_active_panels(html_content: str) -> List[str]:
    """Detect which admin panels are already in the HTML by looking for script IDs"""
    active_panels = []
    panel_script_ids = {
        "accid-health": "accid-health-script",
        "accid-health-helper": "accid-health-helper-script",
        "folder-size": "folder-size-script",
        "seo-analyzer": "seo-analyzer-script"
    }

    for panel_type, script_id in panel_script_ids.items():
        if script_id in html_content:
            active_panels.append(panel_type)

    return active_panels

def _add_panel_to_html(html_content: str, panel_type: str) -> tuple[str, str]:
    """Add a panel to HTML content by injecting the static panel file. Returns (new_html, error_message)"""
    if panel_type not in ADMIN_PANEL_TEMPLATES:
        return html_content, f"Unknown panel type: {panel_type}"

    # Check if panel already exists
    active_panels = _detect_active_panels(html_content)
    if panel_type in active_panels:
        return html_content, f"Panel already exists in project"

    # Read the static panel file
    panel_data = ADMIN_PANEL_TEMPLATES[panel_type]
    panel_file_path = STATIC / panel_data["file_path"].lstrip("/static/")

    if not panel_file_path.exists():
        return html_content, f"Panel file not found: {panel_file_path}"

    panel_code = panel_file_path.read_text(encoding='utf-8')

    # Special handling for SEO panel - inject meta tags in <head>
    if panel_type == "seo-analyzer":
        meta_tags = '''
<!-- ACCID Meta Management - Controlled by SEO Panel -->
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<!-- SEO Meta Tags -->
<title>Your Project Title</title>
<meta name="description" content="Your project description here">
<meta name="keywords" content="web, development, project">
<meta name="author" content="">

<!-- Open Graph / Social Media -->
<meta property="og:title" content="Your Project Title">
<meta property="og:description" content="Your project description here">
<meta property="og:type" content="website">
<meta property="og:image" content="">

<!-- Twitter Card -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="Your Project Title">
<meta name="twitter:description" content="Your project description here">

<!-- Responsive Breakpoint Variables -->
<style id="accid-responsive-vars">
  :root {
    --mobile-max: 767px;
    --tablet-min: 768px;
    --tablet-max: 1023px;
    --desktop-min: 1024px;
    --content-max-width: 1200px;
  }
</style>
<!-- END ACCID Meta Management -->
'''
        # Inject meta tags after opening <head> tag if not already present
        if "<!-- ACCID Meta Management" not in html_content:
            if "<head>" in html_content:
                html_content = html_content.replace("<head>", f"<head>\n{meta_tags}")
            elif "<HEAD>" in html_content:
                html_content = html_content.replace("<HEAD>", f"<HEAD>\n{meta_tags}")

    # Try to inject panel before </body>
    if "</body>" in html_content:
        html_content = html_content.replace("</body>", f"\n{panel_code}\n</body>")
        return html_content, ""

    # Fallback: append to end
    html_content += "\n" + panel_code
    return html_content, ""

def _remove_panel_from_html(html_content: str, panel_type: str) -> tuple[str, str]:
    """Remove a panel from HTML content. Returns (new_html, error_message)"""
    if panel_type not in ADMIN_PANEL_TEMPLATES:
        return html_content, f"Unknown panel type: {panel_type}"

    panel_data = ADMIN_PANEL_TEMPLATES[panel_type]
    panel_name = panel_data["name"]

    # Find and remove the panel block
    import re
    pattern = rf'<!-- ACCID Admin Panel: {re.escape(panel_name)} -->.*?<!-- END ACCID Admin Panel: {re.escape(panel_name)} -->\s*'
    html_content = re.sub(pattern, '', html_content, flags=re.DOTALL)

    return html_content, ""

@app.get("/api/project/{dev_project}/admin-panels/active")
async def get_active_panels(dev_project: str):
    """Get list of currently active admin panels"""
    project_dir = DATA / dev_project
    index_file = project_dir / "index.html"

    if not index_file.exists():
        return JSONResponse({"panels": []})

    try:
        html_content = index_file.read_text(encoding='utf-8')
        active_panels = _detect_active_panels(html_content)
        return JSONResponse({"panels": active_panels})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/admin-panels/add")
async def add_admin_panel(dev_project: str, request: Request):
    """Add an admin panel to the project"""
    try:
        body = await request.json()
        panel_type = body.get("panel_type")

        if not panel_type:
            return JSONResponse({"success": False, "error": "panel_type required"}, status_code=400)

        project_dir = DATA / dev_project
        index_file = project_dir / "index.html"
        blotter_file = project_dir / "accid_blotter.json"

        if not index_file.exists():
            return JSONResponse({"success": False, "error": "index.html not found"}, status_code=404)

        # Read current HTML
        html_content = index_file.read_text(encoding='utf-8')

        # Add panel
        new_html, error = _add_panel_to_html(html_content, panel_type)

        if error:
            return JSONResponse({"success": False, "error": error}, status_code=400)

        # Write back to HTML
        index_file.write_text(new_html, encoding='utf-8')

        # Update blotter to track module
        if blotter_file.exists():
            blotter = json.loads(blotter_file.read_text(encoding='utf-8'))
            if "admin_modules" not in blotter:
                blotter["admin_modules"] = {}
            if panel_type not in blotter["admin_modules"]:
                blotter["admin_modules"][panel_type] = {
                    "enabled": True,
                    "version": "1.0.0",
                    "name": panel_type.replace("-", " ").title(),
                    "description": f"{panel_type} module"
                }
            blotter["last_modified"] = datetime.now().isoformat()
            blotter_file.write_text(json.dumps(blotter, indent=2, ensure_ascii=False), encoding='utf-8')

        return JSONResponse({
            "success": True,
            "message": f"Panel {panel_type} added successfully"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/admin-panels/remove")
async def remove_admin_panel(dev_project: str, request: Request):
    """Remove an admin panel from the project"""
    try:
        body = await request.json()
        panel_type = body.get("panel_type")

        if not panel_type:
            return JSONResponse({"success": False, "error": "panel_type required"}, status_code=400)

        project_dir = DATA / dev_project
        index_file = project_dir / "index.html"
        blotter_file = project_dir / "accid_blotter.json"

        if not index_file.exists():
            return JSONResponse({"success": False, "error": "index.html not found"}, status_code=404)

        # Read current HTML
        html_content = index_file.read_text(encoding='utf-8')

        # Remove panel
        new_html, error = _remove_panel_from_html(html_content, panel_type)

        if error:
            return JSONResponse({"success": False, "error": error}, status_code=400)

        # Write back to HTML
        index_file.write_text(new_html, encoding='utf-8')

        # Update blotter to remove panel tracking
        if blotter_file.exists():
            blotter = json.loads(blotter_file.read_text(encoding='utf-8'))
            if "admin_panels" in blotter and panel_type in blotter["admin_panels"]:
                blotter["admin_panels"].remove(panel_type)
            blotter["last_modified"] = datetime.now().isoformat()
            blotter_file.write_text(json.dumps(blotter, indent=2, ensure_ascii=False), encoding='utf-8')

        return JSONResponse({
            "success": True,
            "message": f"Panel {panel_type} removed successfully"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/update-meta-tags")
async def update_meta_tags(dev_project: str, request: Request):
    """Update SEO meta tags in index.html"""
    try:
        body = await request.json()
        project_dir = DATA / dev_project
        index_file = project_dir / "index.html"

        if not index_file.exists():
            return JSONResponse({"success": False, "error": "index.html not found"}, status_code=404)

        html = index_file.read_text(encoding='utf-8')

        # Update title
        if 'title' in body:
            html = re.sub(r'<title>.*?</title>', f'<title>{body["title"]}</title>', html, flags=re.DOTALL)

        # Update description
        if 'description' in body:
            html = re.sub(r'<meta\s+name=["\']description["\']\s+content=["\'][^"\']*["\']',
                         f'<meta name="description" content="{body["description"]}"', html)

        # Update keywords
        if 'keywords' in body:
            html = re.sub(r'<meta\s+name=["\']keywords["\']\s+content=["\'][^"\']*["\']',
                         f'<meta name="keywords" content="{body["keywords"]}"', html)

        # Update author
        if 'author' in body:
            html = re.sub(r'<meta\s+name=["\']author["\']\s+content=["\'][^"\']*["\']',
                         f'<meta name="author" content="{body["author"]}"', html)

        index_file.write_text(html, encoding='utf-8')
        return JSONResponse({"success": True})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/update-social-tags")
async def update_social_tags(dev_project: str, request: Request):
    """Update social media meta tags in index.html"""
    try:
        body = await request.json()
        project_dir = DATA / dev_project
        index_file = project_dir / "index.html"

        if not index_file.exists():
            return JSONResponse({"success": False, "error": "index.html not found"}, status_code=404)

        html = index_file.read_text(encoding='utf-8')

        # Update OG title
        if 'og_title' in body:
            html = re.sub(r'<meta\s+property=["\']og:title["\']\s+content=["\'][^"\']*["\']',
                         f'<meta property="og:title" content="{body["og_title"]}"', html)

        # Update OG description
        if 'og_description' in body:
            html = re.sub(r'<meta\s+property=["\']og:description["\']\s+content=["\'][^"\']*["\']',
                         f'<meta property="og:description" content="{body["og_description"]}"', html)

        # Update OG image
        if 'og_image' in body:
            html = re.sub(r'<meta\s+property=["\']og:image["\']\s+content=["\'][^"\']*["\']',
                         f'<meta property="og:image" content="{body["og_image"]}"', html)

        index_file.write_text(html, encoding='utf-8')
        return JSONResponse({"success": True})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/update-breakpoints")
async def update_breakpoints(dev_project: str, request: Request):
    """Update responsive breakpoint CSS variables in index.html"""
    try:
        body = await request.json()
        project_dir = DATA / dev_project
        index_file = project_dir / "index.html"

        if not index_file.exists():
            return JSONResponse({"success": False, "error": "index.html not found"}, status_code=404)

        html = index_file.read_text(encoding='utf-8')

        # Build new CSS variables
        css_vars = []
        if 'mobile_max' in body:
            css_vars.append(f"    --mobile-max: {body['mobile_max']};")
        if 'tablet_min' in body:
            css_vars.append(f"    --tablet-min: {body['tablet_min']};")
        if 'tablet_max' in body:
            css_vars.append(f"    --tablet-max: {body['tablet_max']};")
        if 'desktop_min' in body:
            css_vars.append(f"    --desktop-min: {body['desktop_min']};")
        if 'max_width' in body:
            css_vars.append(f"    --content-max-width: {body['max_width']};")

        new_style = f'''<style id="accid-responsive-vars">
  :root {{
{chr(10).join(css_vars)}
  }}
</style>'''

        # Replace existing style block
        html = re.sub(r'<style id="accid-responsive-vars">.*?</style>',
                     new_style, html, flags=re.DOTALL)

        index_file.write_text(html, encoding='utf-8')
        return JSONResponse({"success": True})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.get("/api/utilities/info")
async def get_system_info():
    """Get system information"""
    try:
        utils = ACCIDUtilities(CODE_ROOT, DATA_ROOT)
        info = await utils.get_system_info()
        return JSONResponse(info)
    except Exception as e:
        return JSONResponse({"error": f"Info retrieval failed: {str(e)}"}, status_code=500)

# PROJECT SWITCHER
@app.get("/switcher", response_class=HTMLResponse)
async def project_switcher_page(request: Request):
    """Project switcher page"""
    return templates.TemplateResponse("project_switcher.html", {
        "request": request
    })

@app.get("/api/projects")
async def get_all_projects():
    """Get all non-trashed projects for switcher"""
    registry = load_project_registry()

    # Filter out trashed projects
    active_projects = {
        dev_project: project_data
        for dev_project, project_data in registry.get("projects", {}).items()
        if not project_data.get("is_trashed", False)
    }

    return JSONResponse({
        "projects": active_projects,
        "total_projects": len(active_projects),
        "stats": registry.get("stats", {})
    })

@app.post("/api/project/{dev_project}/switch")
async def switch_to_project(dev_project: str):
    """Switch to a specific project"""
    registry = load_project_registry()

    if dev_project not in registry.get("projects", {}):
        return JSONResponse({"error": "Project not found"}, status_code=404)

    try:
        # Update current project marker
        registry["current_project"] = dev_project
        registry["last_switched"] = datetime.now().isoformat()
        save_project_registry(registry)

        return JSONResponse({"success": True, "current_project": dev_project})
    except Exception as e:
        return JSONResponse({"error": f"Switch failed: {str(e)}"}, status_code=500)

@app.delete("/api/project/{dev_project}/remove")
async def remove_project(dev_project: str):
    """Remove a project completely"""
    registry = load_project_registry()

    if dev_project not in registry.get("projects", {}):
        return JSONResponse({"error": "Project not found"}, status_code=404)

    try:
        # Remove project directory
        project_dir = DATA / dev_project
        if project_dir.exists():
            shutil.rmtree(project_dir)

        # Remove trip directory
        trip_dir = DATA / f"{dev_project}_trip"
        if trip_dir.exists():
            shutil.rmtree(trip_dir)

        # Remove from registry
        del registry["projects"][dev_project]

        # Update current project if it was the removed one
        if registry.get("current_project") == dev_project:
            registry["current_project"] = None

        save_project_registry(registry)

        return JSONResponse({"success": True, "message": f"Project {dev_project} removed"})
    except Exception as e:
        return JSONResponse({"error": f"Removal failed: {str(e)}"}, status_code=500)




@app.get("/api/trash/test")
async def test_trash():
    return JSONResponse({"message": "Trash API is working!"})

# Path to store the micro-dot file
MICRO_DOT_PATH = os.path.join(os.getcwd(), ".micro-dot")




# ============================================================================
# OVERWRITE EXISTING COLOR PALLETTE WITH USER VERSION
# ============================================================================

class PaletteUpdate(BaseModel):
    css: str
    filename: str

@app.post("/update-palette")
async def update_palette(palette_data: PaletteUpdate):
    try:
        # Validate input
        if not palette_data.css or not palette_data.filename:
            raise HTTPException(status_code=400, detail="Missing CSS content or filename")

        # Security: Only allow updating the palette file
        if palette_data.filename != "accid-complete-palette.css":
            raise HTTPException(status_code=403, detail="Only palette file updates allowed")

        # Define file paths - write to css subfolder with correct filename
        static_dir = Path("static/css")
        file_path = static_dir / "accid-complete-palette.css"
        backup_path = static_dir / "accid-complete-palette.css.backup"

        # Create static directory if it doesn't exist
        static_dir.mkdir(exist_ok=True)

        # Create backup of current file first
        if file_path.exists():
            try:
                shutil.copy2(file_path, backup_path)
                print(f"Backup created: {backup_path}")
            except Exception as e:
                print(f"Backup creation failed: {e}")

        # Write new CSS content
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(palette_data.css)

        timestamp = datetime.now().isoformat()
        print(f"Palette updated: {palette_data.filename} at {timestamp}")

        return JSONResponse({
            "success": True,
            "message": "Palette file updated successfully",
            "timestamp": timestamp
        })

    except Exception as error:
        print(f"Error updating palette file: {error}")
        raise HTTPException(status_code=500, detail="Server error updating file")

@app.post("/restore-palette")
async def restore_palette():
    try:
        filename = "accid_complete_palette.css"
        static_dir = Path("static")
        file_path = static_dir / filename
        backup_path = static_dir / f"{filename}.backup"

        # Check if backup exists
        if not backup_path.exists():
            raise HTTPException(status_code=404, detail="No backup file found")

        # Restore from backup
        shutil.copy2(backup_path, file_path)

        return JSONResponse({
            "success": True,
            "message": "Palette restored from backup"
        })

    except HTTPException:
        raise
    except Exception as error:
        print(f"Error restoring palette: {error}")
        raise HTTPException(status_code=500, detail="Server error restoring file")

# Optional: Get current palette info
@app.get("/palette-info")
async def get_palette_info():
    try:
        static_dir = Path("static")
        file_path = static_dir / "accid_complete_palette.css"
        backup_path = static_dir / f"accid_complete_palette.css.backup"

        info = {
            "current_exists": file_path.exists(),
            "backup_exists": backup_path.exists(),
            "current_modified": None,
            "backup_modified": None
        }

        if file_path.exists():
            stat = file_path.stat()
            info["current_modified"] = datetime.fromtimestamp(stat.st_mtime).isoformat()

        if backup_path.exists():
            stat = backup_path.stat()
            info["backup_modified"] = datetime.fromtimestamp(stat.st_mtime).isoformat()

        return JSONResponse(info)

    except Exception as error:
        print(f"Error getting palette info: {error}")
        raise HTTPException(status_code=500, detail="Server error getting palette info")





# ============================================================================
#  .micro-dot endpoints
# ============================================================================

@app.get("/.micro-dot")
async def get_micro_dot():
    """Get current project from enhanced .micro-dot"""
    state = read_micro_dot()
    current_project = state.get("current_project", "")
    return PlainTextResponse(current_project or "NONE")

@app.post("/.micro-dot")
async def set_micro_dot(request: Request):
    """Set current project in enhanced .micro-dot"""
    try:
        body = await request.body()
        dev_project = body.decode('utf-8').strip()

        # Update the enhanced state
        state = read_micro_dot()
        state["current_project"] = dev_project if dev_project != "NONE" else None
        write_micro_dot(state)

        # Also add to recent projects
        if dev_project and dev_project not in ["NONE", "NEW"]:
            add_to_recent_projects(dev_project)

        return {"success": True}
    except Exception as e:
        return {"success": False, "error": str(e)}




# ============================================================================
# TRASH DIRECTORY SCANNING - STARTUP FUNCTIONS
# ============================================================================

def get_actual_trash_count() -> int:
    """Count projects flagged as trashed in blotter registry"""
    try:
        registry = load_project_registry()
        all_projects = registry.get("projects", {}).values()
        trashed_count = len([p for p in all_projects if p.get("is_trashed") == True])
        print(f" DEBUG: Found {trashed_count} trashed projects in registry")
        return trashed_count
    except Exception as e:
        print(f" DEBUG: Error getting trash count: {e}")
        return 0

def get_trash_items_with_blotters() -> list:
    """Get trash items by scanning for blotter files - use for both count AND list"""
    trash_dir = DATA / ".accid_trash"

    if not trash_dir.exists():
        return []

    trash_items = []
    for item in trash_dir.iterdir():
        if item.is_dir() and not item.name.endswith('_trip'):
            pid = item.name.split('_')[0] if '_' in item.name else item.name
            blotter_file = item / "accid_blotter.json"

            if blotter_file.exists():
                try:
                    with open(blotter_file, 'r', encoding='utf-8') as f:
                        blotter = json.load(f)

                    trash_items.append({
                        "pid": pid,
                        "dev_project": blotter.get("dev_project", pid),
                        "project_type": blotter.get("project_type", "unknown"),
                        "trashed_at": blotter.get("trashed_at", "unknown"),
                        "folder_path": str(item)
                    })
                except Exception:
                    # If blotter is corrupted, still show the project
                    trash_items.append({
                        "pid": pid,
                        "dev_project": pid,
                        "project_type": "unknown",
                        "trashed_at": "unknown",
                        "folder_path": str(item)
                    })

    return trash_items


# ============================================================================
# TRASH API ENDPOINTS (legacy - use get_actual_trash_count instead)
# ============================================================================

@app.post("/api/project/{dev_project}/trash")
async def trash_project(dev_project: str):
    """Mark project as trashed (reversible, no file moving)"""
    project_dir = DATA / dev_project

    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        # Get project info from blotter
        blotter_file = project_dir / "accid_blotter.json"
        dev_project = dev_project  # fallback

        if blotter_file.exists():
            try:
                with open(blotter_file, 'r', encoding='utf-8') as f:
                    blotter = json.load(f)
                    dev_project = blotter.get("project-name", dev_project)
            except Exception:
                pass

        # Just mark as trashed in blotter - NO FILE MOVING!
        update_blotter_trash_status(project_dir, "trashed",
                                   is_trashed=True,
                                   trashed_at=datetime.now().isoformat())

        # Update .micro-dot state
        state = read_micro_dot()

        # Clear current project if this was it
        was_current = False
        if state.get("current_project") == dev_project:
            was_current = True
            state["current_project"] = None
            write_micro_dot(state)

        # Add to recent projects tracking for trash state
        add_trashed_project(dev_project, dev_project, str(project_dir))

        # Force registry refresh
        save_project_registry()

        log_message("system", f" Project {dev_project} marked as trashed")
        return JSONResponse({
            "success": True,
            "message": f"Project '{dev_project}' moved to trash",
            "dev_project": dev_project,
            "was_current": was_current
        })

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to trash project: {str(e)}"
        )

@app.post("/api/project/{dev_project}/restore")
async def restore_project(dev_project: str):
    """Restore project from trash by unmarking trashed status"""
    project_dir = DATA / dev_project

    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    # Check if project is actually trashed
    blotter_file = project_dir / "accid_blotter.json"
    if not blotter_file.exists():
        raise HTTPException(status_code=404, detail="Project blotter not found")

    try:
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        if not blotter.get("is_trashed"):
            raise HTTPException(status_code=400, detail="Project is not trashed")

        # Just unmark as trashed in blotter - NO FILE MOVING!
        update_blotter_trash_status(project_dir, "active",
                                   is_trashed=False,
                                   restored_at=datetime.now().isoformat())

        # Remove from .micro-dot trash tracking
        remove_trashed_project(dev_project)

        # Add back to recent projects
        add_to_recent_projects(dev_project)

        # Force registry refresh
        save_project_registry()

        dev_project = blotter.get("project-name", dev_project)
        log_message(dev_project, f" Project restored from trash")

        return JSONResponse({
            "success": True,
            "message": f"Project '{dev_project}' restored successfully",
            "dev_project": dev_project
        })

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to restore project: {str(e)}"
        )

@app.get("/api/trash")
async def list_trash():
    """List all projects marked as trashed in their blotters"""
    trash_items = []

    # Scan all project directories for trashed status
    for item in DATA.iterdir():
        if item.is_dir() and not item.name.startswith('.') and not item.name.endswith('_trip'):
            dev_project = item.name
            blotter_file = item / "accid_blotter.json"

            if blotter_file.exists():
                try:
                    with open(blotter_file, 'r', encoding='utf-8') as f:
                        blotter = json.load(f)

                    # Only include if marked as trashed
                    if blotter.get("is_trashed") == True:
                        trash_items.append({
                            "dev_project": dev_project,
                            "dev_project": blotter.get("project-name", dev_project),
                            "project_type": blotter.get("project-type", "unknown"),
                            "trashed_at": blotter.get("trashed_at", "unknown")
                        })
                except (json.JSONDecodeError, FileNotFoundError):
                    pass

    # Sort by trashed_at (newest first)
    trash_items.sort(key=lambda x: x.get("trashed_at", ""), reverse=True)
    return JSONResponse({"trash_items": trash_items})

@app.delete("/api/project/{dev_project}/permanent")
async def permanently_delete_project(dev_project: str):
    """Permanently delete a trashed project"""
    project_dir = DATA / dev_project

    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    # Check if project is actually trashed
    blotter_file = project_dir / "accid_blotter.json"
    if not blotter_file.exists():
        raise HTTPException(status_code=404, detail="Project blotter not found")

    try:
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        if not blotter.get("is_trashed"):
            raise HTTPException(status_code=400, detail="Project is not trashed")

        dev_project = blotter.get("project-name", dev_project)

        # Remove from .micro-dot trash tracking
        remove_trashed_project(dev_project)

        # Permanently delete project folder
        import shutil
        shutil.rmtree(project_dir)

        # Also delete the trip folder if it exists
        trip_dir = DATA / f"{dev_project}_trip"
        if trip_dir.exists():
            shutil.rmtree(trip_dir)

        # Force registry refresh
        save_project_registry()

        log_message("system", f" Project {dev_project} permanently deleted")

        return JSONResponse({
            "success": True,
            "message": f"Project '{dev_project}' permanently deleted",
            "dev_project": dev_project
        })

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to permanently delete project: {str(e)}"
        )

@app.delete("/api/trash/empty")
async def empty_trash():
    """Empty the entire trash (permanently delete all trashed projects)"""
    trash_dir = DATA / ".accid_trash"

    if not trash_dir.exists():
        return JSONResponse({
            "success": True,
            "message": "Trash is already empty",
            "deleted_count": 0
        })

    try:
        # Count items before deletion
        trash_items = [item for item in trash_dir.iterdir() if item.is_dir()]
        item_count = len(trash_items)

        # Clear all from .micro-dot tracking
        state = read_micro_dot()
        state["trashed_projects"] = []
        write_micro_dot(state)

        # Delete everything in trash
        import shutil
        shutil.rmtree(trash_dir)

        log_message("system", f" Emptied trash - {item_count} projects permanently deleted")

        return JSONResponse({
            "success": True,
            "message": f"Trash emptied - {item_count} projects permanently deleted",
            "deleted_count": item_count
        })

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to empty trash: {str(e)}"
        )





# ============================================================================
# NEW API ENDPOINT - Returns your enhanced registry data
# ============================================================================

@app.get("/api/projects/current")
async def get_current_projects():
    """Return the SAME enhanced data your dashboard uses - no page refresh needed!"""
    try:
        registry = load_project_registry()
        return JSONResponse(registry)
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

@app.get("/api/projects/filtered")
async def get_filtered_projects(
    active_only: bool = True,
    exportable_only: bool = False,
    deployable_only: bool = False,
    trashed_only: bool = False
):
    """Get filtered projects for dropdowns"""
    try:
        registry = load_project_registry()
        projects = list(registry.get("projects", {}).values())

        # Apply filters
        if trashed_only:
            projects = [p for p in projects if p.get('is_trashed', False)]
        elif active_only:
            projects = [p for p in projects if not p.get('is_trashed', False)]

        if exportable_only:
            projects = [p for p in projects if p.get('is_exportable', False)]

        if deployable_only:
            projects = [p for p in projects if p.get('is_deployable', False)]

        return JSONResponse({
            "projects": projects,
            "count": len(projects)
        })
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)



# ============================================================================
# NEW API ENDPOINT - Stats
# ============================================================================

@app.get("/api/projects/stats")
async def get_enhanced_stats():
    """Get real-time stats from your enhanced registry"""
    try:
        registry = load_project_registry()
        return JSONResponse(registry.get("stats", {}))
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

# ============================================================================
# NEW API ENDPOINT - Control Module
# ============================================================================

@app.get("/api/projects/exportable")
async def get_exportable_projects():
    """Get projects that can be exported"""
    try:
        registry = load_project_registry()
        all_projects = list(registry.get("projects", {}).values())
        exportable = [p for p in all_projects if p.get('is_exportable', False)]
        return JSONResponse({"projects": exportable, "count": len(exportable)})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

@app.get("/api/projects/active")
async def get_active_projects():
    """Get only active (non-trashed) projects"""
    try:
        registry = load_project_registry()
        all_projects = list(registry.get("projects", {}).values())
        active = [p for p in all_projects if not p.get('is_trashed', False)]
        return JSONResponse({"projects": active, "count": len(active)})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

@app.get("/api/projects/deployable")
async def get_deployable_projects():
    """Get projects that can be deployed"""
    try:
        registry = load_project_registry()
        all_projects = list(registry.get("projects", {}).values())
        deployable = [p for p in all_projects if p.get('is_deployable', False)]
        return JSONResponse({"projects": deployable, "count": len(deployable)})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)

# ============================================================================
# TIME MACHINE (Snapshots & Diffs) - Minimal, local-first
# ============================================================================
from difflib import HtmlDiff
import hashlib as _tm_hashlib
import fnmatch

# ============================================================================
# SNAPSHOT IGNORE SYSTEM (Like .gitignore)
# ============================================================================

def _load_snapshot_ignore_patterns() -> List[str]:
    """Load patterns from .snapshotignore file"""
    ignore_file = DATA_ROOT / ".snapshotignore"
    patterns = []

    if ignore_file.exists():
        try:
            content = ignore_file.read_text(encoding="utf-8")
            for line in content.split('\n'):
                line = line.strip()
                # Skip comments and empty lines
                if line and not line.startswith('#'):
                    patterns.append(line)
        except Exception as e:
            print(f"Warning: Could not read .snapshotignore: {e}")

    # Default patterns if no ignore file
    if not patterns:
        patterns = [
            "change_tracking/",
            "*/change_tracking/",
            "backup/",
            "*/backup/",
            "backup_history.json",
            "node_modules/",
            "dist/",
            "build/",
            ".next/",
            "__pycache__/",
            ".DS_Store",
            "keys/",
            "*/keys/",
            "tokens/",
            "*/tokens/",
            ".accid/security/",
            "*.log",
            "*.tmp",
            "*.temp"
        ]

    return patterns

def _should_ignore_path(file_path: Path, base_path: Path, patterns: List[str]) -> bool:
    """Check if a path should be ignored based on patterns"""
    try:
        rel_path = str(file_path.relative_to(base_path))

        for pattern in patterns:
            # Direct match
            if fnmatch.fnmatch(rel_path, pattern):
                return True

            # Directory match (ends with /)
            if pattern.endswith('/'):
                if rel_path.startswith(pattern[:-1] + '/') or rel_path == pattern[:-1]:
                    return True

            # Wildcard directory match (*/pattern)
            if pattern.startswith('*/'):
                pattern_part = pattern[2:]
                if fnmatch.fnmatch(rel_path.split('/')[-1], pattern_part):
                    return True
                # Also check if any parent directory matches
                path_parts = rel_path.split('/')
                for part in path_parts[:-1]:  # Exclude filename
                    if fnmatch.fnmatch(part, pattern_part.rstrip('/')):
                        return True

        return False
    except Exception:
        return False


def _tm_paths(pid: str) -> dict:
    base = DATA / pid
    change_dir = base / "change_tracking"
    change_dir.mkdir(parents=True, exist_ok=True)
    return {
        "project_dir": base,
        "source_dir": base / "source",
        "change_dir": change_dir,
    }


def _tm_snapshot_file(change_dir: Path, snap_id: str) -> Path:
    return change_dir / f"{snap_id}.json"


# --- Milestones helpers ---

def _tm_milestones_file(change_dir: Path) -> Path:
    return change_dir / "MILESTONES.json"


def _tm_load_milestones(change_dir: Path) -> list[dict]:
    f = _tm_milestones_file(change_dir)
    if not f.exists():
        return []
    try:
        with open(f, "r") as fh:
            data = json.load(fh)
            if isinstance(data, list):
                return data
    except Exception:
        pass
    return []


def _tm_save_milestones(change_dir: Path, items: List[Dict]):
    f = _tm_milestones_file(change_dir)
    try:
        with open(f, "w") as fh:
            json.dump(items, fh, indent=2, ensure_ascii=False)
    except Exception:
        pass


def _tm_milestone_ids(change_dir: Path) -> set:
    return {m.get("id", "") for m in _tm_load_milestones(change_dir) if m.get("id")}


def _tm_list_snapshots(change_dir: Path) -> List[Dict]:
    snaps = []
    for f in sorted(change_dir.glob("*.json")):
        try:
            with open(f, "r") as fh:
                s = json.load(fh)
                if not f.name.startswith("REPORT_"):
                    snaps.append({
                        "id": s.get("id", f.stem),
                        "timestamp": s.get("timestamp", ""),
                        "files_count": len(s.get("files", {}))
                    })
        except Exception:
            continue
    # newest first
    snaps.sort(key=lambda x: x.get("timestamp", ""), reverse=True)
    return snaps


@app.post("/api/project/{dev_project}/time-machine/snapshot")
async def api_tm_snapshot(dev_project: str, label: str = Form("ui")):
    paths = _tm_paths(dev_project)
    project_dir, source_dir, change_dir = paths["project_dir"], paths["source_dir"], paths["change_dir"]
    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    # Load ignore patterns
    ignore_patterns = _load_snapshot_ignore_patterns()

    # Build snapshot
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    snap_id = f"{label}_{ts}"
    snapshot = {
        "id": snap_id,
        "timestamp": datetime.now().isoformat(),
        "session": label,
        "files": {}
    }

    allowed_exts = {".html", ".css", ".js", ".json", ".md", ".txt", ".py", ".ts", ".tsx"}
    ignored_count = 0

    if source_dir.exists():
        for file_path in source_dir.rglob("*"):
            if file_path.is_file() and file_path.suffix.lower() in allowed_exts:
                # Check if file should be ignored
                if _should_ignore_path(file_path, project_dir, ignore_patterns):
                    ignored_count += 1
                    continue

                try:
                    # Size check to prevent huge files
                    if file_path.stat().st_size > 1024 * 1024:  # 1MB limit
                        print(f"Skipping large file: {file_path} ({file_path.stat().st_size} bytes)")
                        continue

                    content = file_path.read_text(encoding="utf-8", errors="ignore")
                    rel_path = str(file_path.relative_to(project_dir))
                    snapshot["files"][rel_path] = {
                        "hash": _tm_hashlib.md5(content.encode()).hexdigest(),
                        "size": len(content),
                        "lines": content.count("\n") + 1,
                        "content": content
                    }
                except Exception:
                    pass

    # Save
    with open(_tm_snapshot_file(change_dir, snap_id), "w") as f:
        json.dump(snapshot, f, indent=2, ensure_ascii=False)

    files_count = len(snapshot["files"])
    log_message(dev_project, f" Snapshot created: {snap_id} ({files_count} files, {ignored_count} ignored)")

    return JSONResponse({
        "success": True,
        "id": snap_id,
        "files_tracked": files_count,
        "files_ignored": ignored_count
    })


@app.get("/api/project/{dev_project}/time-machine/snapshots")
async def api_tm_list(dev_project: str):
    paths = _tm_paths(dev_project)
    if not paths["project_dir"].exists():
        raise HTTPException(status_code=404, detail="Project not found")
    change_dir = paths["change_dir"]
    snaps = _tm_list_snapshots(change_dir)
    milestone_ids = _tm_milestone_ids(change_dir)
    for s in snaps:
        s["milestone"] = s.get("id") in milestone_ids
    return JSONResponse({"success": True, "snapshots": snaps})


def _tm_load(change_dir: Path, snap_id: str) -> dict:
    p = _tm_snapshot_file(change_dir, snap_id)
    if not p.exists():
        raise HTTPException(status_code=404, detail="Snapshot not found")
    with open(p, "r") as f:
        return json.load(f)


@app.post("/api/project/{dev_project}/time-machine/compare-last-two")
async def api_tm_compare_last_two(dev_project: str):
    paths = _tm_paths(dev_project)
    snaps = _tm_list_snapshots(paths["change_dir"])[:2]
    if len(snaps) < 2:
        return JSONResponse({"success": False, "error": "Need at least two snapshots"}, status_code=400)
    before_id, after_id = snaps[1]["id"], snaps[0]["id"]
    before, after = _tm_load(paths["change_dir"], before_id), _tm_load(paths["change_dir"], after_id)
    before_files, after_files = set(before["files"].keys()), set(after["files"].keys())
    added = sorted(list(after_files - before_files))
    removed = sorted(list(before_files - after_files))
    common = before_files & after_files
    modified = sorted([p for p in common if before["files"][p]["hash"] != after["files"][p]["hash"]])

    # Compute per-file change counts (added/removed lines) for modified files
    def _line_change_counts(btxt: str, atxt: str) -> tuple[int, int, int]:
        import difflib as _dl
        added_c = removed_c = hunks = 0
        # Use unified diff to approximate hunks
        u = list(_dl.unified_diff(btxt.splitlines(), atxt.splitlines(), lineterm=""))
        for line in u:
            if line.startswith('@@'):
                hunks += 1
            elif line.startswith('+') and not line.startswith('+++'):
                added_c += 1
            elif line.startswith('-') and not line.startswith('---'):
                removed_c += 1
        return added_c, removed_c, hunks

    modified_details = []
    for p in modified:
        btxt = before["files"].get(p, {}).get("content", "")
        atxt = after["files"].get(p, {}).get("content", "")
        a_count, r_count, h_count = _line_change_counts(btxt, atxt)
        modified_details.append({
            "path": p,
            "added": a_count,
            "removed": r_count,
            "hunks": h_count,
            "changes": a_count + r_count
        })

    return JSONResponse({
        "success": True,
        "before": before_id,
        "after": after_id,
        "added": added,
        "removed": removed,
        "modified": modified,
        "modified_details": modified_details
    })


@app.get("/api/project/{dev_project}/time-machine/diff-file", response_class=HTMLResponse)
async def api_tm_diff_file(dev_project: str, before: str, after: str, path: str):
    paths = _tm_paths(dev_project)
    b, a = _tm_load(paths["change_dir"], before), _tm_load(paths["change_dir"], after)
    btxt = b["files"].get(path, {}).get("content", "")
    atxt = a["files"].get(path, {}).get("content", "")
    diff = HtmlDiff(wrapcolumn=80).make_table(btxt.splitlines(), atxt.splitlines(),
    fromdesc=f"{before}  {path}",
    todesc=f"{after}  {path}")
    html = f"""
    <html><head><meta charset='utf-8'><title>Diff {path}</title>
   <style></style>
    </head><body>
    <h3>Diff: {path}</h3>
    {diff}
    </body></html>
    """
    return HTMLResponse(content=html)





@app.post("/api/project/{dev_project}/time-machine/restore-file")
async def api_tm_restore_file(dev_project: str, snapshotId: str = Form(...), filePath: str = Form(...)):
    paths = _tm_paths(dev_project)
    proj = paths["project_dir"]
    snap = _tm_load(paths["change_dir"], snapshotId)
    if filePath not in snap.get("files", {}):
        return JSONResponse({"success": False, "error": "File not found in snapshot"}, status_code=400)

@app.post("/api/project/{dev_project}/time-machine/milestone/mark")
async def api_tm_milestone_mark(dev_project: str, snapshotId: str = Form(...), label: str = Form(""), note: str = Form("")):
    paths = _tm_paths(dev_project)
    change_dir = paths["change_dir"]
    # ensure snapshot exists
    if not _tm_snapshot_file(change_dir, snapshotId).exists():
        return JSONResponse({"success": False, "error": "Snapshot not found"}, status_code=404)
    items = _tm_load_milestones(change_dir)
    if not any(m.get("id") == snapshotId for m in items):
        items.append({"id": snapshotId, "label": label, "note": note, "timestamp": datetime.now().isoformat(), "protected": True})
        _tm_save_milestones(change_dir, items)
    log_message(dev_project, f" Marked milestone {snapshotId}")
    return JSONResponse({"success": True, "id": snapshotId})


@app.post("/api/project/{dev_project}/time-machine/milestone/unmark")
async def api_tm_milestone_unmark(dev_project: str, snapshotId: str = Form(...)):
    paths = _tm_paths(dev_project)
    change_dir = paths["change_dir"]
    items = [m for m in _tm_load_milestones(change_dir) if m.get("id") != snapshotId]
    _tm_save_milestones(change_dir, items)
    log_message(dev_project, f" Unmarked milestone {snapshotId}")
    return JSONResponse({"success": True, "id": snapshotId})


@app.post("/api/project/{dev_project}/time-machine/delete-snapshot")
async def api_tm_delete_snapshot(dev_project: str, snapshotId: str = Form(...)):
    paths = _tm_paths(dev_project)
    change_dir = paths["change_dir"]
    # protect milestones
    if snapshotId in _tm_milestone_ids(change_dir):
        return JSONResponse({"success": False, "error": "Cannot delete a milestone"}, status_code=400)
    p = _tm_snapshot_file(change_dir, snapshotId)
    if not p.exists():
        return JSONResponse({"success": False, "error": "Snapshot not found"}, status_code=404)
    try:
        p.unlink()
        log_message(dev_project, f" Deleted snapshot {snapshotId}")
        return JSONResponse({"success": True, "deleted": snapshotId})
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


@app.post("/api/project/{dev_project}/time-machine/prune")
async def api_tm_prune(dev_project: str, keepLast: int = Form(10)):
    paths = _tm_paths(dev_project)
    change_dir = paths["change_dir"]
    milestone_ids = _tm_milestone_ids(change_dir)
    snaps = _tm_list_snapshots(change_dir)
    # Keep newest first; skip milestones; drop beyond keepLast
    kept = 0
    deleted = []
    for s in snaps:
        sid = s.get("id")
        if sid in milestone_ids:
            continue
        kept += 1
        if kept > keepLast:
            p = _tm_snapshot_file(change_dir, sid)
            if p.exists():
                try:
                    p.unlink()
                    deleted.append(sid)
                except Exception:
                    pass
    if deleted:
        log_message(dev_project, f" Pruned {len(deleted)} snapshots (kept last {keepLast}, milestones preserved)")
    return JSONResponse({"success": True, "deleted": deleted, "kept": keepLast})

    target = (proj / filePath).resolve()
    # Safety check: ensure within project
    if not (target == proj or proj in target.parents):
        return JSONResponse({"success": False, "error": "Invalid file path"}, status_code=400)
    target.parent.mkdir(parents=True, exist_ok=True)
    backup = None
    # Backup current
    try:
        if target.exists():
            backup = target.with_suffix(target.suffix + ".backup")
            backup.write_text(target.read_text(encoding="utf-8", errors="ignore"), encoding="utf-8")
    except Exception:
        backup = None
    # Write content with explicit encoding to preserve formatting
    content = snap["files"][filePath]["content"]
    target.write_text(content, encoding='utf-8', newline='\n')
    log_message(dev_project, f" Restored {filePath} from {snapshotId}")
    return JSONResponse({"success": True, "restored": filePath, "from": snapshotId, "backup": (str(backup) if backup else "")})

@app.post("/api/project/{dev_project}/time-machine/save-report-last-two")
async def api_tm_save_report_last_two(dev_project: str):
    paths = _tm_paths(dev_project)
    change_dir = paths["change_dir"]
    snaps = _tm_list_snapshots(change_dir)[:2]
    if len(snaps) < 2:
        return JSONResponse({"success": False, "error": "Need at least two snapshots"}, status_code=400)
    before_id, after_id = snaps[1]["id"], snaps[0]["id"]
    before, after = _tm_load(change_dir, before_id), _tm_load(change_dir, after_id)

    # Determine sets
    before_files, after_files = set(before["files"].keys()), set(after["files"].keys())
    added = sorted(list(after_files - before_files))
    removed = sorted(list(before_files - after_files))
    common = before_files & after_files
    modified = sorted([p for p in common if before["files"][p]["hash"] != after["files"][p]["hash"]])

    # Build HTML report with inline diffs for modified files
    parts = []
    parts.append("<html><head><meta charset='utf-8'><title>ACCID Report</title>")
    parts.append("<link rel='stylesheet' href='/static/css/time-machine-reports.css'>")
    parts.append("</head><body>")
    parts.append(f"<h1>ACCID Change Report</h1>")
    parts.append(f"<div class='muted'>Project: {dev_project}</div>")
    parts.append(f"<div class='muted'>From: {before_id} &nbsp;&nbsp; To: {after_id}</div>")
    parts.append("<h2>Summary</h2>")
    parts.append(f"<ul><li>Files Added: {len(added)}</li><li>Files Removed: {len(removed)}</li><li>Files Modified: {len(modified)}</li></ul>")

    if added:
        parts.append("<h3>Added</h3><ul>")
        parts += [f"<li><code>{p}</code></li>" for p in added]
        parts.append("</ul>")
    if removed:
        parts.append("<h3>Removed</h3><ul>")
        parts += [f"<li><code>{p}</code></li>" for p in removed]
        parts.append("</ul>")

    if modified:
        parts.append("<h2>Modified Files (inline diffs)</h2>")
        for path in modified:
            btxt = before["files"].get(path, {}).get("content", "")
            atxt = after["files"].get(path, {}).get("content", "")
            table = HtmlDiff(wrapcolumn=120).make_table(btxt.splitlines(), atxt.splitlines(),
                                                        fromdesc=f"{before_id}  {path}",
                                                        todesc=f"{after_id}  {path}")
            parts.append(f"<h3><code>{path}</code></h3>")
            parts.append(table)

    parts.append("</body></html>")

    filename = f"REPORT_{before_id}_to_{after_id}.html"
    report_path = change_dir / filename
    report_path.write_text("\n".join(parts), encoding="utf-8")
    web_url = f"/files/{dev_project}/change_tracking/{filename}"
    log_message(dev_project, f" Saved report: {web_url}")

@app.post("/api/project/{dev_project}/time-machine/undo-last-restore")
async def api_tm_undo_last_restore(dev_project: str, filePath: str = Form(...)):
    paths = _tm_paths(dev_project)
    proj = paths["project_dir"]
    target = (proj / filePath).resolve()
    if not (target == proj or proj in target.parents):
        return JSONResponse({"success": False, "error": "Invalid file path"}, status_code=400)
    backup = target.with_suffix(target.suffix + ".backup")
    if not backup.exists():
        return JSONResponse({"success": False, "error": "No backup found to undo"}, status_code=400)
    # Swap: current -> .redo, backup -> current
    try:
        current_content = target.read_text(encoding="utf-8", errors="ignore") if target.exists() else ""
        redo = target.with_suffix(target.suffix + ".redo")
        redo.write_text(current_content, encoding="utf-8")
        original = backup.read_text(encoding="utf-8", errors="ignore")
        target.write_text(original, encoding="utf-8")
        log_message(dev_project, f" Undo restore for {filePath}")
        return JSONResponse({"success": True, "restored": filePath, "from_backup": str(backup), "redo": str(redo)})
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

# ============================================================================
# MISSING ENDPOINTS - BACKUP VIA API & UPGRADE TO SSH
# ============================================================================

class ProjectSecurityState:
    """Project security progression states"""
    KEYLESS = "keyless"           # No SSH keys, API-only GitLab
    SSH_READY = "ssh_ready"       # SSH keys generated, full Git access
    DEPLOYED = "deployed"         # Full deployment pipeline active

def load_gitlab_service_defaults():
    """Load global GitLab service defaults if present (self-hosted service account)."""
    try:
        candidates = [
            DATA_ROOT / ".accid" / "security" / "gitlab_service.json",
            DATA / "security" / "gitlab_service.json",
        ]
        for path in candidates:
            if path.exists():
                import json
                with open(path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                data['_path'] = str(path)
                return data
        return None
    except Exception as e:
        print(f" Error loading GitLab service config: {e}")
        return None

class KeylessGitLabIntegration:
    """GitLab integration without SSH keys - for 90% of users"""

    def __init__(self, gitlab_token: str = None):
        # Prefer global service config if present
        service = load_gitlab_service_defaults() or {}
        self.gitlab_token = (gitlab_token or service.get('token') or os.getenv('GITLAB_API_TOKEN') or '').strip()
        self.gitlab_host = (service.get('host') or os.getenv('GITLAB_HOST', 'gitlab.com')).strip().strip('/')
        # namespace may be a group or user; support both keys
        self.gitlab_namespace = service.get('namespace') or service.get('user_or_group')
        # Enforce service namespace by default to avoid per-project misroutes
        self.force_namespace = service.get('force_namespace', True)
        # Debug (no secrets): show which config is used
        try:
            src = service.get('_path') if service else '(env defaults)'
            print(f" GitLab service config: host={self.gitlab_host}, ns={self.gitlab_namespace}, force_ns={self.force_namespace}, src={src}")
        except Exception:
            pass

    async def backup_project_via_api(self, project_data: dict) -> dict:
        """Backup project to GitLab using API calls (no SSH needed). Step 1: create repo + README."""
        try:
            import urllib.request
            import urllib.parse
            import json as _json

            # Resolve host and namespace
            if self.force_namespace and self.gitlab_host:
                gitlab_host = self.gitlab_host  # Service config takes priority
            else:
                gitlab_host = project_data.get('gitlab_host') or self.gitlab_host
            if self.force_namespace and self.gitlab_namespace:
                namespace = self.gitlab_namespace
            else:
                namespace = project_data.get('gitlab_path') or project_data.get('gitlab_group') or project_data.get('gitlab_user') or self.gitlab_namespace
            repo = project_data.get('dev_project') or project_data.get('dev_project') or 'accid-project'

            if not gitlab_host or not namespace or not self.gitlab_token:
                return {"success": False, "error": "GitLab is not configured. Add project GitLab settings or a global service config."}

            base = gitlab_host if gitlab_host.startswith('http://') or gitlab_host.startswith('https://') else f"https://{gitlab_host}"
            print(f" API backup target  base={base}, ns={namespace}, repo={repo}")

            # 1) Find namespace ID
            ns_q = urllib.parse.urlencode({"search": namespace})
            headers_common = {
                "PRIVATE-TOKEN": self.gitlab_token,
                "Authorization": f"Bearer {self.gitlab_token}",
                "Accept": "application/json"
            }
            req = urllib.request.Request(f"{base}/api/v4/namespaces?{ns_q}", headers=headers_common)
            with urllib.request.urlopen(req, timeout=20) as resp:
                namespaces = _json.loads(resp.read().decode("utf-8"))
            ns_id = next((n.get("id") for n in namespaces if n.get("path") == namespace or n.get("full_path") == namespace), None)
            if not ns_id:
                return {"success": False, "error": f"GitLab namespace not found: {namespace}"}

            # 2) Create project if missing
            create_payload = _json.dumps({
                "name": repo,
                "path": repo,
                "namespace_id": ns_id,
                "visibility": "private",
                "initialize_with_readme": True
            }).encode("utf-8")
            headers_post = {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "PRIVATE-TOKEN": self.gitlab_token,
                "Authorization": f"Bearer {self.gitlab_token}"
            }
            print(f" POST {base}/api/v4/projects (namespace_id={ns_id}, name={repo})")
            req = urllib.request.Request(f"{base}/api/v4/projects", data=create_payload, method="POST", headers=headers_post)
            try:
                with urllib.request.urlopen(req, timeout=20) as resp:
                    proj = _json.loads(resp.read().decode("utf-8"))
            except urllib.error.HTTPError as e:
                print(f" GitLab projects POST failed: HTTP {e.code}")
                # If project exists, fetch it
                if e.code == 400 or e.code == 409:
                    q = urllib.parse.urlencode({"search": repo})
                    print(f" GET {base}/api/v4/projects?{q}")
                    req2 = urllib.request.Request(f"{base}/api/v4/projects?{q}", headers=headers_common)
                    try:
                        with urllib.request.urlopen(req2, timeout=20) as resp2:
                            projs = _json.loads(resp2.read().decode("utf-8"))
                    except urllib.error.HTTPError as e2:
                        err_body2 = e2.read().decode("utf-8", errors="ignore")[:300]
                        print(f" GitLab projects GET failed: HTTP {e2.code} - {err_body2}")
                        return {"success": False, "error": f"GitLab projects GET failed: HTTP {e2.code}"}
                    proj = next((p for p in projs if p.get("path_with_namespace") == f"{namespace}/{repo}"), None)
                    if not proj:
                        return {"success": False, "error": f"Repository not accessible: {namespace}/{repo}"}
                else:
                    raise

            web_url = proj.get("web_url") or f"{base}/{namespace}/{repo}"
            return {"success": True, "repo_url": web_url, "method": "api_backup", "message": "Repository ready (initialized with README)"}
        except Exception as e:
            return {"success": False, "error": f"API backup failed: {str(e)}"}

def get_project_security_state(project_dir: Path) -> str:
    """Determine current security state of project"""
    security_dir = project_dir / "security"

    # Check if SSH keys exist
    if security_dir.exists() and any(security_dir.glob("accid_*")):
        return ProjectSecurityState.SSH_READY
    else:
        return ProjectSecurityState.KEYLESS

def should_trigger_ssh_upgrade(trigger_action: str) -> bool:
    """Determine if action requires SSH key generation"""
    ssh_required_actions = [
        "deploy_to_staging",
        "deploy_to_production",
        "setup_ci_cd",
        "team_collaboration",
        "advanced_git_workflow",
        "custom_deployment"
    ]
    return trigger_action in ssh_required_actions

async def trigger_ssh_upgrade(project_id: str, trigger_reason: str) -> dict:
    """Generate SSH keys on-demand when user needs advanced features"""
    project_dir = DATA / project_id

    if not project_dir.exists():
        return {"success": False, "error": "Project not found"}

    current_state = get_project_security_state(project_dir)

    if current_state == ProjectSecurityState.SSH_READY:
        return {
            "success": True,
            "message": "SSH keys already available",
            "state": "ssh_ready"
        }

    try:
        log_message(project_id, f" Upgrading to SSH access: {trigger_reason}")

        # Generate SSH keys on-demand (placeholder - implement as needed)
        success = await generate_ssh_keys_for_project(project_id)

        if success:
            # Update project state
            update_project_data(project_id, {
                "security_state": ProjectSecurityState.SSH_READY,
                "ssh_upgrade_reason": trigger_reason,
                "ssh_upgrade_date": datetime.now().isoformat()
            })

            log_message(project_id, " SSH upgrade complete! Advanced features available.")

            return {
                "success": True,
                "message": "SSH keys generated! Advanced deployment features now available.",
                "state": "ssh_ready",
                "next_steps": "Update GitLab with your new SSH keys"
            }
        else:
            return {"success": False, "error": "SSH key generation failed"}

    except Exception as e:
        log_message(project_id, f" SSH upgrade failed: {str(e)}", "error")
        return {"success": False, "error": f"SSH upgrade failed: {str(e)}"}

async def generate_ssh_keys_for_project(project_id: str) -> bool:
    """Generate real SSH keys using the battle-tested system"""
    try:
        from datetime import datetime
        print(f" DEBUG [{datetime.now().strftime('%H:%M:%S')}]: Starting SSH generation for {project_id}")

        # Load existing project data from blotter file
        project_data = get_project_data(project_id)
        if not project_data:
            print(f" No project data found for {project_id}")
            return False

        print(f" DEBUG: Loaded project data, keys: {list(project_data.keys())}")
        print(f" DEBUG: dev_project = {project_data.get('dev_project', 'MISSING')}")

        # Create simple config object directly from blotter data (bypass unnecessary conversions)
        class SimpleConfig:
            def __init__(self, blotter_data):
                for key, value in blotter_data.items():
                    setattr(self, key, value)

        config = SimpleConfig(project_data)
        print(f" DEBUG: Created SimpleConfig, dev_project = {getattr(config, 'dev_project', 'MISSING')}")

        # Call the real SSH generation system with proper config
        print(f" DEBUG: Calling generate_ssh_keys()")
        success = await generate_ssh_keys(config)
        print(f" DEBUG: generate_ssh_keys returned: {success}")
        return success

    except Exception as e:
        print(f" SSH key generation failed: {e}")
        import traceback
        traceback.print_exc()
        return False

# Helper functions for project data management
def get_project_data(pid: str) -> Optional[Dict[str, Any]]:
    """Get project data from blotter file"""
    blotter_file = DATA / pid / "accid_blotter.json"
    if not blotter_file.exists():
        return None
    try:
        with open(blotter_file, 'r', encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None

def update_project_data(pid: str, data: Dict[str, Any]) -> bool:
    """Update project data in blotter file"""
    blotter_file = DATA / pid / "accid_blotter.json"
    if not blotter_file.exists():
        return False
    try:
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)
    except Exception:
        blotter = {}

    blotter.update(data or {})
    blotter["last_modified"] = datetime.now().isoformat()

    tmp = blotter_file.with_suffix('.tmp')
    try:
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(blotter, f, indent=2, ensure_ascii=False)
        tmp.replace(blotter_file)
        return True
    except Exception:
        try:
            if tmp.exists():
                tmp.unlink()
        except Exception:
            pass
        return False

@app.post("/api/project/{dev_project}/build-and-update")
async def build_and_update_project(dev_project: str):
    """Build and update project using existing build-and-deploy.js script"""
    try:
        project_dir = DATA / dev_project
        if not project_dir.exists():
            raise HTTPException(status_code=404, detail="Project not found")

        source_dir = project_dir / "source"
        if not source_dir.exists():
            raise HTTPException(status_code=404, detail="Project source directory not found")

        # Use existing build-and-deploy.js script - it's project-type aware!
        build_script = ROOT / "build-and-deploy.js"
        if not build_script.exists():
            raise HTTPException(status_code=500, detail="Build script not found")

        log_message(dev_project, f" Starting build and update...")

        # Run the universal build script (with ES module support)
        success, output = await run_command(f"node --input-type=module {build_script} {source_dir}")

        if not success:
            log_message(dev_project, f" Build failed: {output}", "error")
            raise HTTPException(status_code=500, detail=f"Build failed: {output}")

        log_message(dev_project, f" Build and update completed successfully")

        return JSONResponse({
            "success": True,
            "message": f"Project '{dev_project}' built and updated successfully!",
            "details": "Used existing build-and-deploy.js - check trip folder for preview",
            "output": output
        })

    except HTTPException:
        raise
    except Exception as e:
        log_message(dev_project, f" Build error: {str(e)}", "error")
        raise HTTPException(status_code=500, detail=f"Build error: {str(e)}")

@app.post("/api/project/{pid}/backup-via-api")
async def backup_project_via_api(pid: str):
    """Backup project to GitLab using API (no SSH keys needed)"""
    project_dir = DATA / pid

    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    # Get project data
    project_data = get_project_data(pid)

    if not project_data:
        raise HTTPException(status_code=404, detail="Project data not found")

    # Use new unified backup system
    backup_export = create_backup_export_manager(DATA_ROOT, DATA, PORT)
    result = await backup_export.backup_to_gitlab(pid, project_data)

    if result.get("success"):
        # Update project with backup info
        update_project_data(pid, {
            "api_backup_url": result.get("repo_url", ""),
            "last_api_backup": datetime.now().isoformat(),
            "backup_method": "api"
        })

        log_message(pid, f" API backup complete: {result.get('repo_url','')}")
        return JSONResponse(result)
    else:
        err = result.get('error', 'Unknown error')
        log_message(pid, f" API backup failed: {err}", "error")
        return JSONResponse({"success": False, "error": err}, status_code=400)

@app.post("/api/project/{pid}/upgrade-to-ssh")
async def upgrade_project_to_ssh(pid: str, trigger_reason: str = Form(...)):
    """Upgrade project from keyless to SSH-enabled (on-demand key generation)"""
    project_dir = DATA / pid

    if not project_dir.exists():
        raise HTTPException(status_code=404, detail="Project not found")

    # Check if upgrade is needed
    if not should_trigger_ssh_upgrade(trigger_reason):
        return JSONResponse({
            "success": False,
            "error": f"Action '{trigger_reason}' does not require SSH upgrade"
        }, status_code=400)

    # Perform the upgrade
    result = await trigger_ssh_upgrade(pid, trigger_reason)

    if result["success"]:
        return JSONResponse(result)
    else:
        return JSONResponse(result, status_code=500)

# ============================================================================
# SYSTEM-WIDE TIME MACHINE - Improved Implementation
# ============================================================================

def _tm_system_paths() -> dict:
    """Get paths for system-wide snapshots"""
    change_dir = DATA_ROOT / "change_tracking" / "system"  # Separate system snapshots
    change_dir.mkdir(parents=True, exist_ok=True)
    return {
        "accid_root": DATA_ROOT,
        "change_dir": change_dir
    }
def _tm_get_system_files(accid_root: Path) -> dict:
    """Get focused system files - only core ACCID files"""
    files_dict = {}
    allowed_exts = {".py", ".html", ".css", ".js", ".json", ".md", ".txt", ".command"}

    # Load ignore patterns (system gets additional exclusions)
    ignore_patterns = _load_snapshot_ignore_patterns()

    # Add system-specific exclusions
    system_ignore_patterns = ignore_patterns + [
        "data/",  # Entire data directory excluded from system snapshots
        "change_tracking/",  # Prevent recursive backup
        "tutorial_builder_standalone/",  # Separate deployment
        ".git/",
        "*.git",
        ".vscode/",
        ".idea/",
        "docs/images/",
        "docs/videos/"
    ]

    # FOCUSED: Only track these specific files and directories
    track_files = [
        "app.py",
        "app_tutorial.py",  # Include tutorial builder integration
        "accid_base_config_shortversion.json",
        "accid_base_config.json",
        "requirements.txt",
        "utilities.py",
        "validation.py",
        "backup_export.py",
        "killcommands.command",
        "ui-header-flash.html",
        "_MACos_click_me.command",
        ".env",
        ".gitignore",
        ".snapshotignore",  # Include our new ignore file
        ".micro-dot"
    ]

    track_dirs = [
        "templates",
        "static",  # Will exclude static/fonts/ via ignore patterns
        ".accid",  # Will exclude .accid/security/ via ignore patterns
        "docs"     # Will exclude docs/images/ and docs/videos/ via ignore patterns
    ]

    # Add source project directories (but heavy stuff excluded via ignore patterns)
    project_sources = [
        "accid_gallery_multi_project_source",
        "accid_html_project_source",
        "accid_react_project_source"
    ]

    # Project source templates (important system files)
    project_sources = [
        "accid_gallery_multi_project_source",
        "accid_html_project_source",
        "accid_react_project_source"
    ]

    # Add project source directories to tracking
    track_dirs.extend(project_sources)

    # Track specific files in root
    for filename in track_files:
        file_path = accid_root / filename
        if file_path.exists() and file_path.is_file():
            try:
                content = file_path.read_text(encoding="utf-8", errors="ignore")
                files_dict[filename] = {
                    "hash": _tm_hashlib.md5(content.encode()).hexdigest(),
                    "size": len(content),
                    "lines": content.count("\n") + 1,
                    "content": content
                }
            except Exception as e:
                # Log but don't fail
                print(f"Warning: Could not read {filename}: {e}")
                pass

    # Track specific directories
    ignored_count = 0

    for dir_name in track_dirs:
        dir_path = accid_root / dir_name
        if dir_path.exists() and dir_path.is_dir():
            for file_path in dir_path.rglob("*"):
                if (file_path.is_file() and
                    file_path.suffix.lower() in allowed_exts and
                    not any(part.startswith('.') for part in file_path.parts)):

                    # Check if file should be ignored
                    if _should_ignore_path(file_path, accid_root, system_ignore_patterns):
                        ignored_count += 1
                        continue

                    # Size check to prevent huge files
                    try:
                        if file_path.stat().st_size > 1024 * 1024:  # 1MB limit
                            print(f"Skipping large file: {file_path} ({file_path.stat().st_size} bytes)")
                            continue

                        content = file_path.read_text(encoding="utf-8", errors="ignore")
                        rel_path = str(file_path.relative_to(accid_root))
                        files_dict[rel_path] = {
                            "hash": _tm_hashlib.md5(content.encode()).hexdigest(),
                            "size": len(content),
                            "lines": content.count("\n") + 1,
                            "content": content
                        }
                    except Exception as e:
                        print(f"Warning: Could not read {file_path}: {e}")
                        pass

    print(f"System snapshot: tracking {len(files_dict)} files ({ignored_count} ignored)")
    return files_dict

@app.post("/api/accid/time-machine/snapshot")
async def api_system_tm_snapshot(label: str = Form("system")):
    """Take system-wide snapshot - IMPROVED VERSION"""
    try:
        paths = _tm_system_paths()
        change_dir = paths["change_dir"]
        accid_root = paths["accid_root"]

        # Build snapshot
        ts = datetime.now().strftime("%Y%m%d_%H%M%S")
        snap_id = f"{label}_{ts}"
        snapshot = {
            "id": snap_id,
            "timestamp": datetime.now().isoformat(),
            "session": label,
            "files": _tm_get_system_files(accid_root),  # Reuse helper
            "type": "system"
        }

        # Save snapshot using existing helper
        with open(_tm_snapshot_file(change_dir, snap_id), "w") as f:
            json.dump(snapshot, f, indent=2, ensure_ascii=False)

        files_count = len(snapshot["files"])
        print(f" System snapshot created: {snap_id} ({files_count} files)")

        return JSONResponse({
            "success": True,
            "id": snap_id,
            "files_tracked": files_count,
            "message": f"System snapshot created: {snap_id}"
        })

    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": f"Failed to create system snapshot: {str(e)}"
        }, status_code=500)

@app.get("/api/accid/time-machine/snapshots")
async def api_system_tm_list():
    """List system snapshots - REUSE PROJECT PATTERNS"""
    try:
        paths = _tm_system_paths()
        change_dir = paths["change_dir"]

        # Reuse existing snapshot listing logic
        snaps = _tm_list_snapshots(change_dir)  # Your existing function
        milestone_ids = _tm_milestone_ids(change_dir)  # Your existing function

        for s in snaps:
            s["milestone"] = s.get("id") in milestone_ids
            s["type"] = "system"  # Mark as system snapshot

        return JSONResponse({"success": True, "snapshots": snaps})

    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": f"Failed to list snapshots: {str(e)}"
        }, status_code=500)


@app.get("/api/accid/time-machine/diff-file", response_class=HTMLResponse)
async def api_system_tm_diff_file(before: str, after: str, path: str):
    paths = _tm_system_paths()
    b, a = _tm_load(paths["change_dir"], before), _tm_load(paths["change_dir"], after)
    btxt = b["files"].get(path, {}).get("content", "")
    atxt = a["files"].get(path, {}).get("content", "")
    diff = HtmlDiff(wrapcolumn=80).make_table(btxt.splitlines(), atxt.splitlines(),
    fromdesc=f"{before}  {path}",
    todesc=f"{after}  {path}")
    html = f"""
    <html><head><meta charset='utf-8'><title>Diff {path}</title>
    <link rel="stylesheet" href="/static/css/time-machine-reports.css">
    </head><body>
    <h3>Diff: {path}</h3>
    {diff}
    </body></html>
    """
    return HTMLResponse(content=html)

@app.post("/api/accid/time-machine/compare-last-two")
async def api_system_tm_compare():
    """Compare system snapshots - REUSE YOUR WORKING LOGIC"""
    try:
        paths = _tm_system_paths()
        change_dir = paths["change_dir"]

        # Get snapshots using existing helper
        snaps = _tm_list_snapshots(change_dir)[:2]
        if len(snaps) < 2:
            return JSONResponse({"success": False, "error": "Need at least two snapshots"}, status_code=400)

        before_id, after_id = snaps[1]["id"], snaps[0]["id"]

        # Load snapshots using existing helper
        before = _tm_load(change_dir, before_id)
        after = _tm_load(change_dir, after_id)

        # Use EXACTLY the same comparison logic as your project version
        before_files, after_files = set(before["files"].keys()), set(after["files"].keys())
        added = sorted(list(after_files - before_files))
        removed = sorted(list(before_files - after_files))
        common = before_files & after_files
        modified = sorted([p for p in common if before["files"][p]["hash"] != after["files"][p]["hash"]])

        # Same line change counting logic
        def _line_change_counts(btxt: str, atxt: str) -> tuple[int, int, int]:
            import difflib as _dl
            added_c = removed_c = hunks = 0
            u = list(_dl.unified_diff(btxt.splitlines(), atxt.splitlines(), lineterm=""))
            for line in u:
                if line.startswith('@@'):
                    hunks += 1
                elif line.startswith('+') and not line.startswith('+++'):
                    added_c += 1
                elif line.startswith('-') and not line.startswith('---'):
                    removed_c += 1
            return added_c, removed_c, hunks

        modified_details = []
        for p in modified:
            btxt = before["files"].get(p, {}).get("content", "")
            atxt = after["files"].get(p, {}).get("content", "")
            a_count, r_count, h_count = _line_change_counts(btxt, atxt)
            modified_details.append({
                "path": p,
                "added": a_count,
                "removed": r_count,
                "hunks": h_count,
                "changes": a_count + r_count
            })

        return JSONResponse({
            "success": True,
            "before": before_id,
            "after": after_id,
            "added": added,
            "removed": removed,
            "modified": modified,
            "modified_details": modified_details,
            "type": "system"
        })

    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": f"System comparison failed: {str(e)}"
        }, status_code=500)


@app.post("/api/accid/time-machine/restore-file")
async def api_system_tm_restore_file(snapshotId: str = Form(...), filePath: str = Form(...)):
    paths = _tm_system_paths()
    accid_root = paths["accid_root"]
    snap = _tm_load(paths["change_dir"], snapshotId)
    if filePath not in snap.get("files", {}):
        return JSONResponse({"success": False, "error": "File not found in snapshot"}, status_code=400)

    target = (accid_root / filePath).resolve()
    # Safety check: ensure within ACCID root
    if not (target == accid_root or accid_root in target.parents):
        return JSONResponse({"success": False, "error": "Invalid file path"}, status_code=400)

    target.parent.mkdir(parents=True, exist_ok=True)
    backup = None
    try:
        if target.exists():
            backup = target.with_suffix(target.suffix + ".backup")
            backup.write_text(target.read_text(encoding="utf-8", errors="ignore"), encoding="utf-8")
    except Exception:
        backup = None

    # Write content with explicit encoding to preserve formatting
    content = snap["files"][filePath]["content"]
    target.write_text(content, encoding='utf-8', newline='\n')
    print(f" System file restored {filePath} from {snapshotId}")
    return JSONResponse({"success": True, "restored": filePath, "from": snapshotId, "backup": (str(backup) if backup else "")})

@app.post("/api/accid/time-machine/milestone/unmark")
async def api_system_tm_milestone_unmark(snapshotId: str = Form(...)):
    paths = _tm_system_paths()
    change_dir = paths["change_dir"]
    items = [m for m in _tm_load_milestones(change_dir) if m.get("id") != snapshotId]
    _tm_save_milestones(change_dir, items)
    print(f" System milestone unmarked: {snapshotId}")
    return JSONResponse({"success": True, "id": snapshotId})

@app.post("/api/accid/time-machine/prune")
async def api_system_tm_prune(keepLast: int = Form(10)):
    paths = _tm_system_paths()
    change_dir = paths["change_dir"]
    milestone_ids = _tm_milestone_ids(change_dir)
    snaps = _tm_list_snapshots(change_dir)

    kept = 0
    deleted = []
    for s in snaps:
        sid = s.get("id")
        if sid in milestone_ids:
            continue
        kept += 1
        if kept > keepLast:
            p = _tm_snapshot_file(change_dir, sid)
            if p.exists():
                try:
                    p.unlink()
                    deleted.append(sid)
                except Exception:
                    pass

    if deleted:
        print(f" System pruned {len(deleted)} snapshots (kept last {keepLast}, milestones preserved)")
    return JSONResponse({"success": True, "deleted": deleted, "kept": keepLast})

@app.post("/api/accid/time-machine/save-report-last-two")
async def api_system_tm_save_report():
    paths = _tm_system_paths()
    change_dir = paths["change_dir"]
    snaps = _tm_list_snapshots(change_dir)[:2]
    if len(snaps) < 2:
        return JSONResponse({"success": False, "error": "Need at least two snapshots"}, status_code=400)

    before_id, after_id = snaps[1]["id"], snaps[0]["id"]
    before, after = _tm_load(change_dir, before_id), _tm_load(change_dir, after_id)

    # Same report generation logic as project version
    before_files, after_files = set(before["files"].keys()), set(after["files"].keys())
    added = sorted(list(after_files - before_files))
    removed = sorted(list(before_files - after_files))
    common = before_files & after_files
    modified = sorted([p for p in common if before["files"][p]["hash"] != after["files"][p]["hash"]])

    parts = []
    parts.append("<html><head><meta charset='utf-8'><title>ACCID System Report</title>")
    parts.append("<style></style>")
    parts.append("</head><body>")
    parts.append(f"<h1>ACCID System Change Report</h1>")
    parts.append(f"<div class='muted'>System: ACCID Platform</div>")
    parts.append(f"<div class='muted'>From: {before_id} &nbsp;&nbsp; To: {after_id}</div>")
    parts.append("<h2>Summary</h2>")
    parts.append(f"<ul><li>Files Added: {len(added)}</li><li>Files Removed: {len(removed)}</li><li>Files Modified: {len(modified)}</li></ul>")

    if added:
        parts.append("<h3>Added</h3><ul>")
        parts += [f"<li><code>{p}</code></li>" for p in added]
        parts.append("</ul>")
    if removed:
        parts.append("<h3>Removed</h3><ul>")
        parts += [f"<li><code>{p}</code></li>" for p in removed]
        parts.append("</ul>")

    if modified:
        parts.append("<h2>Modified Files (inline diffs)</h2>")
        for path in modified:
            btxt = before["files"].get(path, {}).get("content", "")
            atxt = after["files"].get(path, {}).get("content", "")
            table = HtmlDiff(wrapcolumn=120).make_table(btxt.splitlines(), atxt.splitlines(),
                                                        fromdesc=f"{before_id}  {path}",
                                                        todesc=f"{after_id}  {path}")
            parts.append(f"<h3><code>{path}</code></h3>")
            parts.append(table)

    parts.append("</body></html>")

    filename = f"SYSTEM_REPORT_{before_id}_to_{after_id}.html"
    report_path = change_dir / filename
    report_path.write_text("\n".join(parts), encoding="utf-8")
    web_url = f"/files/system/change_tracking/{filename}"
    print(f" System report saved: {web_url}")
    return JSONResponse({"success": True, "report_url": web_url})

@app.post("/api/accid/time-machine/undo-last-restore")
async def api_system_tm_undo_restore(filePath: str = Form(...)):
    paths = _tm_system_paths()
    accid_root = paths["accid_root"]
    target = (accid_root / filePath).resolve()
    if not (target == accid_root or accid_root in target.parents):
        return JSONResponse({"success": False, "error": "Invalid file path"}, status_code=400)

    backup = target.with_suffix(target.suffix + ".backup")
    if not backup.exists():
        return JSONResponse({"success": False, "error": "No backup found to undo"}, status_code=400)

    try:
        current_content = target.read_text(encoding="utf-8", errors="ignore") if target.exists() else ""
        redo = target.with_suffix(target.suffix + ".redo")
        redo.write_text(current_content, encoding="utf-8")
        original = backup.read_text(encoding="utf-8", errors="ignore")
        target.write_text(original, encoding="utf-8")
        print(f" System undo restore for {filePath}")
        return JSONResponse({"success": True, "restored": filePath, "from_backup": str(backup), "redo": str(redo)})
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


# Add system-specific milestone and delete endpoints following same patterns
@app.post("/api/accid/time-machine/milestone/mark")
async def api_system_tm_milestone_mark(snapshotId: str = Form(...), label: str = Form(""), note: str = Form("")):
    """Mark system snapshot as milestone"""
    try:
        paths = _tm_system_paths()
        change_dir = paths["change_dir"]

        if not _tm_snapshot_file(change_dir, snapshotId).exists():
            return JSONResponse({"success": False, "error": "Snapshot not found"}, status_code=404)

        items = _tm_load_milestones(change_dir)
        if not any(m.get("id") == snapshotId for m in items):
            items.append({
                "id": snapshotId,
                "label": label,
                "note": note,
                "timestamp": datetime.now().isoformat(),
                "protected": True,
                "type": "system"
            })
            _tm_save_milestones(change_dir, items)

        print(f" System milestone marked: {snapshotId}")
        return JSONResponse({"success": True, "id": snapshotId})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/accid/time-machine/delete-snapshot")
async def api_system_tm_delete_snapshot(snapshotId: str = Form(...)):
    """Delete system snapshot"""
    try:
        paths = _tm_system_paths()
        change_dir = paths["change_dir"]

        # Protect milestones
        if snapshotId in _tm_milestone_ids(change_dir):
            return JSONResponse({"success": False, "error": "Cannot delete a milestone"}, status_code=400)

        p = _tm_snapshot_file(change_dir, snapshotId)
        if not p.exists():
            return JSONResponse({"success": False, "error": "Snapshot not found"}, status_code=404)

        p.unlink()
        print(f" System snapshot deleted: {snapshotId}")
        return JSONResponse({"success": True, "deleted": snapshotId})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

# ============================================================================
# GALLERY API ENDPOINTS
# ============================================================================
@app.get("/api/gallery/{dev_project}/template/{template_type}")
async def generate_gallery_template(
    dev_project: str,
    template_type: str,
    layout: str = "even",
    ratio: str = "auto",
    gutter: int = 20,
    cols: str = "5,4,3,2,1",
):
    """Generate gallery HTML template - COMPLETELY SEPARATE from HTML projects
    Adds minimal query-parameter controls for the grid template without new endpoints.
    """
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")

    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    # Read gallery metadata (resolve file from common locations)
    gallery_data = {}
    gallery_file = _find_gallery_data_file(project_data)
    if gallery_file and gallery_file.exists():
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)

    # Validate template type
    available_templates = gallery_data.get("available_templates", ["timeline", "mystery-dots", "grid-gallery"])
    if template_type not in available_templates:
        raise HTTPException(status_code=400, detail=f"Invalid template type. Available: {available_templates}")

    # Generate template-specific HTML
    if template_type == "timeline":
        html_content = generate_timeline_gallery_html(project_data, gallery_data)
    elif template_type == "mystery-dots":
        html_content = generate_mystery_dots_gallery_html(project_data, gallery_data)
    elif template_type == "grid-gallery":
        # Parse columns string (xl,lg,md,sm,xs)
        try:
            col_list = [int(x.strip()) for x in str(cols).split(',') if x.strip()]
        except Exception:
            col_list = []
        while len(col_list) < 5:
            col_list.append(col_list[-1] if col_list else 3)
        options = {
            "layout": (layout or "even").lower(),
            "ratio": (ratio or "auto").lower(),
            "gutter": int(gutter) if str(gutter).isdigit() else 20,
            "columns": {"xl": col_list[0], "lg": col_list[1], "md": col_list[2], "sm": col_list[3], "xs": col_list[4]},
        }
        html_content = generate_grid_gallery_html(project_data, gallery_data, options)
    else:
        html_content = generate_default_gallery_html(project_data, gallery_data)

    return Response(content=html_content, media_type="text/html")

@app.get("/api/gallery/{dev_project}/photos")
async def get_gallery_photos(dev_project: str):
    """Get all photos for a gallery project"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")

    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    # Read gallery data from the same candidate paths used by save/reorder (trip first)
    source_dir = DATA / dev_project / "source"
    trip_gallery = DATA / f"{dev_project}_trip" / "gallery-data.json"
    candidates = [
        trip_gallery,
        source_dir / "dist" / "gallery-data.json",
        source_dir / "src" / "gallery-data.json",
        source_dir / "gallery-data.json",
    ]
    gallery_file = next((p for p in candidates if p.exists()), None)

    if gallery_file:
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)
        photos = gallery_data.get("photos", [])
        return {"photos": photos, "total": len(photos)}

    return {"photos": [], "total": 0}

@app.get("/api/gallery/{dev_project}/data")
async def get_gallery_data(dev_project: str):
    """Get full gallery data including trip, photos, locations, and sub-points"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    # Read gallery data from the same candidate paths used by save/reorder (trip first)
    source_dir = DATA / dev_project / "source"
    trip_gallery = DATA / f"{dev_project}_trip" / "gallery-data.json"
    candidates = [
        trip_gallery,
        source_dir / "dist" / "gallery-data.json",
        source_dir / "src" / "gallery-data.json",
        source_dir / "gallery-data.json",
    ]
    gallery_file = next((p for p in candidates if p.exists()), None)

    if gallery_file:
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)
        return gallery_data

    # Return empty structure if no file found
    return {
        "trip": {
            "title": "",
            "subtitle": "",
            "duration": "",
            "travelers": [],
            "overall-point": "",
            "mapImage": ""
        },
        "sub-points": [],
        "photos": [],
        "locations": {}
    }

@app.put("/api/gallery/{dev_project}/photos/reorder")
async def reorder_gallery_photos(dev_project: str, request: Request):
    """Reorder photos in gallery - FRONT-END EDITING SUPPORT"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")

    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        body = await request.json()
        new_order = body.get("photo_order", body.get("photos", []))

        # Locate candidate gallery-data.json files (no creation, no fallbacks)
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"

        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break

        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load existing data
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)

        photos = gallery_data.get("photos", [])

        # Validate reorder request
        if len(new_order) != len(photos):
            return {"success": False, "error": "New order must contain all photos"}

        # Create lookup for existing photos by id, filename, or index (fallback)
        photo_lookup = {}
        for i, photo in enumerate(photos):
            key = photo.get("id") or photo.get("filename") or i
            photo_lookup[key] = photo

        # Build reordered list (accept dicts with id or filename, or plain filename strings)
        reordered = []
        for item in new_order:
            if isinstance(item, dict):
                photo_key = item.get("id") or item.get("filename")
            elif isinstance(item, str):
                photo_key = item
            else:
                photo_key = None
            if photo_key in photo_lookup:
                reordered.append(photo_lookup[photo_key])
            else:
                return {"success": False, "error": f"Invalid photo key: {photo_key}"}

        # Update gallery data
        gallery_data["photos"] = reordered
        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all found locations
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, 'w', encoding='utf-8') as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                except Exception:
                    pass

        return {"success": True, "total": len(reordered)}

    except Exception as e:
        return {"success": False, "error": str(e)}

@app.put("/api/gallery/{dev_project}/photos/update")
async def update_gallery_photos(dev_project: str, request: Request):
    """Update photo captions and metadata - FRONT-END EDITING SUPPORT"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        body = await request.json()
        updates = body.get("updates", [])

        if not updates:
            return {"success": True, "message": "No updates provided"}

        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"

        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break

        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load existing data
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)

        photos = gallery_data.get("photos", [])

        # Apply updates by filename
        updated_count = 0
        for update in updates:
            filename = update.get("filename", "")
            fields = update.get("fields", {})

            for photo in photos:
                if photo.get("filename") == filename:
                    # Update the photo with new field values
                    for field_name, field_value in fields.items():
                        if field_name == "caption":
                            photo["caption"] = field_value
                        elif field_name == "title":
                            photo["title"] = field_value
                        elif field_name == "location":
                            photo["location"] = field_value
                        elif field_name == "day":
                            photo["day"] = field_value
                        elif field_name == "sub-point-name":
                            photo["sub-point-name"] = field_value
                        elif field_name == "sub-point-position":
                            photo["sub-point-position"] = field_value
                        elif field_name == "sub-point-x":
                            photo["sub-point-x"] = field_value
                        elif field_name == "sub-point-y":
                            photo["sub-point-y"] = field_value
                        # Legacy fields for backward compatibility
                        elif field_name == "sub-point-row":
                            photo["sub-point-row"] = field_value
                        elif field_name == "sub-point-col":
                            photo["sub-point-col"] = field_value
                        elif field_name == "notes":
                            photo["notes"] = field_value
                        elif field_name == "back_of_pic":
                            photo["back_of_pic"] = field_value
                        elif field_name == "emoji":
                            photo["emoji"] = field_value
                        elif field_name == "favorite":
                            photo["favorite"] = field_value
                        elif field_name == "date_taken":
                            photo["date_taken"] = field_value
                        elif field_name == "order":
                            photo["order"] = field_value
                        elif field_name == "cloudUrl":
                            photo["cloudUrl"] = field_value
                        # Added support for additional fields used by Grid editor
                    updated_count += 1
                    break

        # Update gallery data metadata
        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all found locations
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, 'w', encoding='utf-8') as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                except Exception:
                    pass

        return {"success": True, "updated_count": updated_count}

    except Exception as e:
        return {"success": False, "error": str(e)}

@app.put("/api/gallery/{dev_project}/photos/update-subpoints")
async def update_photo_subpoints(dev_project: str, request: Request):
    """Update sub-points array for a specific photo"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        body = await request.json()
        filename = body.get("filename")
        sub_points = body.get("sub-points", [])

        if not filename:
            return {"success": False, "error": "Filename is required"}

        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"

        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break

        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load existing data
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)

        photos = gallery_data.get("photos", [])

        # Find and update the specific photo
        photo_found = False
        for photo in photos:
            if photo.get("filename") == filename:
                photo["sub-points"] = sub_points
                photo_found = True
                print(f" Updated sub-points for {filename}: {len(sub_points)} locations")
                break

        if not photo_found:
            return {"success": False, "error": f"Photo not found: {filename}"}

        # Update metadata
        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all found locations
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, 'w', encoding='utf-8') as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                    print(f" Saved to: {candidate}")
                except Exception as e:
                    print(f" Failed to save to {candidate}: {e}")

        return {"success": True, "message": f"Updated {len(sub_points)} sub-points for {filename}"}

    except Exception as e:
        print(f" Error updating sub-points: {e}")
        return {"success": False, "error": str(e)}

@app.put("/api/gallery/{dev_project}/waypoints/save")
async def save_waypoints(dev_project: str, request: Request):
    """Save waypoints (sub-points with metadata) for a specific photo - NEW WAYPOINT SYSTEM"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        body = await request.json()
        filename = body.get("filename")
        waypoints = body.get("waypoints", [])

        if not filename:
            return {"success": False, "error": "Filename is required"}

        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"

        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break

        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load existing data
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)

        photos = gallery_data.get("photos", [])

        # Find and update the specific photo
        photo_found = False
        for photo in photos:
            if photo.get("filename") == filename:
                photo["sub-points"] = waypoints
                photo_found = True
                print(f" Saved {len(waypoints)} waypoints for {filename}")
                break

        if not photo_found:
            return {"success": False, "error": f"Photo not found: {filename}"}

        # Update metadata
        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all found locations
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, 'w', encoding='utf-8') as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                    print(f" Waypoints saved to: {candidate}")
                except Exception as e:
                    print(f" Failed to save to {candidate}: {e}")

        return {"success": True, "message": f"Saved {len(waypoints)} waypoints for {filename}"}

    except Exception as e:
        print(f" Error saving waypoints: {e}")
        return {"success": False, "error": str(e)}

@app.get("/api/gallery/{dev_project}/waypoints/{filename}")
async def get_waypoints(dev_project: str, filename: str):
    """Get waypoints for a specific photo - NEW WAYPOINT SYSTEM"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"

        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break

        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load existing data
        with open(gallery_file, 'r', encoding='utf-8') as f:
            gallery_data = json.load(f)

        photos = gallery_data.get("photos", [])

        # Find the photo and return its waypoints
        for photo in photos:
            if photo.get("filename") == filename:
                waypoints = photo.get("sub-points", [])
                return {"success": True, "waypoints": waypoints, "filename": filename}

        return {"success": False, "error": f"Photo not found: {filename}"}

    except Exception as e:
        print(f" Error getting waypoints: {e}")
        return {"success": False, "error": str(e)}

@app.get("/api/gallery-index")
async def get_gallery_index():
    """Get enhanced gallery index with thumbnails and metadata for index page"""
    registry = load_project_registry()
    galleries = []

    for dev_project, project_data in registry.get("projects", {}).items():
        if project_data.get("project_type") == "gallery" and not project_data.get("is_trashed", False):
            # Get enhanced gallery metadata
            gallery_info = {
                "dev_project": dev_project,
                "dev_project": project_data.get("dev_project", dev_project),
                "created_at": project_data.get("created_at", ""),
                "last_modified": project_data.get("last_modified", ""),
                "preview_urls": {
                    "timeline": f"http://{dev_project}.localhost:{PORT}/timeline/",
                    "mystery": f"http://{dev_project}.localhost:{PORT}/mystery/",
                    "grid": f"http://{dev_project}.localhost:{PORT}/grid/"
                },
                "export_urls": {
                    "timeline": f"/api/gallery/{dev_project}/export?template=timeline",
                    "mystery": f"/api/gallery/{dev_project}/export?template=mystery",
                    "grid": f"/api/gallery/{dev_project}/export?template=grid"
                },
                "edit_url": f"http://{dev_project}.localhost:{PORT}/grid/?edit=1",
                "photos_count": 0,
                "trip_title": "",
                "trip_subtitle": "",
                "thumbnail_url": "",
                "dropbox_connected": False
            }

            # Get rich metadata from gallery-data.json
            try:
                # Check trip directory first (most up-to-date)
                trip_dir = DATA / f"{dev_project}_trip"
                gallery_file = trip_dir / "gallery-data.json"

                if not gallery_file.exists():
                    # Fallback to source directory
                    source_dir = DATA / dev_project / "source"
                    gallery_file = source_dir / "gallery-data.json"

                if gallery_file.exists():
                    with open(gallery_file, 'r', encoding='utf-8') as f:
                        gallery_data = json.load(f)

                    # Extract trip information
                    trip = gallery_data.get("trip", {})
                    gallery_info["trip_title"] = trip.get("title", "")
                    gallery_info["trip_subtitle"] = trip.get("subtitle", "")

                    # Extract photo information
                    photos = gallery_data.get("photos", [])
                    gallery_info["photos_count"] = len(photos)

                    # Get first photo as thumbnail
                    if photos:
                        first_photo = photos[0]
                        gallery_info["thumbnail_url"] = first_photo.get("cloudUrl", "") or first_photo.get("localPath", "")

                    # Check Dropbox connection status
                    dropbox_folder = gallery_data.get("dropbox_folder", {})
                    gallery_info["dropbox_connected"] = bool(dropbox_folder.get("shared_link"))

            except Exception as e:
                print(f"Error reading gallery data for {dev_project}: {e}")

            galleries.append(gallery_info)

    # Sort by last modified (newest first)
    galleries.sort(key=lambda x: x.get("last_modified", ""), reverse=True)

    return JSONResponse({
        "success": True,
        "galleries": galleries,
        "total": len(galleries)
    })

@app.get("/api/galleries")
async def get_galleries():
    """Get all gallery projects across the system"""
    registry = load_project_registry()
    galleries = []

    for dev_project, project_data in registry.get("projects", {}).items():
        if project_data.get("project_type") == "gallery" and not project_data.get("is_trashed", False):
            # Get gallery metadata if available
            gallery_info = {
                "dev_project": dev_project,
                "dev_project": project_data.get("dev_project", dev_project),
                "available_styles": ["timeline", "mystery", "grid"],  # All galleries now have all 3 styles
                "default_style": "timeline",  # Default view is timeline
                "created_at": project_data.get("created_at", ""),
                "preview_urls": {
                    "timeline": f"http://{dev_project}.localhost:{PORT}/timeline/",
                    "mystery": f"http://{dev_project}.localhost:{PORT}/mystery/",
                    "grid": f"http://{dev_project}.localhost:{PORT}/grid/"
                },
                "gallery_urls": {
                    "timeline": f"http://{dev_project}.localhost:9847/timeline/",
                    "mystery": f"http://{dev_project}.localhost:9847/mystery/",
                    "grid": f"http://{dev_project}.localhost:9847/grid/"
                },
                "dropbox_status_url": f"/api/project/{dev_project}/dropbox/status",
                "photos_count": 0  # Will be filled in if we can read gallery-data.json
            }

            # Try to get photo count from gallery-data.json
            try:
                source_dir = DATA / dev_project / "source"
                gallery_file = source_dir / "gallery-data.json"
                if gallery_file.exists():
                    import json
                    with open(gallery_file, 'r', encoding='utf-8') as f:
                        gallery_data = json.load(f)
                    gallery_info["photos_count"] = len(gallery_data.get("photos", []))
                    gallery_info["trip_title"] = gallery_data.get("trip", {}).get("title", "")
            except Exception:
                pass

            galleries.append(gallery_info)

    # Sort by creation date (newest first), handling None values
    galleries.sort(key=lambda x: x.get("created_at") or "1970-01-01T00:00:00", reverse=True)

    return JSONResponse({
        "success": True,
        "galleries": galleries,
        "total": len(galleries)
    })

@app.put("/api/gallery/{dev_project}/trip/update")
async def update_gallery_trip(dev_project: str, request: Request):
    """Update trip-level info (title, subtitle, duration, travelers)"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        body = await request.json()
        trip_updates = body.get("trip", {}) or {}
        if not isinstance(trip_updates, dict):
            raise HTTPException(status_code=400, detail="Invalid trip payload")

        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"
        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break
        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load and update
        with open(gallery_file, "r") as f:
            gallery_data = json.load(f)
        trip = gallery_data.get("trip") or {}

        allowed_keys = {"title", "subtitle", "duration", "travelers", "overall-point", "sub-points", "mapImage", "textBlocks"}
        applied = []
        for k, v in trip_updates.items():
            if k in allowed_keys:
                trip[k] = v
                applied.append(k)
        gallery_data["trip"] = trip

        # Also save sub-points at top level for easier access
        if "sub-points" in trip:
            gallery_data["sub-points"] = trip["sub-points"]

        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all existing candidates
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, "w") as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                except Exception:
                    pass

        return {"success": True, "updated_keys": applied}
    except Exception as e:
        return {"success": False, "error": str(e)}


@app.put("/api/gallery/{dev_project}/metadata/update")
async def update_gallery_metadata(dev_project: str, request: Request):
    """Update metadata info (title, subtitle, source)"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") not in ["gallery", "tutorial"]:
        raise HTTPException(status_code=400, detail="Not a Gallery or Tutorial project")

    try:
        body = await request.json()
        metadata_updates = body.get("metadata", {}) or {}
        if not isinstance(metadata_updates, dict):
            raise HTTPException(status_code=400, detail="Invalid metadata payload")

        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"
        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break
        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load and update
        with open(gallery_file, "r") as f:
            gallery_data = json.load(f)
        metadata = gallery_data.get("metadata") or {}

        allowed_keys = {"title", "subtitle", "source", "gallery_id", "created"}
        applied = []
        for k, v in metadata_updates.items():
            if k in allowed_keys:
                metadata[k] = v
                applied.append(k)
        gallery_data["metadata"] = metadata

        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all existing candidates
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, "w") as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                except Exception:
                    pass

        return {"success": True, "updated_keys": applied}
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.put("/api/gallery/{dev_project}/locations/update")
async def update_gallery_locations(dev_project: str, request: Request):
    """Update locations using Universal Grid System"""
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a Gallery project")

    try:
        body = await request.json()
        locations = body.get("locations", {})
        overall_point = body.get("overall-point", "")
        sub_points = body.get("sub-points", [])
        map_image = body.get("mapImage", "")

        if not isinstance(locations, dict):
            raise HTTPException(status_code=400, detail="Invalid locations payload")

        # Locate candidate gallery-data.json files
        source_dir = DATA / dev_project / "source"
        trip_gallery_data = DATA / f"{dev_project}_trip" / "gallery-data.json"
        candidates = [
            trip_gallery_data,
            source_dir / "dist" / "gallery-data.json",
            source_dir / "src" / "gallery-data.json",
            source_dir / "gallery-data.json",
        ]

        gallery_file = None
        for candidate in candidates:
            if candidate.exists():
                gallery_file = candidate
                break
        if not gallery_file:
            return {"success": False, "error": "gallery-data.json not found in project"}

        # Load and update
        with open(gallery_file, "r") as f:
            gallery_data = json.load(f)

        # Update locations section
        gallery_data["locations"] = locations

        # Update trip metadata
        if "trip" not in gallery_data:
            gallery_data["trip"] = {}

        # Save overall-point
        if overall_point:
            gallery_data["trip"]["overall-point"] = overall_point

        if sub_points:
            gallery_data["trip"]["sub-points"] = sub_points
            gallery_data["sub-points"] = sub_points  # Also at top level

        if map_image:
            gallery_data["trip"]["mapImage"] = map_image

        gallery_data["last_modified"] = datetime.now().isoformat()

        # Save to all existing candidates
        for candidate in candidates:
            if candidate.exists():
                try:
                    with open(candidate, "w") as f:
                        json.dump(gallery_data, f, indent=2, ensure_ascii=False)
                except Exception:
                    pass

        return {
            "success": True,
            "locations_count": len(locations),
            "overall-point": overall_point,
            "sub-points-count": len(sub_points) if sub_points else 0
        }
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.post("/api/gallery/{dev_project}/generate-data")
async def generate_gallery_data(dev_project: str, request: Request):
    """Generate gallery-data.json from connected Dropbox photos"""
    # Check if project exists and is a gallery
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")

    if project_data.get("project_type") not in ["gallery", "tutorial"]:
        raise HTTPException(status_code=400, detail="Not a Gallery or Tutorial project")

    # Check Dropbox connection
    token = _get_access_token(dev_project)
    if not token:
        return JSONResponse({"success": False, "error": "Dropbox not connected"}, status_code=401)

    try:
        # Get request data for trip info and folder path
        try:
            body = await request.json()
        except:
            body = {}

        folder_path = body.get("folder_path", "")
        trip_info = body.get("trip", {
            "title": "My Photo Gallery",
            "subtitle": "Created with ACCID",
            "duration": "Unknown",
            "travelers": []
        })

        # Get photos from specified Dropbox folder
        photos_data = await _fetch_dropbox_photos(token, folder_path, project_data.get("project_type", "gallery"))

        if not photos_data["success"]:
            return JSONResponse({"success": False, "error": photos_data["error"]})

        # Handle differently for tutorials vs galleries
        if project_data.get("project_type") == "tutorial":
            # For tutorials: Convert Dropbox images to tutorial nodes
            dropbox_folder = {
                "path": folder_path,
                "shared_link": photos_data.get("shared_folder_link")
            }

            # Load existing tutorial content
            source_dir = DATA / dev_project / "source"
            trip_dir = DATA / f"{dev_project}_trip"

            tutorial_content_file = source_dir / "tutorial-content.json"
            if tutorial_content_file.exists():
                with open(tutorial_content_file, 'r', encoding='utf-8') as f:
                    tutorial_data = json.load(f)
            else:
                # Create basic structure if file doesn't exist
                tutorial_data = {
                    "metadata": {"title": "Tutorial", "description": "Interactive learning experience"},
                    "settings": {"viewMode": "location", "theme": "white-room"},
                    "nodes": []
                }

            # Convert Dropbox photos to tutorial nodes (append to existing nodes)
            existing_node_count = len(tutorial_data.get("nodes", []))

            for i, photo in enumerate(photos_data["photos"]):
                node_id = f"dropbox-{i+1:03d}"

                # Extract title from filename (remove extension)
                title = photo["filename"].rsplit('.', 1)[0].replace('_', ' ').replace('-', ' ').title()

                # Position nodes in a grid pattern
                x = 20 + (i % 4) * 20  # 4 columns
                y = 20 + (i // 4) * 20  # New row every 4 items

                new_node = {
                    "id": node_id,
                    "type": "general",
                    "title": title,
                    "description": f"From Dropbox: {photo['filename']}",
                    "position": {"x": x, "y": y},
                    "emoji": "",
                    "media": {
                        "type": "image",
                        "url": photo["url"],
                        "filename": photo["filename"]
                    },
                    "connections": [],
                    "content": {
                        "text": f"Image from Dropbox folder: {folder_path}",
                        "backNotes": f"Dropbox image: {photo['filename']}"
                    }
                }

                tutorial_data["nodes"].append(new_node)

            # Update blotter with Dropbox connection info
            source_blotter_file = source_dir / "accid_blotter.json"
            if source_blotter_file.exists():
                with open(source_blotter_file, 'r', encoding='utf-8') as f:
                    blotter_data = json.load(f)

                blotter_data["dropbox_connection"] = {
                    "connected": True,
                    "folder": dropbox_folder,
                    "nodes_added": len(photos_data["photos"])
                }

                with open(source_blotter_file, 'w', encoding='utf-8') as f:
                    json.dump(blotter_data, f, indent=2, ensure_ascii=False)

            # Save updated tutorial content to both source and trip
            with open(tutorial_content_file, 'w', encoding='utf-8') as f:
                json.dump(tutorial_data, f, indent=2, ensure_ascii=False)

            trip_tutorial_file = trip_dir / "tutorial-content.json"
            if trip_dir.exists():
                with open(trip_tutorial_file, 'w', encoding='utf-8') as f:
                    json.dump(tutorial_data, f, indent=2, ensure_ascii=False)

            # Update trip blotter too
            trip_blotter_file = trip_dir / "accid_blotter.json"
            if trip_blotter_file.exists():
                with open(trip_blotter_file, 'r', encoding='utf-8') as f:
                    blotter_data = json.load(f)

                blotter_data["dropbox_connection"] = {
                    "connected": True,
                    "folder": dropbox_folder,
                    "nodes_added": len(photos_data["photos"])
                }

                with open(trip_blotter_file, 'w', encoding='utf-8') as f:
                    json.dump(blotter_data, f, indent=2, ensure_ascii=False)

            return JSONResponse({
                "success": True,
                "message": f"Added {len(photos_data['photos'])} Dropbox images as tutorial nodes",
                "photos_count": len(photos_data["photos"]),
                "nodes_added": len(photos_data["photos"]),
                "total_nodes": len(tutorial_data["nodes"]),
                "dropbox_folder": dropbox_folder,
                "limited": photos_data.get("limited", False),
                "original_count": photos_data.get("original_count", len(photos_data["photos"])),
                "max_allowed": photos_data.get("max_allowed", 999),
                "using_shared_key": photos_data.get("using_shared_key", False)
            })

        else:
            # For galleries: Generate gallery data structure (original behavior)
            dropbox_folder = {
                "path": folder_path,
                "shared_link": photos_data.get("shared_folder_link")
            }
            gallery_data = {
                "trip": trip_info,
                "photos": photos_data["photos"],
                "locations": photos_data["locations"],
                "dropbox_folder": dropbox_folder
            }

            # Save to both source and trip directories
            source_dir = DATA / dev_project / "source"
            trip_dir = DATA / f"{dev_project}_trip"

            # Save to source directory
            gallery_file = source_dir / "gallery-data.json"

            with open(gallery_file, 'w', encoding='utf-8') as f:
                json.dump(gallery_data, f, indent=2, ensure_ascii=False)

            # Also save to trip directory for immediate live updates
            trip_gallery_file = trip_dir / "gallery-data.json"
            if trip_dir.exists():
                with open(trip_gallery_file, 'w', encoding='utf-8') as f:
                    json.dump(gallery_data, f, indent=2, ensure_ascii=False)

            return JSONResponse({
                "success": True,
                "message": "Gallery data generated successfully",
                "photos_count": len(gallery_data["photos"]),
                "locations_count": len(gallery_data["locations"]),
                "source_file": str(gallery_file),
                "trip_file": str(trip_gallery_file) if trip_dir.exists() else None,
                "gallery_data": gallery_data,  # Return for immediate frontend use
                "dropbox_folder": dropbox_folder,
                "limited": photos_data.get("limited", False),
                "original_count": photos_data.get("original_count", len(gallery_data["photos"])),
                "max_allowed": photos_data.get("max_allowed", 999),
                "using_shared_key": photos_data.get("using_shared_key", False)
            })

    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": f"Failed to generate gallery data: {str(e)}"
        }, status_code=500)

@app.post("/api/gallery/{dev_project}/save")
async def save_gallery_data(dev_project: str, request: Request):
    """Save gallery-data.json - Simple endpoint for frontend editing with flashback.js"""
    try:
        # Get the updated gallery data from request
        gallery_data = await request.json()

        # Find the gallery-data.json file (prefer _trip folder)
        trip_path = DATA / f"{dev_project}_trip" / "gallery-data.json"
        source_path = DATA / dev_project / "source" / "dist" / "gallery-data.json"

        # Write to _trip folder (live deployment)
        if trip_path.parent.exists():
            trip_path.write_text(json.dumps(gallery_data, indent=2, ensure_ascii=False), encoding='utf-8')
            log_message(dev_project, " Gallery data saved to _trip")

        # Also write to source if it exists (for backup/export)
        if source_path.parent.exists():
            source_path.write_text(json.dumps(gallery_data, indent=2, ensure_ascii=False), encoding='utf-8')
            log_message(dev_project, " Gallery data saved to source")

        return JSONResponse({
            "success": True,
            "message": "Gallery data saved successfully",
            "timestamp": datetime.now().isoformat()
        })

    except Exception as e:
        log_message(dev_project, f" Error saving gallery data: {str(e)}")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

# ============================================================================
# WAYPOINT UNIVERSE API ENDPOINTS
# ============================================================================
@app.post("/api/waypoint-universe/import")
async def import_gallery_to_universe(request: Request):
    """Import waypoints from a gallery.json into the universe"""
    try:
        data = await request.json()
        gallery_data = data.get("gallery_data")
        gallery_id = data.get("gallery_id", "unknown")
        user_id = data.get("user_id", "anonymous")

        if not gallery_data:
            return JSONResponse(
                {"success": False, "error": "gallery_data is required"},
                status_code=400
            )

        # Import into universe
        results = waypoint_universe.import_gallery(gallery_data, gallery_id, user_id)

        return JSONResponse({
            "success": True,
            "results": results,
            "timestamp": datetime.now().isoformat()
        })

    except Exception as e:
        return JSONResponse(
            {"success": False, "error": str(e)},
            status_code=500
        )

@app.get("/api/waypoint-universe/search")
async def search_waypoint_universe(query: str = Query(...), limit: int = Query(10)):
    """Search waypoints by term"""
    try:
        if not query or len(query.strip()) == 0:
            return JSONResponse(
                {"success": False, "error": "query parameter is required"},
                status_code=400
            )

        results = waypoint_universe.search(query, limit)

        return JSONResponse({
            "success": True,
            "query": query,
            "results": results,
            "total": len(results)
        })

    except Exception as e:
        return JSONResponse(
            {"success": False, "error": str(e)},
            status_code=500
        )

@app.get("/api/waypoint-universe/related/{waypoint_id}")
async def get_related_waypoints(waypoint_id: str):
    """Get waypoint and its related waypoints"""
    try:
        result = waypoint_universe.get_related(waypoint_id)

        if not result:
            return JSONResponse(
                {"success": False, "error": "Waypoint not found"},
                status_code=404
            )

        return JSONResponse({
            "success": True,
            "data": result
        })

    except Exception as e:
        return JSONResponse(
            {"success": False, "error": str(e)},
            status_code=500
        )

@app.get("/api/waypoint-universe/stats")
async def get_waypoint_universe_stats():
    """Get universe statistics"""
    try:
        stats = waypoint_universe.get_stats()

        return JSONResponse({
            "success": True,
            "stats": stats
        })

    except Exception as e:
        return JSONResponse(
            {"success": False, "error": str(e)},
            status_code=500
        )

@app.post("/api/html-builder/save")
async def save_html_builder_data(request: Request):
    """Save HTML builder modules to dropper and blotter"""
    try:
        # Get the updated content data from request
        content_data = await request.json()
        modules = content_data.get('modules', [])
        settings = content_data.get('settings', {})

        # Detect project from Host header
        host = request.headers.get("host", "")
        project_match = re.match(r"^(?P<dev_project>[a-z0-9-]+)\.localhost(?::\d+)?$", host)

        if project_match:
            # Called from a project subdomain - save to dropper and blotter
            dev_project = project_match.group("dev_project")

            # 1. Update dropper (in _trip folder) - this is what gets loaded!
            dropper_path = DATA / f"{dev_project}_trip" / "accid_dropper.json"
            if dropper_path.exists():
                dropper_data = json.loads(dropper_path.read_text(encoding='utf-8'))
            else:
                dropper_data = {}

            if 'html_builder' not in dropper_data:
                dropper_data['html_builder'] = {'pages': {}, 'settings': {}}

            # Get current page from dropper or default to 'index'
            current_page = dropper_data.get('html_builder', {}).get('current_page', 'index')

            # Ensure pages structure exists
            if 'pages' not in dropper_data['html_builder']:
                dropper_data['html_builder']['pages'] = {}

            # Update current page's modules
            if current_page not in dropper_data['html_builder']['pages']:
                dropper_data['html_builder']['pages'][current_page] = {}

            dropper_data['html_builder']['pages'][current_page]['modules'] = modules
            dropper_data['html_builder']['settings'] = settings
            timestamp = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')  # Use UTC to match client
            dropper_data['html_builder']['last_modified'] = timestamp
            dropper_data['last_modified'] = timestamp  # Also update top-level for cache check

            dropper_path.write_text(json.dumps(dropper_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(f" HTML builder modules saved to dropper for project: {dev_project}")

            # 2. Sync to blotter (outside web folder)
            blotter_path = DATA / dev_project / "accid_blotter.json"
            if blotter_path.exists():
                blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))
            else:
                blotter_data = {}

            if 'html_builder' not in blotter_data:
                blotter_data['html_builder'] = {'pages': {}, 'settings': {}}

            # Sync current page's modules to blotter
            if 'pages' not in blotter_data['html_builder']:
                blotter_data['html_builder']['pages'] = {}

            if current_page not in blotter_data['html_builder']['pages']:
                blotter_data['html_builder']['pages'][current_page] = {}

            blotter_data['html_builder']['pages'][current_page]['modules'] = modules
            blotter_data['html_builder']['settings'] = settings
            blotter_data['html_builder']['last_modified'] = timestamp
            blotter_data['last_modified'] = timestamp  # Also update top-level for consistency

            blotter_path.write_text(json.dumps(blotter_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(f" HTML builder modules synced to blotter for project: {dev_project}")

            return JSONResponse({
                "success": True,
                "message": f"HTML builder data saved to dropper and blotter for {dev_project}",
                "project": dev_project,
                "page": current_page,
                "modules_count": len(modules),
                "timestamp": timestamp  # Use same timestamp as saved to dropper
            })
        else:
            # Called from template (no subdomain) - save to template dropper
            template_dropper = DATA_ROOT / "accid_html_project_source" / "source" / "dist" / "accid_dropper.json"

            if template_dropper.exists():
                dropper_data = json.loads(template_dropper.read_text(encoding='utf-8'))
            else:
                dropper_data = {}

            if 'html_builder' not in dropper_data:
                dropper_data['html_builder'] = {'pages': {}, 'settings': {}}

            current_page = dropper_data.get('html_builder', {}).get('current_page', 'index')

            if 'pages' not in dropper_data['html_builder']:
                dropper_data['html_builder']['pages'] = {}

            if current_page not in dropper_data['html_builder']['pages']:
                dropper_data['html_builder']['pages'][current_page] = {}

            dropper_data['html_builder']['pages'][current_page]['modules'] = modules
            dropper_data['html_builder']['settings'] = settings
            template_timestamp = datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')  # Use UTC to match client
            dropper_data['html_builder']['last_modified'] = template_timestamp
            dropper_data['last_modified'] = template_timestamp  # Also update top-level for cache check

            template_dropper.write_text(json.dumps(dropper_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(" HTML builder template modules saved to dropper")

            return JSONResponse({
                "success": True,
                "message": "HTML builder template data saved to dropper",
                "timestamp": datetime.now().isoformat()
            })

    except Exception as e:
        print(f" Error saving HTML builder data: {str(e)}")
        import traceback
        traceback.print_exc()
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


@app.post("/api/html-builder/save-pages")
async def save_html_builder_pages(request: Request):
    """Save pages data to both dropper and blotter"""
    try:
        # Get the pages data from request
        pages_data = await request.json()
        pages = pages_data.get('pages', {})
        current_page = pages_data.get('current_page', 'index')

        # Detect project from Host header
        host = request.headers.get("host", "")
        project_match = re.match(r"^(?P<dev_project>[a-z0-9-]+)\.localhost(?::\d+)?$", host)

        if project_match:
            dev_project = project_match.group("dev_project")

            # 1. Update dropper (in _trip folder)
            dropper_path = DATA / f"{dev_project}_trip" / "accid_dropper.json"
            if dropper_path.exists():
                dropper_data = json.loads(dropper_path.read_text(encoding='utf-8'))
            else:
                dropper_data = {}

            if 'html_builder' not in dropper_data:
                dropper_data['html_builder'] = {}

            dropper_data['html_builder']['pages'] = pages
            dropper_data['html_builder']['current_page'] = current_page
            dropper_path.write_text(json.dumps(dropper_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(f" Pages saved to dropper for project: {dev_project}")

            # 2. Sync to blotter (outside web folder)
            blotter_path = DATA / f"{dev_project}" / "accid_blotter.json"
            if blotter_path.exists():
                blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))
            else:
                blotter_data = {}

            if 'html_builder' not in blotter_data:
                blotter_data['html_builder'] = {}

            blotter_data['html_builder']['pages'] = pages
            blotter_data['html_builder']['current_page'] = current_page
            blotter_path.write_text(json.dumps(blotter_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(f" Pages synced to blotter for project: {dev_project}")

            return JSONResponse({
                "success": True,
                "message": f"Pages saved to both dropper and blotter for {dev_project}",
                "project": dev_project,
                "timestamp": datetime.now().isoformat()
            })
        else:
            # Template mode - save to template source
            dropper_path = DATA_ROOT / "accid_html_project_source" / "source" / "dist" / "accid_dropper.json"
            if dropper_path.exists():
                dropper_data = json.loads(dropper_path.read_text(encoding='utf-8'))
            else:
                dropper_data = {}

            if 'html_builder' not in dropper_data:
                dropper_data['html_builder'] = {}

            dropper_data['html_builder']['pages'] = pages
            dropper_data['html_builder']['current_page'] = current_page
            dropper_path.write_text(json.dumps(dropper_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(" Pages saved to template dropper")

            return JSONResponse({
                "success": True,
                "message": "Pages saved to template successfully",
                "timestamp": datetime.now().isoformat()
            })

    except Exception as e:
        print(f" Error saving pages: {str(e)}")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


@app.post("/api/html-builder/export-pages")
async def export_pages_to_html(request: Request):
    """Export all pages as static HTML files"""
    try:
        data = await request.json()
        pages = data.get('pages', {})
        project_name = data.get('project_name', 'html-project')

        # Detect project from Host header
        host = request.headers.get("host", "")
        project_match = re.match(r"^(?P<dev_project>[a-z0-9-]+)\.localhost(?::\d+)?$", host)

        if project_match:
            dev_project = project_match.group("dev_project")
            export_path = DATA / f"{dev_project}_trip" / "exported"
        else:
            # Template mode
            export_path = DATA_ROOT / "accid_html_project_source" / "source" / "dist" / "exported"

        # Create export directory
        export_path.mkdir(exist_ok=True)

        files_created = []

        # Generate HTML for each page
        for page_id, page_data in pages.items():
            html_content = generate_static_html(page_data, pages)
            file_path = export_path / page_data.get('slug', f'{page_id}.html')
            file_path.write_text(html_content, encoding='utf-8')
            files_created.append(str(file_path.name))
            print(f" Generated: {file_path.name}")

        return JSONResponse({
            "success": True,
            "message": f"Exported {len(files_created)} pages",
            "files_created": len(files_created),
            "files": files_created,
            "export_path": str(export_path)
        })

    except Exception as e:
        print(f" Error exporting pages: {str(e)}")
        import traceback
        traceback.print_exc()
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


def generate_static_html(page_data, all_pages):
    """Generate static HTML for a page"""
    modules = page_data.get('modules', [])
    title = page_data.get('title', 'Page')
    description = page_data.get('description', '')

    # Render modules as HTML
    modules_html = []
    for module in modules:
        module_html = render_module_to_html(module)
        modules_html.append(module_html)

    # Build complete HTML document
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <meta name="description" content="{description}">
    <link rel="stylesheet" href="css/modules-styles.css">
    <style>
        body {{
            margin: 0;
            font-family: system-ui, -apple-system, sans-serif;
        }}
        .module-container {{
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
        }}
    </style>
</head>
<body>
    <div class="module-container">
        {''.join(modules_html)}
    </div>
</body>
</html>'''

    return html


def render_module_to_html(module):
    """Render a single module as static HTML"""
    module_type = module.get('type', 'text')

    if module_type == 'text':
        content = module.get('content', '')
        font_size = module.get('fontSize', '16px')
        text_align = module.get('textAlign', 'left')
        return f'<div style="font-size: {font_size}; text-align: {text_align}; margin: 20px 0;">{content}</div>\n'

    elif module_type == 'button':
        text = module.get('text', 'Button')
        url = module.get('url', '#')
        style = module.get('style', 'primary')
        bg_color = '#007bff' if style == 'primary' else '#28a745'
        return f'<a href="{url}" style="display: inline-block; padding: 12px 24px; background: {bg_color}; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">{text}</a>\n'

    elif module_type == 'image':
        src = module.get('src', '')
        caption = module.get('caption', '')
        return f'<figure style="margin: 20px 0;"><img src="{src}" style="max-width: 100%; height: auto;" alt="{caption}"><figcaption>{caption}</figcaption></figure>\n'

    elif module_type == 'row':
        # Handle row modules with columns
        children = module.get('children', [])
        column_count = module.get('columnCount', 2)
        columns_html = []

        for child in children:
            if child:
                child_html = render_module_to_html(child)
                columns_html.append(f'<div style="flex: 1; padding: 10px;">{child_html}</div>')

        return f'<div style="display: flex; gap: 20px; margin: 20px 0;">{"".join(columns_html)}</div>\n'

    else:
        return f'<div style="margin: 20px 0;">[{module_type} module]</div>\n'


@app.post("/api/html-builder/{dev_project}/export-static")
async def export_static_site(dev_project: str):
    """Export complete static site to upload-to-live folder with all assets"""
    try:
        # Load project data from the live _trip folder (where user edits are saved)
        project_path = DATA / dev_project
        trip_path = DATA / f"{dev_project}_trip"
        dropper_path = trip_path / "accid_dropper.json"

        if not dropper_path.exists():
            return JSONResponse({
                "success": False,
                "error": "Project data not found. Make sure you've saved your pages."
            }, status_code=404)

        with open(dropper_path, 'r', encoding='utf-8') as f:
            dropper_data = json.load(f)

        pages = dropper_data.get('html_builder', {}).get('pages', {})
        image_usage = dropper_data.get('image_usage', {})

        print(f" Found {len(pages)} pages to export: {list(pages.keys())}")

        # Setup export directory
        source_dist = project_path / "source" / "dist"
        export_dir = source_dist / "upload-to-live"

        # Clear and recreate upload-to-live folder
        if export_dir.exists():
            shutil.rmtree(export_dir)
        export_dir.mkdir(exist_ok=True)

        print(f" Exporting static site for {dev_project} to {export_dir}")

        # Step 1: Create images directory and download external images
        images_dir = export_dir / "images"
        images_dir.mkdir(exist_ok=True)

        image_url_mapping = {}  # Maps external URLs to local paths
        downloaded_count = 0

        # Download ImgBB images
        for img in image_usage.get('imgbb', {}).get('images', []):
            url = img.get('url')
            filename = img.get('filename', f'imgbb_{downloaded_count}.jpg')
            if url:
                try:
                    response = urllib.request.urlopen(url, timeout=10)
                    image_data = response.read()
                    local_path = images_dir / filename
                    local_path.write_bytes(image_data)
                    image_url_mapping[url] = f"images/{filename}"
                    downloaded_count += 1
                    print(f" Downloaded ImgBB: {filename}")
                except Exception as e:
                    print(f" Failed to download {url}: {e}")

        # Download linked/external images
        for img in image_usage.get('linked', {}).get('images', []):
            url = img.get('url')
            filename = img.get('filename', f'external_{downloaded_count}.jpg')
            if url:
                try:
                    response = urllib.request.urlopen(url, timeout=10)
                    image_data = response.read()
                    local_path = images_dir / filename
                    local_path.write_bytes(image_data)
                    image_url_mapping[url] = f"images/{filename}"
                    downloaded_count += 1
                    print(f" Downloaded external: {filename}")
                except Exception as e:
                    print(f" Failed to download {url}: {e}")

        # Copy local images
        local_images_src = source_dist / "images"
        if local_images_src.exists():
            for img_file in local_images_src.iterdir():
                if img_file.is_file():
                    shutil.copy2(img_file, images_dir / img_file.name)
                    print(f" Copied local image: {img_file.name}")

        # Step 2: Copy CSS directory
        css_src = source_dist / "css"
        css_dest = export_dir / "css"
        if css_src.exists():
            shutil.copytree(css_src, css_dest, dirs_exist_ok=True)
            print(f" Copied CSS files")

        # Step 3: Copy JS directory
        js_src = source_dist / "js"
        js_dest = export_dir / "js"
        if js_src.exists():
            shutil.copytree(js_src, js_dest, dirs_exist_ok=True)
            print(f" Copied JS files")

        # Step 3.5: Copy placeholder directory
        placeholder_src = source_dist / "placeholder"
        placeholder_dest = export_dir / "placeholder"
        if placeholder_src.exists():
            shutil.copytree(placeholder_src, placeholder_dest, dirs_exist_ok=True)
            print(f" Copied placeholder files")

        # Step 4: Generate HTML pages with rewritten image URLs
        pages_created = []
        for page_id, page_data in pages.items():
            html_content = generate_static_html_with_images(page_data, pages, image_url_mapping)
            slug = page_data.get('slug', f'{page_id}.html')
            file_path = export_dir / slug
            file_path.write_text(html_content, encoding='utf-8')
            pages_created.append(slug)
            print(f" Generated: {slug}")

        return JSONResponse({
            "success": True,
            "message": f"Exported {len(pages_created)} pages and {downloaded_count} images",
            "pages_created": len(pages_created),
            "images_downloaded": downloaded_count,
            "export_path": str(export_dir),
            "files": pages_created
        })

    except Exception as e:
        print(f" Error exporting static site: {str(e)}")
        import traceback
        traceback.print_exc()
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


def generate_static_html_with_images(page_data, all_pages, image_url_mapping):
    """Generate static HTML with rewritten image URLs"""
    modules = page_data.get('modules', [])
    title = page_data.get('title', 'Page')
    description = page_data.get('description', '')

    # Gather global modules (showOnAllPages) from ALL pages
    global_modules = []
    for page_id, page in all_pages.items():
        page_modules = page.get('modules', [])
        for module in page_modules:
            if module.get('showOnAllPages') == True:
                # Avoid duplicates
                if not any(gm.get('id') == module.get('id') for gm in global_modules):
                    global_modules.append(module)

    # Combine page-specific modules with global modules
    all_modules = list(modules)  # Start with page modules
    for gm in global_modules:
        # Add global modules that aren't already on this page
        if not any(m.get('id') == gm.get('id') for m in all_modules):
            all_modules.append(gm)

    # Sort by order
    all_modules.sort(key=lambda m: m.get('order', 0))

    # Render modules with image URL rewriting
    modules_html = []
    for module in all_modules:
        module_html = render_module_with_images(module, image_url_mapping)
        modules_html.append(module_html)

    # Build complete HTML document
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title}</title>
    <meta name="description" content="{description}">
    <link rel="stylesheet" href="css/modules-styles.css">
    <style>
        body {{
            margin: 0;
            font-family: system-ui, -apple-system, sans-serif;
        }}
        .module-container {{
            max-width: 1200px;
            margin: 0 auto;
            padding: 20px;
        }}
    </style>
</head>
<body>
    <div class="module-container">
        {''.join(modules_html)}
    </div>
</body>
</html>'''

    return html


def render_module_with_images(module, image_url_mapping):
    """Render module with rewritten image URLs"""
    module_type = module.get('type', 'text')
    layout_class = module.get('layoutClass', '').strip()

    if module_type == 'text':
        content = module.get('content', '')
        # Rewrite image URLs in HTML content
        for external_url, local_path in image_url_mapping.items():
            content = content.replace(external_url, local_path)
        font_size = module.get('fontSize', '16px')
        text_align = module.get('textAlign', 'left')
        class_attr = f' class="{layout_class}"' if layout_class else ''
        return f'<div{class_attr} style="font-size: {font_size}; text-align: {text_align}; margin: 20px 0;">{content}</div>\n'

    elif module_type == 'button':
        text = module.get('text', 'Button')
        url = module.get('url', '#')
        style = module.get('style', 'primary')
        bg_color = '#007bff' if style == 'primary' else '#28a745'
        class_attr = f' class="{layout_class}"' if layout_class else ''
        return f'<a{class_attr} href="{url}" style="display: inline-block; padding: 12px 24px; background: {bg_color}; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">{text}</a>\n'

    elif module_type == 'link':
        text = module.get('text', 'Click here')
        url = module.get('url', '#')
        target = module.get('target', '_self')
        text_color = module.get('textColor', '#007bff')
        underline = 'underline' if module.get('underline', True) else 'none'
        rel_attr = ' rel="noopener noreferrer"' if target == '_blank' else ''
        class_attr = f' class="{layout_class}"' if layout_class else ''
        return f'<div{class_attr} style="margin: 20px 0;"><a href="{url}" target="{target}"{rel_attr} style="color: {text_color}; text-decoration: {underline}; font-size: 16px;">{text}</a></div>\n'

    elif module_type == 'image':
        src = module.get('src', '')
        # Rewrite external image URLs to local paths
        for external_url, local_path in image_url_mapping.items():
            if src == external_url:
                src = local_path
                break
        caption = module.get('caption', '')
        class_attr = f' class="{layout_class}"' if layout_class else ''
        return f'<figure{class_attr} style="margin: 20px 0;"><img src="{src}" style="max-width: 100%; height: auto;" alt="{caption}"><figcaption>{caption}</figcaption></figure>\n'

    elif module_type == 'row':
        children = module.get('children', [])
        columns_html = []
        for child in children:
            if child:
                child_html = render_module_with_images(child, image_url_mapping)
                columns_html.append(f'<div style="flex: 1; padding: 10px;">{child_html}</div>')
        return f'<div style="display: flex; gap: 20px; margin: 20px 0;">{"".join(columns_html)}</div>\n'

    elif module_type == 'code-screenshot':
        title = module.get('title', 'Code Screenshot')
        description = module.get('description', '')
        image_url = module.get('imageUrl', '')
        hotspots = module.get('hotspots', [])
        module_id = module.get('id', 'code-screenshot')

        # Rewrite image URL to local path
        for external_url, local_path in image_url_mapping.items():
            if image_url == external_url:
                image_url = local_path
                break

        # Generate image map areas
        map_id = f"map-{module_id}"
        areas_html = []
        popups_html = []

        for idx, hotspot in enumerate(hotspots):
            popup_id = f"popup-{module_id}-{idx}"
            areas_html.append(f'<area shape="{hotspot.get("shape", "rect")}" coords="{hotspot.get("coords", "")}" data-popup="{popup_id}" alt="{hotspot.get("title", "Hotspot")}" style="cursor: pointer;">')

            code_block = f'<pre style="background: #f5f5f5; padding: 10px; border-radius: 4px; overflow-x: auto; font-size: 13px; margin: 10px 0;"><code>{hotspot.get("code", "")}</code></pre>' if hotspot.get('code') else ''

            popups_html.append(f'''
                <div id="{popup_id}" class="code-screenshot-popup" style="display: none; position: absolute; background: white; border: 2px solid #007bff; border-radius: 8px; padding: 15px; box-shadow: 0 4px 12px rgba(0,0,0,0.2); max-width: 400px; z-index: 1000;">
                    <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 10px;">
                        <h4 style="margin: 0; color: #007bff;">{hotspot.get("title", "Info")}</h4>
                        <button onclick="document.getElementById('{popup_id}').style.display='none'" style="background: none; border: none; font-size: 20px; cursor: pointer; color: #666;"></button>
                    </div>
                    <p style="margin: 10px 0; color: #333;">{hotspot.get("explanation", "")}</p>
                    {code_block}
                </div>
            ''')

        map_html = f'<map name="{map_id}">{"".join(areas_html)}</map>' if areas_html else ''

        return f'''
        <div class="module-code-screenshot" style="margin: 40px 0;">
            <div style="max-width: {module.get("imageWidth", 800)}px; margin: 20px auto; position: relative;">
                {f'<h3 style="text-align: center; color: #333; margin-bottom: 10px;">{title}</h3>' if title else ''}
                {f'<p style="text-align: center; color: #666; margin-bottom: 20px;">{description}</p>' if description else ''}
                {f'<div style="position: relative; display: inline-block; width: 100%;"><img src="{image_url}" usemap="#{map_id}" style="width: 100%; height: auto; border: 1px solid #ddd; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" alt="{title}">{map_html}</div>' if image_url else '<div style="width: 100%; height: 400px; background: #f5f5f5; border: 2px dashed #ddd; border-radius: 8px; display: flex; align-items: center; justify-content: center; color: #999;"><div style="text-align: center;"><div style="font-size: 48px;"></div><div>No image set</div></div></div>'}
                {"".join(popups_html)}
                {f'<p style="text-align: center; color: #666; font-size: 13px; margin-top: 10px;"> Click highlighted areas for details</p>' if hotspots and image_url else ''}
            </div>
            <script>
                (function() {{
                    const areas = document.querySelectorAll('area[data-popup]');
                    areas.forEach(area => {{
                        area.addEventListener('click', function(e) {{
                            e.preventDefault();
                            const popupId = this.getAttribute('data-popup');
                            const popup = document.getElementById(popupId);
                            if (popup) {{
                                document.querySelectorAll('.code-screenshot-popup').forEach(p => p.style.display = 'none');
                                popup.style.display = 'block';
                                popup.style.left = (e.pageX + 10) + 'px';
                                popup.style.top = (e.pageY + 10) + 'px';
                            }}
                        }});
                    }});
                    document.addEventListener('click', function(e) {{
                        if (!e.target.closest('.code-screenshot-popup') && !e.target.closest('area')) {{
                            document.querySelectorAll('.code-screenshot-popup').forEach(p => p.style.display = 'none');
                        }}
                    }});
                }})();
            </script>
        </div>
        '''

    elif module_type == 'navigation':
        items = module.get('items', [])
        bg_color = module.get('backgroundColor', '#2c3e50')
        text_color = module.get('textColor', '#ffffff')
        nav_links = []
        for item in items:
            label = item.get('label', 'Link')
            url = item.get('url', '#')
            nav_links.append(f'<a href="{url}" style="color: {text_color}; text-decoration: none; margin-right: 20px;">{label}</a>')
        return f'<nav style="background: {bg_color}; padding: 15px 20px; margin: 20px 0; border-radius: 4px;">{"".join(nav_links)}</nav>\n'

    elif module_type == 'form':
        fields = module.get('fields', [])
        action = module.get('action', '')
        method = module.get('method', 'POST')
        submit_text = module.get('submitText', 'Submit')

        # Build form fields HTML
        fields_html = []
        for field in fields:
            label_html = f'<label style="display: block; font-weight: 600; margin-bottom: 5px; color: #333;">{field.get("label", "")}{" *" if field.get("required") else ""}</label>' if field.get('label') else ''

            if field.get('type') == 'textarea':
                field_html = f'''
                <div style="margin-bottom: 15px;">
                    {label_html}
                    <textarea name="{field.get('name', '')}"
                              placeholder="{field.get('placeholder', '')}"
                              {"required" if field.get('required') else ""}
                              style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 4px; font-family: inherit; font-size: 14px; min-height: 100px; resize: vertical; box-sizing: border-box;"></textarea>
                </div>
                '''
            else:
                field_html = f'''
                <div style="margin-bottom: 15px;">
                    {label_html}
                    <input type="{field.get('type', 'text')}"
                           name="{field.get('name', '')}"
                           placeholder="{field.get('placeholder', '')}"
                           {"required" if field.get('required') else ""}
                           style="width: 100%; padding: 12px; border: 1px solid #ddd; border-radius: 4px; font-size: 14px; box-sizing: border-box;">
                </div>
                '''
            fields_html.append(field_html)

        # Show warning if no action URL
        warning_html = ''
        if not action:
            warning_html = '''
            <div style="background: #fff3cd; border: 2px dashed #ffc107; padding: 15px; border-radius: 8px; margin-bottom: 15px; text-align: center;">
                <strong style="color: #856404;"> Form action URL not configured</strong>
                <p style="margin: 5px 0 0 0; color: #856404; font-size: 14px;">This form needs a server endpoint to receive submissions.</p>
            </div>
            '''

        class_attr = f' class="module-form {layout_class}"' if layout_class else ' class="module-form"'
        return f'''
        <div{class_attr} style="margin: 20px 0;">
            <form action="{action}" method="{method}" onsubmit="if (!'{action}') {{ event.preventDefault(); alert('Form action URL not set!'); return false; }}" style="max-width: 600px; padding: 30px; background: #ffffff; border: 1px solid #ddd; border-radius: 8px;">
                {warning_html}
                {"".join(fields_html)}
                <button type="submit" style="width: 100%; padding: 12px 24px; background: #007bff; color: white; border: none; border-radius: 6px; font-size: 16px; font-weight: 600; cursor: pointer;">{submit_text}</button>
            </form>
        </div>
        '''

    else:
        return f'<div style="margin: 20px 0;">[{module_type} module]</div>\n'


@app.get("/api/project/{dev_project}/get-edit-token")
async def get_edit_token(dev_project: str):
    """Get the current edit token for an HTML project"""
    try:
        blotter_path = DATA / f"{dev_project}_trip" / "accid_blotter.json"

        if not blotter_path.exists():
            # Generate a new token if blotter doesn't exist yet
            import secrets
            token = secrets.token_urlsafe(16)
            blotter_data = {
                "project_name": dev_project,
                "project_type": "html",
                "edit_token": token
            }
            blotter_path.write_text(json.dumps(blotter_data, indent=2, ensure_ascii=False), encoding='utf-8')
            return JSONResponse({"token": token})

        # Read existing blotter
        blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))

        # Generate token if it doesn't exist
        if "edit_token" not in blotter_data:
            import secrets
            token = secrets.token_urlsafe(16)
            blotter_data["edit_token"] = token
            blotter_path.write_text(json.dumps(blotter_data, indent=2, ensure_ascii=False), encoding='utf-8')

        return JSONResponse({"token": blotter_data["edit_token"]})

    except Exception as e:
        print(f" Error getting edit token: {str(e)}")
        return JSONResponse({"error": str(e)}, status_code=500)


@app.post("/api/project/{dev_project}/generate-edit-token")
async def generate_edit_token(dev_project: str):
    """Generate a new edit token for an HTML project"""
    try:
        import secrets

        blotter_path = DATA / f"{dev_project}_trip" / "accid_blotter.json"

        # Generate new random token
        new_token = secrets.token_urlsafe(16)

        if blotter_path.exists():
            blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))
        else:
            blotter_data = {
                "project_name": dev_project,
                "project_type": "html"
            }

        # Update token
        blotter_data["edit_token"] = new_token
        blotter_path.write_text(json.dumps(blotter_data, indent=2, ensure_ascii=False), encoding='utf-8')

        return JSONResponse({"success": True, "token": new_token})

    except Exception as e:
        print(f" Error generating edit token: {str(e)}")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


@app.get("/api/project/{dev_project}/check-edit-access")
async def check_edit_access(dev_project: str, request: Request, edit_token: str = None):
    """Check if user can edit this project (owner OR valid token)"""
    try:
        # 1. Check if user is logged in and owns the project
        current_user = request.session.get("user")

        if current_user:
            # Load project data to check ownership
            blotter_path = DATA / f"{dev_project}_trip" / "accid_blotter.json"

            if blotter_path.exists():
                blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))
                project_owner = blotter_data.get("created_by") or blotter_data.get("owner")

                # User owns the project - automatic edit access!
                if project_owner == current_user:
                    return JSONResponse({
                        "can_edit": True,
                        "reason": "owner",
                        "user": current_user
                    })

        # 2. Check if valid guest token provided
        if edit_token:
            blotter_path = DATA / f"{dev_project}_trip" / "accid_blotter.json"

            if blotter_path.exists():
                blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))
                stored_token = blotter_data.get("edit_token")

                if stored_token and stored_token == edit_token:
                    return JSONResponse({
                        "can_edit": True,
                        "reason": "token",
                        "token": edit_token
                    })

        # 3. No access
        return JSONResponse({
            "can_edit": False,
            "reason": "none"
        })

    except Exception as e:
        print(f" Error checking edit access: {str(e)}")
        return JSONResponse({"can_edit": False, "reason": "error", "error": str(e)})


async def _get_dropbox_shared_folder_link(token: str, folder_path: str) -> Optional[str]:
    """Get a permanent shared link for a Dropbox folder"""
    try:
        # First, try to get existing shared links
        body = json.dumps({"path": folder_path}).encode()
        req = urllib.request.Request("https://api.dropboxapi.com/2/sharing/list_shared_links", data=body, method="POST")
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Content-Type", "application/json")

        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode())

        # Check if there's already a shared link
        links = data.get("links", [])
        for link in links:
            if link.get("path_lower", "").lower() == folder_path.lower():
                return link.get("url", "")

        # If no existing link, create a new one
        create_body = json.dumps({
            "path": folder_path,
            "settings": {
                "requested_visibility": "public",
                "audience": "public",
                "access": "viewer"
            }
        }).encode()

        create_req = urllib.request.Request("https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings", data=create_body, method="POST")
        create_req.add_header("Authorization", f"Bearer {token}")
        create_req.add_header("Content-Type", "application/json")

        with urllib.request.urlopen(create_req, timeout=15) as resp:
            data = json.loads(resp.read().decode())

        return data.get("url", "")
    except Exception as e:
        print(f"Error getting shared folder link for {folder_path}: {e}")
        return None

def _convert_shared_link_to_direct_url(shared_link: str, file_path: str) -> str:
    """Deprecated: we now resolve per-file links via Dropbox API.
    Kept for compatibility but returns empty string.
    """
    return ""

async def _get_direct_file_url_from_folder_link(token: str, shared_folder_link: str, file_path: str) -> Optional[str]:
    """Resolve a per-file shared URL from a folder shared link, then convert to a direct URL.
    This avoids 403s on newer /scl/fo links by using Dropbox to compute the file link (scl/fi).
    """
    try:
        body = json.dumps({"url": shared_folder_link, "path": file_path}).encode()
        req = urllib.request.Request("https://api.dropboxapi.com/2/sharing/get_shared_link_metadata", data=body, method="POST")
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Content-Type", "application/json")
        with urllib.request.urlopen(req, timeout=15) as resp:
            meta = json.loads(resp.read().decode())
        url = meta.get("url")
        if not url:
            return None
        # Ensure direct download parameter; keep Dropbox domain to preserve tokens
        direct = url
        if "dl=" in direct:
            direct = direct.replace("dl=0", "dl=1")
        else:
            sep = "&" if "?" in direct else "?"
            direct = f"{direct}{sep}dl=1"
        return direct
    except Exception as e:
        print(f"Error resolving direct URL for {file_path} from shared folder link: {e}")
        return None


        # Legacy folder share pattern
        if "/sh/" in shared_link:
            parts = shared_link.split("/sh/")[1].split("?")[0]  # "XXXXX/YYYYY"
            base = f"https://dl.dropboxusercontent.com/sh/{parts}/{filename}"
            return f"{base}?rlkey={rlkey}" if rlkey else base
        # Newer folder share pattern (/scl/fo/...)
        if "/scl/fo/" in shared_link:
            parts = shared_link.split("/scl/fo/")[1].split("?")[0]  # "XXXXX/YYYYY"
            base = f"https://dl.dropboxusercontent.com/sh/{parts}/{filename}"
            return f"{base}?rlkey={rlkey}" if rlkey else base
    except Exception as e:
        print(f"Error converting shared link {shared_link} for file {file_path}: {e}")

    return ""

async def _fetch_dropbox_photos(token: str, path: str = "", project_type: str = "gallery"):
    """Fetch and process photos from Dropbox"""
    # Handle "/" by converting to empty string for Dropbox API
    if path == "/":
        path = ""

    try:
        # Get files from Dropbox
        body = json.dumps({"path": path, "recursive": True, "include_media_info": True}).encode()
        req = urllib.request.Request("https://api.dropboxapi.com/2/files/list_folder", data=body, method="POST")
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Content-Type", "application/json")

        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode())

        entries = data.get("entries", [])

        # Get shared folder link for permanent URLs
        shared_folder_link = await _get_dropbox_shared_folder_link(token, path)
        if not shared_folder_link:
            return {"success": False, "error": "Could not create shared folder link"}

        # Filter for image files
        image_extensions = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".tiff"}
        photos = []
        locations = {}

        for entry in entries:
            if entry.get(".tag") != "file":
                continue

            filename = entry.get("name", "")
            file_ext = Path(filename).suffix.lower()

            if file_ext not in image_extensions:
                continue

            # Generate permanent URL per file using Dropbox API (avoids 403)
            file_path = entry.get("path_display", "")
            rel_path = (file_path[len(path):] if path and file_path.startswith(path) else file_path)
            if not rel_path.startswith("/"):
                rel_path = "/" + rel_path
            cloud_url = await _get_direct_file_url_from_folder_link(token, shared_folder_link, rel_path)

            # Extract location from path
            location = _extract_location_from_path(entry.get("path_display", ""))

            # Get image dimensions if available
            dimensions = entry.get("media_info", {}).get("dimensions")
            aspect_ratio = "16:9"  # default
            if dimensions:
                width = dimensions.get("width", 16)
                height = dimensions.get("height", 9)
                if height > 0:
                    ratio = width / height
                    if abs(ratio - 1.0) < 0.1:
                        aspect_ratio = "1:1"
                    elif ratio > 1.5:
                        aspect_ratio = "16:9"
                    else:
                        aspect_ratio = "4:3"

            # Create photo entry with all fields from your format
            photo_entry = {
                "filename": filename,
                "location": location,
                "sub-point-name": "",
                "sub-point-position": "",
                "sub-point-x": "",
                "sub-point-y": "",
                "day": 0,
                "title": Path(filename).stem.replace("_", " ").replace("-", " ").title(),
                "notes": "Add your story here!",
                "faces": [],
                "back_of_pic": "What's the story behind this moment?",
                "mood": "happy",
                "emoji": "",
                "favorite": False,
                "color": "var(--c1)",
                "aspect_ratio": aspect_ratio,
                "cloudUrl": cloud_url,
                "backupUrl": "",
                "localPath": f"./assets/{filename}",
                "size": entry.get("size", 0),
                "modified": entry.get("client_modified", "")
            }

            photos.append(photo_entry)

            # Track locations for color coding
            if location and location not in locations:
                color_variants = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"]
                color_index = len(locations) % len(color_variants)
                locations[location] = {
                    "color": color_variants[color_index],
                    "emoji": ""
                }

        # Assign location colors to photos
        for photo in photos:
            if photo["location"] in locations:
                photo["color"] = locations[photo["location"]]["color"]

        # Sort by filename for consistency
        photos.sort(key=lambda x: x["filename"])

        # Apply image limit based on key type - NO LIMITS for tutorials
        if project_type == "tutorial":
            # No limits for tutorials
            max_images = 999
            is_limited = False
            original_count = len(photos)
        else:
            # Apply limits for galleries
            max_images = _get_max_images_limit()
            is_limited = _is_using_shared_dropbox_key()
            original_count = len(photos)

            if is_limited and original_count > max_images:
                photos = photos[:max_images]

        return {
            "success": True,
            "photos": photos,
            "locations": locations,
            "shared_folder_link": shared_folder_link,
            "limited": is_limited and original_count > max_images,
            "original_count": original_count,
            "max_allowed": max_images,
            "using_shared_key": is_limited
        }

    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }

def _extract_location_from_path(path: str) -> str:
    """Extract location from Dropbox file path"""
    if not path:
        return "Unknown"

    parts = path.strip('/').split('/')

    # Look for meaningful folder names (skip filename)
    for part in parts[:-1]:
        clean_part = part.replace('_', ' ').replace('-', ' ').strip()
        if len(clean_part) > 2 and not clean_part.isdigit():
            return clean_part.title()

    # Analyze filename for location keywords
    filename = Path(parts[-1]).stem.lower() if parts else ""
    location_keywords = {
        'rome': 'Rome', 'florence': 'Florence', 'venice': 'Venice',
        'paris': 'Paris', 'london': 'London', 'tokyo': 'Tokyo',
        'airport': 'Airport', 'beach': 'Beach', 'mountain': 'Mountains'
    }

    for keyword, location in location_keywords.items():
        if keyword in filename:
            return location

    return "Unknown"

# ============================================================================
# SYSTEM UTILITIES
# ============================================================================

@app.post("/api/accid/open-finder")
async def open_finder():
    """Open Finder to the current ACCID directory (macOS only)"""
    try:
        import subprocess
        import platform

        if platform.system() == "Darwin":  # macOS
            # Open Finder to current directory
            subprocess.run(["open", str(DATA_ROOT)], check=True)
            return JSONResponse({"success": True, "message": "Finder opened"})
        else:
            return JSONResponse({"success": False, "error": "Only supported on macOS"})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)})

# ============================================================================
# IMGBB IMAGE UPLOAD API
# ============================================================================

def _read_imgbb_api_key():
    """Read ImgBB API key from environment or security file"""
    # Try environment variable first
    key = os.getenv("IMGBB_API_KEY")
    if key:
        return key

    # Try security file
    key_file = DATA_ROOT / "security" / "imgbb_api_key.txt"
    if key_file.exists():
        try:
            with open(key_file, 'r', encoding='utf-8') as f:
                return f.read().strip()
        except:
            pass

    return None

@app.post("/api/images/upload-imgbb")
async def upload_image_to_imgbb(file: UploadFile = File(...)):
    """Upload image to ImgBB and return public URL"""
    try:
        api_key = _read_imgbb_api_key()
        if not api_key:
            return JSONResponse({
                "success": False,
                "error": "ImgBB API key not configured. Add IMGBB_API_KEY to .env or security/imgbb_api_key.txt"
            }, status_code=500)

        # Read file data
        file_data = await file.read()

        # ImgBB expects base64 encoded image
        import base64
        image_base64 = base64.b64encode(file_data).decode('utf-8')

        # Upload to ImgBB
        upload_url = f"https://api.imgbb.com/1/upload?key={api_key}"

        async with httpx.AsyncClient() as client:
            response = await client.post(
                upload_url,
                data={"image": image_base64},
                timeout=30.0
            )

            if response.status_code != 200:
                return JSONResponse({
                    "success": False,
                    "error": f"ImgBB upload failed: {response.text}"
                }, status_code=500)

            result = response.json()

            if not result.get("success"):
                return JSONResponse({
                    "success": False,
                    "error": "ImgBB upload failed"
                }, status_code=500)

            # Extract image URL
            image_url = result["data"]["url"]
            thumb_url = result["data"].get("thumb", {}).get("url", image_url)

            return JSONResponse({
                "success": True,
                "url": image_url,
                "thumb_url": thumb_url,
                "delete_url": result["data"].get("delete_url"),
                "message": "Image uploaded to ImgBB successfully!"
            })

    except Exception as e:
        return JSONResponse({
            "success": False,
            "error": f"Upload failed: {str(e)}"
        }, status_code=500)


@app.post("/api/project/{dev_project}/images/upload-local")
async def upload_local_image(dev_project: str, file: UploadFile = File(...)):
    """
    Upload local image directly to ImgBB CDN.
    This ensures images work outside the local environment!
    """
    try:
        # Get file extension validation
        file_ext = Path(file.filename).suffix.lower()
        if file_ext not in ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp']:
            return JSONResponse({
                "success": False,
                "error": "Invalid file type. Allowed: jpg, jpeg, png, gif, webp, svg, bmp"
            }, status_code=400)

        # Read file data
        file_data = await file.read()

        # Upload to ImgBB automatically
        api_key = _read_imgbb_api_key()

        if not api_key:
            return JSONResponse({
                "success": False,
                "error": "ImgBB API key not configured. Add IMGBB_API_KEY to .env or security/imgbb_api_key.txt"
            }, status_code=500)

        # Encode to base64
        import base64
        image_b64 = base64.b64encode(file_data).decode('utf-8')

        # Upload to ImgBB
        upload_url = f"https://api.imgbb.com/1/upload?key={api_key}"
        payload = {
            'image': image_b64,
            'name': Path(file.filename).stem
        }

        import httpx
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post(upload_url, data=payload)

            if response.status_code == 200:
                data = response.json()
                imgbb_url = data['data']['url']

                log_message(dev_project, f" Local image auto-uploaded to ImgBB: {file.filename}")

                return JSONResponse({
                    "success": True,
                    "url": imgbb_url,
                    "filename": file.filename,
                    "message": "Image uploaded to ImgBB CDN!"
                })
            else:
                return JSONResponse({
                    "success": False,
                    "error": f"ImgBB upload failed: {response.text}"
                }, status_code=500)

    except Exception as e:
        log_message(dev_project, f" Error uploading local image to ImgBB: {str(e)}", "error")
        return JSONResponse({
            "success": False,
            "error": f"Upload failed: {str(e)}"
        }, status_code=500)


# ============================================================================
# IMAGE TRACKING ENDPOINTS
# ============================================================================
@app.post("/api/project/{dev_project}/images/track")
async def api_track_image(dev_project: str, request: Request):
    """Track uploaded images in accid_dropper.json"""
    try:
        body = await request.json()
        source = body.get("source", "unknown")  # imgbb, dropbox, linked, local
        url = body.get("url", "")
        filename = body.get("filename", "")
        uploaded_date = body.get("uploaded_date", "")

        if not url:
            return JSONResponse({"success": False, "error": "URL is required"}, status_code=400)

        # Load accid_dropper.json - check template projects first, then user projects
        dropper_file = None

        # Check if this is a template project (html_builder_template)
        if dev_project == "html_builder_template":
            template_dropper = DATA_ROOT / "accid_html_project_source" / "source" / "dist" / "accid_dropper.json"
            if template_dropper.exists():
                dropper_file = template_dropper

        # If not found, try user project locations
        if not dropper_file:
            dropper_file = DATA / dev_project / "source" / "dist" / "accid_dropper.json"
            if not dropper_file.exists():
                # Try alternative location
                dropper_file = DATA / dev_project / "accid_dropper.json"

        if not dropper_file.exists():
            return JSONResponse({"success": False, "error": "Project not found"}, status_code=404)

        dropper = json.loads(dropper_file.read_text(encoding="utf-8"))

        # Initialize image_usage structure if it doesn't exist
        if "image_usage" not in dropper:
            dropper["image_usage"] = {
                "local": {"total_images": 0, "images": []},
                "imgbb": {"total_images": 0, "images": []},
                "dropbox": {"total_images": 0, "images": []},
                "linked": {"total_images": 0, "images": []}
            }

        if source not in dropper["image_usage"]:
            dropper["image_usage"][source] = {"total_images": 0, "images": []}

        # Check if image already tracked
        existing = next((img for img in dropper["image_usage"][source]["images"] if img["url"] == url), None)

        if not existing:
            # Add new image
            dropper["image_usage"][source]["images"].insert(0, {
                "url": url,
                "filename": filename,
                "uploaded_date": uploaded_date,
                "used_in_modules": []
            })
            dropper["image_usage"][source]["total_images"] = len(dropper["image_usage"][source]["images"])

        # Save updated dropper
        dropper_file.write_text(json.dumps(dropper, indent=2, ensure_ascii=False), encoding="utf-8")

        return JSONResponse({
            "success": True,
            "message": "Image tracked successfully"
        })

    except Exception as e:
        log_message(dev_project, f" Error tracking image: {str(e)}", "error")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


@app.get("/api/project/{dev_project}/images/list")
async def api_list_images(dev_project: str, source: Optional[str] = None):
    """List tracked images from accid_dropper.json"""
    try:
        # Load accid_dropper.json - check template projects first, then user projects
        dropper_file = None

        # Check if this is a template project (html_builder_template)
        if dev_project == "html_builder_template":
            template_dropper = DATA_ROOT / "accid_html_project_source" / "source" / "dist" / "accid_dropper.json"
            if template_dropper.exists():
                dropper_file = template_dropper

        # If not found, try user project locations
        if not dropper_file:
            dropper_file = DATA / dev_project / "source" / "dist" / "accid_dropper.json"
            if not dropper_file.exists():
                dropper_file = DATA / dev_project / "accid_dropper.json"

        if not dropper_file.exists():
            return JSONResponse({"success": False, "error": "Project not found"}, status_code=404)

        dropper = json.loads(dropper_file.read_text(encoding="utf-8"))

        # Get images
        if "image_usage" not in dropper:
            return JSONResponse({"success": True, "images": []})

        if source:
            # Return images from specific source
            images = dropper["image_usage"].get(source, {}).get("images", [])
        else:
            # Return all images from all sources
            images = []
            for src in ["local", "imgbb", "dropbox", "linked"]:
                if src in dropper["image_usage"]:
                    images.extend(dropper["image_usage"][src].get("images", []))

        return JSONResponse({
            "success": True,
            "images": images
        })

    except Exception as e:
        log_message(dev_project, f" Error listing images: {str(e)}", "error")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


@app.get("/api/images/all")
async def api_list_all_images(source: Optional[str] = None):
    """List ALL images from ALL projects - for single developer workflow"""
    try:
        all_images = []
        seen_urls = set()  # Deduplicate by URL

        # Scan all project folders in DATA directory
        if DATA.exists():
            for project_folder in DATA.iterdir():
                if not project_folder.is_dir():
                    continue

                # Try to find accid_dropper.json in various locations
                dropper_paths = [
                    project_folder / "source" / "dist" / "accid_dropper.json",
                    project_folder / "accid_dropper.json",
                    project_folder / "accid_blotter.json"
                ]

                for dropper_path in dropper_paths:
                    if dropper_path.exists():
                        try:
                            dropper = json.loads(dropper_path.read_text(encoding="utf-8"))

                            if "image_usage" not in dropper:
                                continue

                            # Collect images from this project
                            # Note: "local" uploads actually go to ImgBB and are tracked as 'imgbb'
                            # So we only need imgbb, dropbox, and linked
                            if source:
                                # Specific source only
                                if source in ["imgbb", "dropbox", "linked"]:
                                    images = dropper["image_usage"].get(source, {}).get("images", [])
                                else:
                                    images = []  # Skip 'local' - old data with relative paths
                            else:
                                # All sources (imgbb, dropbox, linked)
                                images = []
                                for src in ["imgbb", "dropbox", "linked"]:
                                    if src in dropper["image_usage"]:
                                        images.extend(dropper["image_usage"][src].get("images", []))

                            # Add to list (deduplicate by URL)
                            for img in images:
                                if img.get("url") and img["url"] not in seen_urls:
                                    seen_urls.add(img["url"])
                                    all_images.append(img)
                        except:
                            continue
                        break  # Found dropper, move to next project

        # Sort by uploaded_date (most recent first)
        all_images.sort(key=lambda x: x.get("uploaded_date", ""), reverse=True)

        return JSONResponse({
            "success": True,
            "images": all_images,
            "total": len(all_images)
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


# ============================================================================
# DROPBOX OAUTH ENDPOINTS
# ============================================================================
@app.get("/auth/dropbox/start/{dev_project}")
async def auth_dropbox_start(dev_project: str, request: Request, return_url: str = ""):
    # Validate project exists by checking blotter
    project_dir = DATA / dev_project
    blotter_file = project_dir / "accid_blotter.json"
    if not blotter_file.exists():
        return HTMLResponse(f"Project '{dev_project}' not found", status_code=404)
    app_key = _read_dropbox_app_key(dev_project)
    if not app_key:
        return HTMLResponse("Dropbox app key missing. Admin: set DROPBOX_APP_KEY or security/dropbox_app_key.txt", status_code=500)
    verifier, challenge = _pkce_pair()
    state = base64.urlsafe_b64encode(os.urandom(18)).decode().rstrip("=")

    # Store return_url or referer in PKCE store
    referer = request.headers.get("referer", "")
    redirect_back_to = return_url if return_url else referer

    # Get the host from the request to build proper redirect_uri
    host = request.headers.get("host", f"localhost:{PORT}")

    _pkce_store[state] = {
        "verifier": verifier,
        "dev_project": dev_project,
        "return_url": redirect_back_to,
        "host": host  # Store the host for callback
    }

    # Use the request's host for redirect_uri to handle subdomains
    redirect_uri = f"http://{host}/auth/dropbox/callback"
    q = {
        "client_id": app_key,
        "response_type": "code",
        "redirect_uri": redirect_uri,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "token_access_type": "offline",
        "scope": DROPBOX_SCOPES,
        "state": state,
    }
    url = f"{DROPBOX_AUTH_URL}?" + urllib.parse.urlencode(q)
    return Response(status_code=307, headers={"Location": url})

@app.get("/auth/dropbox/callback")
async def auth_dropbox_callback(code: str = "", state: str = "", request: Request = None):
    ctx = _pkce_store.pop(state, None)
    if not ctx:
        return HTMLResponse("Invalid or expired OAuth state.")
    dev_project = ctx["dev_project"]
    app_key = _read_dropbox_app_key(dev_project)  # Use project-specific key
    verifier = ctx["verifier"]

    # Use the stored host from the original request
    host = ctx.get("host", f"localhost:{PORT}")
    redirect_uri = f"http://{host}/auth/dropbox/callback"
    data = urllib.parse.urlencode({
        "code": code,
        "grant_type": "authorization_code",
        "client_id": app_key,
        "redirect_uri": redirect_uri,
        "code_verifier": verifier,
    }).encode()
    try:
        req = urllib.request.Request(DROPBOX_TOKEN_URL, data=data)
        with urllib.request.urlopen(req, timeout=20) as resp:
            j = json.loads(resp.read().decode())
        tokens = {
            "access_token": j.get("access_token"),
            "refresh_token": j.get("refresh_token"),
            "expires_at": _now_ts() + int(j.get("expires_in", 14400)),
            "scope": j.get("scope", DROPBOX_SCOPES),
            "token_type": j.get("token_type", "bearer"),
        }
        _save_tokens(dev_project, tokens)

        # Check if there's a return URL stored
        return_url = ctx.get("return_url", "")

        if return_url:
            # Return to where the user came from
            separator = "&" if "?" in return_url else "?"
            redirect_url = f"{return_url}{separator}dropbox=connected"
        elif dev_project == 'html_builder_template':
            # Fallback: Redirect back to creator with success message
            redirect_url = f"http://localhost:{PORT}/files/accid_html_project_source/source/dist/creator/index.html?dropbox=connected"
        else:
            # Fallback: Normal gallery redirect
            redirect_url = f"http://{dev_project}.localhost:{PORT}/grid/?edit=1"

        return Response(status_code=307, headers={"Location": redirect_url})
    except Exception as e:
        return HTMLResponse(f"Dropbox auth failed: {e}", status_code=500)

@app.get("/api/project/{dev_project}/dropbox/status")
async def api_dbx_status(dev_project: str):
    ok = _get_access_token(dev_project) is not None
    return JSONResponse({"connected": ok})

@app.get("/api/project/{dev_project}/dropbox/key-info")
async def api_dbx_key_info(dev_project: str):
    """Return information about the Dropbox key being used"""
    using_shared = _is_using_shared_dropbox_key()
    max_images = _get_max_images_limit()
    return JSONResponse({
        "using_shared_key": using_shared,
        "max_images": max_images
    })

@app.get("/api/project/{dev_project}/dropbox/token")
async def api_dbx_token(dev_project: str):
    """Get Dropbox access token for frontend use"""
    token = _get_access_token(dev_project)
    if not token:
        return JSONResponse({"error": "Not connected"}, status_code=404)

    # Check if using shared key
    using_shared = _is_using_shared_dropbox_key()

    return JSONResponse({
        "access_token": token,
        "using_shared_key": using_shared
    })

@app.post("/api/project/{dev_project}/dropbox/disconnect")
async def api_dbx_disconnect(dev_project: str):
    """Disconnect Dropbox by removing the tokens file"""
    try:
        tokens_file = _dropbox_tokens_path(dev_project)
        if tokens_file.exists():
            tokens_file.unlink()
            log_message(dev_project, " Dropbox disconnected")
            return JSONResponse({"success": True, "message": "Dropbox disconnected successfully"})
        else:
            return JSONResponse({"success": False, "error": "No Dropbox connection found"}, status_code=404)
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/dropbox/save-key")
async def api_dbx_save_key(dev_project: str, request: Request):
    """Save a custom Dropbox app key for this project"""
    try:
        body = await request.json()
        app_key = body.get("app_key", "").strip()

        if not app_key:
            return JSONResponse({"success": False, "error": "App key is required"}, status_code=400)

        # Validate app key format (alphanumeric)
        if not re.match(r'^[a-z0-9]+$', app_key, re.IGNORECASE):
            return JSONResponse({"success": False, "error": "Invalid app key format"}, status_code=400)

        # Create keys directory if it doesn't exist
        keys_dir = DATA / dev_project / "keys"
        keys_dir.mkdir(parents=True, exist_ok=True)

        # Save the app key
        key_file = keys_dir / "dropbox_app_key.txt"
        key_file.write_text(app_key, encoding='utf-8')

        log_message(dev_project, f" Saved custom Dropbox app key: {app_key[:8]}...")

        return JSONResponse({
            "success": True,
            "message": "App key saved successfully",
            "app_key": app_key
        })

    except Exception as e:
        log_message(dev_project, f" Error saving Dropbox app key: {str(e)}", "error")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.get("/api/project/{dev_project}/dropbox/list")
async def api_dbx_list(dev_project: str, path: Optional[str] = None):
    # Handle None or "/" by converting to empty string for Dropbox API
    if path is None or path == "/":
        path = ""

    token = _get_access_token(dev_project)
    if not token:
        return JSONResponse({"success": False, "error": "Not connected"}, status_code=401)
    try:
        # Get folders from root directory
        body = json.dumps({"path": path, "recursive": False, "include_media_info": True}).encode()
        req = urllib.request.Request("https://api.dropboxapi.com/2/files/list_folder", data=body, method="POST")
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Content-Type", "application/json")
        with urllib.request.urlopen(req, timeout=30) as resp:
            j = json.loads(resp.read().decode())
        entries = j.get("entries", [])

        # If path is not root, return all entries (files and folders) for image picker
        if path and path != "" and path != "/":
            return JSONResponse({
                "success": True,
                "entries": entries,
                "path": path
            })

        # For root path, filter for folders and count photos in each
        folders = []
        image_extensions = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".tiff"}

        for entry in entries:
            if entry.get(".tag") == "folder":
                folder_path = entry.get("path_display")
                folder_name = entry.get("name")

                # Count photos in this folder
                try:
                    # Skip if folder_path is problematic
                    if not folder_path or folder_path == "/":
                        print(f"DEBUG: Skipping invalid folder_path: '{folder_path}' for folder_name: '{folder_name}'")
                        continue

                    count_body = json.dumps({"path": folder_path, "recursive": False, "include_media_info": True}).encode()
                    count_req = urllib.request.Request("https://api.dropboxapi.com/2/files/list_folder", data=count_body, method="POST")
                    count_req.add_header("Authorization", f"Bearer {token}")
                    count_req.add_header("Content-Type", "application/json")
                    with urllib.request.urlopen(count_req, timeout=15) as count_resp:
                        count_data = json.loads(count_resp.read().decode())

                    photo_count = 0
                    for file_entry in count_data.get("entries", []):
                        if file_entry.get(".tag") == "file":
                            filename = file_entry.get("name", "")
                            file_ext = filename.lower().split(".")[-1] if "." in filename else ""
                            if f".{file_ext}" in image_extensions:
                                photo_count += 1

                    if photo_count > 0:  # Only include folders with photos
                        folders.append({
                            "name": folder_name,
                            "path": folder_path,
                            "file_count": photo_count
                        })
                except Exception as e:
                    print(f"Error counting photos in {folder_path}: {e}")
                    # Include folder anyway with unknown count
                    folders.append({
                        "name": folder_name,
                        "path": folder_path,
                        "file_count": 0
                    })

        # Read current selected Dropbox folder from gallery-data.json (if any)
        current_folder = None
        current_shared_link = None
        try:
            gd_file = DATA / dev_project / "source" / "gallery-data.json"
            if gd_file.exists():
                gd = json.loads(gd_file.read_text(encoding='utf-8'))
                df = gd.get("dropbox_folder") or {}
                current_folder = df.get("path")
                current_shared_link = df.get("shared_link")
        except Exception:
            pass

        return JSONResponse({
            "success": True,
            "folders": folders,
            "current_folder": current_folder,
            "current_shared_link": current_shared_link
        })
    except urllib.error.HTTPError as he:
        try:
            msg = he.read().decode()
        except Exception:
            msg = str(he)
        return JSONResponse({"success": False, "error": msg}, status_code=he.code)
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/project/{dev_project}/dropbox/get-temp-link")
async def api_dbx_get_temp_link(dev_project: str, request: Request):
    """Get a temporary link for a Dropbox file"""
    token = _get_access_token(dev_project)
    if not token:
        return JSONResponse({"success": False, "error": "Not connected"}, status_code=401)

    try:
        body_data = await request.json()
        file_path = body_data.get("path")

        if not file_path:
            return JSONResponse({"success": False, "error": "Path required"}, status_code=400)

        # Get temporary link from Dropbox API
        body = json.dumps({"path": file_path}).encode()
        req = urllib.request.Request("https://api.dropboxapi.com/2/files/get_temporary_link", data=body, method="POST")
        req.add_header("Authorization", f"Bearer {token}")
        req.add_header("Content-Type", "application/json")

        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode())

        temp_link = data.get("link")
        if temp_link:
            return JSONResponse({"success": True, "link": temp_link})
        else:
            return JSONResponse({"success": False, "error": "No link returned"}, status_code=500)

    except urllib.error.HTTPError as he:
        return JSONResponse({"success": False, "error": f"Dropbox API error: {he.code}"}, status_code=he.code)
    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


# ============================================================================
# ADDING IMAGE API KEYS
# ============================================================================

def _read_dropbox_token():
    """Read Dropbox token from environment or security file"""
    token = os.getenv("DROPBOX_TOKEN")
    if token:
        return token

    token_file = DATA_ROOT / "security" / "dropbox_token.txt"
    if token_file.exists():
        try:
            with open(token_file, 'r', encoding='utf-8') as f:
                return f.read().strip()
        except:
            pass
    return None

@app.post('/save_imgbb_key')
async def save_imgbb_key(request: Request):
    """Save ImgBB API key to security folder"""
    form = await request.form()
    key = form.get('api_key', '').strip()

    if not key:
        return JSONResponse({'success': False, 'message': 'No key provided'})

    # Ensure security folder exists
    security_dir = DATA_ROOT / "security"
    security_dir.mkdir(exist_ok=True)

    # Write key
    key_file = security_dir / "imgbb_api_key.txt"
    try:
        with open(key_file, 'w', encoding='utf-8') as f:
            f.write(key)
        return JSONResponse({'success': True, 'message': 'ImgBB key saved!'})
    except Exception as e:
        return JSONResponse({'success': False, 'message': str(e)})

@app.post('/save_dropbox_token')
async def save_dropbox_token(request: Request):
    """Save Dropbox token to security folder"""
    form = await request.form()
    token = form.get('token', '').strip()

    if not token:
        return JSONResponse({'success': False, 'message': 'No token provided'})

    security_dir = DATA_ROOT / "security"
    security_dir.mkdir(exist_ok=True)

    token_file = security_dir / "dropbox_token.txt"
    try:
        with open(token_file, 'w', encoding='utf-8') as f:
            f.write(token)
        return JSONResponse({'success': True, 'message': 'Dropbox token saved!'})
    except Exception as e:
        return JSONResponse({'success': False, 'message': str(e)})

# ============================================================================
# GALLERY EXPORT FUNCTIONALITY
# ============================================================================

@app.get("/api/gallery/{dev_project}/export")
async def export_gallery(dev_project: str, template: str = "grid"):
    """DEPRECATED - Redirect to new client-side export system"""
    # This endpoint is deprecated - galleries should use the new client-side export system

    # Validate project exists
    registry = load_project_registry()
    project_data = registry.get("projects", {}).get(dev_project)
    if not project_data:
        raise HTTPException(status_code=404, detail="Project not found")

    if project_data.get("project_type") != "gallery":
        raise HTTPException(status_code=400, detail="Not a gallery project")

    # Redirect to appropriate template with export capability
    template_mapping = {
        "grid": f"http://{dev_project}.localhost:{PORT}/grid/?export=1",
        "timeline": f"http://{dev_project}.localhost:{PORT}/timeline/?export=1",
        "mystery": f"http://{dev_project}.localhost:{PORT}/mystery/?export=1"
    }

    redirect_url = template_mapping.get(template, template_mapping["grid"])

    # Return a redirect page with instructions
    html_content = f"""
<!DOCTYPE html>
<html>
<head>
    <title>Gallery Export - New System</title>
    <meta http-equiv="refresh" content="3; url={redirect_url}">
    <style>
        body {{ font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 0; padding: 40px; background: #f5f5f5; }}
        .container {{ max-width: 600px; margin: 0 auto; background: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }}
        h1 {{ color: #333; margin-bottom: 20px; }}
        .instructions {{ color: #666; line-height: 1.6; margin-bottom: 30px; }}
        .redirect-link {{ display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 6px; }}
    </style>
</head>
<body>
    <div class="container">
        <h1> New Gallery Export System</h1>
        <div class="instructions">
            <p>Gallery exports now use our new client-side system with improved features:</p>
            <ul>
                <li> No CORS issues - works completely offline</li>
                <li> Full editing capabilities in exported galleries</li>
                <li> All three templates in one package</li>
                <li> Embedded data - no external dependencies</li>
            </ul>
            <p>You'll be redirected to the gallery page where you can click the " Export Standalone" button.</p>
        </div>
        <p>If you are not redirected automatically:</p>
        <a href="{redirect_url}" class="redirect-link">Go to Gallery </a>
    </div>
</body>
</html>
    """

    return Response(content=html_content, media_type="text/html")

# REMOVED: All old template generators - see client-side system
# - _generate_clean_template_html()
# - _generate_clean_grid_html()
# - _generate_clean_timeline_html()
# - _generate_clean_mystery_html()

# ============================================================================
# TUTORIAL API ENDPOINTS
# ============================================================================

@app.get("/api/tutorial/{dev_project}/dropbox/key-info")
async def tutorial_dropbox_key_info(dev_project: str):
    """Get Dropbox key information and background limits for tutorial project"""
    try:
        # Reuse existing gallery Dropbox system - NO LIMITS for tutorials
        using_shared = _is_using_shared_dropbox_key()
        max_backgrounds = 999  # No limits for tutorials - same as galleries

        # Count existing backgrounds in tutorial project
        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"  # Note: tutorials use same file structure
        current_backgrounds = 0

        if tutorial_data_file.exists():
            try:
                with open(tutorial_data_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)

                # Count backgrounds (could be multiple in future)
                if data.get("project", {}).get("background", {}).get("type") not in ["none", None]:
                    current_backgrounds = 1
            except Exception:
                pass

        return JSONResponse({
            "success": True,
            "using_shared_key": using_shared,
            "max_backgrounds": max_backgrounds,
            "current_backgrounds": current_backgrounds,
            "can_upload": current_backgrounds < max_backgrounds,
            "limit_reached": current_backgrounds >= max_backgrounds,
            "key_type": "shared" if using_shared else "own"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/upload-background")
async def upload_tutorial_background(dev_project: str, request: Request):
    """Upload background file to Dropbox for tutorial"""
    try:
        form = await request.form()
        file = form.get("file")

        if not file:
            raise HTTPException(status_code=400, detail="No file provided")

        # Check limits before upload - NO LIMITS for tutorials
        using_shared_key = _is_using_shared_dropbox_key()
        max_backgrounds = 999  # No limits for tutorials

        # Count existing backgrounds
        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"
        current_backgrounds = 0

        if tutorial_data_file.exists():
            with open(tutorial_data_file, 'r', encoding='utf-8') as f:
                data = json.load(f)

            if data.get("project", {}).get("background", {}).get("type") not in ["none", None]:
                current_backgrounds = 1

        # NO LIMITS for tutorials - removed enforcement

        # Reuse existing gallery Dropbox access token system
        access_token = _get_access_token(dev_project)
        if not access_token:
            raise HTTPException(status_code=401, detail="Dropbox not connected")

        # Read file content
        file_content = await file.read()
        file_name = file.filename

        # Upload to Dropbox (reuse gallery upload logic)
        dropbox_path = f"/tutorial_backgrounds/{file_name}"

        upload_url = "https://content.dropboxapi.com/2/files/upload"
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Dropbox-API-Arg": json.dumps({
                "path": dropbox_path,
                "mode": "overwrite"
            }),
            "Content-Type": "application/octet-stream"
        }

        req = urllib.request.Request(upload_url, data=file_content, headers=headers)

        with urllib.request.urlopen(req) as response:
            upload_result = json.loads(response.read().decode())

        # Create shared link (reuse gallery logic)
        share_url = "https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings"
        share_headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        share_data = json.dumps({"path": dropbox_path})

        share_req = urllib.request.Request(share_url, data=share_data.encode(), headers=share_headers)

        try:
            with urllib.request.urlopen(share_req) as response:
                share_result = json.loads(response.read().decode())
                shared_url = share_result["url"].replace("?dl=0", "?raw=1")
        except:
            # Fallback URL format
            shared_url = f"https://dl.dropboxusercontent.com/s/{upload_result['id']}/{file_name}"

        return JSONResponse({
            "success": True,
            "url": shared_url,
            "filename": file_name,
            "path": dropbox_path,
            "limit_info": {
                "using_shared_key": using_shared_key,
                "max_backgrounds": max_backgrounds,
                "current_backgrounds": current_backgrounds + 1,  # After upload
                "remaining": max_backgrounds - (current_backgrounds + 1)
            }
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)



@app.put("/api/tutorial/{dev_project}/background/update")
async def update_tutorial_background(dev_project: str, request: Request):
    """Update tutorial project background information"""
    try:
        body = await request.json()
        background_data = body.get("background")

        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        if "project" not in data:
            data["project"] = {}

        if background_data:
            data["project"]["background"] = background_data

        data["last_modified"] = datetime.now().isoformat()

        with open(tutorial_data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return JSONResponse({"success": True, "background": background_data})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.delete("/api/tutorial/{dev_project}/background/remove")
async def remove_tutorial_background(dev_project: str):
    """Remove tutorial background"""
    try:
        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        if "project" in data and "background" in data["project"]:
            del data["project"]["background"]

        data["last_modified"] = datetime.now().isoformat()

        with open(tutorial_data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return JSONResponse({"success": True})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.get("/api/tutorial/{dev_project}/nodes")
async def get_tutorial_nodes(dev_project: str):
    """Get all tutorial nodes (tutorial-specific functionality)"""
    try:
        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Return tutorial nodes (not gallery photos)
        nodes = data.get("nodes", [])

        return JSONResponse({
            "success": True,
            "nodes": nodes,
            "count": len(nodes)
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.put("/api/tutorial/{dev_project}/nodes/{node_id}/convert")
async def convert_tutorial_node_type(dev_project: str, node_id: str, request: Request):
    """Convert tutorial node type (tutorial-specific functionality)"""
    try:
        body = await request.json()
        new_type = body.get("type")

        if new_type not in ["infos", "groupers", "rest_stops"]:
            raise HTTPException(status_code=400, detail="Invalid node type")

        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Find and update the specific node
        nodes = data.get("nodes", [])
        node_found = False

        def update_node_in_tree(node_list):
            nonlocal node_found
            for node in node_list:
                if node.get("id") == node_id:
                    node["type"] = new_type
                    node_found = True
                    return node
                # Check children recursively
                if "children" in node and node["children"]:
                    result = update_node_in_tree(node["children"])
                    if result:
                        return result
            return None

        updated_node = update_node_in_tree(nodes)

        if not node_found:
            raise HTTPException(status_code=404, detail="Node not found")

        data["last_modified"] = datetime.now().isoformat()

        with open(tutorial_data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "node": updated_node,
            "message": f"Node converted to {new_type}"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/nodes/{node_id}/connections")
async def add_tutorial_connection(dev_project: str, node_id: str, request: Request):
    """Add connection between tutorial nodes (tutorial-specific functionality)"""
    try:
        body = await request.json()
        target_node_id = body.get("target_node_id")
        connection_type = body.get("type", "next")

        if not target_node_id:
            raise HTTPException(status_code=400, detail="Target node ID required")

        if connection_type not in ["leads_to", "part_of", "related", "branches_to"]:
            raise HTTPException(status_code=400, detail="Invalid connection type")

        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Find source node and add connection
        nodes = data.get("nodes", [])
        connection_added = False

        def add_connection_to_node(node_list):
            nonlocal connection_added
            for node in node_list:
                if node.get("id") == node_id:
                    if "connections" not in node:
                        node["connections"] = []

                    # Check if connection already exists
                    existing = any(conn.get("node_id") == target_node_id for conn in node["connections"])
                    if not existing:
                        node["connections"].append({
                            "node_id": target_node_id,
                            "type": connection_type,
                            "created": datetime.now().isoformat()
                        })
                        connection_added = True
                    return

                # Check children recursively
                if "children" in node and node["children"]:
                    add_connection_to_node(node["children"])

        add_connection_to_node(nodes)

        if not connection_added:
            raise HTTPException(status_code=404, detail="Source node not found")

        data["last_modified"] = datetime.now().isoformat()

        with open(tutorial_data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "message": f"Connection added: {node_id} -> {target_node_id} ({connection_type})"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.delete("/api/tutorial/{dev_project}/nodes/{node_id}/connections/{target_node_id}")
async def remove_tutorial_connection(dev_project: str, node_id: str, target_node_id: str):
    """Remove connection between tutorial nodes (tutorial-specific functionality)"""
    try:
        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Find source node and remove connection
        nodes = data.get("nodes", [])
        connection_removed = False

        def remove_connection_from_node(node_list):
            nonlocal connection_removed
            for node in node_list:
                if node.get("id") == node_id:
                    if "connections" in node:
                        original_count = len(node["connections"])
                        node["connections"] = [conn for conn in node["connections"]
                                             if conn.get("node_id") != target_node_id]
                        if len(node["connections"]) < original_count:
                            connection_removed = True
                    return

                # Check children recursively
                if "children" in node and node["children"]:
                    remove_connection_from_node(node["children"])

        remove_connection_from_node(nodes)

        if not connection_removed:
            raise HTTPException(status_code=404, detail="Connection not found")

        data["last_modified"] = datetime.now().isoformat()

        with open(tutorial_data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "message": f"Connection removed: {node_id} -> {target_node_id}"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.put("/api/tutorial/{dev_project}/nodes/{node_id}")
async def update_tutorial_node(dev_project: str, node_id: str, request: Request):
    """Update individual tutorial node (tutorial-specific functionality)"""
    try:
        body = await request.json()
        updates = body.get("updates", {})

        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Find and update the specific node
        nodes = data.get("nodes", [])
        node_updated = False

        def update_node_in_tree(node_list):
            nonlocal node_updated
            for node in node_list:
                if node.get("id") == node_id:
                    # Update allowed fields
                    allowed_fields = ["title", "content", "media", "position", "order"]
                    for field in allowed_fields:
                        if field in updates:
                            node[field] = updates[field]

                    node["last_modified"] = datetime.now().isoformat()
                    node_updated = True
                    return node

                # Check children recursively
                if "children" in node and node["children"]:
                    result = update_node_in_tree(node["children"])
                    if result:
                        return result
            return None

        updated_node = update_node_in_tree(nodes)

        if not node_updated:
            raise HTTPException(status_code=404, detail="Node not found")

        data["last_modified"] = datetime.now().isoformat()

        with open(tutorial_data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "node": updated_node,
            "message": "Node updated successfully"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.get("/api/tutorial/{dev_project}/data")
async def get_tutorial_data(dev_project: str):
    """Get full tutorial data (tutorial-specific functionality)"""
    try:
        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_data_file = tutorial_dir / "gallery-data.json"

        if not tutorial_data_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(tutorial_data_file, 'r', encoding='utf-8') as f:
            data = json.load(f)

        return JSONResponse({
            "success": True,
            "data": data,
            "project": data.get("project", {}),
            "nodes": data.get("nodes", []),
            "node_count": len(data.get("nodes", []))
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.put("/api/tutorial/{dev_project}/content/save")
async def save_tutorial_content(dev_project: str, request: Request):
    """Save tutorial content from localStorage back to files (tutorial-specific functionality)"""
    try:
        body = await request.json()
        tutorial_content = body.get("content")

        if not tutorial_content:
            raise HTTPException(status_code=400, detail="No content provided")

        tutorial_dir = DATA / f"{dev_project}_trip"
        tutorial_content_file = tutorial_dir / "tutorial-content.json"

        # Ensure directory exists
        tutorial_dir.mkdir(exist_ok=True)

        # Save tutorial-content.json
        with open(tutorial_content_file, 'w', encoding='utf-8') as f:
            json.dump(tutorial_content, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "message": "Tutorial content saved successfully",
            "timestamp": datetime.now().isoformat()
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/save")
async def save_tutorial_data(dev_project: str, request: Request):
    """Save tutorial data to gallery-data.json, then sync to dropper and blotter"""
    try:
        # Get the complete data from request
        data = await request.json()

        trip_folder = DATA / f"{dev_project}_trip"
        if not trip_folder.exists():
            return JSONResponse(
                {"success": False, "error": f"Project trip folder not found: {dev_project}_trip"},
                status_code=404
            )

        # 1. Save to gallery-data.json (PRIMARY working file for photos)
        gallery_data_path = trip_folder / "gallery-data.json"

        # Try to serialize to catch JSON errors before writing
        try:
            json_str = json.dumps(data, indent=2, ensure_ascii=False)
        except Exception as json_err:
            print(f" JSON serialization error: {str(json_err)}")
            return JSONResponse(
                {"success": False, "error": f"JSON serialization failed: {str(json_err)}"},
                status_code=500
            )

        gallery_data_path.write_text(json_str, encoding='utf-8')
        print(f" Tutorial data saved to gallery-data.json for project: {dev_project}")

        # 2. Copy to dropper (in _trip folder - for sync/export)
        dropper_path = trip_folder / "accid_dropper.json"
        if dropper_path.exists():
            # Preserve other dropper data, update photos/trip
            dropper_data = json.loads(dropper_path.read_text(encoding='utf-8'))
            dropper_data['photos'] = data.get('photos', [])
            dropper_data['trip'] = data.get('trip', {})
            dropper_data['last_modified'] = data.get('last_modified', datetime.now().isoformat())
            dropper_path.write_text(json.dumps(dropper_data, indent=2, ensure_ascii=False), encoding='utf-8')
        else:
            dropper_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')
        print(f" Tutorial data synced to dropper for project: {dev_project}")

        # 3. Sync to blotter (outside web folder - backup)
        blotter_path = DATA / dev_project / "accid_blotter.json"
        if blotter_path.exists():
            # Preserve existing blotter data (tokens, etc) and update with new data
            blotter_data = json.loads(blotter_path.read_text(encoding='utf-8'))
            blotter_data['photos'] = data.get('photos', [])
            blotter_data['trip'] = data.get('trip', {})
            blotter_data['last_modified'] = data.get('last_modified', datetime.now().isoformat())
            blotter_path.write_text(json.dumps(blotter_data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(f" Tutorial data synced to blotter for project: {dev_project}")
        else:
            # If no blotter exists yet, create one with the data
            blotter_path.parent.mkdir(parents=True, exist_ok=True)
            blotter_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding='utf-8')
            print(f" Tutorial blotter created for project: {dev_project}")

        return JSONResponse({
            "success": True,
            "message": f"Tutorial data saved to gallery-data.json and synced to dropper/blotter for {dev_project}",
            "project": dev_project,
            "timestamp": datetime.now().isoformat()
        })

    except Exception as e:
        print(f" Error saving tutorial data: {str(e)}")
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.get("/api/tutorial/{dev_project}/dropbox/status")
async def tutorial_dropbox_status(dev_project: str):
    """Check Dropbox connection status for tutorial project (tutorial-specific functionality)"""
    try:
        # Get project directory
        project_dir = DATA / dev_project
        blotter_file = project_dir / "accid_blotter.json"

        if not blotter_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        # Read blotter to check for tokens
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        # Check if Dropbox tokens exist
        has_access_token = bool(blotter.get("dropbox_access_token"))

        return JSONResponse({
            "connected": has_access_token,
            "project_type": "tutorial"
        })

    except Exception as e:
        return JSONResponse({"connected": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/dropbox/disconnect")
async def disconnect_tutorial_dropbox(dev_project: str):
    """Disconnect Dropbox for tutorial project (tutorial-specific functionality)"""
    try:
        # Get project directory
        project_dir = DATA / dev_project
        blotter_file = project_dir / "accid_blotter.json"

        if not blotter_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        # Read current blotter
        with open(blotter_file, 'r', encoding='utf-8') as f:
            blotter = json.load(f)

        # Remove Dropbox tokens
        blotter.pop("dropbox_access_token", None)
        blotter.pop("dropbox_refresh_token", None)
        blotter["last_modified"] = datetime.now().isoformat()

        # Save updated blotter
        with open(blotter_file, 'w', encoding='utf-8') as f:
            json.dump(blotter, f, indent=2, ensure_ascii=False)

        return JSONResponse({
            "success": True,
            "message": "Dropbox disconnected successfully"
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)


# ============================================================================
# WAYPOINT GALAXY UI ROUTE (Local project connections)
# ============================================================================

@app.get("/waypoint-galaxy", response_class=HTMLResponse)
async def waypoint_galaxy_ui():
    """Serve the Waypoint Galaxy web interface - local project connections"""
    try:
        with open(TEMPLATES / "waypoint_galaxy.html", 'r', encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        return f"<h1>Error loading Waypoint Galaxy UI</h1><p>{str(e)}</p>"

# Keep old route for backwards compatibility
@app.get("/waypoint-universe", response_class=HTMLResponse)
async def waypoint_universe_redirect():
    """Redirect old URL to new Waypoint Galaxy"""
    try:
        with open(TEMPLATES / "waypoint_galaxy.html", 'r', encoding='utf-8') as f:
            return f.read()
    except Exception as e:
        return f"<h1>Error loading Waypoint Galaxy UI</h1><p>{str(e)}</p>"

# ============================================================================
# END TUTORIAL API ENDPOINTS
# ============================================================================


# ============================================================================
# SERVER STARTUP - This runs immediately when app.py is executed
# ============================================================================
import uvicorn  # Import right before use

def kill_port_if_stuck(port):
    """Kill process on port if it's stuck/unresponsive"""
    try:
        if sys.platform == "darwin":  # macOS
            result = subprocess.run(["lsof", "-ti", f":{port}"],
                                  capture_output=True, text=True, timeout=5)
            if result.stdout.strip():
                pids = result.stdout.strip().split('\n')
                for pid in pids:
                    if pid:
                        subprocess.run(["kill", "-9", pid], timeout=5)
                print(f"   Cleared stuck process on port {port}")
        elif sys.platform == "win32":  # Windows
            subprocess.run(f"netsh int ipv4 set dynamicport tcp start=49152 num=16384",
                         shell=True, capture_output=True, timeout=5)
        else:  # Linux
            result = subprocess.run(["lsof", "-ti", f":{port}"],
                                  capture_output=True, text=True, timeout=5)
            if result.stdout.strip():
                pids = result.stdout.strip().split('\n')
                for pid in pids:
                    if pid:
                        subprocess.run(["kill", "-9", pid], timeout=5)
    except Exception as e:
        print(f"   Could not clear port: {e}")

# Port in use but not responding - clear it
sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
if sock.connect_ex(('127.0.0.1', PORT)) == 0:
    print(f"⚠️  Port {PORT} is busy but not responding")
    print(f"   Clearing it now...")
    kill_port_if_stuck(PORT)
    time.sleep(1)
sock.close()

print(f"✅ Port {PORT} is ready")
print()

# Load projects quickly
print("📦 Loading projects...")
try:
    load_existing_projects()
    print("✅ Projects loaded")
except Exception as e:
    print(f"⚠️  Error loading projects: {e}")
    # Continue anyway

# Quick trash scan
try:
    trash_count = get_actual_trash_count()
    if trash_count > 0:
        print(f"🗑️  {trash_count} items in trash")
except:
    pass

print()
print(f"🚀 Starting ACCID on http://localhost:{PORT}")
print()

# Start server in background thread
def run_server():
    try:
        uvicorn.run(app, host="0.0.0.0", port=PORT, log_level="warning")
    except Exception as e:
        print(f"❌ Server error: {e}")
        import traceback
        traceback.print_exc()

server_thread = threading.Thread(target=run_server, daemon=True)
server_thread.start()

# Wait for server to actually respond
def wait_for_server(port, timeout=10):
    """Wait for server to actually respond"""
    start = time.time()
    while time.time() - start < timeout:
        try:
            urllib.request.urlopen(f'http://localhost:{port}/dashboard', timeout=1)
            return True
        except:
            time.sleep(0.2)
    return False

print("⏳ Starting server...")
if wait_for_server(PORT):
    print("✅ Server is ready!")
else:
    print("⚠️  Server starting slowly...")

# Open browser
print("🌐 Opening intake form in browser...")
webbrowser.open(f'http://localhost:{PORT}/')

print()
print("✨ ACCID is ready!")
print("   Press Ctrl+C to stop the server")
print()

# Run validations in background (non-blocking)
def run_validations():
    time.sleep(3)  # Wait a bit before validating
    try:
        print("🔍 Running system validation...")
        validator = ACCIDValidator(DATA_ROOT)
        report = asyncio.run(validator.run_all_validations())
        score = report.get("score", 0)

        if score >= 75:
            print(f"✅ System validation: {score}%")
        elif score >= 50:
            print(f"⚠️  System validation: {score}% (some features limited)")
        else:
            print(f"⚠️  System validation: {score}% (several features unavailable)")
    except Exception as e:
        print(f"⚠️  Validation check: {e}")

threading.Thread(target=run_validations, daemon=True).start()

# Keep main thread alive
try:
    while True:
        time.sleep(1)
except KeyboardInterrupt:
    print()
    print("👋 Shutting down ACCID...")
    sys.exit(0)