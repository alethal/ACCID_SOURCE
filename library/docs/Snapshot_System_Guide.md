# 📸 ACCID Snapshot System Guide

## 🎯 Overview

ACCID has a two-tier snapshot system designed to prevent massive duplication and keep backups focused:

1. **System Snapshots** - Core ACCID files only (excludes `/data`)
2. **Project Snapshots** - Individual project source code only (excludes backups/generated files)

## 🔧 Snapshot Ignore System

### `.snapshotignore` File

Like `.gitignore` but for snapshots. Controls what gets excluded from both system and project snapshots.

**Location**: `/Volumes/SpiffyMagic/ACCID_SINGLE/.snapshotignore`

### Key Exclusions

**🚫 Always Excluded:**
- `change_tracking/` - Prevents recursive backup of snapshots
- `backup/` - Already backed up elsewhere  
- `backup_history.json` - Backup metadata
- `node_modules/` - Large generated dependencies
- `keys/` & `tokens/` - Security files
- `*.log`, `*.tmp` - Temporary files

**🚫 System Snapshots Also Exclude:**
- `data/` - **Entire data directory** (projects manage their own backups)
- `tutorial_builder_standalone/` - Separate deployment
- `.git/` - Version control files

## 🏗️ Architecture

### System Snapshots (`/time-machine`)
```
📁 change_tracking/system/
├── system_20251005_143022.json
├── system_20251005_150315.json
└── MILESTONES.json
```

**What's Included:**
- `app.py`, `app_tutorial.py` - Core application files
- `templates/`, `static/` - UI files
- `utilities.py`, `validation.py` - Support modules
- `.snapshotignore` - This ignore file itself

**What's Excluded:**
- **Entire `/data` directory** - No project files
- Change tracking folders - No recursive backups
- Large media files - Videos, PSDs, etc.

### Project Snapshots (`/project/{pid}#time-machine-tab`)
```
📁 data/{project}/change_tracking/
├── ui_20251005_143022.json
├── manual_20251005_150315.json
└── MILESTONES.json
```

**What's Included:**
- `source/` directory files - Project source code
- Configuration files - Project-specific settings

**What's Excluded:**
- `change_tracking/` - No recursive backups
- `backup/` - Already handled by backup system
- `keys/` - Security files
- Generated files - `dist/`, `build/`, `node_modules/`

## 🎯 Benefits

### ✅ Prevents Issues:
1. **Recursive Backup Loops** - `change_tracking/` excluded
2. **Registry Duplication** - `data/project_registry.json` not in system snapshots
3. **Exponential Growth** - Large files and generated content excluded
4. **Security Leaks** - Keys and tokens automatically excluded

### ✅ Improves Performance:
- **Faster Snapshots** - Only essential files tracked
- **Smaller Storage** - No redundant backups
- **Focused Diffs** - Only meaningful changes shown
- **Clear Separation** - System vs project concerns

## 🔄 User Workflow

### For System Changes:
1. Use **System Time Machine** (`/time-machine`)
2. Tracks core ACCID files only
3. No project data included
4. Perfect for ACCID development

### For Project Changes:
1. Use **Project Backup** (💾 button on dashboard)
2. Links to `/project/{pid}#time-machine-tab`
3. Tracks project source code only
4. User responsibility per project

## 🛠️ Implementation Details

### Pattern Matching
```python
# Direct match
"backup/" matches "backup/file.txt"

# Wildcard directory
"*/backup/" matches "project1/backup/file.txt"

# File extension
"*.log" matches "debug.log"
```

### Ignore Function
```python
def _should_ignore_path(file_path: Path, base_path: Path, patterns: List[str]) -> bool:
    # Checks file against all patterns
    # Returns True if should be ignored
```

## 📊 Results

### Before Snapshot Ignore:
- ❌ System snapshots included entire `/data` directory
- ❌ Project snapshots included `change_tracking/` recursively
- ❌ Massive file duplication
- ❌ Slow snapshot creation
- ❌ Registry backup loops

### After Snapshot Ignore:
- ✅ System snapshots: Core ACCID files only (~50 files)
- ✅ Project snapshots: Source code only (~20-100 files per project)
- ✅ No recursive backup loops
- ✅ Fast snapshot creation
- ✅ Clear separation of concerns

## 🎯 User Guidance

### Dashboard Integration:
- **💾 Backup** button on each project card
- Links directly to project time machine
- Clear separation from system snapshots

### Best Practices:
1. **System Snapshots** - For ACCID development/changes
2. **Project Backups** - For individual project work
3. **Regular Pruning** - Keep last 10 snapshots + milestones
4. **Milestone Important Changes** - Star critical snapshots

## 🔧 Maintenance

### Adding New Ignore Patterns:
1. Edit `.snapshotignore`
2. Add pattern (supports wildcards)
3. Restart not required - loaded dynamically

### Debugging:
- Check console output: "System snapshot: tracking X files (Y ignored)"
- Verify patterns in `.snapshotignore`
- Test with small snapshots first

---

**The snapshot system now prevents the massive duplication issues while maintaining full backup functionality for both system and project levels!** 📸✨
