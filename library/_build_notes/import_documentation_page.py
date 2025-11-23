#!/usr/bin/env python3
"""
Import the documentation page scaffold into htmlitall_trip project
"""
import json
from pathlib import Path

# Paths
DROPPER_PATH = Path("/Volumes/SpiffyMagic/ACCID_SINGLE/data/htmlitall_trip/accid_dropper.json")
DOC_PAGE_PATH = Path("/Volumes/SpiffyMagic/ACCID_SINGLE/_build_notes/HTML_Builder_Documentation_Page.json")

# Load the dropper
with open(DROPPER_PATH, 'r') as f:
    dropper = json.load(f)

# Load the documentation page
with open(DOC_PAGE_PATH, 'r') as f:
    doc_page = json.load(f)

# Add the documentation page to the dropper
dropper['html_builder']['pages']['documentation'] = {
    "id": doc_page['page_id'],
    "name": doc_page['page_name'],
    "slug": doc_page['page_slug'],
    "title": doc_page['page_title'],
    "description": doc_page['page_description'],
    "modules": doc_page['modules']
}

# Save back to dropper
with open(DROPPER_PATH, 'w') as f:
    json.dump(dropper, f, indent=2)

print("✅ Documentation page imported successfully!")
print(f"   Added page: {doc_page['page_name']}")
print(f"   Slug: {doc_page['page_slug']}")
print(f"   Modules: {len(doc_page['modules'])}")
print(f"\n   View at: http://htmlitall.localhost:9847/documentation.html")
