#!/usr/bin/env python3
"""
A.C.C.I.D. Python Development Server
Starts HTTP server and opens browser
"""

import http.server
import socketserver
import webbrowser
import threading
import time
import os
import sys
import socket
import json

def is_port_available(port):
    """Check if port is available"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(('localhost', port))
            return True
        except OSError:
            return False

def start_server():
    """Start the HTTP server"""
    script_dir = os.path.dirname(os.path.abspath(__file__))
    blotter_file = os.path.join(script_dir, '.accid_blotter.json')

    if os.path.exists(blotter_file):
        with open(blotter_file, 'r') as f:
            config = json.load(f)
        ACCID_DASHBOARD_PORT = int(config.get('ACCID_DASHBOARD_PORT'))
        DEV_PROJECT = config.get('DEV_PROJECT')
        PROJECT_DIR = config.get('PROJECT_DIR')
        ACCID_DIR = config.get('ACCID_DIR')
        print(f"📋 Loaded from blotter: DEV_PROJECT={DEV_PROJECT}")
    else:
        print("❌ No blotter found!")
        return

    os.chdir(ACCID_DIR)
class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"🌐 {self.address_string()} - {fmt % args}")

    def do_GET(self):
        # Get project info
        project_config_path = f"projects/{DEV_PROJECT}_sugarcube/.accid_blotter.json"
        project_type = self.get_project_type(project_config_path)

        preview_prefix = f"/{DEV_PROJECT}-built-in-preview"

        # UNIFIED PREVIEW ROUTING - Works for both React and HTML
        if self.path.startswith(preview_prefix):
            return self.handle_preview_request(project_type)

        # Asset patching for both project types
        return self.handle_asset_request(project_type)

    def get_project_type(self, config_path):
        """Determine if project is React or HTML"""
        try:
            import json
            with open(config_path, 'r') as f:
                config = json.load(f)
            return config.get('PROJECT_TYPE', 'html')  # Default to html
        except:
            return 'html'  # Fallback

    def handle_preview_request(self, project_type):
        """Handle preview URLs for both React and HTML projects"""
        preview_prefix = f"/{DEV_PROJECT}-built-in-preview"
        rel = self.path[len(preview_prefix):] or "/"

        if project_type == 'react':
            # REACT PROJECT - Serve from dist/ folder
            if rel in ("/", ""):
                # Root of preview → dist/index.html
                self.path = f"/projects/{DEV_PROJECT}/dist/index.html"
            else:
                # Try to serve real file from dist/
                candidate = os.path.join(f"projects/{DEV_PROJECT}", "dist", rel.lstrip("/"))
                if os.path.isfile(candidate):
                    self.path = f"/projects/{DEV_PROJECT}/dist/{rel.lstrip('/')}"
                else:
                    # SPA fallback → dist/index.html
                    self.path = f"/projects/{DEV_PROJECT}/dist/index.html"

        else:
            # HTML PROJECT - Serve directly from project folder
            if rel in ("/", ""):
                # Look for index.html in project root
                self.path = f"/projects/{DEV_PROJECT}/index.html"
            else:
                # Try to serve real file from project root
                candidate = os.path.join(f"projects/{DEV_PROJECT}", rel.lstrip("/"))
                if os.path.isfile(candidate):
                    self.path = f"/projects/{DEV_PROJECT}/{rel.lstrip('/')}"
                else:
                    # Fallback to index.html
                    self.path = f"/projects/{DEV_PROJECT}/index.html"

        return super().do_GET()

    def handle_asset_request(self, project_type):
        """Handle asset requests for both project types"""

        if project_type == 'react':
            # React: Check dist folder for assets
            candidate = os.path.join(f"projects/{DEV_PROJECT}", "dist", self.path.lstrip("/"))
            if os.path.isfile(candidate):
                self.path = f"/projects/{DEV_PROJECT}/dist/{self.path.lstrip('/')}"
                return super().do_GET()

        else:
            # HTML: Check project root for assets
            candidate = os.path.join(f"projects/{DEV_PROJECT}", self.path.lstrip("/"))
            if os.path.isfile(candidate):
                self.path = f"/projects/{DEV_PROJECT}/{self.path.lstrip('/')}"
                return super().do_GET()

        # Default behavior for all other URLs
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

                    print(f"🔍 Updating: {DEV_PROJECT}.{field} = '{value}'")

                    # Load JSON file
                    storage_file = os.path.join('dashboard', 'private', 'accid_storage.json')
                    if os.path.exists(storage_file):
                        with open(storage_file, 'r') as f:
                            storage_data = json.load(f)
                    else:
                        storage_data = {"projects": []}

                    # Update or append project entry
                    projects = storage_data["projects"]
                    project_found = False
                    for project in projects:
                        if project["name"] == DEV_PROJECT:
                            project[field] = value
                            project["lastModified"] = time.strftime('%Y-%m-%dT%H:%M:%S.000000')
                            project_found = True
                            print(f"✅ Updated {DEV_PROJECT}.{field} = '{value}'")
                            break
                    if not project_found:
                        new_project = {
                            "name": DEV_PROJECT,
                            "type": "unknown",
                            "status": "active",
                            "description": "",
                            "storageUrl": "",
                            "lastModified": time.strftime('%Y-%m-%dT%H:%M:%S.000000'),
                            "created": time.strftime('%Y-%m-%dT%H:%M:%S.000000'),
                            field: value
                        }
                        projects.append(new_project)
                        print(f"✅ Created new project: {DEV_PROJECT}")

                    # Save JSON file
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
            elif self.path == '/save-config':
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                config = json.loads(post_data.decode('utf-8'))

                # Save to expected location
                config_path = os.path.join(script_dir, 'accid_config.json')
                with open(config_path, 'w') as f:
                    json.dump(config, f, indent=2)

                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.end_headers()
                self.wfile.write(b'{"status": "success"}')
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
        with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
            print(f"🚀 A.C.C.I.D. Server starting...")
            print(f"📁 Serving: {ACCID_DIR}")
            print(f"🌐 Dashboard: http://localhost:{PORT}/")
            print(f"🎯 Project: http://localhost:{PORT}/{DEV_PROJECT}/")
            print(f"🔧 API: Project management enabled")
            print(f"🛑 Stop server: Press Ctrl+C")
            print("=" * 50)

            def open_browser():
                time.sleep(2)
                webbrowser.open(f'http://localhost:{PORT}/')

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
