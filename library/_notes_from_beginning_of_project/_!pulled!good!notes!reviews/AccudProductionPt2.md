Good news - PyInstaller is a **solid choice** and should work with minimal changes to your codebase, but there are important differences you need to understand[1][2].

## PyInstaller vs System Python: Key Differences

PyInstaller bundles your Python application and all dependencies into a standalone executable that **doesn't require Python to be installed**[3][4]. However, this creates several critical differences from your old system:

### Runtime Environment Changes

**Path Resolution:** The biggest issue you'll face is that PyInstaller executables run from a **temporary directory** when launched, not from where the executable sits[5][6]. Your old scripts assumed they ran from a predictable location, but PyInstaller extracts files to a temp location first[2].

Looking at your production script, you're already handling this correctly with:
```bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ACCID_DIR="$SCRIPT_DIR/ACCID_SINGLE"
ACCID_EXEC="$ACCID_DIR/executables/mac/ACCID"
```

However, inside your **Python code**, you'll need to update any path references[7]:

```python
import sys
import os

# OLD way (won't work with PyInstaller):
# base_path = os.path.dirname(__file__)

# NEW way (works with both development and PyInstaller):
if getattr(sys, 'frozen', False):
    # Running as PyInstaller bundle
    base_path = sys._MEIPASS
else:
    # Running in normal Python
    base_path = os.path.dirname(__file__)
```

### Changes You'll Need to Make

**Environment Variables:** Your launcher exports `PORT` and `DEV_MODE` - these will work, but make sure your PyInstaller executable reads them[8]:
```python
PORT = os.getenv('PORT', '9847')
DEV_MODE = os.getenv('DEV_MODE', 'false')
```

**Data Files:** Any templates, static files, `.env` files, or data your app needs must be explicitly bundled[9][10]. Update your PyInstaller spec file:
```python
a = Analysis(['app.py'],
    datas=[
        ('templates', 'templates'),
        ('static', 'static'),
        ('.env', '.'),  # if you have default configs
    ],
    # ... other settings
)
```

**File I/O:** If your app writes files (logs, generated projects, etc.), it **cannot write** to the bundled directory[11]. Your script already handles this well by using `ACCID_DIR/data` which is outside the executable[8].

## macOS Distribution: .app vs .dmg

For your use case, an **.app bundle is better**[12][13]. Here's why:

### .app Bundle Advantages
- Users double-click and it runs immediately[12]
- Simpler installation (just drag to Applications)[12]
- Developer ID signing works the same way[14]
- Your wrapper script approach fits perfectly[8]

### .dmg is Overkill Unless You Need
- Custom backgrounds/license agreements[12]
- Multiple files to organize[12]
- Professional installer presentation[14]

Your current approach is actually **ideal**: Your wrapper script (`Mac_Launcher_Wrapper_PRODUCTION.sh`) becomes the app bundle's launch script, removing quarantine attributes and calling the PyInstaller executable[8][15].

## Making Your Launch Script Work with PyInstaller

Your production script looks **almost ready**, but verify these points:

### Script Structure (Already Good)
Your script correctly:
- Removes quarantine attributes[8]
- Sets executable permissions[8]
- Changes to the correct directory before launching[8]
- Handles .env loading[8]
- Manages PIDs and graceful shutdown[8]

### Critical Update Needed
In your Python application code (not the shell script), add path handling:

```python
# At the top of your app.py or main entry point
import sys
import os

def get_base_path():
    """Get base path, works in development and PyInstaller bundle."""
    if getattr(sys, 'frozen', False):
        # PyInstaller bundle - use _MEIPASS for bundled files
        bundle_dir = sys._MEIPASS
        # But use actual executable location for data/output
        exec_dir = os.path.dirname(sys.executable)
        return exec_dir  # For .env, data folder, outputs
    else:
        return os.path.dirname(os.path.abspath(__file__))

BASE_DIR = get_base_path()
```

### Your Specific Files

**Mac_Launcher_Wrapper_PRODUCTION.sh** - This is perfect as-is. It will work with PyInstaller[8].

**OLD scripts** - These searched for Python installations and created venvs[16][15]. You're right to abandon this approach - it was invasive and unreliable.

## Potential Issues to Watch For

**Multiprocessing:** If your app uses `multiprocessing`, you must add `freeze_support()` at the entry point[17]:
```python
from multiprocessing import freeze_support

if __name__ == '__main__':
    freeze_support()  # Required for PyInstaller
    # ... rest of your code
```

**Hidden Imports:** If you use dynamic imports or plugins, PyInstaller might miss them. Add to your spec file[9]:
```python
a = Analysis(['app.py'],
    hiddenimports=['module1', 'module2'],
)
```

**Dynamic Library Loading:** If your app loads libraries at runtime, bundle them explicitly[9]:
```python
a = Analysis(['app.py'],
    binaries=[('/path/to/library.dylib', '.')],
)
```

## Creating the .app Bundle

To create `ACCID.app` with your wrapper as the launcher:

1. Build with PyInstaller: `pyinstaller --onedir your_app.spec`
2. Create app bundle structure manually or use `--windowed` flag
3. Place your wrapper script as the main executable
4. Sign with your Developer ID: `codesign --deep --force --verify --verbose --sign "Developer ID Application: YOUR NAME" ACCID.app`

## Bottom Line

This is **NOT your 5th false start** - PyInstaller is the right choice[1][18]. Your launcher script is excellent and ready to go[8]. The main changes needed are:

1. Update Python code to handle PyInstaller's `sys._MEIPASS` for bundled files
2. Explicitly declare data files in your PyInstaller spec
3. Ensure file writes go to external directories (which you already do)
4. Test the complete flow: wrapper → PyInstaller executable → browser launch

You're very close to the finish line[8][1][3].

Sources
[1] What PyInstaller Does and How It Does It https://pyinstaller.org/en/stable/operating-mode.html
[2] Advanced Topics — PyInstaller 6.16.0 documentation https://pyinstaller.org/en/stable/advanced-topics.html
[3] Does executable file created using pyinstaller require Python and ... https://stackoverflow.com/questions/62932797/does-executable-file-created-using-pyinstaller-require-python-and-other-modules
[4] Pyinstaller for newbie -- basic questions : r/learnpython - Reddit https://www.reddit.com/r/learnpython/comments/tl9op5/pyinstaller_for_newbie_basic_questions/
[5] When executing an application bundled with PyInstaller on Windows ... https://github.com/pyinstaller/pyinstaller/issues/3795
[6] [PyInstaller] .exe file is running from a different directory than .py https://www.reddit.com/r/learnpython/comments/12h542o/pyinstaller_exe_file_is_running_from_a_different/
[7] Run-time Information — PyInstaller 6.16.0 documentation https://pyinstaller.org/en/stable/runtime-information.html
[8] Mac_Launcher_Wrapper_PRODUCTION.sh https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/82895873-6811-4266-a2a6-18259c20487c/Mac_Launcher_Wrapper_PRODUCTION.sh
[9] Using Spec Files — PyInstaller 6.16.0 documentation https://pyinstaller.org/en/stable/spec-files.html
[10] Bundling data files with PyInstaller (--onefile) - python - Stack Overflow https://stackoverflow.com/questions/7674790/bundling-data-files-with-pyinstaller-onefile
[11] how to permanently save changes into file in folder bundled while ... https://stackoverflow.com/questions/67922556/how-to-permanently-save-changes-into-file-in-folder-bundled-while-creating-exe-f
[12] Use .app bundle instead of .dmg file for macOS distribution #6783 https://github.com/transmission/transmission/issues/6783
[13] What cross platform installer to use with pyinstaller? #9026 - GitHub https://github.com/orgs/pyinstaller/discussions/9026
[14] Packaging PyQt5 applications into a macOS app with PyInstaller https://www.pythonguis.com/tutorials/packaging-pyqt5-applications-pyinstaller-macos-dmg/
[15] OLD_Mac_Launcher_Wrapper.sh https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/488adebb-1aa6-452a-8180-abcd0c42219b/OLD_Mac_Launcher_Wrapper.sh
[16] OLD__MACos_click_me.command https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/2cfe0917-cfb4-43fb-b690-ba9a460ef1bc/OLD__MACos_click_me.command
[17] Common Issues and Pitfalls — PyInstaller 6.16.0 documentation https://pyinstaller.org/en/stable/common-issues-and-pitfalls.html
[18] PyInstaller Manual — PyInstaller 6.16.0 documentation https://www.pyinstaller.org
[19] Using PyInstaller to Easily Distribute Python Applications https://realpython.com/pyinstaller-python/
[20] Do I need to make pyinstaller executable separately for different ... https://www.reddit.com/r/Python/comments/1k03fwx/do_i_need_to_make_pyinstaller_executable/
[21] Error with dmg file to distribute app on Macs - Python GUIs Forum https://forum.pythonguis.com/t/error-with-dmg-file-to-distribute-app-on-macs/1199
[22] [PDF] PyInstaller Documentation - Read the Docs https://readthedocs.org/projects/pyinstaller/downloads/pdf/stable/
[23] Using PyInstaller https://pyinstaller.org/en/v4.1/usage.html