#!/usr/bin/env python3
"""
COMPLETE ACCID BRIDGE - Fixed version with GET handler
"""

import json
import os
import subprocess
import platform
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path

class ACCIDSetupHandler(BaseHTTPRequestHandler):

    def do_GET(self):
        """Handle GET requests (when someone visits in browser)"""
        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()

        html = """
        <h1>🚀 ACCID Python Bridge</h1>
        <p>✅ Bridge is running and ready for setup requests!</p>
        <p>📡 Listening on port 9848</p>
        <p>🔗 Waiting for form submissions from accid_taker.html</p>
        """
        self.wfile.write(html.encode('utf-8'))

    def do_POST(self):
        """Handle POST requests from the form"""
        if self.path == '/run_setup':
            self.handle_setup()
        else:
            self.send_error(404, "Endpoint not found")

    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def handle_setup(self):
        """Process the setup request"""
        try:
            # Read form data
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            form_data = json.loads(post_data.decode('utf-8'))

            project_name = form_data.get('DEV_PROJECT', 'unknown')
            print(f"🚀 Setup request for project: {project_name}")
            print(f"📄 Form data received: {form_data}")

            # Create config file
            config_dir = Path('dashboard/private')
            config_dir.mkdir(parents=True, exist_ok=True)

            config_file = config_dir / 'accid_config.json'
            with open(config_file, 'w') as f:
                json.dump(form_data, f, indent=2)

            print(f"✅ Created config file: {config_file}")

            # Send success response
            self.send_json({
                'success': True,
                'message': f'Config created for {project_name}',
                'config_file': str(config_file)
            })

            # Try to run setup script (optional - comment out for testing)
            setup_script = config_dir / 'setup_accid_script.sh'
            if setup_script.exists():
                print(f"🔧 Found setup script: {setup_script}")
                print("🚀 Starting setup script...")
                # Run in background so response isn't delayed
                subprocess.Popen([str(setup_script), "--auto"], cwd=str(Path.cwd()))
                print("✅ Setup script started in background")
            else:
                print(f"⚠️ Setup script not found: {setup_script}")
                print("📝 Config file created, but setup script needs to be run manually")

        except Exception as e:
            print(f"❌ Error handling setup: {e}")
            self.send_json({
                'success': False,
                'error': str(e)
            })

    def send_json(self, data):
        """Send JSON response"""
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2).encode('utf-8'))

def run_setup_script():
    try:
        # Launch in new terminal window instead of subprocess
        if platform.system() == "Darwin":  # macOS
            os.system(f'osascript -e \'tell app "Terminal" to do script "cd {os.getcwd()} && ./dashboard/private/setup_accid_script.sh --auto"\'')
        elif platform.system() == "Linux":
            os.system(f'gnome-terminal -- bash -c "cd {os.getcwd()} && ./dashboard/private/setup_accid_script.sh --auto; read -p \\"Press Enter to close...\\""')
        else:  # Windows
            os.system(f'start cmd /k "cd {os.getcwd()} && bash ./dashboard/private/setup_accid_script.sh --auto"')
            
        return {"status": "success", "message": "Setup launched in new terminal"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

def main():
    port = 9848

    print("🚀 ACCID Python Bridge Starting...")
    print(f"📡 Server will run on: http://localhost:{port}")
    print(f"📁 Working directory: {Path.cwd()}")
    print("🔗 Ready to receive setup requests from accid_taker.html")
    print("🌐 You can visit http://localhost:9848 in browser to test")
    print("🛑 Press Ctrl+C to stop")
    print("-" * 50)

    try:
        server = HTTPServer(('localhost', port), ACCIDSetupHandler)
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n🔄 Shutting down bridge...")
        print("✅ Bridge stopped")
    except Exception as e:
        print(f"❌ Server error: {e}")

if __name__ == '__main__':
    main()
