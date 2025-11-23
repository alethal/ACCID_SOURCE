#!/usr/bin/env python3
"""
A.C.C.I.D. Python Development Server
Starts HTTP server and opens browser with API support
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
import urllib.parse

def is_port_available(port):
    """Check if port is available"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(('localhost', port)) != 0

def start_server():
    """Start the HTTP server"""
    PRIMARY_PORT = 8000
    FALLBACK_PORTS = [8000, 8888, 9000]

    # Try primary port first, then fallbacks
    PORT = PRIMARY_PORT
    if not is_port_available(PORT):
        print(f"⚠️ Port {PORT} is already in use, trying alternatives...")
        for alt_port in FALLBACK_PORTS:
            if is_port_available(alt_port):
                PORT = alt_port
                print(f"✅ Using alternative port: {PORT}")
                break
        else:
            print("❌ All ports are in use! Please free a port and try again.")
            print("Try: pkill -f 'python.*http.server' to stop existing servers")
            return

    script_dir = os.path.dirname(os.path.abspath(__file__))  # Gets dashboard/private/
    accid_root = os.path.dirname(os.path.dirname(script_dir)) # Go up 2 levels
    os.chdir(accid_root)
    accid_dir = os.getcwd()

    # Get local folder name from current directory structure
    project_folders = [f for f in os.listdir() if os.path.isdir(f) and f not in ['dashboard', 'templates']]
    DEV_PROJECT = project_folders[0] if project_folders else "project"

    class CustomHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, format, *args):
            # Custom logging
            print(f"🌐 {self.address_string()} - {format % args}")

        def do_POST(self):
            """Handle POST requests for API calls"""
            try:
                if self.path.startswith('/api/'):
                    self.handle_api_post()
                else:
                    self.send_error(404, "Not Found")
            except Exception as e:
                print(f"❌ POST error: {e}")
                self.send_error(500, f"Server Error: {e}")

        def handle_api_post(self):
            """Handle API POST requests"""
            try:
                # Read POST data
                content_length = int(self.headers.get('Content-Length', 0))
                if content_length > 0:
                    post_data = self.rfile.read(content_length).decode('utf-8')
                    try:
                        data = json.loads(post_data)
                    except:
                        data = {}
                else:
                    data = {}

                # Route API calls
                if self.path == '/api/update-project-field':
                    self.update_project_field(data)
                elif self.path == '/api/detect-project-type':
                    self.detect_project_type()
                elif self.path == '/api/save-project-link':
                    self.save_project_link(data)
                elif self.path == '/api/list-projects':
                    self.list_projects()
                else:
                    # For now, just return success for any other API call
                    self.send_json_response({"status": "not_implemented", "message": "API endpoint exists but not implemented yet"})

            except Exception as e:
                print(f"❌ API error: {e}")
                self.send_error(500, f"API Error: {e}")

        def send_json_response(self, data, status_code=200):
            """Send JSON response"""
            response = json.dumps(data).encode('utf-8')
            self.send_response(status_code)
            self.send_header('Content-type', 'application/json')
            self.send_header('Content-length', str(len(response)))
            self.end_headers()
            self.wfile.write(response)

    def update_project_field(self, data):
        """Update project field and save to both JSON and TXT backup"""
        try:
            project_name = data.get('project_name', DEV_PROJECT)
            field_name = data.get('field_name', 'unknown')
            field_value = data.get('field_value', '')

            # Try to update JSON file
            storage_file = os.path.join('dashboard', 'private', 'accid_storage.json')

            # Load existing data or create new
            if os.path.exists(storage_file):
                with open(storage_file, 'r') as f:
                    storage_data = json.load(f)
            else:
                storage_data = {"projects": []}  # <-- ARRAY not object

            # Find the project in the array
            projects_array = storage_data["projects"]
            project_found = False

            for i, project in enumerate(projects_array):
                if project["name"] == project_name:
                    # Update this specific project
                    projects_array[i][field_name] = field_value
                    project_found = True
                    break

            if not project_found:
                # Add new project to array
                new_project = {
                    "name": project_name,
                    "type": "unknown",
                    "status": "inactive",
                    field_name: field_value
                }
                projects_array.append(new_project)

            # Save JSON file
            with open(storage_file, 'w') as f:
                json.dump(storage_data, f, indent=2)

            # BACKUP: Also save to simple .txt file
            backup_file = os.path.join('dashboard', 'private', f'project_{project_name}_backup.txt')
            with open(backup_file, 'a') as f:
                f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} - {field_name}: {field_value}\n")

            print(f"✅ Updated {project_name}.{field_name} = {field_value}")
            self.send_json_response({"status": "success", "message": "Field updated"})

        except Exception as e:
            print(f"❌ Update error: {e}")
                # If JSON fails, at least save to TXT
                try:
                    fallback_file = os.path.join('dashboard', 'private', 'project_updates_fallback.txt')
                    with open(fallback_file, 'a') as f:
                        f.write(f"{time.strftime('%Y-%m-%d %H:%M:%S')} - FAILED JSON UPDATE: {data}\n")
                    self.send_json_response({"status": "fallback_saved", "message": "Saved to fallback file"})
                except:
                    self.send_json_response({"status": "error", "message": str(e)}, 500)

        def save_project_link(self, data):
            """Save project link/URL"""
            try:
                project_name = data.get('name', DEV_PROJECT)
                link = data.get('link', '')

                # Simple text file approach
                links_file = os.path.join('dashboard', 'private', 'project_links.txt')

                # Read existing links
                existing_links = {}
                if os.path.exists(links_file):
                    with open(links_file, 'r') as f:
                        for line in f:
                            if ':' in line:
                                name, url = line.strip().split(':', 1)
                                existing_links[name.strip()] = url.strip()

                # Update the link
                existing_links[project_name] = link

                # Write back all links
                with open(links_file, 'w') as f:
                    for name, url in existing_links.items():
                        f.write(f"{name}: {url}\n")

                print(f"✅ Saved link for {project_name}: {link}")
                self.send_json_response({"status": "success"})

            except Exception as e:
                print(f"❌ Link save error: {e}")
                self.send_json_response({"status": "error", "message": str(e)}, 500)

        def detect_project_type(self):
            """Detect what type of project this is"""
            try:
                # Look in the main project directory
                project_folders = [f for f in os.listdir() if os.path.isdir(f) and f not in ['dashboard', 'templates']]
                if not project_folders:
                    self.send_json_response({
                        "type": "unknown",
                        "features": {"hasPackageJson": False, "hasIndexHtml": False}
                    })
                    return

                project_dir = project_folders[0]

                # Check for React/Node.js indicators
                has_package_json = os.path.exists(os.path.join(project_dir, 'package.json'))
                has_node_modules = os.path.exists(os.path.join(project_dir, 'node_modules'))

                # Check for HTML indicators
                has_index_html = os.path.exists(os.path.join(project_dir, 'index.html'))
                has_src_folder = os.path.exists(os.path.join(project_dir, 'src'))

                # Determine project type
                if has_package_json and has_src_folder:
                    project_type = "react"
                elif has_index_html and not has_package_json:
                    project_type = "html"
                elif has_package_json and has_index_html:
                    project_type = "both"
                else:
                    project_type = "unknown"

                features = {
                    "hasPackageJson": has_package_json,
                    "hasIndexHtml": has_index_html,
                    "hasNodeModules": has_node_modules,
                    "hasSrcFolder": has_src_folder
                }

                print(f"🔍 Detected project type: {project_type}")
                self.send_json_response({"type": project_type, "features": features})

            except Exception as e:
                print(f"❌ Detection error: {e}")
                self.send_json_response({
                    "type": "unknown",
                    "features": {"hasPackageJson": False, "hasIndexHtml": False},
                    "error": str(e)
                })

        def list_projects(self):
            """List available projects from blotter files"""
            try:
                # Look for *_blotter.sh files
                blotter_files = [f for f in os.listdir('dashboard/private') if f.endswith('_blotter.sh')]

                projects = []
                for blotter_file in blotter_files:
                    project_name = blotter_file.replace('_blotter.sh', '')
                    is_active = blotter_file == 'accid_blotter.sh' or project_name == DEV_PROJECT

                    projects.append({
                        "name": project_name,
                        "active": is_active,
                        "type": "unknown",  # Could enhance this later
                        "link": ""  # Could load from project_links.txt
                    })

                self.send_json_response(projects)

            except Exception as e:
                print(f"❌ List projects error: {e}")
                self.send_json_response([], 500)

    try:
        with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
            print(f"🚀 A.C.C.I.D. Server starting...")
            print(f"📁 Serving: {accid_dir}")
            print(f"🌐 Dashboard: http://localhost:{PORT}/")
            print(f"🎯 Project: http://localhost:{PORT}/{DEV_PROJECT}/")
            print(f"🔧 API Support: Enabled")
            print(f"🛑 Stop server: Press Ctrl+C")
            print("=" * 50)

            # Open browser after short delay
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