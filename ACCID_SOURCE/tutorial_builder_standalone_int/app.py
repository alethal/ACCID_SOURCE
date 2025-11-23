#!/usr/bin/env python3

# ============================================================================
# TUTORIAL BUILDER - STANDALONE VERSION
# ============================================================================
# Pure tutorial builder functionality - no ACCID dependencies
# Designed for easy extraction and standalone deployment

import os
import json
import time
import re
import shutil
import urllib.request
import urllib.parse
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, Optional, List

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles

# ============================================================================
# CONFIGURATION
# ============================================================================

# Port configuration
PORT = int(os.environ.get("PORT", 9847))

# Data directory
DATA = Path("data")
DATA.mkdir(exist_ok=True)

# FastAPI app
app = FastAPI(title="Tutorial Builder", version="1.0.0")

# Serve static files
app.mount("/static", StaticFiles(directory="static"), name="static")

# ============================================================================
# DROPBOX INTEGRATION (Tutorial-specific)
# ============================================================================

DROPBOX_AUTH_URL = "https://www.dropbox.com/oauth2/authorize"
DROPBOX_TOKEN_URL = "https://api.dropboxapi.com/oauth2/token"

# Simple token storage (in production, use proper database)
_token_store: Dict[str, str] = {}

def _get_access_token(dev_project: str) -> Optional[str]:
    """Get Dropbox access token for project"""
    return _token_store.get(dev_project)

def _store_access_token(dev_project: str, token: str):
    """Store Dropbox access token for project"""
    _token_store[dev_project] = token

# ============================================================================
# TUTORIAL PROJECT MANAGEMENT
# ============================================================================

@app.get("/", response_class=HTMLResponse)
async def home():
    """Tutorial Builder home page"""
    return """
    <!DOCTYPE html>
    <html>
    <head>
        <title>Tutorial Builder</title>
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; margin: 40px; background: #f8f9fa; }
            .container { max-width: 800px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            h1 { color: #333; margin-bottom: 30px; }
            .create-form { background: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0; }
            input, textarea, button { width: 100%; padding: 12px; margin: 8px 0; border: 1px solid #ddd; border-radius: 4px; box-sizing: border-box; }
            button { background: #0d6efd; color: white; cursor: pointer; }
            button:hover { background: #0b5ed7; }
            .projects { margin-top: 30px; }
            .project-item { background: #f8f9fa; padding: 15px; margin: 10px 0; border-radius: 4px; display: flex; justify-content: space-between; align-items: center; }
        </style>
    </head>
    <body>
        <div class="container">
            <h1>🎯 Tutorial Builder</h1>
            <p>Create interactive tutorials with custom backgrounds and story flow connections.</p>

            <div class="create-form">
                <h3>Create New Tutorial</h3>
                <input type="text" id="projectName" placeholder="Project name (e.g., my-tutorial)">
                <input type="text" id="projectTitle" placeholder="Tutorial title">
                <textarea id="projectDescription" placeholder="Brief description" rows="3"></textarea>
                <button onclick="createTutorial()">🚀 Create Tutorial</button>
            </div>

            <div class="projects" id="projectsList">
                <h3>Your Tutorials</h3>
                <p>Loading...</p>
            </div>
        </div>

        <script>
            async function createTutorial() {
                const name = document.getElementById('projectName').value.trim();
                const title = document.getElementById('projectTitle').value.trim();
                const description = document.getElementById('projectDescription').value.trim();

                if (!name || !title) {
                    alert('Please enter project name and title');
                    return;
                }

                try {
                    const response = await fetch('/api/tutorial/create-project', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name, title, description })
                    });

                    const result = await response.json();

                    if (result.success) {
                        alert('Tutorial created successfully!');
                        window.open(result.project.url, '_blank');
                        loadProjects();
                    } else {
                        alert('Failed to create tutorial: ' + result.error);
                    }
                } catch (error) {
                    alert('Error: ' + error.message);
                }
            }

            async function loadProjects() {
                try {
                    const response = await fetch('/api/tutorial/projects');
                    const result = await response.json();

                    const projectsList = document.getElementById('projectsList');

                    if (result.success && result.projects.length > 0) {
                        projectsList.innerHTML = '<h3>Your Tutorials</h3>' +
                            result.projects.map(project => `
                                <div class="project-item">
                                    <div>
                                        <strong>${project.title}</strong><br>
                                        <small>${project.description || 'No description'}</small>
                                    </div>
                                    <div>
                                        <a href="${project.url}" target="_blank" style="margin-right: 10px;">Edit</a>
                                        <a href="${project.view_url}" target="_blank">View</a>
                                    </div>
                                </div>
                            `).join('');
                    } else {
                        projectsList.innerHTML = '<h3>Your Tutorials</h3><p>No tutorials yet. Create your first one above!</p>';
                    }
                } catch (error) {
                    document.getElementById('projectsList').innerHTML = '<h3>Your Tutorials</h3><p>Error loading projects</p>';
                }
            }

            // Load projects on page load
            loadProjects();
        </script>
    </body>
    </html>
    """

@app.get("/api/tutorial/projects")
async def list_tutorial_projects():
    """List all tutorial projects"""
    try:
        projects = []

        for item in DATA.iterdir():
            if item.is_dir() and item.name.endswith('_trip'):
                project_name = item.name[:-5]  # Remove '_trip' suffix
                gallery_file = item / "gallery-data.json"

                if gallery_file.exists():
                    with open(gallery_file, 'r') as f:
                        data = json.load(f)

                    project_info = data.get('project', {})

                    projects.append({
                        'name': project_name,
                        'title': project_info.get('title', project_name),
                        'description': project_info.get('subtitle', ''),
                        'created': project_info.get('created', ''),
                        'url': f"http://{project_name}.localhost:{PORT}/grid?edit=1",
                        'view_url': f"http://{project_name}.localhost:{PORT}/location/"
                    })

        return JSONResponse({"success": True, "projects": projects})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

# ============================================================================
# TUTORIAL CONTENT SERVING
# ============================================================================

@app.get("/{path:path}")
async def serve_tutorial_content(request: Request, path: str):
    """Serve tutorial content based on subdomain"""
    host = request.headers.get("host", "")

    # Extract project name from subdomain
    if ".localhost:" in host:
        project_name = host.split(".localhost:")[0]
        tutorial_dir = DATA / f"{project_name}_trip"

        if tutorial_dir.exists():
            # Serve tutorial files
            if path == "" or path == "/":
                path = "grid/index.html"
            elif path.endswith("/"):
                path = path + "index.html"

            file_path = tutorial_dir / path

            if file_path.exists() and file_path.is_file():
                return FileResponse(file_path)

    # Fallback to main page
    return await home()

# ============================================================================
# TUTORIAL BUILDER API ENDPOINTS
# ============================================================================

@app.post("/api/tutorial/create-project")
async def create_tutorial_project(request: Request):
    """Create a new tutorial builder project"""
    try:
        body = await request.json()
        project_name = body.get("name", "").strip()
        project_title = body.get("title", "New Tutorial")
        project_description = body.get("description", "")

        if not project_name:
            raise HTTPException(status_code=400, detail="Project name required")

        # Sanitize project name
        dev_project = re.sub(r'[^a-zA-Z0-9_-]', '', project_name.lower().replace(' ', '_'))

        # Create tutorial directory
        tutorial_dir = DATA / f"{dev_project}_trip"

        if tutorial_dir.exists():
            raise HTTPException(status_code=400, detail="Tutorial project already exists")

        tutorial_dir.mkdir(parents=True, exist_ok=True)

        # Create subdirectories
        (tutorial_dir / "grid").mkdir(exist_ok=True)
        (tutorial_dir / "location").mkdir(exist_ok=True)

        # Copy template files (if they exist)
        template_dir = Path("templates/tutorial")
        if template_dir.exists():
            if (template_dir / "grid.html").exists():
                shutil.copy2(template_dir / "grid.html", tutorial_dir / "grid" / "index.html")
            if (template_dir / "location.html").exists():
                shutil.copy2(template_dir / "location.html", tutorial_dir / "location" / "index.html")

        # Create initial gallery-data.json
        initial_data = {
            "project": {
                "title": project_title,
                "subtitle": project_description,
                "type": "tutorial",
                "created": datetime.now().isoformat(),
                "authors": [],
                "background": {"type": "none"}
            },
            "nodes": [
                {
                    "id": f"welcome-{int(time.time() * 1000)}",
                    "type": "info",
                    "title": "Welcome to Your Tutorial",
                    "content": {
                        "description": "This is your first tutorial node. Click 'Tutorial Background' to upload a background image, then start adding content!"
                    },
                    "position": {"x": 50, "y": 50},
                    "parent": None,
                    "children": [],
                    "connections": [],
                    "order": 0,
                    "created": datetime.now().isoformat()
                }
            ],
            "last_modified": datetime.now().isoformat()
        }

        # Save initial data
        with open(tutorial_dir / "gallery-data.json", 'w') as f:
            json.dump(initial_data, f, indent=2)

        return JSONResponse({
            "success": True,
            "project": {
                "name": dev_project,
                "title": project_title,
                "description": project_description,
                "url": f"http://{dev_project}.localhost:{PORT}/grid?edit=1",
                "view_url": f"http://{dev_project}.localhost:{PORT}/location/"
            }
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/upload-background")
async def upload_tutorial_background(dev_project: str, request: Request):
    """Upload background file to Dropbox for tutorial"""
    try:
        form = await request.form()
        file = form.get("file")

        if not file:
            raise HTTPException(status_code=400, detail="No file provided")

        # Get Dropbox access token
        access_token = _get_access_token(dev_project)
        if not access_token:
            raise HTTPException(status_code=401, detail="Dropbox not connected")

        # Read file content
        file_content = await file.read()
        file_name = file.filename

        # Upload to Dropbox
        dropbox_path = f"/backgrounds/{file_name}"

        upload_url = "https://content.dropboxapi.com/2/files/upload"
        headers = {
            "Authorization": f"Bearer {access_token}",
            "Dropbox-API-Arg": json.dumps({
                "path": dropbox_path,
                "mode": "overwrite"
            }),
            "Content-Type": "application/octet-stream"
        }

        req = urllib.request.Request(upload_url, data=file_content, headers=headers)

        with urllib.request.urlopen(req) as response:
            upload_result = json.loads(response.read().decode())

        # Create shared link
        share_url = "https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings"
        share_headers = {
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json"
        }
        share_data = json.dumps({"path": dropbox_path})

        share_req = urllib.request.Request(share_url, data=share_data.encode(), headers=share_headers)

        try:
            with urllib.request.urlopen(share_req) as response:
                share_result = json.loads(response.read().decode())
                shared_url = share_result["url"].replace("?dl=0", "?raw=1")
        except:
            # Fallback URL format
            shared_url = f"https://dl.dropboxusercontent.com/s/{upload_result['id']}/{file_name}"

        return JSONResponse({
            "success": True,
            "url": shared_url,
            "filename": file_name,
            "path": dropbox_path
        })

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.put("/api/tutorial/{dev_project}/background/update")
async def update_tutorial_background(dev_project: str, request: Request):
    """Update tutorial project background information"""
    try:
        body = await request.json()
        background_data = body.get("background")

        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        if "project" not in data:
            data["project"] = {}

        if background_data:
            data["project"]["background"] = background_data

        data["last_modified"] = datetime.now().isoformat()

        with open(gallery_file, 'w') as f:
            json.dump(data, f, indent=2)

        return JSONResponse({"success": True, "background": background_data})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.delete("/api/tutorial/{dev_project}/background/remove")
async def remove_tutorial_background(dev_project: str):
    """Remove tutorial background"""
    try:
        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        if "project" in data and "background" in data["project"]:
            del data["project"]["background"]

        data["last_modified"] = datetime.now().isoformat()

        with open(gallery_file, 'w') as f:
            json.dump(data, f, indent=2)

        return JSONResponse({"success": True})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/nodes")
async def create_tutorial_node(dev_project: str, request: Request):
    """Create a new tutorial node"""
    try:
        body = await request.json()
        node_data = body.get("node")

        if not node_data:
            raise HTTPException(status_code=400, detail="Node data required")

        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        if "nodes" not in data:
            data["nodes"] = []

        if "id" not in node_data:
            node_data["id"] = f"node-{int(time.time() * 1000)}"

        node_defaults = {
            "type": "info",
            "title": "New Node",
            "content": {"description": ""},
            "position": None,
            "parent": None,
            "children": [],
            "connections": [],
            "order": len(data["nodes"]),
            "created": datetime.now().isoformat()
        }

        new_node = {**node_defaults, **node_data}
        data["nodes"].append(new_node)
        data["last_modified"] = datetime.now().isoformat()

        with open(gallery_file, 'w') as f:
            json.dump(data, f, indent=2)

        return JSONResponse({"success": True, "node": new_node})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.get("/api/tutorial/{dev_project}/nodes")
async def get_tutorial_nodes(dev_project: str):
    """Get all tutorial nodes"""
    try:
        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        nodes = data.get("nodes", [])
        return JSONResponse({"success": True, "nodes": nodes})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.put("/api/tutorial/{dev_project}/nodes/{node_id}")
async def update_tutorial_node(dev_project: str, node_id: str, request: Request):
    """Update a tutorial node"""
    try:
        body = await request.json()
        updates = body.get("updates", {})

        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        nodes = data.get("nodes", [])
        node_found = False

        for i, node in enumerate(nodes):
            if node.get("id") == node_id:
                nodes[i] = {**node, **updates, "modified": datetime.now().isoformat()}
                node_found = True
                break

        if not node_found:
            raise HTTPException(status_code=404, detail="Node not found")

        data["last_modified"] = datetime.now().isoformat()

        with open(gallery_file, 'w') as f:
            json.dump(data, f, indent=2)

        return JSONResponse({"success": True, "node": nodes[i]})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.put("/api/tutorial/{dev_project}/nodes/{node_id}/convert")
async def convert_node_type(dev_project: str, node_id: str, request: Request):
    """Convert a node from one type to another"""
    try:
        body = await request.json()
        new_type = body.get("type")

        if new_type not in ["general", "grouper", "info", "pooler"]:
            raise HTTPException(status_code=400, detail="Invalid node type")

        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        nodes = data.get("nodes", [])
        node_found = False

        for i, node in enumerate(nodes):
            if node.get("id") == node_id:
                old_type = node.get("type", "info")
                nodes[i]["type"] = new_type
                nodes[i]["modified"] = datetime.now().isoformat()

                # Type-specific data migration
                if new_type == "general":
                    nodes[i]["content"] = {
                        "description": node.get("content", {}).get("description", "")[:100]
                    }
                elif new_type == "grouper":
                    if "content" not in nodes[i]:
                        nodes[i]["content"] = {}
                    nodes[i]["content"]["overview"] = node.get("content", {}).get("description", "")
                elif new_type == "pooler":
                    if "content" not in nodes[i]:
                        nodes[i]["content"] = {}
                    nodes[i]["content"]["connection_summary"] = node.get("content", {}).get("description", "")

                node_found = True
                break

        if not node_found:
            raise HTTPException(status_code=404, detail="Node not found")

        data["last_modified"] = datetime.now().isoformat()

        with open(gallery_file, 'w') as f:
            json.dump(data, f, indent=2)

        return JSONResponse({"success": True, "node": nodes[i], "converted_from": old_type, "converted_to": new_type})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

@app.post("/api/tutorial/{dev_project}/nodes/{node_id}/connections")
async def add_node_connection(dev_project: str, node_id: str, request: Request):
    """Add a connection between nodes"""
    try:
        body = await request.json()
        target_node_id = body.get("target_node_id")
        connection_type = body.get("type", "related")

        if not target_node_id:
            raise HTTPException(status_code=400, detail="Target node ID required")

        tutorial_dir = DATA / f"{dev_project}_trip"
        gallery_file = tutorial_dir / "gallery-data.json"

        if not gallery_file.exists():
            raise HTTPException(status_code=404, detail="Tutorial project not found")

        with open(gallery_file, 'r') as f:
            data = json.load(f)

        nodes = data.get("nodes", [])
        source_node = None
        target_node = None

        for node in nodes:
            if node.get("id") == node_id:
                source_node = node
            elif node.get("id") == target_node_id:
                target_node = node

        if not source_node:
            raise HTTPException(status_code=404, detail="Source node not found")
        if not target_node:
            raise HTTPException(status_code=404, detail="Target node not found")

        if "connections" not in source_node:
            source_node["connections"] = []

        connection = {
            "node_id": target_node_id,
            "type": connection_type,
            "created": datetime.now().isoformat()
        }

        # Avoid duplicate connections
        existing = [c for c in source_node["connections"] if c.get("node_id") == target_node_id]
        if not existing:
            source_node["connections"].append(connection)

        data["last_modified"] = datetime.now().isoformat()

        with open(gallery_file, 'w') as f:
            json.dump(data, f, indent=2)

        return JSONResponse({"success": True, "connection": connection, "source_node": source_node["id"]})

    except Exception as e:
        return JSONResponse({"success": False, "error": str(e)}, status_code=500)

# ============================================================================
# MAIN EXECUTION
# ============================================================================

if __name__ == "__main__":
    import uvicorn

    print("🎯 Starting Tutorial Builder (Standalone)")
    print(f"🚀 Server: http://localhost:{PORT}")
    print(f"📚 Create tutorials and access them at: http://[project-name].localhost:{PORT}")

    try:
        uvicorn.run(app, host="0.0.0.0", port=PORT)
    except Exception as e:
        print(f"❌ Failed to start server: {e}")
        exit(1)
