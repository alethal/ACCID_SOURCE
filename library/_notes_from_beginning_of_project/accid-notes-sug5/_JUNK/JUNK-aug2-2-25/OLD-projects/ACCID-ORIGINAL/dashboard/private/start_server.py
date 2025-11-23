#!/usr/bin/env python3

import http.server
import socketserver
import webbrowser
import threading
import time
import os
import json
import shutil
import socket

def is_port_available(port):
    """Check if port is available"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind(('localhost', port))
            return True
        except OSError:
            return False

class TripHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # Serve wavygravy_trip as root
        if path == '/' or path.startswith('/'):
            # Remove leading slash and serve from wavygravy_trip
            rel_path = path.lstrip('/')
            if not rel_path:  # Root request
                rel_path = 'index.html'

            # Check if file exists in wavygravy_trip
            trip_path = os.path.join('wavygravy_trip', rel_path)
            if os.path.exists(trip_path):
                return trip_path

        # Fallback to default behavior
        return super().translate_path(path)

def start_server():
    # Change to ACCID root directory first
    script_dir = os.path.dirname(os.path.abspath(__file__))
    accid_dir = os.path.join(script_dir, '..', '..')
    accid_dir = os.path.abspath(accid_dir)
    os.chdir(accid_dir)

    # Try different ports
    PORTS = [8888, 8000, 9000, 8080]
    PORT = None

    for port in PORTS:
        if is_port_available(port):
            PORT = port
            break

    if not PORT:
        print("❌ All ports are in use! Please free a port and try again.")
        return

    print(f"🚀 Server starting on port {PORT}...")
    print(f"📁 Serving wavygravy_trip as root")
    print(f"🌐 http://localhost:{PORT}/")

    try:
        with socketserver.TCPServer(("", PORT), TripHandler) as httpd:
            print(f"✅ Server started successfully!")

            def open_browser():
                time.sleep(2)
                webbrowser.open(f'http://localhost:{PORT}/')

            threading.Thread(target=open_browser, daemon=True).start()
            httpd.serve_forever()

    except Exception as e:
        print(f"❌ Server failed: {e}")

if __name__ == "__main__":
    start_server()