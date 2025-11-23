# ACCID FOLDER STRUCTURE - FINAL ARCHITECTURE

## 🎯 THE WINNING STRUCTURE

```
ROOT_DIR/
  ├── macos-startup.command
  ├── CreateDeployUser.app
  ├── accid_guide ACCID_DI             ← ALL SYSTEM FILES HERE
  │   ├── menu.html         # Opening Menu Selection Page
  │   ├── accid_menu_bridge.py        # Opeinning Menu Bridge Script 
  │   ├── browser_launcher.sh        # browser fist launcher (or update simple-start.command)
  │   ├── setup_accid_script.sh         # Main script (move here)
  │   ├── accid_taker.html             ← Python bridge
  │   ├── accid_master_blotter_defaults.sh
  │   ├── accid_master_blotter_defaults.json
  │   ├── convert_blotter.py
  │   ├── setup_accid_script.sh       ← SSH Keys DIR
  │   ├── template_builder.sh         ← Master template builder
  │   ├── accid_drop.py              ← Python bridge
  │   └── dancingbears.py            ← Development server
  │   ├── index.html (once project sucessfuly builds)
  │   ├── .htaccess (once project sucessfuly builds)
  │   ├── .gitlab-ci.yml (once project sucessfuly builds)
  │   ├── README.html (once project sucessfuly builds)
  │   ├── dashboard/
  │   │   ├── utilities/
  │   │   │   └── accid_utilities.sh  ← Main utilities
  │   │   ├── private/
  │   │   │   ├── .{PROJECT_NAME}_accid_blotter.json        ← Default config
  │   │   │   └── accid_storage.json         ← Project storage - ALLOWS OUR PROJECT SWITCHER TO WORK 
  │   │   │   └── accid_startup_script.json  ← Project storage
  │   │   │   └── gitlab_config              ← SSH Config (after build)
  │   │   │   └── staging_config              ← SSH Config (after build)
  │   │   └── backups/                        ← System backups
  │   ├── templates/                         ← Master templates
  │   │   ├── components/
  │   │   ├── html_project/  <- not exactly correct- but do not worry aobut templates they are working
  │   │   ├── react_project/
  │   │   └── status/
  ├── project1/
  │   └── sugarcube/                  ← Project config & SSH keys
  │       ├── .accid_blotter.json  OR WE USE {PROJECT_NAME}_accid_blotter.json ← Project-specific config
  │       └── ssh-keys/
  ├──── project1_trip/             ← Project files (served at /)
  │       ├── index.html
  │       ├── styles.css
  │       └── ...
  └── project2/
      └── sugarcube/
  ├── project2_trip/
```

## 🔧 PATH VARIABLES (FINAL)

bash

```bash
# ROOT PATHS
ACCID_DIR="/path/to/your/accid"           # Main directory
ACCID_SYSTEM_DIR="$ACCID_DIR/accid"       # System files




# PROJECT PATHS  
PROJECT_NAME="myproject"                   # Project name
PROJECT_ROOT="$ACCID_DIR/$PROJECT_NAME"    # Project root
PROJECT_TRIP="$PROJECT_NAME/${TRIP_NAME}_trip"   this is PROJECT_NAME unless the create a gropu
PROJECT_CONFIG="$PROJECT_ROOT/sugarcube"   # Config & keys

# SYSTEM PATHS
UTILITIES_DIR="$ACCID_SYSTEM_DIR/dashboard/utilities"
TEMPLATES_DIR="$ACCID_SYSTEM_DIR/templates"
PRIVATE_DIR="$ACCID_SYSTEM_DIR/dashboard/private"
ADMIN_TRIP="$ACCID_SYSTEM_DIR/_trip"
```

## 🚀 BENEFITS OF THIS STRUCTURE

✅ **Clean separation** - System vs projects
 ✅ **Python server ready** - Already routes `/accid/`
 ✅ **No hidden files** - Easy to access everything
 ✅ **Professional** - Standard pattern used everywhere
 ✅ **Scalable** - Add unlimited projects
 ✅ **Backup friendly** - Clear boundaries

## 📋 MIGRATION STEPS

1. **Create `accid/` folder**
2. **Move all system files** into `accid/`
3. **Update template_builder.sh** paths
4. **Update Python servers** (minor tweaks)
5. **Test everything** works

## 🎯 SERVING BEHAVIOR

- `/` → Project index or promoted project
- `/accid/` → Admin dashboard (`accid/_trip/`)
- `/project1/` → Project files (`project1/_trip/`)
- `/project2/` → Project files (`project2/_trip/`)

**This structure ENDS all path confusion forever!** 💪