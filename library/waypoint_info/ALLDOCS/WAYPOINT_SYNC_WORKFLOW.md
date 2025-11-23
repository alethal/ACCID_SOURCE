# 🔄 Waypoint Sync Workflow - Keep Standalone & ACCID in Sync

## The Challenge

You enhance waypoint system in ACCID, but need to keep standalone pieces updated.

## The Solution

A simple workflow that keeps everything in sync with minimal effort.

---

## 📋 Workflow Overview

```
┌─────────────────────────────────────────────────────────┐
│ STEP 1: Enhance in ACCID                                │
│ • Modify waypoint_creator.py or waypoint_universe.py   │
│ • Test in ACCID                                         │
│ • Commit to git                                         │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ STEP 2: Extract Changes                                 │
│ • Copy updated file to standalone location              │
│ • Update version number                                 │
│ • Update changelog                                      │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ STEP 3: Test Standalone                                 │
│ • Test with old data (backward compatibility)           │
│ • Test with new data (new features)                     │
│ • Run test suite                                        │
└─────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────┐
│ STEP 4: Distribute                                      │
│ • Update documentation                                  │
│ • Announce changes                                      │
│ • Share updated files                                   │
└─────────────────────────────────────────────────────────┘
```

---

## 🔧 Practical Workflow

### Step 1: Enhance in ACCID

```python
# File: waypoint_creator.py (in ACCID)
# Location: /Volumes/SpiffyMagic/ACCID_SINGLE/waypoint_creator.py

# Example: Add new field "priority"
def add_waypoint(self, photo_id: str, waypoint_id: str, title: str, 
                 description: str, info_terms: List[str], 
                 x_percent: float = 50, y_percent: float = 50,
                 waypoint_type: str = "Info",
                 priority: int = 1):  # ← NEW FIELD
    """Add a waypoint to a photo"""
    
    waypoint = {
        "id": waypoint_id,
        "name": title,
        "title": title,
        "description": description,
        "infoTerms": info_terms,
        "xPercent": x_percent,
        "yPercent": y_percent,
        "gridPosition": f"{int(x_percent)},{int(y_percent)}",
        "type": waypoint_type,
        "priority": priority,  # ← NEW FIELD
        "created": datetime.now().isoformat()
    }
    
    photo["sub-points"].append(waypoint)
    return waypoint
```

### Step 2: Test in ACCID

```bash
# Test the enhancement
cd /Volumes/SpiffyMagic/ACCID_SINGLE

# Run ACCID
python app.py

# Test waypoint creator
python waypoint_creator.py
# Mode 1: Interactive
# Create waypoint with priority field

# Test waypoint universe
curl -X POST http://localhost:9847/api/waypoint-universe/import ...
```

### Step 3: Commit to Git

```bash
# Commit changes
git add waypoint_creator.py
git commit -m "feat: add priority field to waypoints"
git push origin main
```

### Step 4: Extract to Standalone

```bash
# Copy updated file
cp waypoint_creator.py waypoint_creator_standalone.py

# Or if you have a separate standalone directory:
cp waypoint_creator.py ../waypoint-creator-standalone/waypoint_creator.py
```

### Step 5: Update Version

```python
# File: waypoint_creator.py (standalone)
# Update version number

__version__ = "1.1.0"  # Was 1.0.0

# Update docstring
"""
Waypoint Creator v1.1.0

Changes from v1.0.0:
- Added priority field to waypoints
- Improved validation
- Better error messages

Backward Compatible: Yes
Migration Required: No
"""
```

### Step 6: Update Changelog

```markdown
# Changelog

## v1.1.0 (2025-10-18)
- Added priority field to waypoints
- Improved validation
- Better error messages
- Backward compatible with v1.0.0

## v1.0.0 (2025-10-17)
- Initial release
```

### Step 7: Test Standalone

```bash
# Test with old gallery.json (no priority field)
python waypoint_creator.py
# Mode 3: Load existing
# Should work fine!

# Test with new gallery.json (with priority field)
python waypoint_creator.py
# Mode 1: Interactive
# Add priority when creating waypoint

# Test example
python waypoint_creator.py
# Mode 2: Example
# Should work fine!
```

### Step 8: Distribute

```bash
# Option A: Direct file replacement
# Users download waypoint_creator.py
# Replace old file
# Done!

# Option B: Git pull
git pull origin main
# Users get latest version

# Option C: Package update
pip install --upgrade waypoint-creator
```

---

## 📊 Sync Checklist

### Before Enhancing
- [ ] Identify what needs to change
- [ ] Plan for backward compatibility
- [ ] Check if standalone is affected

### While Enhancing
- [ ] Make changes in ACCID
- [ ] Test thoroughly
- [ ] Ensure backward compatibility
- [ ] Update docstrings
- [ ] Commit to git

### After Enhancing
- [ ] Extract changes to standalone
- [ ] Update version number
- [ ] Update changelog
- [ ] Test standalone version
- [ ] Update documentation
- [ ] Distribute to users

---

## 🎯 Common Enhancement Scenarios

### Scenario 1: Add Optional Field

**Changes needed:**
- ✅ waypoint_creator.py - Add parameter with default
- ✅ waypoint_universe.py - Handle missing field
- ✅ Update version (minor bump)
- ✅ Update changelog

**Backward compatible:** YES
**Effort:** 15 minutes
**Risk:** None

### Scenario 2: Improve Algorithm

**Changes needed:**
- ✅ waypoint_universe.py - Update algorithm
- ✅ Test thoroughly
- ✅ Update version (minor bump)
- ✅ Update changelog

**Backward compatible:** YES (if output format same)
**Effort:** 30 minutes
**Risk:** Low

### Scenario 3: Add New Waypoint Type

**Changes needed:**
- ✅ waypoint_creator.py - Add type option
- ✅ waypoint_universe.py - Handle new type
- ✅ Update version (minor bump)
- ✅ Update changelog

**Backward compatible:** YES
**Effort:** 10 minutes
**Risk:** None

### Scenario 4: Change Data Format

**Changes needed:**
- ✅ waypoint_creator.py - Update format
- ✅ waypoint_universe.py - Handle both formats
- ✅ Update version (major bump)
- ✅ Create migration guide

**Backward compatible:** NO (requires migration)
**Effort:** 2+ hours
**Risk:** High

---

## 🔐 Backward Compatibility Checklist

### For waypoint_creator.py
- [ ] New parameters have defaults
- [ ] Old gallery.json files still load
- [ ] Old API still works
- [ ] No required changes for users

### For waypoint_universe.py
- [ ] Missing fields handled gracefully
- [ ] Old format still works
- [ ] New format works
- [ ] Search still works
- [ ] Deduplication still works

### For gallery.json Format
- [ ] Old files still valid
- [ ] New fields optional
- [ ] No required migrations
- [ ] Clear upgrade path

---

## 📝 Documentation Updates

### Update README
```markdown
# Waypoint Creator v1.1.0

## New Features
- Priority field for waypoints
- Better validation
- Improved error messages

## Backward Compatibility
✅ Fully backward compatible with v1.0.0
No migration needed!

## Installation
```bash
pip install --upgrade waypoint-creator
```
```

### Update CHANGELOG
```markdown
## v1.1.0 (2025-10-18)
- Added priority field to waypoints
- Improved validation
- Better error messages
- Backward compatible with v1.0.0

## v1.0.0 (2025-10-17)
- Initial release
```

### Update API Docs
```markdown
## add_waypoint()

### Parameters
- photo_id (str): Photo ID
- waypoint_id (str): Waypoint ID
- title (str): Waypoint title
- description (str): Waypoint description
- info_terms (List[str]): Info terms
- x_percent (float): X position (0-100)
- y_percent (float): Y position (0-100)
- waypoint_type (str): Type (Info/Rest Stop/Grouper)
- priority (int): Priority level (NEW in v1.1.0)

### Example
```python
creator.add_waypoint(
    "photo-1",
    "wp-1",
    "Title",
    "Description",
    ["term1", "term2"],
    priority=1  # NEW
)
```
```

---

## 🚀 Automation Ideas

### Git Hook for Sync
```bash
#!/bin/bash
# .git/hooks/post-commit

# After committing to ACCID
# Automatically copy to standalone
cp waypoint_creator.py ../waypoint-creator-standalone/
cp waypoint_universe.py ../waypoint-creator-standalone/

echo "✅ Standalone files updated"
```

### Version Sync Script
```python
#!/usr/bin/env python3
# sync_versions.py

import re
from pathlib import Path

# Read version from ACCID
accid_file = Path("waypoint_creator.py")
content = accid_file.read_text()
match = re.search(r'__version__ = "([^"]+)"', content)
version = match.group(1)

# Update standalone
standalone_file = Path("../waypoint-creator-standalone/waypoint_creator.py")
standalone_content = standalone_file.read_text()
updated = re.sub(r'__version__ = "[^"]+"', f'__version__ = "{version}"', standalone_content)
standalone_file.write_text(updated)

print(f"✅ Version synced to {version}")
```

### Test Suite
```bash
#!/bin/bash
# test_sync.sh

echo "Testing ACCID version..."
python waypoint_creator.py

echo "Testing standalone version..."
python ../waypoint-creator-standalone/waypoint_creator.py

echo "✅ All tests passed"
```

---

## 📊 Sync Frequency

### Small Changes
- Sync immediately
- Update version (patch)
- Distribute same day

### Medium Changes
- Sync after testing
- Update version (minor)
- Distribute within week

### Large Changes
- Sync after thorough testing
- Update version (major)
- Distribute with migration guide

### Breaking Changes
- Sync only after careful planning
- Update version (major)
- Provide detailed migration guide
- Announce well in advance

---

## ✅ Summary

**Keeping standalone pieces in sync is SIMPLE:**

1. ✅ Enhance in ACCID
2. ✅ Test thoroughly
3. ✅ Extract changes
4. ✅ Update version
5. ✅ Test standalone
6. ✅ Distribute

**Typical effort:** 15-30 minutes
**Typical complexity:** Low
**Typical risk:** None (if backward compatible)

**The key:** Maintain backward compatibility!

---

## 🎯 Best Practices

1. **Always maintain backward compatibility**
   - New fields have defaults
   - Old data still works
   - No breaking changes

2. **Use semantic versioning**
   - Patch (1.0.1): Bug fixes
   - Minor (1.1.0): New features
   - Major (2.0.0): Breaking changes

3. **Document everything**
   - Update changelog
   - Update README
   - Update API docs

4. **Test before distributing**
   - Test with old data
   - Test with new data
   - Run full test suite

5. **Communicate changes**
   - Announce updates
   - Provide migration guides
   - Support users

**Follow these practices and updates will be effortless!** 🚀

