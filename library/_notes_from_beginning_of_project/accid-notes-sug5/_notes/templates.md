# Templates

they cna have all js/css/ etc. include din 1 file - so that are are self contained. 



## 🎯 **Template Component Strategies**

### **Option 1: All-in-One Component Files** (Recommended for ACCID)

bash

```bash
templates/
└── components/
    ├── simple_switcher.html.template     # HTML + CSS + JS all in one
    ├── form_signup.html.template          # HTML + CSS + JS all in one  
    └── navigation_main.html.template      # HTML + CSS + JS all in one
```

**Each component is completely self-contained:**

## 🔧 **Template Processing Engine**

Your `template_builder.sh` needs to handle includes:

bash

```bash
process_template_with_includes() {
    local template_file="$1"
    local output_file="$2"
    
    echo "🔨 Processing: $template_file"
    
    # Create temp file for processing
    temp_file="/tmp/template_with_includes_$$"
    
    # Process includes first
    while IFS= read -r line; do
        if [[ "$line" =~ \$\{TEMPLATE_INCLUDE:([^}]+)\} ]]; then
            include_path="${BASH_REMATCH[1]}"
            include_file="$ACCID_DIR/templates/$include_path"
            
            if [[ -f "$include_file" ]]; then
                echo "  📎 Including: $include_path"
                cat "$include_file" >> "$temp_file"
                echo "" >> "$temp_file"  # Add spacing
            else
                echo "  ❌ Include not found: $include_path"
                echo "<!-- MISSING: $include_path -->" >> "$temp_file"
            fi
        else
            echo "$line" >> "$temp_file"
        fi
    done < "$ACCID_DIR/templates/$template_file"
    
    # Then process variables
    envsubst < "$temp_file" > "$output_file"
    
    # Cleanup
    rm -f "$temp_file"
    
    echo "✅ Built: $output_file"
}
```

## 🎯 **Page Assembly Examples**

### **Main Dashboard Page:**

html

```html
<!-- templates/pages/dashboard.html.template -->
<!DOCTYPE html>
<html>
<head>
    <title>ACCID Dashboard</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body>
    <div class="container">
        <!-- Include navigation -->
        ${TEMPLATE_INCLUDE:components/navigation_main.html.template}
        
        <!-- Include project switcher -->
        ${TEMPLATE_INCLUDE:components/simple_switcher.html.template}
        
        <!-- Include signup form -->
        ${TEMPLATE_INCLUDE:components/form_signup.html.template}
    </div>
</body>
</html>
```

### **Simple Setup Page:**

html

```html
<!-- templates/pages/setup.html.template -->
<!DOCTYPE html>
<html>
<head>
    <title>ACCID Setup</title>
</head>
<body>
    <div class="setup-container">
        <!-- Just the form -->
        ${TEMPLATE_INCLUDE:components/form_signup.html.template}
    </div>
</body>
</html>
```

### **Admin-Only Page:**

html

```html
<!-- templates/pages/admin.html.template -->
<!DOCTYPE html>
<html>
<head>
    <title>ACCID Admin</title>
</head>
<body>
    <!-- Just admin tools -->
    ${TEMPLATE_INCLUDE:components/simple_switcher.html.template}
    ${TEMPLATE_INCLUDE:components/server_controls.html.template}
</body>
</html>
```

## 🎯 **Alternative: Separate Files** (More Complex)

bash

```bash
templates/
├── components/
│   ├── switcher/
│   │   ├── switcher.html.template
│   │   ├── switcher.css.template  
│   │   └── switcher.js.template
│   └── form/
│       ├── form.html.template
│       ├── form.css.template
│       └── form.js.template
└── assets/
    ├── styles/
    │   └── components.css     # Combined CSS
    └── scripts/
        └── components.js      # Combined JS
```

**But this requires a build step to combine files.**

## 🌟 **Recommended Approach for ACCID:**

### **✅ All-in-One Components** because:

- **Simple** - One file per component
- **Portable** - Copy component = copy everything
- **No build step** - Just include and go
- **Template variables work** - Can use `${DEV_PROJECT}` etc.
- **Self-contained** - No external dependencies

### **Usage in template_builder.sh:**

bash

```bash
# Build dashboard with components
process_template_with_includes "pages/dashboard.html.template" "$ACCID_DIR/index.html"

# Build setup page with just form
process_template_with_includes "pages/setup.html.template" "$ACCID_DIR/setup.html"

# Build admin page with just switcher
process_template_with_includes "pages/admin.html.template" "$ACCID_DIR/admin.html"
```

## 🎯 **Component Guidelines:**

1. **Scope CSS** - Use component class as prefix (`.simple-switcher .button`)
2. **Namespace JS** - Use IIFE or unique class names
3. **Self-initialize** - Component works when included
4. **Use template vars** - Can access `${ACCID_DASHBOARD_PORT}` etc.
5. **Handle missing data** - Graceful fallbacks

**This gives you maximum flexibility with minimum complexity!** 🚀

Want me to show you how to create the navigation component next?

Retry

SP

## 🔧 **Template Processing Engine**

Your `template_builder.sh` needs to handle includes:

bash

```bash
process_template_with_includes() {
    local template_file="$1"
    local output_file="$2"
    
    echo "🔨 Processing: $template_file"
    
    # Create temp file for processing
    temp_file="/tmp/template_with_includes_$$"
    
    # Process includes first
    while IFS= read -r line; do
        if [[ "$line" =~ \$\{TEMPLATE_INCLUDE:([^}]+)\} ]]; then
            include_path="${BASH_REMATCH[1]}"
            include_file="$ACCID_DIR/templates/$include_path"
            
            if [[ -f "$include_file" ]]; then
                echo "  📎 Including: $include_path"
                cat "$include_file" >> "$temp_file"
                echo "" >> "$temp_file"  # Add spacing
            else
                echo "  ❌ Include not found: $include_path"
                echo "<!-- MISSING: $include_path -->" >> "$temp_file"
            fi
        else
            echo "$line" >> "$temp_file"
        fi
    done < "$ACCID_DIR/templates/$template_file"
    
    # Then process variables
    envsubst < "$temp_file" > "$output_file"
    
    # Cleanup
    rm -f "$temp_file"
    
    echo "✅ Built: $output_file"
}
```

## 🎯 **Page Assembly Examples**

### **Main Dashboard Page:**

html

```html
<!-- templates/pages/dashboard.html.template -->
<!DOCTYPE html>
<html>
<head>
    <title>ACCID Dashboard</title>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body>
    <div class="container">
        <!-- Include navigation -->
        ${TEMPLATE_INCLUDE:components/navigation_main.html.template}
        
        <!-- Include project switcher -->
        ${TEMPLATE_INCLUDE:components/simple_switcher.html.template}
        
        <!-- Include signup form -->
        ${TEMPLATE_INCLUDE:components/form_signup.html.template}
    </div>
</body>
</html>
```

### **Simple Setup Page:**

html

```html
<!-- templates/pages/setup.html.template -->
<!DOCTYPE html>
<html>
<head>
    <title>ACCID Setup</title>
</head>
<body>
    <div class="setup-container">
        <!-- Just the form -->
        ${TEMPLATE_INCLUDE:components/form_signup.html.template}
    </div>
</body>
</html>
```

### **Admin-Only Page:**

html

```html
<!-- templates/pages/admin.html.template -->
<!DOCTYPE html>
<html>
<head>
    <title>ACCID Admin</title>
</head>
<body>
    <!-- Just admin tools -->
    ${TEMPLATE_INCLUDE:components/simple_switcher.html.template}
    ${TEMPLATE_INCLUDE:components/server_controls.html.template}
</body>
</html>
```

## 🎯 **Alternative: Separate Files** (More Complex)

bash

```bash
templates/
├── components/
│   ├── switcher/
│   │   ├── switcher.html.template
│   │   ├── switcher.css.template  
│   │   └── switcher.js.template
│   └── form/
│       ├── form.html.template
│       ├── form.css.template
│       └── form.js.template
└── assets/
    ├── styles/
    │   └── components.css     # Combined CSS
    └── scripts/
        └── components.js      # Combined JS
```

**But this requires a build step to combine files.**

## 🌟 **Recommended Approach for ACCID:**

### **✅ All-in-One Components** because:

- **Simple** - One file per component
- **Portable** - Copy component = copy everything
- **No build step** - Just include and go
- **Template variables work** - Can use `${DEV_PROJECT}` etc.
- **Self-contained** - No external dependencies

### **Usage in template_builder.sh:**

bash

```bash
# Build dashboard with components
process_template_with_includes "pages/dashboard.html.template" "$ACCID_DIR/index.html"

# Build setup page with just form
process_template_with_includes "pages/setup.html.template" "$ACCID_DIR/setup.html"

# Build admin page with just switcher
process_template_with_includes "pages/admin.html.template" "$ACCID_DIR/admin.html"
```

## 🎯 **Component Guidelines:**

1. **Scope CSS** - Use component class as prefix (`.simple-switcher .button`)
2. **Namespace JS** - Use IIFE or unique class names
3. **Self-initialize** - Component works when included
4. **Use template vars** - Can access `${ACCID_DASHBOARD_PORT}` etc.
5. **Handle missing data** - Graceful fallbacks

**This gives you maximum flexibility with minimum complexity!** 🚀

Want me to show you how to create the navigation component next?