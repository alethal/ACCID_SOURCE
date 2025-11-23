## Exports

**EXPORTS DIRECTORY STRUCTURE:**

```
/root/accid/
├── exports/
│   ├── myproject-sub-project/     # Pure React/HTML project
│   │   ├── src/
│   │   ├── dist/
│   │   ├── package.json
│   │   └── ...
│   ├── myproject-config/          # All ACCID infrastructure
│   │   ├── .apple_blotter.json
│   │   ├── ssh_keys/
│   │   ├── status/
│   │   ├── private/
│   │   └── dashboard/
│   └── myproject-FULL.zip         # Combined package for deployment
```

**EXPORT BENEFITS:**

**1. CLEAN SEPARATION:**

- ✅ **-sub-project** = Pure development files (what they actually built)
- ✅ **-config** = ACCID infrastructure (deployment & management)
- ✅ **-FULL.zip** = Ready-to-deploy package

**2. DEPLOYMENT OPTIONS:**

- 🚀 **Dev handoff**: Give them `-sub-project` only
- 🚀 **Full deployment**: Use `-FULL.zip` on new server
- 🚀 **Config migration**: Transfer `-config` to update existing

**3. LIVE PROJECTS:**

- ✅ **Active development** continues in `/root/accid/projects/myproject/`
- ✅ **Export snapshots** capture state at any moment
- ✅ **Version control** through timestamped exports

**EXPORT WORKFLOW:**

bash

```bash
export_project() {
    local project="$1"
    
    # 1. Create export directories
    mkdir -p "exports/${project}-sub-project"
    mkdir -p "exports/${project}-config"
    
    # 2. Copy pure project files
    cp -r "projects/${project}/src" "exports/${project}-sub-project/"
    cp -r "projects/${project}/dist" "exports/${project}-sub-project/"
    
    # 3. Copy ACCID infrastructure
    cp -r "projects/${project}/.apple_blotter.json" "exports/${project}-config/"
    cp -r "projects/${project}/ssh_keys" "exports/${project}-config/"
    
    # 4. Create deployment package
    cd exports && zip -r "${project}-FULL.zip" "${project}-sub-project" "${project}-config"
}
```

**This makes ACCID a proper "project factory" that produces clean, deployable packages!**