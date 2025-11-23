"""
🧪 ACCID Beta Tester Module

This file contains all beta tester functionality:
- Auto-snapshots (system + project)
- Log capture hooks
- Diagnostic collection
- FTP bundle upload

Easy to delete when beta testing is done!
"""

from pathlib import Path
from datetime import datetime
import json
import hashlib


class BetaTesterHooks:
    """Hooks for beta tester functionality"""

    def __init__(self, root_path: Path):
        self.ROOT = root_path
        self.tester_mode = self._check_tester_mode()

    def _check_tester_mode(self) -> bool:
        """Check if tester mode is enabled in .micro-dot"""
        try:
            micro_dot_path = self.ROOT / ".micro-dot"
            if micro_dot_path.exists():
                with open(micro_dot_path, 'r') as f:
                    micro_dot = json.load(f)
                    return micro_dot.get('tester_mode', False)
        except:
            pass
        return False

    def on_project_created(self, dev_project: str, _tm_paths, _load_snapshot_ignore_patterns,
                          _should_ignore_path, _tm_snapshot_file, _tm_hashlib):
        """Called after a project is created - auto-snapshot if tester mode"""
        if not self.tester_mode:
            return

        print(f"\n🧪 Tester mode: Auto-creating initial snapshot for {dev_project}")
        try:
            paths = _tm_paths(dev_project)
            project_dir, source_dir, change_dir = paths["project_dir"], paths["source_dir"], paths["change_dir"]

            if project_dir.exists():
                ignore_patterns = _load_snapshot_ignore_patterns()
                ts = datetime.now().strftime("%Y%m%d_%H%M%S")
                snap_id = f"created_{ts}"
                snapshot = {
                    "id": snap_id,
                    "timestamp": datetime.now().isoformat(),
                    "session": "created",
                    "files": {}
                }

                allowed_exts = {".html", ".css", ".js", ".json", ".md", ".txt", ".py", ".ts", ".tsx"}
                if source_dir.exists():
                    for file_path in source_dir.rglob("*"):
                        if file_path.is_file() and file_path.suffix.lower() in allowed_exts:
                            if _should_ignore_path(file_path, project_dir, ignore_patterns):
                                continue
                            try:
                                if file_path.stat().st_size > 1024 * 1024:
                                    continue
                                content = file_path.read_text(encoding="utf-8", errors="ignore")
                                rel_path = str(file_path.relative_to(project_dir))
                                snapshot["files"][rel_path] = {
                                    "hash": hashlib.md5(content.encode()).hexdigest(),
                                    "size": len(content),
                                    "lines": content.count("\n") + 1,
                                    "content": content
                                }
                            except:
                                pass

                with open(_tm_snapshot_file(change_dir, snap_id), "w") as f:
                    json.dump(snapshot, f, indent=2)

                files_count = len(snapshot["files"])
                print(f"   ✅ Project snapshot: {snap_id} ({files_count} files)")
        except Exception as e:
            print(f"   ⚠️  Could not create project snapshot: {e}")


# Global instance - will be initialized by app.py
tester_hooks = None


def init_beta_tester(root_path: Path):
    """Initialize beta tester hooks"""
    global tester_hooks
    tester_hooks = BetaTesterHooks(root_path)
    print("🧪 Beta tester module loaded")
    return tester_hooks
