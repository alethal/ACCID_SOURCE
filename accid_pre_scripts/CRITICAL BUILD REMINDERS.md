# CRITICAL BUILD REMINDERS

## Mac Launcher MUST Have Quarantine Code
**File:** `_Mac_User_START_HERE.app/Contents/MacOS/launch`
**Location:** Top of file, before anything else
**Built by:** `ACCID_SOURCE/build/build_mac.sh`
**Purpose:** Prevents Mac translocation issues

## Windows ZIP Must Be Clean
**Script:** `5_package_windows.sh`
**Rule:** Use `zip -x` to exclude Mac metadata
**Never:** Use Finder to create ZIPs
**Never:** Include `.DS_Store` or `__MACOSX`

## Distribution Checklist
- [ ] Quarantine code in Mac launcher (auto-added by build_mac.sh)
- [ ] Windows ZIP has no Mac metadata (handled by 5_package_windows.sh)
- [ ] Test extraction on actual Windows PC
- [ ] .venv excluded from all distributions
- [ ] Only correct platform executables in each package

## Factory Floor Process (when do we sign any of the code?)
1. **FORGE:** Code in `ACCID_SOURCE/`
2. **BUILD:** Run build scripts → `ACCID_BUILD/` - we are not doing tis- we are rning th ebuild script in accid_source which makes more sense.
   1.  cd /Volumes/SpiffyMagic/ACCID_MANAGEMENT/ACCID_SOURCE/build   ./build_mac.sh

3. **CLEAN:** Sync to `ACCID/` (strip dev crap)
4. **PACKAGE:** Create releases → `releases/`
5. **SHIP:** Upload to server

## Folder Structure
```
ACCID_SOURCE/    ← You code here
ACCID_BUILD/     ← Temp outputs (gets wiped)
ACCID/           ← Clean staging
releases/        ← Final packages
```