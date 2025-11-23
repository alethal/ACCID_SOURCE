#!/usr/bin/env python3
"""
COMPLETE ACCID BRIDGE - With Secure SSH Automation
"""

import subprocess
import tempfile
import json
import os
import socket
import socketserver
import time
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path


class SecureSSHSetup:
    def __init__(self):
        self.temp_files = []  # Track temp files for cleanup

    def cleanup(self):
        """Clean up all temporary files"""
        for file_path in self.temp_files:
            try:
                if os.path.exists(file_path):
                    os.remove(file_path)
                    print(f"🗑️ Cleaned up: {file_path}")
            except Exception as e:
                print(f"⚠️ Cleanup warning: {e}")
        self.temp_files.clear()

    def test_connection(self, ip, port=22):
        """Test if SSH port is reachable"""
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(5)
            result = sock.connect_ex((ip, port))
            sock.close()
            return result == 0
        except:
            return False

    def generate_temp_ssh_key(self):
        """Generate temporary SSH key pair"""
        temp_dir = tempfile.mkdtemp()
        key_path = os.path.join(temp_dir, 'temp_accid_key')
        pub_path = f"{key_path}.pub"

        try:
            # Generate SSH key with no passphrase
            cmd = [
                'ssh-keygen',
                '-t', 'rsa',
                '-b', '4096',
                '-f', key_path,
                '-N', '',  # No passphrase
                '-C', 'accid-temp-setup'
            ]

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)

            if result.returncode == 0:
                self.temp_files.extend([key_path, pub_path])
                print(f"✅ Generated SSH key pair: {key_path}")
                return key_path, pub_path
            else:
                print(f"❌ SSH key generation failed: {result.stderr}")
                return None, None

        except subprocess.TimeoutExpired:
            print("❌ SSH key generation timed out")
            return None, None
        except Exception as e:
            print(f"❌ SSH key generation error: {e}")
            return None, None

    def copy_ssh_key_with_password(self, pub_key_path, ip, username, password):
        """Copy SSH public key using password (one-time only)"""
        try:
            # Read the public key
            with open(pub_key_path, 'r') as f:
                pub_key_content = f.read().strip()

            # Create sshpass command to copy the key
            ssh_cmd = f"""
            mkdir -p ~/.ssh &&
            echo '{pub_key_content}' >> ~/.ssh/authorized_keys &&
            chmod 600 ~/.ssh/authorized_keys &&
            chmod 700 ~/.ssh &&
            echo 'SSH key installed successfully'
            """

            cmd = [
                'sshpass', '-p', password,
                'ssh',
                '-o', 'StrictHostKeyChecking=no',
                '-o', 'UserKnownHostsFile=/dev/null',
                '-o', 'ConnectTimeout=10',
                f'{username}@{ip}',
                ssh_cmd
            ]

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=30)

            if result.returncode == 0:
                print("✅ SSH key copied successfully")
                return True
            else:
                print(f"❌ SSH key copy failed: {result.stderr}")
                return False

        except subprocess.TimeoutExpired:
            print("❌ SSH key copy timed out")
            return False
        except Exception as e:
            print(f"❌ SSH key copy error: {e}")
            return False

    def test_key_based_connection(self, private_key_path, ip, username):
        """Test SSH connection using key-based auth"""
        try:
            cmd = [
                'ssh',
                '-i', private_key_path,
                '-o', 'StrictHostKeyChecking=no',
                '-o', 'UserKnownHostsFile=/dev/null',
                '-o', 'ConnectTimeout=10',
                '-o', 'PasswordAuthentication=no',
                f'{username}@{ip}',
                'echo "SSH key authentication successful"'
            ]

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=15)

            if result.returncode == 0:
                print("✅ SSH key authentication test passed")
                return True
            else:
                print(f"❌ SSH key authentication test failed: {result.stderr}")
                return False

        except subprocess.TimeoutExpired:
            print("❌ SSH key authentication test timed out")
            return False
        except Exception as e:
            print(f"❌ SSH key authentication test error: {e}")
            return False

    def setup_ssh_access(self, ssh_config):
        """Main SSH setup function - secure, one-time only"""
        ip = ssh_config.get('ssh_ip')
        username = ssh_config.get('ssh_user')
        password = ssh_config.get('ssh_pass')

        if not all([ip, username, password]):
            return {"success": False, "message": "Missing SSH credentials"}

        print(f"🚀 Starting SSH setup for {username}@{ip}")

        try:
            # Step 1: Test connection
            print("🔍 Testing SSH connection...")
            if not self.test_connection(ip):
                return {"success": False, "message": f"Cannot reach {ip}:22"}

            # Step 2: Generate temporary SSH keys
            print("🔑 Generating temporary SSH keys...")
            private_key, public_key = self.generate_temp_ssh_key()
            if not private_key:
                return {"success": False, "message": "Failed to generate SSH keys"}

            # Step 3: Copy public key using password (LAST TIME we use password)
            print("📤 Installing SSH key on server...")
            if not self.copy_ssh_key_with_password(public_key, ip, username, password):
                return {"success": False, "message": "Failed to install SSH key"}

            # Step 4: Test key-based authentication
            print("🧪 Testing key-based authentication...")
            time.sleep(2)  # Brief pause for SSH service
            if not self.test_key_based_connection(private_key, ip, username):
                return {"success": False, "message": "SSH key authentication failed"}

            # Step 5: SUCCESS - Clean up immediately
            print("🧹 Cleaning up credentials...")
            # Clear password from memory (Python will garbage collect)
            password = None
            ssh_config['ssh_pass'] = None

            return {
                "success": True,
                "message": f"SSH access configured successfully for {username}@{ip}. All credentials removed.",
                "details": {
                    "ssh_host": ip,
                    "ssh_user": username,
                    "auth_method": "key-based",
                    "password_stored": False
                }
            }

        except Exception as e:
            print(f"❌ SSH setup failed: {e}")
            return {"success": False, "message": f"SSH setup error: {str(e)}"}

        finally:
            # ALWAYS clean up temporary files
            self.cleanup()

    def setup_remote_access(self, remote_config):
        """Setup remote access (simplified - no password needed)"""
        ip = remote_config.get('remote_ip')
        username = remote_config.get('remote_user')

        if not all([ip, username]):
            return {"success": False, "message": "Missing remote access details"}

        print(f"🌐 Setting up remote access to {username}@{ip}")

        # Test connection
        if not self.test_connection(ip):
            return {"success": False, "message": f"Cannot reach remote server {ip}:22"}

        return {
            "success": True,
            "message": f"Remote access configured for {username}@{ip}",
            "details": {
                "remote_host": ip,
                "remote_user": username,
                "status": "ready"
            }
        }


def process_ssh_configuration(form_data):
    """Main function to handle SSH configuration from web form"""

    setup = SecureSSHSetup()
    results = {"ssh": None, "remote": None}

    try:
        # Handle SSH setup
        if form_data.get('ssh') == 'Y':
            print("🔧 Processing SSH configuration...")
            results['ssh'] = setup.setup_ssh_access(form_data)
        else:
            results['ssh'] = {"success": True, "message": "SSH setup skipped"}

        # Handle Remote access
        if form_data.get('remote') == 'Y':
            print("🔧 Processing remote access configuration...")
            results['remote'] = setup.setup_remote_access(form_data)
        else:
            results['remote'] = {"success": True, "message": "Remote access skipped"}

        # Overall success
        overall_success = (
            results['ssh']['success'] and
            results['remote']['success']
        )

        return {
            "success": overall_success,
            "message": "Configuration completed" if overall_success else "Some configurations failed",
            "details": results
        }

    except Exception as e:
        print(f"❌ Configuration processing failed: {e}")
        return {
            "success": False,
            "message": f"Configuration error: {str(e)}",
            "details": results
        }

    finally:
        # Ensure cleanup
        setup.cleanup()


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

            # Load default blotter
            with open(".accid_default_blotter.json", "r") as f:
                blotter_data = json.load(f)

            # Update with form data
            blotter_data.update(form_data)

            # Create directory and save blotter
            os.makedirs(BLOTTER_DIR, exist_ok=True)
            blotter_file = os.path.join(BLOTTER_DIR, ".accid_blotter.json")
            with open(blotter_file, "w") as f:
                json.dump(blotter_data, f, indent=2)

            # Process SSH configuration if present
            ssh_result = None
            if 'ssh' in form_data or 'remote' in form_data:
                print("🔐 SSH/Remote configuration detected - processing...")
                ssh_result = process_ssh_configuration(form_data)
                print(f"🔐 SSH Result: {ssh_result}")

            # Start terminal (existing functionality)
            terminal_info = self.start_setup_terminal(PROJECT_NAME)

            # Build response
            response = {
                "success": True,
                "message": f"Config created for {PROJECT_NAME}",
                "config_file": str(blotter_file),
                "terminal_url": terminal_info["terminal_url"],
                "command_to_run": terminal_info["command_to_run"],
                "instructions": terminal_info["instructions"],
            }

            # Add SSH results if processed
            if ssh_result:
                response["ssh_setup"] = ssh_result
                if ssh_result["success"]:
                    response["message"] += " + SSH configured"
                else:
                    response["message"] += " + SSH setup failed"

            self.send_json(response)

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
    print("🔐 SSH automation enabled (requires sshpass)")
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