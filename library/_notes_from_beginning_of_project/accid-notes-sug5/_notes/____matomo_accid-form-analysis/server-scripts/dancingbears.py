#!/usr/bin/env python3
"""
A.C.C.I.D. Python Development Server - TRIPPY EDITION
Serves projects from their _trip folders
Much simpler, much happier server! 🚀
"""
# accid_trippppp.py

import http.server
import socketserver
import webbrowser
import threading
import time
import os
import sys
import socket
import json
import glob

def is_port_available(port):
    """Check if port is available"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(('localhost', port))
            return True
        except OSError:
            return False

def get_all_projects():
    """Get list of all project folders (except accid)"""
    projects = []
    for item in os.listdir('.'):
        if os.path.isdir(item) and item != 'accid' and not item.startswith('.'):
            # Check if it has a _trip folder
            trip_folder = os.path.join(item, '_trip')
            has_trip = os.path.exists(trip_folder) and os.path.isdir(trip_folder)
            projects.append({
                'name': item,
                'has_trip': has_trip,
                'trip_path': trip_folder if has_trip else None
            })
    return projects

def find_promoted_project():
    """Find project with _trip suffix (promoted to root)"""
    for item in os.listdir('.'):
        if os.path.isdir(item) and item.endswith('_trip') and item != 'accid':
            return item
    return None

def generate_project_index():
    """Generate HTML index of all projects"""
    projects = get_all_projects()
    promoted = find_promoted_project()

    html = """<!DOCTYPE html>
<html>
<head>
    <title>🚀 A.C.C.I.D. Project Dashboard</title>
    <style>
        body { font-family: monospace; max-width: 800px; margin: 50px auto; padding: 20px; }
        .project { margin: 15px 0; padding: 15px; border: 1px solid #ccc; border-radius: 8px; }
        .promoted { background: #e8f5e8; border-color: #4CAF50; }
        .trip-ready { background: #f0f8ff; }
        .no-trip { background: #fff8dc; }
        a { text-decoration: none; color: #333; font-weight: bold; }
        a:hover { color: #007acc; }
        .status { font-size: 0.8em; color: #666; }
        .admin-link { background: #ff6b6b; color: white; padding: 10px 20px;
                     text-decoration: none; border-radius: 5px; display: inline-block; margin: 20px 0; }
    </style>
</head>
<body>
    <h1>🚀 A.C.C.I.D. Projects</h1>
    <a href="/accid/" class="admin-link">🔧 Admin Dashboard</a>

    """

    if promoted:
        html += f'<div class="project promoted"><h3>🌟 Currently Featured: <a href="/">{promoted.replace("_trip", "")}</a></h3><div class="status">This project is serving at the root URL</div></div>'

    for project in projects:
        css_class = "trip-ready" if project['has_trip'] else "no-trip"
        status = "Ready to serve" if project['has_trip'] else "No _trip folder yet"

        html += f'''
        <div class="project {css_class}">
            <h3><a href="/{project['name']}/">{project['name']}</a></h3>
            <div class="status">{status}</div>
        </div>
        '''

    html += """
    </body>
    </html>
    """
    return html

         # one of thes is for the path to the bottoer fioe?
          #  BLOTTER_DIR = f"{PROJECT_NAME}/sugarcube/"
          #  BLOTTER_DIR = form_data.get('BLOTTER_DIR', 'unknown')

            # Create config file
            #config_dir = Path('dashboard/private')
           # config_dir = Path(BLOTTER_DIR)

def start_server():
    """Start the HTTP server"""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    #blotter_file = os.path.join(script_dir, '.accid_blotter.json')




     # Look for project blotter (passed as argument)
    if len(sys.argv) > 1:
        project_name = sys.argv[1]
        blotter_file = os.path.join(script_dir, project_name, 'sugarcube', '.accid_blotter.json')
    else:
        # Fallback to root
        blotter_file = os.path.join(script_dir, '.accid_blotter.json')




    if os.path.exists(blotter_file):
        with open(blotter_file, 'r') as f:
            config = json.load(f)
        ACCID_DASHBOARD_PORT = int(config.get('ACCID_DASHBOARD_PORT'))
        PROJECT_NAME = config.get('PROJECT_NAME')
        PROJECT_DIR = config.get('PROJECT_NAME')
        BLOTTER_DIR = config.get('BLOTTER_DIR')
        ACCID_DIR = config.get('ACCID_DIR')
        print(f"📋 Loaded from blotter: PROJECT_NAME={PROJECT_NAME}")
    else:
        print("❌ No blotter found!")
        return

    os.chdir(ACCID_DIR)

    class TrippyHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, fmt, *args):
            # Custom logging with trip vibes
            print(f"🌐 {self.address_string()} - {fmt % args}")

# and we may wan t to send them to /ACCID/index.html - NOT MAIN ROOT INDEX?


        def do_GET(self):
            print(f"🎯 Request: {self.path}")

            # ROOT BEHAVIOR: Show promoted project or project index
            if self.path in ('/', '/index.html'):
                promoted = find_promoted_project()
                if promoted:
                    # Serve promoted project's _trip folder
                    trip_index = os.path.join(promoted, 'index.html')
                    if os.path.exists(trip_index):
                        self.path = f'/{trip_index}'
                        print(f"✨ Serving promoted project: {promoted}")
                        return super().do_GET()

                # No promoted project, show project index
                html = generate_project_index()
                self.send_response(200)
                self.send_header('Content-type', 'text/html')
                self.end_headers()
                self.wfile.write(html.encode())
                return

            # PROJECT ROUTING: /projectname/ -> projectname/_trip/
            path_parts = self.path.strip('/').split('/')
            if path_parts[0] and path_parts[0] != 'accid':
                project_name = path_parts[0]

                # Check if project exists and has _trip folder
                project_dir = os.path.join('.', project_name)
                trip_dir = os.path.join(project_dir, '_trip')

                if os.path.exists(project_dir) and os.path.exists(trip_dir):
                    # Rebuild path to point to _trip folder
                    remaining_path = '/'.join(path_parts[1:]) if len(path_parts) > 1 else 'index.html'
                    if remaining_path == '':
                        remaining_path = 'index.html'

                    self.path = f'/{project_name}/_trip/{remaining_path}'
                    print(f"🚀 Serving from _trip: {self.path}")
                    return super().do_GET()
                else:
                    # Project doesn't exist or no _trip folder
                    self.send_error(404, f"Project '{project_name}' not found or not published")
                    return

            # DEFAULT: Let SimpleHTTPRequestHandler handle it (accid, etc.)
            return super().do_GET()

        def do_POST(self):
            """Handle POST requests for project management"""
            if self.path == '/api/update-project-field':
                try:
                    # Read POST data
                    content_length = int(self.headers.get('Content-Length', 0))
                    post_data = self.rfile.read(content_length).decode('utf-8')
                    data = json.loads(post_data)

                    print(f"🔍 Received: {data}")

                    # Get project details
                    field = data.get('field', 'unknown')
                    value = data.get('value', '')

                    print(f"🔍 Updating: {PROJECT_NAME}.{field} = '{value}'")

                    # Load JSON file
                    storage_file = os.path.join('accid', '_trip', 'private', 'accid_storage.json')
                    if os.path.exists(storage_file):
                        with open(storage_file, 'r') as f:
                            storage_data = json.load(f)
                    else:
                        storage_data = {"projects": []}

                    # Update or append project entry
                    projects = storage_data["projects"]
                    project_found = False
                    for project in projects:
                        if project["name"] == PROJECT_NAME:
                            project[field] = value
                            project["lastModified"] = time.strftime('%Y-%m-%dT%H:%M:%S.000000')
                            project_found = True
                            print(f"✅ Updated {PROJECT_NAME}.{field} = '{value}'")
                            break
                    if not project_found:
                        new_project = {
                            "name": PROJECT_NAME,
                            "type": "unknown",
                            "status": "active",
                            "description": "",
                            "storageUrl": "",
                            "lastModified": time.strftime('%Y-%m-%dT%H:%M:%S.000000'),
                            "created": time.strftime('%Y-%m-%dT%H:%M:%S.000000'),
                            field: value
                        }
                        projects.append(new_project)
                        print(f"✅ Created new project: {PROJECT_NAME}")

                    # Save JSON file
                    os.makedirs(os.path.dirname(storage_file), exist_ok=True)
                    with open(storage_file, 'w') as f:
                        json.dump(storage_data, f, indent=2)

                    # Send success response
                    response = json.dumps({"status": "success"})
                    self.send_response(200)
                    self.send_header('Content-type', 'application/json')
                    self.end_headers()
                    self.wfile.write(response.encode())

                except Exception as e:
                    print(f"❌ POST error: {e}")
                    self.send_error(500, f"Error: {e}")
            else:
                self.send_error(404, "API endpoint not found")

    # Try ACCID_DASHBOARD_PORT first, then fallbacks
    FALLBACK_PORTS = [8888, 9000]

    PORT = ACCID_DASHBOARD_PORT
    if not is_port_available(PORT):
        print(f"⚠️ Port {PORT} is already in use, trying alternatives...")
        for alt_port in FALLBACK_PORTS:
            if is_port_available(alt_port):
                PORT = alt_port
                print(f"✅ Using alternative port: {PORT}")
                break
        else:
            print("❌ All ports are in use! Please free a port and try again.")
            return

    try:
        with socketserver.TCPServer(("", PORT), TrippyHandler) as httpd:
            print(f"🚀 A.C.C.I.D. TRIPPY Server starting...")
            print(f"📁 Serving: {ACCID_DIR}")
            print(f"🌐 Dashboard: http://localhost:{PORT}/")
            print(f"🔧 Admin: http://localhost:{PORT}/accid/")
            print(f"✨ All projects available at: http://localhost:{PORT}//")
            print(f"🛑 Stop server: Press Ctrl+C")
            print("=" * 60)

            projects = get_all_projects()
            promoted = find_promoted_project()

            if promoted:
                print(f"🌟 Featured project: {promoted.replace('_trip', '')} (serving at root)")

            print(f"📦 Found {len(projects)} projects:")
            for project in projects:
                status = "✅ Ready" if project['has_trip'] else "⚠️ No _trip folder"
                print(f"   • {project['name']} - {status}")

            print("=" * 60)

            def open_browser():
                time.sleep(2)
                webbrowser.open(f'http://localhost:{PORT}/accid/')

            threading.Thread(target=open_browser, daemon=True).start()
            httpd.serve_forever()

    except KeyboardInterrupt:
        print(f"\n🛑 Server stopped by user")
    except OSError as e:
        if "Address already in use" in str(e):
            print(f"❌ Port {PORT} is already in use!")
            print("Try: pkill -f 'python.*http.server' or use different port")
        else:
            print(f"❌ Server error: {e}")

if __name__ == "__main__":
    start_server()