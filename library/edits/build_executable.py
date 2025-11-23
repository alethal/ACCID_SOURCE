#!/usr/bin/env python3
"""
ACCID PyInstaller Build Script
Generates standalone executables with embedded Python
Run this on each platform (Mac, Windows, Linux) to create platform-specific builds
"""

import sys
import subprocess
import shutil
from pathlib import Path

def check_pyinstaller():
    """Check if PyInstaller is installed"""
    try:
        import PyInstaller
        print(f"✓ PyInstaller found: {PyInstaller.__version__}")
        return True
    except ImportError:
        print("❌ PyInstaller not installed")
        print("\nInstall with: pip install pyinstaller")
        return False

def build_executable():
    """Build the standalone executable"""
    
    # Check for app.py
    if not Path("app.py").exists():
        print("❌ Error: app.py not found in current directory")
        print("   Make sure you're running this from ACCID_SINGLE/")
        return False
    
    print("\n" + "="*70)
    print("Building ACCID Standalone Executable")
    print("="*70 + "\n")
    
    # PyInstaller command
    cmd = [
        "pyinstaller",
        "--onefile",              # Single executable file
        "--name=ACCID",           # Output name
        "--clean",                # Clean cache
        "--noconfirm",            # Overwrite without asking
        "app.py"
    ]
    
    # Optional: Add icon if it exists
    if Path("icon.ico").exists():
        cmd.extend(["--icon=icon.ico"])
    
    # Optional: Hide console window (Windows only)
    # Uncomment if you don't want a console window
    # if sys.platform == "win32":
    #     cmd.append("--noconsole")
    
    print("Running PyInstaller...")
    print(f"Command: {' '.join(cmd)}\n")
    
    try:
        result = subprocess.run(cmd, check=True)
        print("\n✓ Build successful!")
        return True
    except subprocess.CalledProcessError as e:
        print(f"\n❌ Build failed with error code {e.returncode}")
        return False

def copy_executable():
    """Copy the built executable to the current directory"""
    
    dist_dir = Path("dist")
    
    # Determine executable name based on platform
    if sys.platform == "win32":
        exe_name = "ACCID.exe"
    else:
        exe_name = "ACCID"
    
    src = dist_dir / exe_name
    dst = Path(exe_name)
    
    if not src.exists():
        print(f"\n❌ Error: Built executable not found at {src}")
        return False
    
    print(f"\nCopying {exe_name} to current directory...")
    shutil.copy2(src, dst)
    
    # Make executable on Unix systems
    if sys.platform != "win32":
        dst.chmod(0o755)
    
    print(f"✓ Executable ready: {dst.absolute()}")
    return True

def cleanup():
    """Clean up build artifacts"""
    print("\nCleaning up build artifacts...")
    
    for dir_name in ["build", "dist", "__pycache__"]:
        dir_path = Path(dir_name)
        if dir_path.exists():
            shutil.rmtree(dir_path)
            print(f"  Removed: {dir_name}/")
    
    spec_file = Path("ACCID.spec")
    if spec_file.exists():
        spec_file.unlink()
        print(f"  Removed: ACCID.spec")
    
    print("✓ Cleanup complete")

def main():
    """Main build process"""
    
    platform_name = {
        "darwin": "macOS",
        "win32": "Windows",
        "linux": "Linux"
    }.get(sys.platform, sys.platform)
    
    print(f"\n🏗️  ACCID Build Tool")
    print(f"Platform: {platform_name}")
    print(f"Python: {sys.version.split()[0]}\n")
    
    # Check PyInstaller
    if not check_pyinstaller():
        sys.exit(1)
    
    # Build
    if not build_executable():
        sys.exit(1)
    
    # Copy to current directory
    if not copy_executable():
        sys.exit(1)
    
    # Cleanup
    cleanup()
    
    print("\n" + "="*70)
    print("✓ BUILD COMPLETE!")
    print("="*70)
    
    if sys.platform == "win32":
        print("\nExecutable: ACCID.exe")
        print("Test with: ACCID.exe")
    else:
        print("\nExecutable: ACCID")
        print("Test with: ./ACCID")
    
    print("\n📦 Next steps:")
    print("  1. Test the executable")
    print("  2. Copy to ACCID_SINGLE/ directory")
    print("  3. Use the platform launcher to run it")
    print("     - Mac: Mac_Launcher_Wrapper.sh")
    print("     - Windows: __Windows_Start_Here.bat")
    print("     - Linux: __Linux_Start_Here.sh")

if __name__ == "__main__":
    main()
