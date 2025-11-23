**Keep it in ONE folder**. Your nested structure will cause major headaches[1][2][3][4].

## The Problem with Nesting

```
ACCID/
├── ACCID.app
├── ACCID.bat
├── ACCID.sh
└── ACCID_SINGLE/    # ❌ This causes problems
    ├── executables/
    ├── templates/
    └── data/
```

**Why this breaks:**

When your launchers run from `ACCID/` but your executable runs from `ACCID_SINGLE/executables/mac/ACCID/`, the **working directory** gets confusing[4][5]. PyInstaller uses the working directory to resolve relative paths, and you'll get different results depending on whether you:

- Run the launcher from `ACCID/`
- Run the executable directly from `ACCID_SINGLE/executables/mac/ACCID/`
- Double-click vs terminal launch[6][3]

Your Python code will struggle to find `../../../templates` or `../../data`[1][2][4].

## Use Flat Structure Instead

```
ACCID/
├── ACCID.app                    # macOS launcher
├── ACCID.bat                    # Windows launcher  
├── ACCID.sh                     # Linux launcher
├── setup_and_run.sh             # Detailed script
├── setup_and_run.bat            # Windows version
├── .env                         # Config
├── data/                        # Runtime data
├── templates/                   # Shared
├── static/                      # Shared
└── executables/
    ├── mac/ACCID/ACCID
    ├── windows/ACCID/ACCID.exe
    └── linux/ACCID/ACCID
```

**Why this works:**

**Consistent working directory:** Everything runs from `ACCID/`[4][7]
**Simple relative paths:** `./templates`, `./data`, `./executables/mac/ACCID/ACCID`[8][4]
**No path confusion:** Your launcher script and executable agree on where files are[1][5]

## How to Reference Files Correctly

In your Python code[4][8]:

```python
import sys
from pathlib import Path

def get_app_root():
    """Get ACCID/ folder - works in dev and PyInstaller."""
    if getattr(sys, 'frozen', False):
        # Running as PyInstaller bundle
        # sys.executable is: ACCID/executables/mac/ACCID/ACCID
        # We want: ACCID/
        return Path(sys.executable).parent.parent.parent
    else:
        # Running in development - app.py is in ACCID/
        return Path(__file__).parent

APP_ROOT = get_app_root()
TEMPLATES_DIR = APP_ROOT / "templates"
DATA_DIR = APP_ROOT / "data"
STATIC_DIR = APP_ROOT / "static"
```

In your launcher script[9]:

```bash
#!/bin/bash
set -euo pipefail

# Get to ACCID/ folder
cd "$(dirname "$0")"

# Everything is relative to here now
ACCID_EXEC="./executables/mac/ACCID/ACCID"
TEMPLATES="./templates"
DATA="./data"

# Launch from ACCID/ so working directory is correct
"$ACCID_EXEC"
```

## Your Existing Production Script Already Does This

Looking at your `Mac_Launcher_Wrapper_PRODUCTION.sh`, it assumes flat structure[9]:

```bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ACCID_DIR="$SCRIPT_DIR/ACCID_SINGLE"
ACCID_EXEC="$ACCID_DIR/executables/mac/ACCID"
```

If you nest `ACCID_SINGLE`, you're adding an extra directory level that complicates everything[9][1][2].

## Why Nesting Seems Appealing (But Isn't)

You probably wanted nesting to keep launchers separate from "the real files"[9]. But:

**Users never see inside ACCID/ anyway** - they just click the launcher[7][10]
**For macOS, ACCID.app hides everything** - the entire folder goes inside the `.app` bundle[7]
**Flat is actually cleaner** - one working directory, one set of paths[1][4][5]

## If You Really Need Nesting

If you absolutely must nest (maybe for historical reasons), then **change your working directory in the launcher**[7][5]:

```bash
#!/bin/bash
set -euo pipefail

# Get to ACCID/
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Change into ACCID_SINGLE before running
cd "$SCRIPT_DIR/ACCID_SINGLE"

# Now everything is relative to ACCID_SINGLE/
ACCID_EXEC="./executables/mac/ACCID/ACCID"

# Launch with ACCID_SINGLE as working directory
"$ACCID_EXEC"
```

And in Python, simplify to:

```python
# Since we cd into ACCID_SINGLE before running,
# sys.executable is at executables/mac/ACCID/ACCID
# and we want to go up 3 levels to ACCID_SINGLE/

APP_ROOT = Path(sys.executable).parent.parent.parent
```

But this is **more fragile** - if someone runs the executable directly instead of through the launcher, paths break[6][1][3][5].

## Bottom Line

**Use the flat structure**[4][7]. It will save you from:
- Relative path bugs[1][2][3]
- Working directory confusion[6][5]
- Different behavior when launched different ways[4][11]

Your original `Mac_Launcher_Wrapper_PRODUCTION.sh` was designed for flat structure - just keep everything in `ACCID/` and you won't have headaches[9][1][4][5].

Sources
[1] PyInstaller does not identify relative path - Stack Overflow https://stackoverflow.com/questions/67666709/pyinstaller-does-not-identify-relative-path
[2] Running pyinstaller on code containing relative paths - Google Groups https://groups.google.com/g/pyinstaller/c/acsMxjYiYCU
[3] Pyinstaller converts relative file paths to absolute - Reddit https://www.reddit.com/r/learnpython/comments/xh5jgt/pyinstaller_converts_relative_file_paths_to/
[4] Run-time Information — PyInstaller 4.1 documentation https://pyinstaller.org/en/v4.1/runtime-information.html
[5] Determining application path in a Python EXE generated by pyInstaller https://stackoverflow.com/questions/404744/determining-application-path-in-a-python-exe-generated-by-pyinstaller
[6] [PyInstaller] .exe file is running from a different directory than .py https://www.reddit.com/r/learnpython/comments/12h542o/pyinstaller_exe_file_is_running_from_a_different/
[7] Using PyInstaller https://pyinstaller.org/en/v3.2.1/usage.html
[8] Run-time Information — PyInstaller 6.16.0 documentation https://pyinstaller.org/en/stable/runtime-information.html
[9] Mac_Launcher_Wrapper_PRODUCTION.sh https://ppl-ai-file-upload.s3.amazonaws.com/web/direct-files/attachments/53178753/82895873-6811-4266-a2a6-18259c20487c/Mac_Launcher_Wrapper_PRODUCTION.sh
[10] Using PyInstaller https://pyinstaller.org/en/v6.9.0/usage.html
[11] Why would a relative path in xyz.py work but not the compiled xyz ... https://discuss.python.org/t/why-would-a-relative-path-in-xyz-py-work-but-not-the-compiled-xyz-exe-not/28340
[12] Using PyInstaller https://pyinstaller.org/en/latest/usage.html
[13] relative paths for icon and version in spec file · Issue #3333 - GitHub https://github.com/pyinstaller/pyinstaller/issues/3333
[14] Using PyInstaller https://pyinstaller.org/en/v6.1.0/usage.html
[15] Make it possible to put files outside of contents_diretory · Issue #7951 https://github.com/pyinstaller/pyinstaller/issues/7951
[16] command is - PyInstaller https://pyinstaller.org/en/stable/usage.html
[17] Advanced Topics — PyInstaller 6.16.0 documentation https://pyinstaller.org/en/stable/advanced-topics.html