# -*- mode: python ; coding: utf-8 -*-
# Universal ACCID.spec for Mac, Windows, and Linux
# Onefile mode - everything bundled into single executable

import sys
from pathlib import Path

# Platform-specific icon
icon_file = None
if sys.platform == 'darwin':
    icon_file = 'AppIcon.icns' if Path('AppIcon.icns').exists() else None
elif sys.platform == 'win32':
    icon_file = 'AppIcon.ico' if Path('AppIcon.ico').exists() else None
# Linux doesn't use icon in spec

a = Analysis(
    ['app.py'],
    pathex=[],
    binaries=[],
    datas=[
    ('templates', 'templates'),
    ('static', 'static'),
    ('accid_gallery_multi_project_source', 'accid_gallery_multi_project_source'),
    ('accid_html_project_source', 'accid_html_project_source'),
    ('accid_react_project_source', 'accid_react_project_source'),
    ('accid_tutorial_project_source', 'accid_tutorial_project_source'),
    ],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='ACCID',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=True,  # Show console for debugging
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=icon_file,  # Platform-specific icon
)
