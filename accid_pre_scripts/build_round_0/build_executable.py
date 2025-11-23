#!/usr/bin/env python3
"""
ACCID PyInstaller Build Script - Production Version
Generates --onedir executables with bundled dependencies
Optimized for Mac (run on macOS to build Mac executable)
"""

import sys
import subprocess
import shutil
from pathlib import Path

def say(msg):
    """Print formatted message"""
    print(f"\n{'='*70}")
    print(msg)
    print('='*70)

def check_requirements():
    """Check if PyInstaller is installed and required files exist."""
    # Check PyInstaller
    try:
        import PyInstaller
        print(f"✓ PyInstaller {PyInstaller.__version__}")
    except ImportError:
        print("❌ PyInstaller not installed")
        print("\nInstall: pip install pyinstaller")
        sys.exit(1)

    # Check app.py
    if not Path("app.py").exists():
        print("❌ app.py not found")
        print("   Run this from ACCID_SINGLE/ folder")
        sys.exit(1)

    print("✓ app.py found")

    # Check required folders
    required_folders = ["templates", "static"]
    for folder in required_folders:
        if not Path(folder).exists():
            print(f"⚠️  Warning: {folder}/ not found (will be created)")
        else:
            print(f"✓ {folder}/ found")

def get_platform_info():
    """Detect platform and set paths."""
    system = sys.platform

    if system == "darwin":
        return "mac", "ACCID", ""
    elif system == "win32":
        return "windows", "ACCID", ".exe"
    elif system.startswith("linux"):
        return "linux", "ACCID", ""
    else:
        print(f"❌ Unsupported platform: {system}")
        sys.exit(1)

def build_executable():
    """Build with PyInstaller using --onedir mode."""

    say("ACCID Build Script - Production Mode")
    check_requirements()
    platform_name, exe_name, exe_ext = get_platform_info()

    # Output paths
    dist_path = Path(f"./executables/{platform_name}")
    work_path = Path(f"./build/{platform_name}")
    spec_path = Path("./build")

    print(f"\n📦 Building for: {platform_name}")
    print(f"   Output: {dist_path}/{exe_name}/")
    print(f"   Mode: --onedir (folder with dependencies)")

    # Clean old builds
    if dist_path.exists():
        print(f"\n🧹 Cleaning old build: {dist_path}")
        shutil.rmtree(dist_path)

    # PyInstaller command
    cmd = [
        "pyinstaller",
        "--onedir",                          # CRITICAL: Folder mode, not single file!
        f"--name={exe_name}",                # Name of executable
        f"--distpath={dist_path}",           # Output to executables/{platform}
        f"--workpath={work_path}",           # Build cache
        f"--specpath={spec_path}",           # .spec file location
        "--clean",                            # Clean cache
        "--noconfirm",                        # Overwrite without asking
        "--console",                          # Keep console visible (change to --windowed for GUI)

        # ============================================================
        # IMPORTANT: Do NOT bundle templates/static
        # They need to stay outside so users can modify them
        # ============================================================
        # We're using --onedir + path going up 3 levels in app.py
        # So templates/ and static/ will be read from ACCID_SINGLE/

        # Hidden imports (uncomment if you get import errors)
        # "--hidden-import=your_module",

        "app.py"                             # Main script
    ]

    say("Running PyInstaller")
    print(f"Command: {' '.join(cmd)}\n")

    try:
        result = subprocess.run(cmd, check=True)
        print("\n✓ PyInstaller completed successfully")
    except subprocess.CalledProcessError as e:
        print(f"\n❌ Build failed with error code {e.returncode}")
        print("\nTroubleshooting:")
        print("  1. Check for import errors in the output above")
        print("  2. Missing modules? Add --hidden-import=module_name")
        print("  3. Check build/{platform_name}/warn-{exe_name}.txt")
        sys.exit(1)

    # Verify output
    exe_path = dist_path / exe_name / f"{exe_name}{exe_ext}"
    internal_path = dist_path / exe_name / "_internal"

    if not exe_path.exists():
        print(f"\n❌ Executable not found: {exe_path}")
        sys.exit(1)

    if not internal_path.exists():
        print(f"\n❌ Dependencies folder not found: {internal_path}")
        sys.exit(1)

    say("✅ Build Successful!")
    print(f"\nExecutable: {exe_path}")
    print(f"\nStructure:")
    print(f"  {dist_path}/{exe_name}/")
    print(f"  ├── {exe_name}{exe_ext}           # Main executable")
    print(f"  └── _internal/                    # Python runtime + dependencies")

    # Make executable on Unix
    if platform_name in ["mac", "linux"]:
        import os
        os.chmod(exe_path, 0o755)
        print(f"\n✓ chmod +x applied to {exe_name}{exe_ext}")

    # Print file sizes
    exe_size_mb = exe_path.stat().st_size / (1024 * 1024)
    total_size = sum(f.stat().st_size for f in (dist_path / exe_name).rglob('*') if f.is_file())
    total_size_mb = total_size / (1024 * 1024)

    print(f"\nSize:")
    print(f"  Executable: {exe_size_mb:.1f} MB")
    print(f"  Total (with dependencies): {total_size_mb:.1f} MB")

    print(f"\n📋 Next Steps:")
    print(f"  1. Test the executable directly:")
    print(f"     {exe_path}")
    print(f"")
    print(f"  2. Create the launcher script (Phase 3)")
    print(f"  3. Create ACCID.app bundle (Phase 4)")
    print(f"  4. Sign with your Developer ID certificate")

    return True

def main():
    """Main build process"""
    try:
        if not build_executable():
            sys.exit(1)

        say("🎉 BUILD COMPLETE!")
        print("\nYour executable is ready to test.")
        print("Remember: templates/ and static/ must be in the same")
        print("folder as executables/ when you distribute.\n")

    except KeyboardInterrupt:
        print("\n\n⚠️  Build cancelled by user")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()
