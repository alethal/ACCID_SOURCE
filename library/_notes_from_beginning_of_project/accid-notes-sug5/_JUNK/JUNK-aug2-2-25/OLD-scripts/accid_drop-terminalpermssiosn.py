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
        self.send_header("Content-type", "text/html")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()

        html = """
        <h1>🚀 ACCID Python Bridge</h1>
        <p>✅ Bridge is running and ready for setup requests!</p>
        <p>📡 Listening on port 9848</p>
        <p>🔗 Waiting for form submissions from accid_taker.html</p>
        <p>🖥️ Terminal interface: <a href="http://localhost:8888" target="_blank">http://localhost:8888</a></p>
        """
        self.wfile.write(html.encode("utf-8"))

    def do_POST(self):
        """Handle POST requests from the form"""
        if self.path == "/accid_drop":
            self.handle_setup()
        elif self.path == "/dancingbears":
            self.handle_start_terminal()
        else:
            self.send_error(404, "Endpoint not found")

    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def handle_setup(self):
        """Process the setup request and prepare terminal"""
        try:
            content_length = int(self.headers["Content-Length"])
            post_data = self.rfile.read(content_length)
            form_data = json.loads(post_data.decode("utf-8"))

            PROJECT_NAME = form_data.get("PROJECT_NAME", "unknown")
            print(f"🚀 Setup request for project: {PROJECT_NAME}")
            print(f"📄 Form data received: {form_data}")

            BLOTTER_DIR = form_data.get("BLOTTER_DIR", f"{PROJECT_NAME}/sugarcube/")

            with open(".accid_default_blotter.json", "r") as f:
                blotter_data = json.load(f)

            blotter_data.update(form_data)

            os.makedirs(BLOTTER_DIR, exist_ok=True)

            blotter_file = os.path.join(BLOTTER_DIR, ".accid_blotter.json")
            with open(blotter_file, "w") as f:
                json.dump(blotter_data, f, indent=2)

            terminal_info = self.start_setup_terminal(PROJECT_NAME)

            self.send_json(
                {
                    "success": True,
                    "message": f"Config created for {PROJECT_NAME}",
                    "config_file": str(blotter_file),
                    "terminal_url": terminal_info["terminal_url"],
                    "command_to_run": terminal_info["command_to_run"],
                    "instructions": terminal_info["instructions"],
                }
            )

        except Exception as e:
            print(f"❌ Error handling setup: {e}")
            self.send_json({"success": False, "error": str(e)})

    def handle_start_terminal(self):
        """Start terminal for setup"""
        try:
            content_length = int(self.headers["Content-Length"])
            post_data = self.rfile.read(content_length)
            form_data = json.loads(post_data.decode("utf-8"))

            PROJECT_NAME = form_data.get("PROJECT_NAME", "unknown")
            terminal_info = self.start_setup_terminal(PROJECT_NAME)

            self.send_json({"success": True, "terminal_info": terminal_info})

        except Exception as e:
            print(f"❌ Error starting terminal: {e}")
            self.send_json({"success": False, "error": str(e)})

    def start_setup_terminal(self, PROJECT_NAME):
        """Start pyxtermjs terminal and return setup info"""
        print(f"🖥️ Starting browser terminal for {PROJECT_NAME} setup...")

        try:
            terminal_process = subprocess.Popen(
                ["pyxtermjs", "--port", "8888", "--host", "127.0.0.1"],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            time.sleep(2)
            print("✅ Terminal started successfully")

        except FileNotFoundError:
            try:
                user_home = os.path.expanduser("~")
                pyxtermjs_path = f"{user_home}/Library/Python/3.13/bin/pyxtermjs"
                terminal_process = subprocess.Popen(
                    [pyxtermjs_path, "--port", "8888", "--host", "127.0.0.1"],
                    stdout=subprocess.PIPE,
                    stderr=subprocess.PIPE,
                )
                time.sleep(2)
                print("✅ Terminal started with full path")
            except Exception as e:
                print(f"❌ Could not start terminal: {e}")
                raise

        setup_command = f"python3 dancingbears.py {PROJECT_NAME}"

        return {
            "terminal_url": "http://localhost:8888/",
            "command_to_run": setup_command,
            "instructions": [
                "1. The terminal is ready below",
                "2. Copy and paste this command:",
                f"   {setup_command}",
                "3. Press Enter to run the setup",
                "4. Answer Y/N to any prompts that appear",
                '5. Wait for "Setup Complete!" message',
            ],
        }

    def send_json(self, data):
        """Send JSON response"""
        self.send_response(200)
        self.send_header("Content-type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2).encode("utf-8"))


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
        server = HTTPServer(("localhost", port), ACCIDSetupHandler)
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n🔄 Shutting down bridge...")
        print("✅ Bridge stopped")
    except Exception as e:
        print(f"❌ Server error: {e}")


if __name__ == "__main__":
    main()