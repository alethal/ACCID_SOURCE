#!/usr/bin/env python3
"""
COMPLETE ACCID BRIDGE - Manual Terminal Version
"""

import json
import os
import subprocess
import time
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
        <p>🖥️ Terminal interface: <a href="http://localhost:8888" target="_blank">http://localhost:8888</a></p>
        """
        self.wfile.write(html.encode('utf-8'))

    def do_POST(self):
        """Handle POST requests from the form"""
        if self.path == '/run_setup':
            self.handle_setup()
        elif self.path == '/start_terminal':
            self.handle_start_terminal()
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
        """Process the setup request and prepare terminal"""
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

            # Start terminal for manual execution
            terminal_info = self.start_setup_terminal(project_name)

            # Send response with terminal info
            self.send_json({
                'success': True,
                'message': f'Config created for {project_name}',
                'config_file': str(config_file),
                'terminal_url': terminal_info['terminal_url'],
                'command_to_run': terminal_info['command_to_run'],
                'instructions': terminal_info['instructions']
            })

        except Exception as e:
            print(f"❌ Error handling setup: {e}")
            self.send_json({
                'success': False,
                'error': str(e)
            })

    def handle_start_terminal(self):
        """Start terminal for setup"""
        try:
            content_length = int(self.headers['Content-Length'])
            post_data = self.rfile.read(content_length)
            form_data = json.loads(post_data.decode('utf-8'))
            
            project_name = form_data.get('project_name', 'unknown')
            terminal_info = self.start_setup_terminal(project_name)
            
            self.send_json({
                'success': True,
                'terminal_info': terminal_info
            })
            
        except Exception as e:
            print(f"❌ Error starting terminal: {e}")
            self.send_json({
                'success': False,
                'error': str(e)
            })

    def start_setup_terminal(self, project_name):
        """Start pyxtermjs terminal and return setup info"""
        print(f"🖥️ Starting browser terminal for {project_name} setup...")
        
        try:
            # Try to start pyxtermjs
            terminal_process = subprocess.Popen([
                'pyxtermjs', 
                '--port', '8888',
                '--host', '127.0.0.1'
            ], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            
            # Give terminal time to start
            time.sleep(2)
            
            print("✅ Terminal started successfully")
            
        except FileNotFoundError:
            # Fallback to full path if pyxtermjs not in PATH
            try:
                user_home = os.path.expanduser("~")
                pyxtermjs_path = f"{user_home}/Library/Python/3.13/bin/pyxtermjs"
                terminal_process = subprocess.Popen([
                    pyxtermjs_path,
                    '--port', '8888',
                    '--host', '127.0.0.1'
                ], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
                
                time.sleep(2)
                print("✅ Terminal started with full path")
                
            except Exception as e:
                print(f"❌ Could not start terminal: {e}")
                raise
        
        # Return setup information
        setup_command = f"./dashboard/private/setup_accid_script.sh {project_name}"
        
        return {
            'terminal_url': 'http://localhost:8888',
            'command_to_run': setup_command,
            'instructions': [
                f'1. The terminal is ready below',
                f'2. Copy and paste this command:',
                f'   {setup_command}',
                f'3. Press Enter to run the setup',
                f'4. Answer Y/N to any prompts that appear',
                f'5. Wait for "Setup Complete!" message'
            ]
        }

    def send_json(self, data):
        """Send JSON response"""
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2).encode('utf-8'))

def main():
    port = 9848

    print("🚀 ACCID Python Bridge Starting...")
    print(f"📡 Server will run on: http://localhost:{port}")
    print(f"📁 Working directory: {Path.cwd()}")
    print("🔗 Ready to receive setup requests from accid_taker.html")
    print("🖥️ Will start terminal on port 8888 when needed")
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