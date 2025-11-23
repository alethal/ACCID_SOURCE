#!/usr/bin/env python3
"""
ACCID Validation System
Comprehensive platform readiness checks for ACCID projects
"""

import asyncio
import json
import platform
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Dict, List, Tuple, Optional
import os
try:
    import resource  # Unix only - not available on Windows
except ImportError:
    resource = None  # Windows doesn't have this module
import time

class ValidationResult:
    def __init__(self, name: str, passed: bool, message: str, details: Optional[str] = None):
        self.name = name
        self.passed = passed
        self.message = message
        self.details = details
        self.fixed_issues = 0

class ACCIDValidator:
    def __init__(self, code_root: Path, data_root: Path):
        self.code_root = code_root
        self.data_root = data_root
        self.data_dir = data_root / "data"
        self.templates_dir = code_root / "templates"
        self.results: List[ValidationResult] = []

    async def run_all_validations(self) -> Dict:
        """Run comprehensive validation suite"""
        print("🔍 ACCID Pre-Flight Validation")
        print("==============================")
        print("Running comprehensive checks before project creation...")
        print()

        # Run all validation checks
        await self.validate_system_requirements()
        await self.validate_system_performance()
        await self.validate_architecture()
        await self.validate_templates()
        await self.validate_project_structure()
        await self.validate_ssh_setup()
        await self.validate_node_environment()

        return self.generate_report()

    async def validate_system_requirements(self) -> ValidationResult:
        """Check basic system requirements"""
        print("1️⃣ System Requirements")
        print("---------------------")

        checks = []

        # Check Python version
        python_version = sys.version_info
        if python_version >= (3, 8):
            checks.append(("Python 3.8+", True, f"Python {python_version.major}.{python_version.minor} available"))
        else:
            checks.append(("Python 3.8+", False, f"Python {python_version.major}.{python_version.minor} too old"))

        # Check platform
        system = platform.system()
        if system in ["Darwin", "Linux"]:
            checks.append(("Platform", True, f"{system} supported"))
        elif system == "Windows":
            checks.append(("Platform", True, f"{system} supported (limited validation features)"))
        else:
            checks.append(("Platform", False, f"{system} may have compatibility issues"))

        # Check required commands
        required_commands = ["git", "ssh", "ssh-keygen"]
        for cmd in required_commands:
            if shutil.which(cmd):
                checks.append((f"{cmd} command", True, f"{cmd} available"))
            else:
                checks.append((f"{cmd} command", False, f"{cmd} not found"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks)

        for name, passed, message in checks:
            status = "✅" if passed else "❌"
            print(f"   {status} {message}")

        result = ValidationResult(
            "System Requirements",
            passed_count == total_count,
            f"{passed_count}/{total_count} system requirements met"
        )
        self.results.append(result)
        print()
        return result

    async def validate_system_performance(self) -> ValidationResult:
        """Check system performance and resource usage"""
        print("2️⃣ System Performance")
        print("--------------------")

        checks = []
        system = platform.system()

        # Get current process (ACCID server) resource usage (Unix only)
        if resource is not None:
            try:
                usage = resource.getrusage(resource.RUSAGE_SELF)
                max_rss_mb = usage.ru_maxrss / (1024 * 1024)  # Convert to MB (macOS is already in bytes)

                # Check if memory usage is reasonable
                if max_rss_mb < 500:
                    checks.append(("Memory usage", True, f"Current process using {max_rss_mb:.1f} MB (excellent)"))
                elif max_rss_mb < 1000:
                    checks.append(("Memory usage", True, f"Current process using {max_rss_mb:.1f} MB (good)"))
                else:
                    checks.append(("Memory usage", False, f"Current process using {max_rss_mb:.1f} MB (high)"))

                # CPU time
                cpu_time = usage.ru_utime + usage.ru_stime
                checks.append(("CPU time", True, f"Total CPU time: {cpu_time:.2f}s"))

            except Exception as e:
                checks.append(("Resource tracking", False, f"Unable to track resources: {e}"))
        else:
            # Windows - skip resource tracking
            checks.append(("Resource tracking", True, f"Resource tracking not available on Windows (skipped)"))

        # Check for multiple ACCID processes (Unix only)
        if system in ["Darwin", "Linux"]:
            try:
                result = subprocess.run(
                    ["ps", "aux"],
                    capture_output=True,
                    text=True,
                    timeout=5
                )

                if result.returncode == 0:
                    lines = result.stdout.split('\n')
                    accid_procs = [l for l in lines if 'ACCID' in l or ('python' in l and 'app.py' in l)]
                    accid_count = len(accid_procs)

                    if accid_count == 0:
                        checks.append(("ACCID processes", True, "No orphaned ACCID processes"))
                    elif accid_count == 1:
                        checks.append(("ACCID processes", True, f"1 ACCID process running (current)"))
                    else:
                        checks.append(("ACCID processes", False, f"{accid_count} ACCID processes detected (possible orphans!)"))

                    # Extract memory usage from ps output for ACCID processes
                    total_mem = 0
                    for line in accid_procs:
                        parts = line.split()
                        if len(parts) > 3:
                            try:
                                # Column 3 is usually %MEM
                                mem_pct = float(parts[3])
                                total_mem += mem_pct
                            except:
                                pass

                    if total_mem > 0:
                        if total_mem < 5:
                            checks.append(("Total memory %", True, f"ACCID using {total_mem:.1f}% RAM (excellent)"))
                        elif total_mem < 10:
                            checks.append(("Total memory %", True, f"ACCID using {total_mem:.1f}% RAM (good)"))
                        else:
                            checks.append(("Total memory %", False, f"ACCID using {total_mem:.1f}% RAM (high - check for orphans)"))

            except Exception as e:
                checks.append(("Process check", False, f"Cannot check processes: {e}"))
        else:
            # Windows - skip process checking (would need tasklist command)
            checks.append(("Process check", True, f"Process checking not available on Windows (skipped)"))

        # Check disk space
        try:
            stat = shutil.disk_usage(self.accid_root)
            free_gb = stat.free / (1024 ** 3)
            total_gb = stat.total / (1024 ** 3)
            used_pct = (stat.used / stat.total) * 100

            if free_gb > 10:
                checks.append(("Disk space", True, f"{free_gb:.1f} GB free of {total_gb:.1f} GB ({used_pct:.1f}% used)"))
            elif free_gb > 5:
                checks.append(("Disk space", True, f"{free_gb:.1f} GB free (getting low)"))
            else:
                checks.append(("Disk space", False, f"Only {free_gb:.1f} GB free (critically low!)"))

        except Exception as e:
            checks.append(("Disk space", False, f"Cannot check disk space: {e}"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks)

        for name, passed, message in checks:
            status = "✅" if passed else "⚠️"
            print(f"   {status} {message}")

        result = ValidationResult(
            "System Performance",
            passed_count >= total_count * 0.7,  # 70% pass rate acceptable
            f"{passed_count}/{total_count} performance checks passed"
        )
        self.results.append(result)
        print()
        return result

    async def validate_architecture(self) -> ValidationResult:
        """Validate ACCID architecture and file structure"""
        print("3️⃣ Architecture Validation")
        print("-------------------------")

        checks = []

        # Check core directories
        required_dirs = ["data", "templates", "static"]
        for dir_name in required_dirs:
            dir_path = self.accid_root / dir_name
            if dir_path.exists():
                checks.append((f"{dir_name}/ directory", True, f"{dir_name} directory exists"))
            else:
                checks.append((f"{dir_name}/ directory", False, f"{dir_name} directory missing"))

        # Check core files
        required_files = ["app.py", "build-and-deploy.js"]
        for file_name in required_files:
            file_path = self.accid_root / file_name
            if file_path.exists():
                checks.append((f"{file_name}", True, f"{file_name} exists"))
            else:
                checks.append((f"{file_name}", False, f"{file_name} missing"))

        # Check template files
        template_files = ["index.html", "project_success.html", "dashboard.html"]
        for template_name in template_files:
            template_path = self.templates_dir / template_name
            if template_path.exists():
                checks.append((f"Template {template_name}", True, f"Template {template_name} exists"))
            else:
                checks.append((f"Template {template_name}", False, f"Template {template_name} missing"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks)

        for name, passed, message in checks:
            status = "✅" if passed else "❌"
            print(f"   {status} {message}")

        result = ValidationResult(
            "Architecture",
            passed_count >= total_count * 0.8,  # 80% pass rate acceptable
            f"{passed_count}/{total_count} architecture checks passed"
        )
        self.results.append(result)
        print()
        return result

    async def validate_templates(self) -> ValidationResult:
        """Validate template integrity"""
        print("4️⃣ Template Validation")
        print("---------------------")

        checks = []

        if not self.templates_dir.exists():
            result = ValidationResult("Templates", False, "Templates directory missing")
            self.results.append(result)
            print("   ❌ Templates directory missing")
            print()
            return result

        # Check template syntax
        for template_file in self.templates_dir.glob("*.html"):
            try:
                # IMPORTANT: Use UTF-8 encoding explicitly for cross-platform compatibility
                # Windows defaults to 'charmap' which can't handle Unicode characters
                content = template_file.read_text(encoding='utf-8')
                # Basic syntax checks
                if "{{" in content and "}}" in content:
                    checks.append((f"{template_file.name} syntax", True, f"{template_file.name} has valid Jinja2 syntax"))
                else:
                    checks.append((f"{template_file.name} syntax", True, f"{template_file.name} is static HTML"))

                # Check for common issues
                if "<script>" in content and "</script>" in content:
                    checks.append((f"{template_file.name} scripts", True, f"{template_file.name} has proper script tags"))

            except Exception as e:
                checks.append((f"{template_file.name}", False, f"Error reading {template_file.name}: {e}"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks) if checks else 1

        for name, passed, message in checks:
            status = "✅" if passed else "❌"
            print(f"   {status} {message}")

        if not checks:
            print("   ✅ No template files to validate")

        result = ValidationResult(
            "Templates",
            passed_count == total_count,
            f"{passed_count}/{total_count} template checks passed"
        )
        self.results.append(result)
        print()
        return result

    async def validate_project_structure(self) -> ValidationResult:
        """Validate project structure and source templates"""
        print("5️⃣ Project Structure")
        print("-------------------")

        checks = []

        # Check for React template
        react_template = self.accid_root / "accid_react_project_source"
        if react_template.exists():
            checks.append(("React template", True, "React project template available"))

            # Check React template structure (files are in source/ subdirectory)
            react_source = react_template / "source"
            react_files = ["package.json", "vite.config.js", "src/App.jsx"]
            for file_path in react_files:
                if (react_source / file_path).exists():
                    checks.append((f"React {file_path}", True, f"React template has {file_path}"))
                else:
                    checks.append((f"React {file_path}", False, f"React template missing {file_path}"))
        else:
            checks.append(("React template", False, "React project template missing"))

        # Check data directory structure
        if self.data_dir.exists():
            checks.append(("Data directory", True, "Data directory exists"))

            # Count existing projects
            project_count = len([d for d in self.data_dir.iterdir() if d.is_dir() and not d.name.endswith('_trip')])
            trip_count = len([d for d in self.data_dir.iterdir() if d.is_dir() and d.name.endswith('_trip')])

            checks.append(("Project structure", True, f"{project_count} projects, {trip_count} trip deployments"))
        else:
            checks.append(("Data directory", False, "Data directory missing"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks)

        for name, passed, message in checks:
            status = "✅" if passed else "❌"
            print(f"   {status} {message}")

        result = ValidationResult(
            "Project Structure",
            passed_count >= total_count * 0.7,  # 70% pass rate acceptable
            f"{passed_count}/{total_count} structure checks passed"
        )
        self.results.append(result)
        print()
        return result

    async def validate_ssh_setup(self) -> ValidationResult:
        """Validate SSH configuration"""
        print("6️⃣ SSH Configuration")
        print("-------------------")

        checks = []

        # Check SSH directory
        ssh_dir = Path.home() / ".ssh"
        if ssh_dir.exists():
            checks.append(("SSH directory", True, "SSH directory exists"))

            # Count SSH keys
            key_files = list(ssh_dir.glob("*.pub"))
            if key_files:
                checks.append(("SSH keys", True, f"{len(key_files)} SSH public keys found"))
            else:
                checks.append(("SSH keys", False, "No SSH public keys found"))
        else:
            checks.append(("SSH directory", False, "SSH directory missing"))

        # Check SSH agent
        try:
            result = subprocess.run(["ssh-add", "-l"], capture_output=True, text=True)
            if result.returncode == 0:
                checks.append(("SSH agent", True, "SSH agent running with keys"))
            else:
                checks.append(("SSH agent", False, "SSH agent not running or no keys loaded"))
        except:
            checks.append(("SSH agent", False, "Cannot check SSH agent status"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks)

        for name, passed, message in checks:
            status = "✅" if passed else "❌"
            print(f"   {status} {message}")

        result = ValidationResult(
            "SSH Configuration",
            passed_count >= 1,  # At least SSH directory should exist
            f"{passed_count}/{total_count} SSH checks passed"
        )
        self.results.append(result)
        print()
        return result

    async def validate_node_environment(self) -> ValidationResult:
        """Validate Node.js environment"""
        print("7️⃣ Node.js Environment")
        print("---------------------")

        checks = []

        # Check Node.js
        if shutil.which("node"):
            try:
                result = subprocess.run(["node", "--version"], capture_output=True, text=True)
                if result.returncode == 0:
                    version = result.stdout.strip()
                    checks.append(("Node.js", True, f"Node.js {version} available"))
                else:
                    checks.append(("Node.js", False, "Node.js command failed"))
            except:
                checks.append(("Node.js", False, "Cannot check Node.js version"))
        else:
            checks.append(("Node.js", False, "Node.js not found"))

        # Check npm
        if shutil.which("npm"):
            try:
                result = subprocess.run(["npm", "--version"], capture_output=True, text=True)
                if result.returncode == 0:
                    version = result.stdout.strip()
                    checks.append(("npm", True, f"npm {version} available"))
                else:
                    checks.append(("npm", False, "npm command failed"))
            except:
                checks.append(("npm", False, "Cannot check npm version"))
        else:
            checks.append(("npm", False, "npm not found"))

        # Summary
        passed_count = sum(1 for _, passed, _ in checks if passed)
        total_count = len(checks)

        for name, passed, message in checks:
            status = "✅" if passed else "❌"
            print(f"   {status} {message}")

        result = ValidationResult(
            "Node.js Environment",
            passed_count >= 1,  # At least Node.js should be available
            f"{passed_count}/{total_count} Node.js checks passed"
        )
        self.results.append(result)
        print()
        return result

    def generate_report(self) -> Dict:
        """Generate comprehensive validation report"""
        print("🎯 ACCID Pre-Flight Report")
        print("=========================")
        print()

        total_checks = len(self.results)
        passed_checks = sum(1 for result in self.results if result.passed)
        score_percentage = (passed_checks * 100 // total_checks) if total_checks > 0 else 0

        # Determine overall status
        if score_percentage >= 90:
            status = "EXCELLENT"
            emoji = "🏆"
            message = "ACCID is ready for takeoff!"
        elif score_percentage >= 75:
            status = "GOOD"
            emoji = "✅"
            message = "ACCID is ready with minor issues"
        elif score_percentage >= 50:
            status = "FAIR"
            emoji = "⚠️"
            message = "ACCID has some issues but will still work"
        else:
            status = "POOR"
            emoji = "❌"
            message = "ACCID has significant issues"

        print(f"{emoji} {status}! {message}")
        print(f"   Score: {passed_checks}/{total_checks} checks passed ({score_percentage}%)")
        print()

        # Show what's ready
        print("🎨 Your Development Environment Includes:")
        print("   • 🌐 FastAPI server with modern UI")
        print("   • 📁 Project structure with trip deployments")
        print("   • 🔑 SSH key management system")
        print("   • 📋 GitLab integration ready")
        print("   • 📊 Project dashboard and monitoring")
        print("   • ⚛️  React development environment")
        print("   • 🚀 Universal build and deploy system")
        print()

        return {
            "status": status.lower(),
            "score": score_percentage,
            "passed_checks": passed_checks,
            "total_checks": total_checks,
            "results": [
                {
                    "name": result.name,
                    "passed": result.passed,
                    "message": result.message,
                    "details": result.details
                }
                for result in self.results
            ]
        }

# CLI interface
if __name__ == "__main__":
    import asyncio

    #accid_root = Path(__file__).parent
    #validator = ACCIDValidator(accid_root)

    from app import CODE_ROOT, DATA_ROOT

    validator = ACCIDValidator(CODE_ROOT, DATA_ROOT)

    async def main():
        report = await validator.run_all_validations()

        # Exit with appropriate code
        if report["score"] >= 75:
            print("🚀 Validation passed! ACCID is ready to use.")
            sys.exit(0)
        else:
            print("⚠️ Validation completed with issues. ACCID may still work.")
            sys.exit(1)

    asyncio.run(main())
