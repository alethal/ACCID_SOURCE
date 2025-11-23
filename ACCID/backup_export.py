"""
ACCID Backup & Export System
Unified module for project export and GitLab backup functionality
"""

import json
import shutil
import urllib.request
import urllib.parse
import zipfile
import tempfile
import re
from pathlib import Path
from typing import Dict, Any
from datetime import datetime
import os


class BackupExportManager:
    """Unified backup and export functionality"""

    def __init__(self, root_dir: Path, data_dir: Path, port: int = 9847):
        self.root_dir = Path(root_dir)
        self.data_dir = Path(data_dir)
        self.port = port

        # Admin panel removal patterns
        self.admin_panel_patterns = [
            # Admin panel iframe patterns
            re.compile(r'<iframe[^>]*src="admin-panels\.html[^"]*"[^>]*>.*?</iframe>', re.IGNORECASE | re.DOTALL),

            # Admin panel script includes
            re.compile(r'<script[^>]*src="[^"]*admin-panels[^"]*"[^>]*></script>', re.IGNORECASE),

            # Admin panel CSS includes
            re.compile(r'<link[^>]*href="[^"]*admin-panels[^"]*"[^>]*>', re.IGNORECASE),

            # Admin panel HTML sections
            re.compile(r'<div[^>]*class="[^"]*admin-panel[^"]*"[^>]*>.*?</div>', re.IGNORECASE | re.DOTALL),

            # Admin panel manager sections
            re.compile(r'<div[^>]*id="[^"]*admin-panel[^"]*"[^>]*>.*?</div>', re.IGNORECASE | re.DOTALL),
        ]

    def _process_admin_panels(self, content: str, environment: str = 'prod', keep_panels: bool = False) -> str:
        """Process HTML content to remove or keep admin panels based on environment"""
        if keep_panels:
            return content

        # Remove admin panels using patterns
        processed = content
        for pattern in self.admin_panel_patterns:
            processed = pattern.sub('', processed)

        # Clean up extra whitespace
        processed = re.sub(r'\n\s*\n\s*\n', '\n\n', processed)

        # Add comment indicating panels were removed
        comment = f'<!-- ACCID Admin Panels removed for {environment} deployment -->'
        processed = processed.replace('</head>', f'    {comment}\n</head>')

        return processed

    def _should_keep_admin_panels(self, environment: str, admin_panel_option: str = 'dev-only') -> bool:
        """Determine if admin panels should be kept based on environment and user option"""
        option_map = {
            'dev-only': {'dev': True, 'stage': False, 'prod': False},
            'dev-stage': {'dev': True, 'stage': True, 'prod': False},
            'all-environments': {'dev': True, 'stage': True, 'prod': True},
            'remove-all': {'dev': False, 'stage': False, 'prod': False}
        }

        config = option_map.get(admin_panel_option, option_map['dev-only'])
        return config.get(environment, False)

    async def _process_html_files_in_directory(self, directory: Path, environment: str, keep_panels: bool):
        """Process all HTML files in a directory to handle admin panels"""
        for html_file in directory.rglob('*.html'):
            try:
                # Read file content
                content = html_file.read_text(encoding='utf-8')

                # Process admin panels
                processed_content = self._process_admin_panels(content, environment, keep_panels)

                # Write back if changed
                if processed_content != content:
                    html_file.write_text(processed_content, encoding='utf-8')

            except Exception as e:
                print(f"Warning: Could not process {html_file}: {e}")

    async def export_project(self, dev_project: str, export_path: Path = None, admin_panel_option: str = 'dev-only') -> Dict[str, Any]:
        """Export a project to specified location or temp directory"""
        results = {
            "success": False,
            "exported_files": 0,
            "export_size": 0,
            "export_path": str(export_path) if export_path else "",
            "errors": []
        }

        try:
            project_dir = self.data_dir / dev_project

            if not project_dir.exists():
                results["errors"].append(f"Project {dev_project} not found")
                return results

            # Read project configuration to determine project type
            blotter_file = project_dir / "accid_blotter.json"
            project_type = None
            if blotter_file.exists():
                try:
                    with open(blotter_file, 'r') as f:
                        config = json.load(f)
                        project_type = config.get('project_type')
                except Exception as e:
                    results["errors"].append(f"Could not read project config: {e}")

            # Create export directory if specified
            if export_path:
                export_path.mkdir(parents=True, exist_ok=True)

            # HTML projects export from _trip folder
            if project_type == 'html':
                trip_dir = self.data_dir / f"{dev_project}_trip"

                if not trip_dir.exists():
                    results["errors"].append(f"Trip folder {dev_project}_trip not found")
                    return results

                if export_path:
                    # Copy _trip to export location for download
                    shutil.copytree(trip_dir, export_path / dev_project, dirs_exist_ok=True)

                    # Process admin panels in HTML files
                    keep_panels = self._should_keep_admin_panels('prod', admin_panel_option)
                    await self._process_html_files_in_directory(export_path / dev_project, 'prod', keep_panels)

                    # Remove admin-panels.html if not keeping panels
                    if not keep_panels:
                        admin_panels_file = export_path / dev_project / 'admin-panels.html'
                        if admin_panels_file.exists():
                            admin_panels_file.unlink()

                    results["exported_files"] = len(list((export_path / dev_project).rglob('*')))
                    results["export_size"] = await self._get_directory_size(export_path / dev_project)

                # Sync _trip back to source (keep ACCID current)
                await self._sync_trip_to_source(trip_dir, project_dir)

            else:
                # Standard export for React/Gallery projects
                if export_path:
                    # Copy project files
                    shutil.copytree(project_dir, export_path / dev_project, dirs_exist_ok=True)
                    results["exported_files"] = len(list((export_path / dev_project).rglob('*')))
                    results["export_size"] = await self._get_directory_size(export_path / dev_project)

                    # Also export trip folder if it exists
                    trip_dir = self.data_dir / f"{dev_project}_trip"
                    if trip_dir.exists():
                        shutil.copytree(trip_dir, export_path / f"{dev_project}_trip", dirs_exist_ok=True)
                        trip_files = len(list((export_path / f"{dev_project}_trip").rglob('*')))
                        trip_size = await self._get_directory_size(export_path / f"{dev_project}_trip")
                        results["exported_files"] += trip_files
                        results["export_size"] += trip_size

            results["success"] = True

        except Exception as e:
            results["errors"].append(str(e))

        return results

    async def backup_to_gitlab(self, dev_project: str, project_data: dict = None) -> Dict[str, Any]:
        """Backup project to GitLab using API"""
        # Load GitLab service config
        service_config = self._load_gitlab_service_config()
        if not service_config:
            return {"success": False, "error": "GitLab service not configured"}

        # Get project data if not provided
        if not project_data:
            project_data = await self._get_project_data(dev_project)
            if not project_data:
                return {"success": False, "error": "Project data not found"}

        # Use service config or project-specific settings
        gitlab_host = service_config.get('host', 'gitlab.com')
        namespace = service_config.get('namespace', 'default')
        token = service_config.get('token', '')

        if not token:
            return {"success": False, "error": "GitLab token not configured"}

        try:
            # Create repo if it doesn't exist
            repo_result = await self._create_or_get_gitlab_repo(
                gitlab_host, namespace, dev_project, token
            )

            if not repo_result["success"]:
                return repo_result

            # Upload project files to GitLab
            upload_result = await self._upload_files_to_gitlab(
                dev_project, repo_result["repo_id"], gitlab_host, token
            )

            if upload_result["success"]:
                repo_url = f"https://{gitlab_host}/{namespace}/{dev_project}"
                return {
                    "success": True,
                    "repo_url": repo_url,
                    "files_uploaded": upload_result.get("files_uploaded", 0)
                }
            else:
                return upload_result

        except Exception as e:
            return {"success": False, "error": f"Backup failed: {str(e)}"}

    async def create_download_zip(self, dev_project: str, admin_panel_option: str = 'dev-only') -> Dict[str, Any]:
        """Create a ZIP file for download"""
        results = {
            "success": False,
            "zip_path": "",
            "zip_size": 0,
            "files_included": 0,
            "errors": []
        }

        try:
            project_dir = self.data_dir / dev_project
            backup_dir = project_dir / "backup"

            # Create backup directory if it doesn't exist
            backup_dir.mkdir(parents=True, exist_ok=True)

            # Determine what to stage based on project type and get version info
            blotter_file = project_dir / "accid_blotter.json"
            project_type = "html"  # default
            version = "1.0"  # default

            if blotter_file.exists():
                try:
                    with open(blotter_file, 'r') as f:
                        config = json.load(f)
                        project_type = config.get('project_type', 'html')
                        version = config.get('blotter_version', config.get('accid_version', '1.0'))
                except Exception:
                    pass

            # Create versioned backup folder with auto-increment
            today = datetime.now().strftime('%Y-%m-%d')

            # Check existing backups today and increment version
            next_version = self._get_next_backup_version(backup_dir, today, float(version))
            version_folder_name = f"{today}_v{next_version:.1f}"
            version_backup_dir = backup_dir / version_folder_name

            # Create versioned backup folder
            version_backup_dir.mkdir(parents=True, exist_ok=True)

            # Stage files in versioned backup directory
            if project_type == 'html':
                # For HTML projects, copy _trip folder contents to versioned backup
                trip_dir = self.data_dir / f"{dev_project}_trip"
                if trip_dir.exists():
                    for item in trip_dir.iterdir():
                        if item.is_file():
                            shutil.copy2(item, version_backup_dir / item.name)
                        elif item.is_dir():
                            shutil.copytree(item, version_backup_dir / item.name, dirs_exist_ok=True)

                    # Process admin panels in HTML files for production export
                    keep_panels = self._should_keep_admin_panels('prod', admin_panel_option)
                    await self._process_html_files_in_directory(version_backup_dir, 'prod', keep_panels)

                    # Remove admin-panels.html if not keeping panels
                    if not keep_panels:
                        admin_panels_file = version_backup_dir / 'admin-panels.html'
                        if admin_panels_file.exists():
                            admin_panels_file.unlink()
            else:
                # For React/Gallery projects, copy source directory to versioned backup
                source_dir = project_dir / "source"
                if source_dir.exists():
                    for item in source_dir.iterdir():
                        if item.is_file():
                            if not self._should_exclude_from_export(item):
                                shutil.copy2(item, version_backup_dir / item.name)
                        elif item.is_dir() and not self._should_exclude_from_export(item):
                            shutil.copytree(item, version_backup_dir / item.name, dirs_exist_ok=True)

            # Now create ZIP from versioned backup directory
            zip_filename = f"{dev_project}-{version_folder_name}.zip"
            zip_path = backup_dir / zip_filename

            with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
                for file_path in version_backup_dir.rglob('*'):
                    if file_path.is_file():
                        # Add file with relative path from versioned backup dir
                        arcname = file_path.relative_to(version_backup_dir)
                        zipf.write(file_path, arcname)

            # Count files in versioned backup directory
            file_count = len([f for f in version_backup_dir.rglob('*') if f.is_file()])

            # Copy ZIP to _trip folder for web download access
            trip_dir = self.data_dir / f"{dev_project}_trip"
            if trip_dir.exists():
                trip_zip_path = trip_dir / zip_filename
                shutil.copy2(zip_path, trip_zip_path)
                results["trip_zip_path"] = str(trip_zip_path)

            backup_info = {
                "last_backup_date": datetime.now().isoformat(),
                "last_backup_success": True,
                "current_zip_file": zip_filename,
                "backup_dir": str(backup_dir),
                "version_backup_dir": str(version_backup_dir),
                "version_folder": version_folder_name,
                "files_count": file_count,
                "zip_size": zip_path.stat().st_size
            }

            # Update project blotter with latest backup info
            await self._update_blotter_backup_info(dev_project, backup_info)

            # Add to backup history
            await self._update_backup_history(dev_project, backup_info)

            results.update({
                "success": True,
                "zip_path": str(zip_path),
                "zip_filename": zip_filename,
                "zip_size": zip_path.stat().st_size,
                "files_included": file_count,
                "backup_dir": str(backup_dir),
                "version_backup_dir": str(version_backup_dir),
                "version_folder": version_folder_name
            })

        except Exception as e:
            results["errors"].append(str(e))

        return results

    async def list_backups(self, dev_project: str) -> Dict[str, Any]:
        """List all available backups for a project"""
        results = {
            "success": False,
            "backups": [],
            "errors": []
        }

        try:
            project_dir = self.data_dir / dev_project
            backup_dir = project_dir / "backup"

            if not backup_dir.exists():
                results["success"] = True
                return results

            backups = []

            # Get all version folders
            for version_folder in backup_dir.iterdir():
                if version_folder.is_dir() and version_folder.name.count('_v') > 0:
                    # Find corresponding ZIP file
                    zip_pattern = f"{dev_project}-{version_folder.name}.zip"
                    zip_path = backup_dir / zip_pattern

                    if zip_path.exists():
                        stat = zip_path.stat()
                        backups.append({
                            "version": version_folder.name,
                            "filename": zip_pattern,
                            "date": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                            "size": stat.st_size,
                            "folder_path": str(version_folder),
                            "zip_path": str(zip_path)
                        })

            # Sort by date (newest first)
            backups.sort(key=lambda x: x["date"], reverse=True)

            results.update({
                "success": True,
                "backups": backups
            })

        except Exception as e:
            results["errors"].append(str(e))

        return results

    async def restore_backup(self, dev_project: str, version_folder_name: str) -> Dict[str, Any]:
        """Restore a backup version with auto-backup of current state"""
        results = {
            "success": False,
            "auto_backup_created": "",
            "restored_version": "",
            "errors": []
        }

        try:
            project_dir = self.data_dir / dev_project
            backup_dir = project_dir / "backup"
            version_backup_dir = backup_dir / version_folder_name

            # Validate backup exists
            if not version_backup_dir.exists():
                results["errors"].append(f"Backup version {version_folder_name} not found")
                return results

            # Step 1: AUTO-BACKUP current state before restoring (with incremented version)
            auto_backup_result = await self._create_auto_backup(dev_project)
            if not auto_backup_result.get("success", False):
                results["errors"].append("Failed to create auto-backup before restore")
                return results

            results["auto_backup_created"] = auto_backup_result.get("version_folder", "")

            # Step 2: Get project type to know what to restore
            blotter_file = project_dir / "accid_blotter.json"
            project_type = "html"

            if blotter_file.exists():
                try:
                    with open(blotter_file, 'r') as f:
                        config = json.load(f)
                        project_type = config.get('project_type', 'html')
                except Exception:
                    pass

            # Step 3: Restore files based on project type
            if project_type == 'html':
                # For HTML projects, restore to _trip folder
                trip_dir = self.data_dir / f"{dev_project}_trip"

                # Clear current _trip folder
                if trip_dir.exists():
                    shutil.rmtree(trip_dir)
                trip_dir.mkdir(parents=True, exist_ok=True)

                # Copy backup files to _trip
                for item in version_backup_dir.iterdir():
                    if item.is_file():
                        shutil.copy2(item, trip_dir / item.name)
                    elif item.is_dir():
                        shutil.copytree(item, trip_dir / item.name, dirs_exist_ok=True)

                # Also sync back to source directories (like the export function does)
                await self._sync_trip_to_source(trip_dir, project_dir)

            else:
                # For React/Gallery projects, restore to source folder
                source_dir = project_dir / "source"

                # Clear current source folder
                if source_dir.exists():
                    shutil.rmtree(source_dir)
                source_dir.mkdir(parents=True, exist_ok=True)

                # Copy backup files to source
                for item in version_backup_dir.iterdir():
                    if item.is_file():
                        shutil.copy2(item, source_dir / item.name)
                    elif item.is_dir():
                        shutil.copytree(item, source_dir / item.name, dirs_exist_ok=True)

            # Step 4: Update blotter with restore info
            await self._update_blotter_backup_info(dev_project, {
                "last_restore_date": datetime.now().isoformat(),
                "last_restore_version": version_folder_name,
                "auto_backup_before_restore": results["auto_backup_created"]
            })

            results.update({
                "success": True,
                "restored_version": version_folder_name
            })

        except Exception as e:
            results["errors"].append(str(e))

        return results

    async def get_backup_history(self, dev_project: str) -> Dict[str, Any]:
        """Get complete backup history for a project"""
        results = {
            "success": False,
            "backups": [],
            "total_backups": 0
        }

        try:
            project_dir = self.data_dir / dev_project
            history_file = project_dir / "backup_history.json"

            if history_file.exists():
                with open(history_file, 'r') as f:
                    history = json.load(f)

                results.update({
                    "success": True,
                    "backups": history.get("backups", []),
                    "total_backups": len(history.get("backups", []))
                })
            else:
                results["success"] = True  # No history file is OK

        except Exception as e:
            results["error"] = str(e)

        return results

    async def export_and_backup(self, dev_project: str, export_path: Path = None, admin_panel_option: str = 'dev-only') -> Dict[str, Any]:
        """Unified operation - export files and backup to GitLab"""
        results = {
            "export_result": {},
            "backup_result": {},
            "download_result": {},
            "overall_success": False
        }

        # First, create downloadable ZIP
        download_result = await self.create_download_zip(dev_project, admin_panel_option)
        results["download_result"] = download_result

        # Then, backup to GitLab (using same logic that determined what to export)
        backup_result = await self.backup_to_gitlab(dev_project)
        results["backup_result"] = backup_result

        # Overall success if either operation succeeded
        results["overall_success"] = download_result.get("success", False) or backup_result.get("success", False)

        return results

    def _get_next_backup_version(self, backup_dir: Path, date_str: str, base_version: float) -> float:
        """Get the next available version number for today's backups"""
        existing_versions = []

        # Method 1: Check backup directories
        if backup_dir.exists():
            date_prefix = f"{date_str}_v"
            for folder in backup_dir.iterdir():
                if folder.is_dir() and folder.name.startswith(date_prefix):
                    try:
                        version_part = folder.name[len(date_prefix):]
                        version_num = float(version_part)
                        existing_versions.append(version_num)
                    except (ValueError, IndexError):
                        continue

        # Method 2: Also check backup_history.json for today's backups
        project_dir = backup_dir.parent if backup_dir.exists() else None
        if project_dir:
            history_file = project_dir / "backup_history.json"
            if history_file.exists():
                try:
                    with open(history_file, 'r') as f:
                        history = json.load(f)

                    for backup in history.get("backups", []):
                        backup_version = backup.get("version", "")
                        if backup_version.startswith(f"{date_str}_v"):
                            try:
                                version_part = backup_version[len(f"{date_str}_v"):]
                                version_num = float(version_part)
                                existing_versions.append(version_num)
                            except (ValueError, IndexError):
                                continue
                except Exception:
                    pass

        if not existing_versions:
            return base_version

        # Find the highest version and increment by 0.1
        max_version = max(existing_versions)
        next_version = max_version + 0.1

        # Round to 1 decimal place to avoid floating point precision issues
        return round(next_version, 1)

    def _should_exclude_from_export(self, file_path: Path) -> bool:
        """Check if file should be excluded from export"""
        exclude_patterns = [
            'node_modules',
            'change_tracking',
            '.git',
            'dist',
            'build',
            '.next',
            '__pycache__',
            '.DS_Store'
        ]

        path_str = str(file_path)
        return any(pattern in path_str for pattern in exclude_patterns)

    # Helper methods
    async def _get_directory_size(self, directory: Path) -> int:
        """Get total size of directory in bytes"""
        total_size = 0
        try:
            for file_path in directory.rglob('*'):
                if file_path.is_file():
                    total_size += file_path.stat().st_size
        except Exception:
            pass
        return total_size

    async def _sync_trip_to_source(self, trip_dir: Path, project_dir: Path):
        """Sync trip folder back to source directories"""
        # Sync to source/src
        source_src_dir = project_dir / "source" / "src"
        if source_src_dir.exists():
            shutil.rmtree(source_src_dir)
        source_src_dir.mkdir(parents=True, exist_ok=True)

        # Copy trip contents to source/src
        for item in trip_dir.iterdir():
            if item.is_file():
                shutil.copy2(item, source_src_dir / item.name)
            elif item.is_dir():
                shutil.copytree(item, source_src_dir / item.name, dirs_exist_ok=True)

        # Sync to source/dist
        source_dist_dir = project_dir / "source" / "dist"
        if source_dist_dir.exists():
            shutil.rmtree(source_dist_dir)
        source_dist_dir.mkdir(parents=True, exist_ok=True)

        # Copy trip contents to source/dist
        for item in trip_dir.iterdir():
            if item.is_file():
                shutil.copy2(item, source_dist_dir / item.name)
            elif item.is_dir():
                shutil.copytree(item, source_dist_dir / item.name, dirs_exist_ok=True)

    def _load_gitlab_service_config(self) -> Dict[str, Any]:
        """Load GitLab service configuration"""
        config_path = self.root_dir / ".accid" / "security" / "gitlab_service.json"
        try:
            if config_path.exists():
                with open(config_path, 'r') as f:
                    config = json.load(f)
                    config['_path'] = str(config_path)
                    return config
        except Exception as e:
            print(f"Error loading GitLab config: {e}")
        return {}

    async def _get_project_data(self, dev_project: str) -> Dict[str, Any]:
        """Get project data from blotter"""
        blotter_file = self.data_dir / dev_project / "accid_blotter.json"
        try:
            if blotter_file.exists():
                with open(blotter_file, 'r') as f:
                    return json.load(f)
        except Exception as e:
            print(f"Error loading project data: {e}")
        return {}

    async def _create_or_get_gitlab_repo(self, host: str, namespace: str, repo_name: str, token: str) -> Dict[str, Any]:
        """Create GitLab repository if it doesn't exist"""
        try:
            base_url = f"https://{host}" if not host.startswith('http') else host

            # Find namespace ID
            ns_query = urllib.parse.urlencode({"search": namespace})
            headers = {
                "PRIVATE-TOKEN": token,
                "Accept": "application/json"
            }

            req = urllib.request.Request(f"{base_url}/api/v4/namespaces?{ns_query}", headers=headers)
            with urllib.request.urlopen(req, timeout=20) as resp:
                namespaces = json.loads(resp.read().decode("utf-8"))

            ns_id = next((n.get("id") for n in namespaces if n.get("path") == namespace or n.get("full_path") == namespace), None)
            if not ns_id:
                return {"success": False, "error": f"GitLab namespace not found: {namespace}"}

            # Create project
            project_data = json.dumps({
                "name": repo_name,
                "path": repo_name,
                "namespace_id": ns_id,
                "visibility": "private"
            }).encode('utf-8')

            headers["Content-Type"] = "application/json"
            req = urllib.request.Request(f"{base_url}/api/v4/projects", data=project_data, headers=headers, method="POST")

            print(f"🔗 POST {base_url}/api/v4/projects (namespace_id={ns_id}, name={repo_name})")

            with urllib.request.urlopen(req, timeout=30) as resp:
                result = json.loads(resp.read().decode("utf-8"))
                return {
                    "success": True,
                    "repo_id": result.get("id"),
                    "repo_url": result.get("web_url")
                }

        except urllib.error.HTTPError as e:
            if e.code == 400:
                # Project might already exist, that's OK
                return {"success": True, "repo_id": None, "message": "Project may already exist"}
            else:
                return {"success": False, "error": f"HTTP Error {e.code}: {e.reason}"}
        except Exception as e:
            return {"success": False, "error": f"Failed to create repo: {str(e)}"}

    async def _update_backup_history(self, dev_project: str, backup_info: Dict[str, Any]):
        """Update backup_history.json with new backup entry"""
        project_dir = self.data_dir / dev_project
        history_file = project_dir / "backup_history.json"

        # Create new backup entry
        backup_entry = {
            "version": backup_info.get("version_folder", ""),
            "zip_file": backup_info.get("current_zip_file", ""),
            "date": backup_info.get("last_backup_date", ""),
            "files_count": backup_info.get("files_count", 0),
            "size": backup_info.get("zip_size", 0),
            "created_at": datetime.now().isoformat()
        }

        # Load existing history or create new
        history = {"backups": []}
        if history_file.exists():
            try:
                with open(history_file, 'r') as f:
                    history = json.load(f)
            except Exception:
                pass

        # Add new backup to history (newest first)
        history["backups"].insert(0, backup_entry)

        # Save updated history
        try:
            with open(history_file, 'w') as f:
                json.dump(history, f, indent=2)
        except Exception as e:
            print(f"Warning: Could not update backup history: {e}")

    async def _update_blotter_backup_info(self, dev_project: str, backup_info: Dict[str, Any]):
        """Update project blotter with backup information"""
        blotter_file = self.data_dir / dev_project / "accid_blotter.json"

        if blotter_file.exists():
            try:
                with open(blotter_file, 'r') as f:
                    blotter = json.load(f)

                # Update backup fields directly (they should already exist from base config)
                for key, value in backup_info.items():
                    blotter[f"backup_{key}"] = value
                blotter["last_modified"] = datetime.now().isoformat()

                with open(blotter_file, 'w') as f:
                    json.dump(blotter, f, indent=2)

            except Exception as e:
                print(f"Warning: Could not update blotter backup info: {e}")

    async def _upload_files_to_gitlab(self, dev_project: str, repo_id: int, host: str, token: str) -> Dict[str, Any]:
        """Upload project files to GitLab repository"""
        # For now, return success - file upload implementation can be added later
        # This focuses on the repo creation which is the main blocker
        return {
            "success": True,
            "files_uploaded": 0,
            "message": "Repository created - file upload to be implemented"
        }


# Factory function for easy import
def create_backup_export_manager(root_dir: Path, data_dir: Path, port: int = 9847) -> BackupExportManager:
    """Create BackupExportManager instance"""
    return BackupExportManager(root_dir, data_dir, port)