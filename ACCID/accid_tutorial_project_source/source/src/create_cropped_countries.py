#!/usr/bin/env python3
"""
Create properly cropped country SVGs with auto-calculated viewBoxes
"""

import re
import json
import os
from xml.etree import ElementTree as ET

def parse_svg_path(path_data):
    """Parse SVG path and extract all coordinate points"""
    # Remove all path commands and keep only numbers
    coords_str = re.sub(r'[MmLlHhVvCcSsQqTtAaZz]', ' ', path_data)
    # Split by spaces and commas, filter out empty strings
    coords = [float(x) for x in re.split(r'[\s,]+', coords_str) if x.strip()]
    
    # Group coordinates into (x, y) pairs
    points = []
    for i in range(0, len(coords), 2):
        if i + 1 < len(coords):
            points.append((coords[i], coords[i + 1]))
    
    return points

def calculate_bounding_box(points):
    """Calculate bounding box from list of (x, y) points"""
    if not points:
        return 0, 0, 100, 100
    
    x_coords = [p[0] for p in points]
    y_coords = [p[1] for p in points]
    
    min_x = min(x_coords)
    max_x = max(x_coords)
    min_y = min(y_coords)
    max_y = max(y_coords)
    
    return min_x, min_y, max_x, max_y

def create_cropped_svg(country_code, country_data):
    """Create a properly cropped SVG for a country"""
    path_data = country_data['path']
    country_name = country_data['name']
    
    # Parse path and calculate bounding box
    points = parse_svg_path(path_data)
    min_x, min_y, max_x, max_y = calculate_bounding_box(points)
    
    # Add padding (10% of the larger dimension)
    width = max_x - min_x
    height = max_y - min_y
    padding = max(width, height) * 0.1
    
    # Calculate viewBox with padding
    viewbox_x = min_x - padding
    viewbox_y = min_y - padding
    viewbox_width = width + (2 * padding)
    viewbox_height = height + (2 * padding)
    
    # Create SVG content
    svg_content = f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" 
     viewBox="{viewbox_x:.1f} {viewbox_y:.1f} {viewbox_width:.1f} {viewbox_height:.1f}" 
     style="width: 100%; height: 100%;">
  <path d="{path_data}" 
        fill="rgba(100, 150, 255, 0.3)" 
        stroke="rgba(255, 255, 255, 0.8)" 
        stroke-width="2"
        style="filter: drop-shadow(0 0 10px rgba(100, 150, 255, 0.4));" />
</svg>'''
    
    return svg_content

def main():
    # Load countries data
    with open('maps/countries.json', 'r') as f:
        countries = json.load(f)
    
    # Create output directory
    os.makedirs('maps/cropped', exist_ok=True)
    
    print(f"Creating cropped SVGs for {len(countries)} countries...")
    
    for country_code, country_data in countries.items():
        try:
            svg_content = create_cropped_svg(country_code, country_data)
            
            filename = f"maps/cropped/{country_code}.svg"
            with open(filename, 'w') as f:
                f.write(svg_content)
            
            print(f"✅ {country_code}: {country_data['name']}")
            
        except Exception as e:
            print(f"❌ {country_code}: {e}")
    
    print(f"\nDone! Created cropped SVGs in maps/cropped/")

if __name__ == "__main__":
    main()
