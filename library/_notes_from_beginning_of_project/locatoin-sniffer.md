To make **every** standalone script self-sufficient, factor your “sniffer” into one tiny file and then just source it at the top of each script. Here’s how:



## **1) Create** accid_env.sh** **at your ACCID root**



Put this in ACCID/accid_guide/accid_env.sh:

```
#!/usr/bin/env bash
set -e

# ───────────────────────────────────────────────────────────
# Auto-discover ACCID_DIR (or respect existing)
# ───────────────────────────────────────────────────────────
if [[ -n "$ACCID_DIR" && -d "$ACCID_DIR" ]]; then
  FOUND="$ACCID_DIR"
else
  # Start in this file’s dir
  SCRIPT_PATH="${BASH_SOURCE[0]}"
  while [ -L "$SCRIPT_PATH" ]; do
    SCRIPT_PATH="$(readlink "$SCRIPT_PATH")"
  done
  DIR="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)"

  # Climb up until we see a sentinel
  sentinels=( "template_builder.sh" ".accid_launcher_info.json" )
  FOUND=""
  while [[ "$DIR" != "/" ]]; do
    for s in "${sentinels[@]}"; do
      [[ -e "$DIR/$s" ]] && { FOUND="$DIR"; break 2; }
    done
    DIR="$(dirname "$DIR")"
  done

  # Fallback to script dir
  [[ -z "$FOUND" ]] && FOUND="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
fi

export ACCID_DIR="$FOUND"
export ROOT_DIR="$(dirname "$ACCID_DIR")"
export MACHINE_HOME="$HOME"

# (optional) echo for debug:
# echo "→ ACCID_DIR=$ACCID_DIR  ROOT_DIR=$ROOT_DIR  MACHINE_HOME=$MACHINE_HOME"
```

Make it executable:

```
chmod +x accid_guide/accid_env.sh
```



------





## **2) At the top of** 

## **every**

##  **script, just source it**



```
#!/usr/bin/env bash
set -e

# ───────────────────────────────────────────────────────────
# Bootstrap environment (makes ACCID_DIR, ROOT_DIR, MACHINE_HOME)
# ───────────────────────────────────────────────────────────
# Locate this script’s directory so we can find accid_env.sh
SCRIPT_PATH="${BASH_SOURCE[0]}"
while [ -L "$SCRIPT_PATH" ]; do
  SCRIPT_PATH="$(readlink "$SCRIPT_PATH")"
done
SCRIPT_DIR="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)"

# Source the shared locator
if [[ -f "$SCRIPT_DIR/../accid_env.sh" ]]; then
  source "$SCRIPT_DIR/../accid_env.sh"
else
  echo "❌ Cannot find accid_env.sh in $(dirname "$SCRIPT_DIR")"
  exit 1
fi

# ───────────────────────────────────────────────────────────
# Now you can use $ACCID_DIR, $ROOT_DIR, $MACHINE_HOME reliably
# ───────────────────────────────────────────────────────────

# ... rest of your script ...
```

If your script lives deeper (e.g. accid_guide/core/), just adjust the relative path:

```
source "$SCRIPT_DIR/../../accid_env.sh"
```

### **Why this solves it**

- **One file to maintain** (accid_env.sh) with all the climb-up logic.
- **Any script** that lives under accid_guide/ (or in subfolders) can find its root by sourcing that file.
- **If you ever move the folder**, only accid_env.sh needs tweaking—everything else just source it.
- **Supports both** “run via launcher” (where $ACCID_DIR is already set) and “run standalone” (auto-discover).





Drop that into all your standalone shell scripts and they’ll all “just work” no matter where or how they’re invoked.