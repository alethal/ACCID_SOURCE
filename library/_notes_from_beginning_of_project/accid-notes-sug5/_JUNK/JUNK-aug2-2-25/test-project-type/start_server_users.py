#!/usr/bin/env python3
"""
A.C.C.I.D. Multi-Trip Server
Handles work_trip, play_trip, tests_trip, wavygravy_trip, etc.
"""

import http.server
import socketserver
import webbrowser
import threading
import time
import os
import json
import shutil

def get_all_trips():
    """Find all *_trip folders"""
    trips = []
    for item in os.listdir('.'):
        if item.endswith('_trip') and os.path.isdir(item):
            trips.append(item)
    return sorted(trips)

def start_server():
    PORT = 8888

    print(f"🚀 Multi-Trip Server starting on port {PORT}...")
    print(f"📁 Current directory: {os.getcwd()}")

    trips = get_all_trips()
    print(f"🎯 Found trips: {trips}")

    try:
        with socketserver.TCPServer(("", PORT), http.server.SimpleHTTPRequestHandler) as httpd:
            print(f"✅ Server started successfully!")
            print(f"🌐 Root: http://localhost:{PORT}/")

            # Show available trip dashboards
            for trip in trips:
                print(f"🎯 {trip}: http://localhost:{PORT}/{trip}/")

            def open_browser():
                time.sleep(2)
                if trips:
                    # Open the first trip found
                    webbrowser.open(f'http://localhost:{PORT}/{trips[0]}/')
                else:
                    webbrowser.open(f'http://localhost:{PORT}/')

            threading.Thread(target=open_browser, daemon=True).start()
            httpd.serve_forever()

    except Exception as e:
        print(f"❌ Server failed: {e}")

if __name__ == "__main__":
    start_server()