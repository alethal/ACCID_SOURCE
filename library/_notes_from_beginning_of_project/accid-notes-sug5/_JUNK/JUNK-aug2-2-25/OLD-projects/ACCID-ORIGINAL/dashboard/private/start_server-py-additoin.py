# In start_server.py - add to the CustomHandler class

def do_POST(self):
    """Handle POST requests"""
    if self.path == '/api/update-project-field':
        # ... existing code ...
    elif self.path == '/.micro_dot':
        self.handle_micro_dot_update()
    else:
        self.send_error(404, "API endpoint not found")

def handle_micro_dot_update(self):
    """Update the .micro_dot file with current project"""
    try:
        # Read the DEV_PROJECT name from POST body
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode('utf-8')
        DEV_PROJECT = post_data.strip()

        print(f"🎯 Updating .micro_dot to: {DEV_PROJECT}")

        # Write to .micro_dot file
        with open('.micro_dot', 'w') as f:
            f.write(DEV_PROJECT)

        # Send success response
        self.send_response(200)
        self.send_header('Content-type', 'text/plain')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(b'OK')

        print(f"✅ .micro_dot updated to: {DEV_PROJECT}")

    except Exception as e:
        print(f"❌ Error updating .micro_dot: {e}")
        self.send_error(500, f"Error: {e}")

def do_GET(self):
    """Handle GET requests"""
    # Handle .micro_dot file reading
    if self.path == '/.micro_dot':
        try:
            with open('.micro_dot', 'r') as f:
                content = f.read().strip()

            self.send_response(200)
            self.send_header('Content-type', 'text/plain')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(content.encode('utf-8'))
            return
        except FileNotFoundError:
            self.send_error(404, "No current project set")
            return

    # ... existing preview routing code ...