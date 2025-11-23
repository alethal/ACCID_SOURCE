#!/usr/bin/env python3
"""
ACCID Utilities System
Common utility functions for ACCID operations
"""

import asyncio
import json
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Optional, Tuple
import os
import logging

class ACCIDUtilities:
    def __init__(self, code_root: Path, data_root: Path):
        self.code_root = code_root
        self.data_root = data_root
        self.data_dir = data_root / "data"
        self.ssh_dir = Path.home() / ".ssh"

    async def cleanup_ssh_keys(self, project_name: Optional[str] = None) -> Dict:
        """Clean up SSH keys for a project or all projects"""
        results = {
            "cleaned_keys": 0,
            "cleaned_configs": 0,
            "errors": []
        }

        try:
            if project_name:
                # Clean specific project keys
                pattern = f"*{project_name}*"
                results["cleaned_keys"] = await self._remove_ssh_files(pattern)
            else:
                # Clean all ACCID-related keys
                pattern = "*accid*"
                results["cleaned_keys"] = await self._remove_ssh_files(pattern)

            # Clean SSH config entries
            results["cleaned_configs"] = await self._clean_ssh_config(project_name)

        except Exception as e:
            results["errors"].append(str(e))

        return results

    async def _remove_ssh_files(self, pattern: str) -> int:
        """Remove SSH files matching pattern"""
        removed_count = 0

        if not self.ssh_dir.exists():
            return 0

        # Remove private keys
        for key_file in self.ssh_dir.glob(pattern):
            if key_file.is_file() and not key_file.name.endswith('.pub'):
                key_file.unlink()
                removed_count += 1

        # Remove public keys
        for pub_file in self.ssh_dir.glob(f"{pattern}.pub"):
            if pub_file.is_file():
                pub_file.unlink()
                removed_count += 1

        return removed_count

    async def _clean_ssh_config(self, project_name: Optional[str] = None) -> int:
        """Clean SSH config entries"""
        config_file = self.ssh_dir / "config"

        if not config_file.exists():
            return 0

        try:
            content = config_file.read_text()
            lines = content.split('\n')
            cleaned_lines = []
            skip_block = False
            cleaned_count = 0

            for line in lines:
                if line.strip().startswith('Host '):
                    # Check if this is an ACCID host
                    if project_name and project_name in line:
                        skip_block = True
                        cleaned_count += 1
                    elif not project_name and 'accid' in line.lower():
                        skip_block = True
                        cleaned_count += 1
                    else:
                        skip_block = False
                        cleaned_lines.append(line)
                elif skip_block and (line.strip() == '' or line.startswith('Host ')):
                    skip_block = False
                    if line.startswith('Host '):
                        cleaned_lines.append(line)
                elif not skip_block:
                    cleaned_lines.append(line)

            # Write back cleaned config
            config_file.write_text('\n'.join(cleaned_lines))
            return cleaned_count

        except Exception as e:
            logging.error(f"Error cleaning SSH config: {e}")
            return 0

    async def cleanup_demo_projects(self) -> Dict:
        """Clean up demo/test projects"""
        results = {
            "removed_projects": 0,
            "removed_trips": 0,
            "freed_space": 0,
            "errors": []
        }

        try:
            if not self.data_dir.exists():
                return results

            demo_patterns = ['demo', 'test', 'sample', 'example', 'temp']

            for project_dir in self.data_dir.iterdir():
                if project_dir.is_dir():
                    project_name = project_dir.name.lower()

                    # Check if it's a demo project
                    is_demo = any(pattern in project_name for pattern in demo_patterns)

                    # Check if it's a trip folder
                    is_trip = project_name.endswith('_trip')

                    if is_demo:
                        if is_trip:
                            # Calculate size before removal
                            size = await self._get_directory_size(project_dir)
                            results["freed_space"] += size

                            # Remove trip folder
                            shutil.rmtree(project_dir)
                            results["removed_trips"] += 1
                        else:
                            # Calculate size before removal
                            size = await self._get_directory_size(project_dir)
                            results["freed_space"] += size

                            # Remove project folder
                            shutil.rmtree(project_dir)
                            results["removed_projects"] += 1

                            # Also remove corresponding trip folder if it exists
                            trip_dir = self.data_dir / f"{project_dir.name}_trip"
                            if trip_dir.exists():
                                trip_size = await self._get_directory_size(trip_dir)
                                results["freed_space"] += trip_size
                                shutil.rmtree(trip_dir)
                                results["removed_trips"] += 1

        except Exception as e:
            results["errors"].append(str(e))

        return results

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

    async def export_project(self, project_name: str, export_path: Path) -> Dict:
        """Export a project to a specified location"""
        results = {
            "success": False,
            "exported_files": 0,
            "export_size": 0,
            "export_path": str(export_path),
            "errors": []
        }

        try:
            project_dir = self.data_dir / project_name

            if not project_dir.exists():
                results["errors"].append(f"Project {project_name} not found")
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

            # Create export directory
            export_path.mkdir(parents=True, exist_ok=True)

            # HTML projects need special handling
            if project_type == 'html':
                trip_dir = self.data_dir / f"{project_name}_trip"

                if not trip_dir.exists():
                    results["errors"].append(f"Trip folder {project_name}_trip not found")
                    return results

                # For HTML projects:
                # 1. Copy _trip to export location (clean files for user)
                shutil.copytree(trip_dir, export_path / project_name, dirs_exist_ok=True)
                results["exported_files"] = len(list((export_path / project_name).rglob('*')))
                results["export_size"] = await self._get_directory_size(export_path / project_name)

                # 2. Sync _trip back to source/src (keep ACCID current)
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

                # 3. Sync _trip back to source/dist (keep ACCID current)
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

            else:
                # Standard export for non-HTML projects
                # Copy project files
                if project_dir.is_dir():
                    shutil.copytree(project_dir, export_path / project_name, dirs_exist_ok=True)
                    results["exported_files"] = len(list((export_path / project_name).rglob('*')))
                    results["export_size"] = await self._get_directory_size(export_path / project_name)

                # Also export trip folder if it exists
                trip_dir = self.data_dir / f"{project_name}_trip"
                if trip_dir.exists():
                    shutil.copytree(trip_dir, export_path / f"{project_name}_trip", dirs_exist_ok=True)
                    trip_files = len(list((export_path / f"{project_name}_trip").rglob('*')))
                    trip_size = await self._get_directory_size(export_path / f"{project_name}_trip")
                    results["exported_files"] += trip_files
                    results["export_size"] += trip_size

            results["success"] = True

        except Exception as e:
            results["errors"].append(str(e))

        return results

    async def get_system_info(self) -> Dict:
        """Get system information for diagnostics"""
        info = {
            "platform": sys.platform,
            "python_version": f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}",
            "accid_code_root": str(self.code_root),
            "accid_data_root": str(self.data_root),
            "data_directory": str(self.data_dir),
            "projects_count": 0,
            "trips_count": 0,
            "total_size": 0,
            "available_commands": {},
            "ssh_keys_count": 0
        }

        try:
            # Count projects and trips
            if self.data_dir.exists():
                for item in self.data_dir.iterdir():
                    if item.is_dir():
                        if item.name.endswith('_trip'):
                            info["trips_count"] += 1
                        else:
                            info["projects_count"] += 1
                        info["total_size"] += await self._get_directory_size(item)

            # Check available commands
            commands = ["node", "npm", "git", "ssh", "ssh-keygen"]
            for cmd in commands:
                info["available_commands"][cmd] = shutil.which(cmd) is not None

            # Count SSH keys
            if self.ssh_dir.exists():
                info["ssh_keys_count"] = len(list(self.ssh_dir.glob("*.pub")))

        except Exception as e:
            info["error"] = str(e)

        return info

    async def run_command(self, command: str, cwd: Optional[Path] = None) -> Tuple[bool, str]:
        """Run a shell command and return success status and output"""
        try:
            process = await asyncio.create_subprocess_shell(
                command,
                cwd=cwd or self.code_root,  # Default to CODE_ROOT for build scripts
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT
            )

            stdout, _ = await process.communicate()
            output = stdout.decode() if stdout else ""

            return process.returncode == 0, output

        except Exception as e:
            return False, str(e)

    def format_size(self, size_bytes: int) -> str:
        """Format bytes to human readable size"""
        for unit in ['B', 'KB', 'MB', 'GB']:
            if size_bytes < 1024.0:
                return f"{size_bytes:.1f} {unit}"
            size_bytes /= 1024.0
        return f"{size_bytes:.1f} TB"

# CLI interface for utilities
if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="ACCID Utilities")
    parser.add_argument("action", choices=["cleanup-ssh", "cleanup-demo", "export", "info"])
    parser.add_argument("--project", help="Project name for specific operations")
    parser.add_argument("--export-path", help="Export path for project export")

    args = parser.parse_args()

    #accid_root = Path(__file__).parent
    utils = ACCIDUtilities(CODE_ROOT, DATA_ROOT)

    async def main():
        if args.action == "cleanup-ssh":
            result = await utils.cleanup_ssh_keys(args.project)
            print(f"🔑 Cleaned {result['cleaned_keys']} SSH keys")
            print(f"📝 Cleaned {result['cleaned_configs']} SSH config entries")
            if result['errors']:
                print(f"❌ Errors: {', '.join(result['errors'])}")

        elif args.action == "cleanup-demo":
            result = await utils.cleanup_demo_projects()
            print(f"🗑️ Removed {result['removed_projects']} demo projects")
            print(f"🗑️ Removed {result['removed_trips']} trip folders")
            print(f"💾 Freed {utils.format_size(result['freed_space'])} of space")
            if result['errors']:
                print(f"❌ Errors: {', '.join(result['errors'])}")

        elif args.action == "export":
            if not args.project or not args.export_path:
                print("❌ Export requires --project and --export-path")
                return

            export_path = Path(args.export_path)
            result = await utils.export_project(args.project, export_path)

            if result['success']:
                print(f"✅ Exported {result['exported_files']} files")
                print(f"📦 Export size: {utils.format_size(result['export_size'])}")
                print(f"📁 Location: {result['export_path']}")
            else:
                print(f"❌ Export failed: {', '.join(result['errors'])}")

        elif args.action == "info":
            info = await utils.get_system_info()
            print("🖥️ ACCID System Information")
            print("=" * 30)
            print(f"Platform: {info['platform']}")
            print(f"Python: {info['python_version']}")
            print(f"ACCID Root: {info['accid_root']}")
            print(f"Projects: {info['projects_count']}")
            print(f"Trip Deployments: {info['trips_count']}")
            print(f"Total Size: {utils.format_size(info['total_size'])}")
            print(f"SSH Keys: {info['ssh_keys_count']}")
            print("\nAvailable Commands:")
            for cmd, available in info['available_commands'].items():
                status = "✅" if available else "❌"
                print(f"  {status} {cmd}")

    asyncio.run(main())
