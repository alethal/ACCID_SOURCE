## Simplified Manager - 

Really how much do we need this?

```
# blotter_io.py  —  ~70 lines, no globals, no scanning unless you ask for it
from __future__ import annotations
import json, os
from pathlib import Path
from datetime import datetime
from contextlib import contextmanager
from typing import Any, Dict, Optional

DATA = Path(os.environ.get("ACCID_DATA_DIR", "./DATA")).resolve()

def _blotter_path(pid: str) -> Path:
    return DATA / pid / f"{pid}_blotter.json"

def read_blotter(pid: str) -> Optional[Dict[str, Any]]:
    p = _blotter_path(pid)
    if not p.exists():
        return None
    with open(p, "r") as f:
        return json.load(f)

def _write_atomic(path: Path, payload: Dict[str, Any]):
    tmp = path.with_suffix(".tmp")
    with open(tmp, "w") as f:
        json.dump(payload, f, indent=2)
    tmp.replace(path)

def patch_blotter(pid: str, updates: Dict[str, Any], *, history: bool = True) -> bool:
    """Atomic, minimal patch with optional history."""
    p = _blotter_path(pid)
    if not p.exists():
        print(f"❌ blotter not found: {p}")
        return False

    try:
        with open(p, "r") as f:
            doc = json.load(f)

        old = {k: doc[k] for k in updates.keys() if k in doc} if history else {}
        doc.update(updates)
        doc["last_modified"] = datetime.now().isoformat()

        if history and updates:
            ch = doc.setdefault("change_history", [])
            ch.append({
                "timestamp": datetime.now().isoformat(),
                "changes": {
                    "updated": list(updates.keys()),
                    "old_values": old,
                    "new_values": {k: updates[k] for k in updates.keys()}
                }
            })
            if len(ch) > 50:
                del ch[:-50]

        _write_atomic(p, doc)
        return True
    except Exception as e:
        print(f"❌ patch failed for {pid}: {e}")
        return False

def get_field(pid: str, field: str, default: Any = None) -> Any:
    doc = read_blotter(pid)
    return doc.get(field, default) if doc else default

@contextmanager
def tx(pid: str):
    """Very light 'transaction': yields a dict, writes back only changed keys."""
    doc = read_blotter(pid)
    if doc is None:
        raise ValueError(f"blotter not found for {pid}")
    original = dict(doc)
    try:
        yield doc
        changed = {k: v for k, v in doc.items() if original.get(k) != v}
        if changed:
            patch_blotter(pid, changed)
    except:
        # no write on exception
        raise

# on-demand registry (CHEAP): read blotters and summarize; no disk walks beyond *.json
def build_registry(data_dir: Path = DATA) -> Dict[str, Any]:
    projects: Dict[str, Dict[str, Any]] = {}
    if not data_dir.exists():
        return _empty_registry()

    for d in data_dir.iterdir():
        if not d.is_dir() or d.name.startswith(".") or d.name.endswith("_trip"):
            continue
        pid = d.name
        b = d / f"{pid}_blotter.json"
        if not b.exists():
            continue
        try:
            with open(b, "r") as f:
                doc = json.load(f)
            doc["is_trashed"] = _is_trashed(doc)
            projects[pid] = doc
        except Exception as e:
            print(f"⚠️ skipped {pid}: {e}")

    stats = _stats(projects)
    return {
        "projects": projects,
        "stats": stats,
        "total_projects": stats["total"],
        "trash_count": len([p for p in projects.values() if p.get("is_trashed")]),
        "updated_at": datetime.now().isoformat(),
        "accid_version": "2.0"
    }

def _is_trashed(doc: Dict[str, Any]) -> bool:
    if doc.get("is_trashed") is True:
        return True
    status = str(doc.get("trash_status") or doc.get("trash-status") or "").strip().lower()
    return status == "trashed"

def _stats(projects: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
    ps = list(projects.values())
    return {
        "total": len(ps),
        "active": len([p for p in ps if not p.get("is_trashed", False)]),
        "trashed": len([p for p in ps if p.get("is_trashed", False)]),
        "react": len([p for p in ps if p.get("project_type") == "react"]),
        "html": len([p for p in ps if p.get("project_type") == "html"]),
        "exportable": len([p for p in ps if p.get("is_exportable", False)]),
        "deployable": len([p for p in ps if p.get("is_deployable", False)]),
        "trips": len([p for p in ps if p.get("has_trip", False)]),
        "needs_install": len([p for p in ps if p.get("needs_install", False)]),
        "ready": len([p for p in ps if p.get("is_ready", False)]),
        "total_size_mb": round(sum(p.get("folder_size_mb", 0) for p in ps), 2)
    }

def _empty_registry() -> Dict[str, Any]:
    return {
        "projects": {},
        "stats": {"total":0,"active":0,"trashed":0,"react":0,"html":0,
                  "exportable":0,"deployable":0,"trips":0,"needs_install":0,
                  "ready":0,"total_size_mb":0.0},
        "total_projects": 0,
        "trash_count": 0,
        "updated_at": datetime.now().isoformat(),
        "accid_version": "2.0"
    }
```



## convenience wrappers

````\
def start_build(pid: str):
    patch_blotter(pid, {"is_building": True, "build_started": datetime.now().isoformat()})

def finish_build(pid: str, success: bool):
    patch_blotter(pid, {
        "is_building": False,
        "build_completed": datetime.now().isoformat(),
        "build_success": success
    })

def deploy_project(pid: str, env: str):
    patch_blotter(pid, {
        "last_deployment": datetime.now().isoformat(),
        "deployed_to": env,
        "deployment_status": "deployed",
        "deployment_updated": datetime.now().isoformat()
    })

def update_git_info(pid: str, branch: str, commit: str):
    patch_blotter(pid, {
        "current_branch": branch,
        "last_commit": commit,
        "git_synced": True,
        "git_updated": datetime.now().isoformat()
    })
````







============================================================================

#### 🔄 BLOTTER & REGISTRY MANAGER - SINGLE UPDATE TOOL FOR ALL PROCESSES

#### ============================================================================

````
    
        
// ========================================================================
// 🔄 GLOBAL MANAGER INSTANCE
// ========================================================================

// Create global instance
blotter_manager = BlotterRegistryManager(DATA)

// ========================================================================
// 🎯 CONVENIENCE FUNCTIONS FOR EXISTING CODE
// ========================================================================

def update_blotter_field(pid: str, field: str, value: Any) -> bool:
    """Convenience function - updates single field"""
    return blotter_manager.update_blotter(pid, {field: value})

def update_blotter_status(pid: str, status: str) -> bool:
    """Convenience function - updates project status"""
    return blotter_manager.update_project_status(pid, status)

def load_project_registry() -> Dict[str, Any]:
    """Convenience function - gets current registry"""
    return blotter_manager.get_registry()

def save_project_registry():
    """Convenience function - forces registry refresh and optional save"""
    registry = blotter_manager.get_registry(force_refresh=True)
    
    // Optional: Save to registry file for caching
    registry_file = DATA / "project_registry.json"
    try:
        with open(registry_file, 'w') as f:
            json.dump(registry, f, indent=2)
        print(f"📋 Registry cache saved: {registry_file}")
    except Exception as e:
        print(f"⚠️ Failed to save registry cache: {e}")

// ========================================================================
// 🔄 USAGE EXAMPLES FOR ALL PROCESSES
// ========================================================================

"""
USAGE EXAMPLES:

// 1. BUILD PROCESS
def start_build(pid: str):
    blotter_manager.update_build_status(pid, True, build_started=datetime.now().isoformat())

def finish_build(pid: str, success: bool):
    blotter_manager.update_build_status(
        pid, False, 
        build_completed=datetime.now().isoformat(),
        build_success=success
    )

// 2. DEPLOYMENT PROCESS  
def deploy_project(pid: str, environment: str):
    blotter_manager.update_deployment_info(
        pid,
        last_deployment=datetime.now().isoformat(),
        deployed_to=environment,
        deployment_status="deployed"
    )

// 3. GIT OPERATIONS
def update_git_info(pid: str, branch: str, commit: str):
    blotter_manager.update_git_status(
        pid,
        current_branch=branch,
        last_commit=commit,
        git_synced=True
    )

// 4. BATCH UPDATES
def update_multiple_projects(updates):
    results = blotter_manager.update_multiple_blotters(updates)
    for pid, success in results.items():
        if success:
            log_message(pid, "✅ Updated successfully")

// 5. TRANSACTIONAL UPDATES
def complex_operation(pid: str):
    with blotter_manager.blotter_transaction(pid) as blotter:
        blotter["operation_started"] = datetime.now().isoformat()
        blotter["status"] = "processing"
        // All changes saved automatically

// 6. GET FRESH DATA
def get_current_stats():
    registry = blotter_manager.get_registry(force_refresh=True)
    return registry["stats"]
"""
````



## Manaagement Script

    # ============================================================================
    # 🔄 BLOTTER & REGISTRY MANAGER - SINGLE UPDATE TOOL FOR ALL PROCESSES
    # ============================================================================
    
    import json
    import asyncio
    from datetime import datetime
    from pathlib import Path
    from typing import Dict, Any, Optional, List, Union
    from contextlib import contextmanager
    
    class BlotterRegistryManager:
        """
        Centralized manager for all blotter and registry operations.
        Every process that changes environmental factors uses this tool.
        """
        
        def __init__(self, data_dir: Path):
            self.data_dir = Path(data_dir)
            self._registry_cache = None
            self._cache_timestamp = None
            self._cache_ttl = 5  # seconds
    
    # ========================================================================
    # 🔥 CORE BLOTTER OPERATIONS
    # ========================================================================
    
    def update_blotter(self, pid: str, updates: Dict[str, Any], 
                      add_history: bool = True) -> bool:
        """
        Update blotter with new values - atomic operation
        
        Args:
            pid: Project ID
            updates: Dictionary of fields to update
            add_history: Whether to add change to history
        
        Returns:
            bool: Success status
        """
        blotter_file = self.data_dir / pid / f"{pid}_blotter.json"
        
        if not blotter_file.exists():
            print(f"❌ Blotter not found: {blotter_file}")
            return False
        
        try:
            # Read current blotter
            with open(blotter_file, 'r') as f:
                blotter = json.load(f)
            
            # Store old values for history
            old_values = {}
            if add_history:
                for key in updates.keys():
                    if key in blotter:
                        old_values[key] = blotter[key]
            
            # Apply updates
            blotter.update(updates)
            blotter["last_modified"] = datetime.now().isoformat()
            
            # Add to change history
            if add_history and updates:
                if "change_history" not in blotter:
                    blotter["change_history"] = []
                
                blotter["change_history"].append({
                    "timestamp": datetime.now().isoformat(),
                    "changes": {
                        "updated": list(updates.keys()),
                        "old_values": old_values,
                        "new_values": {k: updates[k] for k in updates.keys()}
                    }
                })
                
                # Keep only last 50 history entries
                blotter["change_history"] = blotter["change_history"][-50:]
            
            # Atomic write
            temp_file = blotter_file.with_suffix('.tmp')
            with open(temp_file, 'w') as f:
                json.dump(blotter, f, indent=2)
            temp_file.replace(blotter_file)
            
            # Invalidate registry cache
            self._invalidate_cache()
            
            print(f"✅ Updated blotter for {pid}: {list(updates.keys())}")
            return True
            
        except Exception as e:
            print(f"❌ Failed to update blotter for {pid}: {e}")
            return False
    
    def update_multiple_blotters(self, updates: Dict[str, Dict[str, Any]]) -> Dict[str, bool]:
        """
        Update multiple blotters in one operation
        
        Args:
            updates: {pid: {field: value, ...}, ...}
        
        Returns:
            {pid: success_status, ...}
        """
        results = {}
        
        for pid, pid_updates in updates.items():
            results[pid] = self.update_blotter(pid, pid_updates)
        
        return results
    
    def get_blotter(self, pid: str) -> Optional[Dict[str, Any]]:
        """Get complete blotter data for a project"""
        blotter_file = self.data_dir / pid / f"{pid}_blotter.json"
        
        if not blotter_file.exists():
            return None
        
        try:
            with open(blotter_file, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"❌ Error reading blotter for {pid}: {e}")
            return None
    
    def get_blotter_field(self, pid: str, field: str, default: Any = None) -> Any:
        """Get specific field from blotter"""
        blotter = self.get_blotter(pid)
        return blotter.get(field, default) if blotter else default
    
    @contextmanager
    def blotter_transaction(self, pid: str):
        """
        Context manager for blotter transactions
        
        Usage:
            with manager.blotter_transaction("myproject") as blotter:
                blotter["status"] = "building"
                blotter["build_started"] = datetime.now().isoformat()
                # Changes are saved automatically
        """
        blotter = self.get_blotter(pid)
        if not blotter:
            raise ValueError(f"Blotter not found for {pid}")
        
        original_blotter = blotter.copy()
        
        try:
            yield blotter
            
            # Calculate what changed
            changes = {}
            for key, value in blotter.items():
                if key not in original_blotter or original_blotter[key] != value:
                    changes[key] = value
            
            # Apply changes if any
            if changes:
                self.update_blotter(pid, changes)
                
        except Exception as e:
            print(f"❌ Blotter transaction failed for {pid}: {e}")
            raise
    
    # ========================================================================
    # 🔄 REGISTRY OPERATIONS
    # ========================================================================
    
    def refresh_registry(self, force: bool = False) -> Dict[str, Any]:
        """
        Refresh registry from blotter files
        
        Args:
            force: Force refresh even if cache is valid
        
        Returns:
            Complete registry data
        """
        now = datetime.now().timestamp()
        
        # Use cache if valid and not forced
        if (not force and 
            self._registry_cache and 
            self._cache_timestamp and 
            (now - self._cache_timestamp) < self._cache_ttl):
            return self._registry_cache
        
        # Build fresh registry from blotter files
        registry = self._build_registry_from_blotters()
        
        # Update cache
        self._registry_cache = registry
        self._cache_timestamp = now
        
        return registry
    
    def _build_registry_from_blotters(self) -> Dict[str, Any]:
        """Build complete registry by reading all blotter files"""
        enhanced_projects = {}
        
        if not self.data_dir.exists():
            return self._empty_registry()
        
        # Scan for project directories
        for project_dir in self.data_dir.iterdir():
            if not project_dir.is_dir() or project_dir.name.startswith('.'):
                continue
            
            pid = project_dir.name
            
            # Skip trip folders
            if pid.endswith('_trip'):
                continue
            
            blotter_file = project_dir / f"{pid}_blotter.json"
            
            if not blotter_file.exists():
                continue
            
            try:
                # Read blotter
                with open(blotter_file, 'r') as f:
                    blotter_data = json.load(f)
                
                # Calculate computed fields
                enhanced_data = self._enhance_project_data(pid, project_dir, blotter_data)
                enhanced_projects[pid] = enhanced_data
                
            except Exception as e:
                print(f"⚠️ Error loading project {pid}: {e}")
                continue
        
        # Calculate stats
        stats = self._calculate_stats(enhanced_projects)
        
        # Get trash count
        trash_count = self._get_trash_count()
        
        return {
            "projects": enhanced_projects,
            "stats": stats,
            "total_projects": stats["total"],
            "trash_count": trash_count,
            "updated_at": datetime.now().isoformat(),
            "accid_version": "2.0"
        }
    
    def _enhance_project_data(self, pid: str, project_dir: Path, blotter_data: Dict[str, Any]) -> Dict[str, Any]:
        """Add computed fields to blotter data"""
        # Calculate trip status
        trip_dir = self.data_dir / f"{pid}_trip"
        has_trip = trip_dir.exists()
        
        # Calculate readiness
        source_dir = project_dir / "source"
        package_json = source_dir / "package.json"
        node_modules = source_dir / "node_modules"
        
        is_ready = False
        needs_install = False
        
        if package_json.exists():
            is_ready = node_modules.exists()
            needs_install = not node_modules.exists()
        elif (source_dir / "index.html").exists():
            is_ready = True
        
        # Calculate trash status
        is_trashed = self._is_project_trashed(blotter_data)
        
        # Calculate folder size
        try:
            folder_size = sum(f.stat().st_size for f in project_dir.rglob('*') if f.is_file())
            folder_size_mb = round(folder_size / (1024 * 1024), 2)
        except Exception:
            folder_size = 0
            folder_size_mb = 0.0
        
        return {
            **blotter_data,  # ALL blotter fields
            
            # Computed fields
            'is_ready': is_ready,
            'needs_install': needs_install,
            'is_exportable': is_ready and not is_trashed,
            'is_deployable': is_ready and has_trip and not is_trashed,
            'is_trashed': is_trashed,
            'has_trip': has_trip,
            'trip_path': str(trip_dir) if has_trip else None,
            'folder_size': folder_size,
            'folder_size_mb': folder_size_mb,
            'last_modified': (project_dir / f"{pid}_blotter.json").stat().st_mtime,
        }
    
    def _calculate_stats(self, projects: Dict[str, Dict[str, Any]]) -> Dict[str, Any]:
        """Calculate registry statistics"""
        all_projects = list(projects.values())
        
        return {
            "total": len(all_projects),
            "active": len([p for p in all_projects if not p.get('is_trashed', False)]),
            "trashed": len([p for p in all_projects if p.get('is_trashed', False)]),
            "react": len([p for p in all_projects if p.get('project_type') == 'react']),
            "html": len([p for p in all_projects if p.get('project_type') == 'html']),
            "exportable": len([p for p in all_projects if p.get('is_exportable', False)]),
            "deployable": len([p for p in all_projects if p.get('is_deployable', False)]),
            "trips": len([p for p in all_projects if p.get('has_trip', False)]),
            "needs_install": len([p for p in all_projects if p.get('needs_install', False)]),
            "ready": len([p for p in all_projects if p.get('is_ready', False)]),
            "total_size_mb": round(sum(p.get('folder_size_mb', 0) for p in all_projects), 2)
        }
    
    def _get_trash_count(self) -> int:
        """Get count of projects in trash"""
        trash_dir = self.data_dir / ".accid_trash"
        
        if not trash_dir.exists():
            return 0
        
        count = 0
        for item in trash_dir.iterdir():
            if item.is_dir() and not item.name.endswith('_trip'):
                # Verify it's a real project
                pid = item.name.split('_')[0] if '_' in item.name else item.name
                blotter_file = item / f"{pid}_blotter.json"
                if blotter_file.exists():
                    count += 1
        
        return count
    
    def _is_project_trashed(self, blotter_data: Dict[str, Any]) -> bool:
        """Check if project is marked as trashed in blotter"""
        if blotter_data.get("is_trashed") is True:
            return True
        status = str(blotter_data.get("trash_status") or blotter_data.get("trash-status") or "").strip().lower()
        return status == "trashed"
    
    def _empty_registry(self) -> Dict[str, Any]:
        """Return empty registry structure"""
        return {
            "projects": {},
            "stats": {
                "total": 0, "active": 0, "trashed": 0, "react": 0, "html": 0,
                "exportable": 0, "deployable": 0, "trips": 0, "needs_install": 0,
                "ready": 0, "total_size_mb": 0.0
            },
            "total_projects": 0,
            "trash_count": 0,
            "updated_at": datetime.now().isoformat(),
            "accid_version": "2.0"
        }
    
    def _invalidate_cache(self):
        """Invalidate registry cache"""
        self._registry_cache = None
        self._cache_timestamp = None
    
    # ========================================================================
    # 🎯 HIGH-LEVEL CONVENIENCE METHODS
    # ========================================================================
    
    def update_project_status(self, pid: str, status: str, **extra_fields) -> bool:
        """Update project status and optional extra fields"""
        updates = {"status": status, **extra_fields}
        return self.update_blotter(pid, updates)
    
    def mark_project_ready(self, pid: str) -> bool:
        """Mark project as ready"""
        return self.update_project_status(pid, "ready", is_ready=True)
    
    def update_build_status(self, pid: str, building: bool, **build_info) -> bool:
        """Update build status"""
        updates = {
            "is_building": building,
            "build_updated": datetime.now().isoformat(),
            **build_info
        }
        return self.update_blotter(pid, updates)
    
    def update_deployment_info(self, pid: str, **deploy_info) -> bool:
        """Update deployment information"""
        updates = {
            "deployment_updated": datetime.now().isoformat(),
            **deploy_info
        }
        return self.update_blotter(pid, updates)
    
    def update_git_status(self, pid: str, **git_info) -> bool:
        """Update git-related information"""
        updates = {
            "git_updated": datetime.now().isoformat(),
            **git_info
        }
        return self.update_blotter(pid, updates)
    
    def get_registry(self, force_refresh: bool = False) -> Dict[str, Any]:
        """Get current registry (cached or fresh)"""
        return self.refresh_registry(force=force_refresh)
    
    def get_project_data(self, pid: str, include_computed: bool = True) -> Optional[Dict[str, Any]]:
        """Get complete project data (blotter + computed fields)"""
        if include_computed:
            registry = self.get_registry()
            return registry.get("projects", {}).get(pid)
        else:
            return self.get_blotter(pid)


​        

