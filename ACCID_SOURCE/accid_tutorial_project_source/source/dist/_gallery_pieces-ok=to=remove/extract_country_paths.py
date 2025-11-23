#!/usr/bin/env python3
"""
Extract country paths from all_countries_outlines.svg and generate JavaScript map data
"""
import re
import json

# Read the SVG file
with open('maps/all_countries_outlines.svg', 'r') as f:
    svg_content = f.read()

# Extract all path elements with id and name attributes
path_pattern = r'<path[^>]*d="([^"]*)"[^>]*id="([^"]*)"[^>]*name="([^"]*)"[^>]*/?>'
matches = re.findall(path_pattern, svg_content)

print(f"Found {len(matches)} countries")

# Create JavaScript object
countries = {}
for path_data, country_id, country_name in matches:
    countries[country_id.lower()] = {
        'id': country_id,
        'name': country_name,
        'path': path_data
    }

# Popular countries for quick access
popular_countries = [
    'us', 'ca', 'mx', 'br', 'ar', 'cl', 'pe', 'co', 'ec', 've',  # Americas
    'gb', 'fr', 'de', 'it', 'es', 'pt', 'nl', 'be', 'ch', 'at',  # Europe
    'no', 'se', 'dk', 'fi', 'is', 'ie', 'pl', 'cz', 'hu', 'ro',  # More Europe
    'gr', 'tr', 'ru', 'ua', 'bg', 'hr', 'rs', 'si', 'sk', 'ee',  # Eastern Europe
    'jp', 'cn', 'in', 'kr', 'th', 'vn', 'ph', 'id', 'my', 'sg',  # Asia
    'au', 'nz', 'za', 'eg', 'ma', 'ke', 'tz', 'ng', 'gh', 'et'   # Oceania & Africa
]

# Generate JavaScript file
js_content = '''// Auto-generated country map paths from all_countries_outlines.svg
// Each country has: id, name, and SVG path data
// All paths are in a 2000x1001 viewBox (will be scaled to 16:9 in CSS)

const countryPaths = {
'''

# Add popular countries first
for country_code in popular_countries:
    if country_code in countries:
        country = countries[country_code]
        # Escape single quotes in country names and paths
        safe_name = country["name"].replace("'", "\\'")
        safe_path = country["path"].replace("'", "\\'")
        js_content += f'''  '{country_code}': {{
    id: '{country["id"]}',
    name: '{safe_name}',
    path: '{safe_path}'
  }},
'''

js_content += '''
  // All other countries
'''

# Add remaining countries
for country_code, country in sorted(countries.items()):
    if country_code not in popular_countries:
        # Escape single quotes in country names and paths
        safe_name = country["name"].replace("'", "\\'")
        safe_path = country["path"].replace("'", "\\'")
        js_content += f'''  '{country_code}': {{
    id: '{country["id"]}',
    name: '{safe_name}',
    path: '{safe_path}'
  }},
'''

js_content += '''};

// Helper function to get country by ID or name
function getCountry(identifier) {
  const id = identifier.toLowerCase();
  
  // Try direct ID lookup first
  if (countryPaths[id]) {
    return countryPaths[id];
  }
  
  // Try name lookup
  for (const [code, country] of Object.entries(countryPaths)) {
    if (country.name.toLowerCase() === id) {
      return country;
    }
  }
  
  return null;
}

// Function to render a country map
function renderCountryMap(countryId, containerId, options = {}) {
  const country = getCountry(countryId);
  if (!country) {
    console.error(`Country not found: ${countryId}`);
    return null;
  }
  
  const container = document.getElementById(containerId);
  if (!container) {
    console.error(`Container not found: ${containerId}`);
    return null;
  }
  
  // Default options
  const opts = {
    width: '100%',
    height: '100%',
    fill: 'rgba(100, 150, 255, 0.15)',
    stroke: 'rgba(255, 255, 255, 0.8)',
    strokeWidth: '2',
    filter: 'drop-shadow(0 0 30px rgba(100, 150, 255, 0.6))',
    ...options
  };
  
  // Create SVG
  const svg = `
    <svg viewBox="0 0 2000 1001" xmlns="http://www.w3.org/2000/svg" 
         style="width: ${opts.width}; height: ${opts.height};">
      <path d="${country.path}" 
            fill="${opts.fill}" 
            stroke="${opts.stroke}" 
            stroke-width="${opts.strokeWidth}"
            style="filter: ${opts.filter};" />
    </svg>
  `;
  
  container.innerHTML = svg;
  return country;
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { countryPaths, getCountry, renderCountryMap };
}
'''

# Write JavaScript file
with open('maps/country-paths.js', 'w') as f:
    f.write(js_content)

print(f"Generated maps/country-paths.js with {len(countries)} countries")
print(f"Popular countries included: {len([c for c in popular_countries if c in countries])}")

# Also create individual SVG files for each country
import os
os.makedirs('maps/individual', exist_ok=True)

print("Creating individual country SVG files...")
for country_code, country in countries.items():
    # Create individual SVG file with proper scaling
    svg_content = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 1001" style="width: 100%; height: 100%;">
  <path d="{country['path']}"
        fill="rgba(100, 150, 255, 0.3)"
        stroke="rgba(255, 255, 255, 0.8)"
        stroke-width="2"
        style="filter: drop-shadow(0 0 10px rgba(100, 150, 255, 0.4));" />
</svg>'''

    filename = f"maps/individual/{country_code}.svg"
    with open(filename, 'w') as f:
        f.write(svg_content)

print(f"Created {len(countries)} individual SVG files in maps/individual/")

# Also create a simple JSON file for reference
with open('maps/countries.json', 'w') as f:
    json.dump(countries, f, indent=2)

print("Also created maps/countries.json for reference")
