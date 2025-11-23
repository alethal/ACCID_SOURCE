
if __name__ == "__main__":
    import uvicorn
    import subprocess
    import sys
    import threading
    import time

    import socket

    def check_if_already_running(port):
        """Check if ACCID is already running and connect to it"""
        try:
            import urllib.request
            response = urllib.request.urlopen(f'http://localhost:{port}/dashboard', timeout=2)
            if response.status == 200:
                print(f"✅ ACCID is already running!")
                print(f"   Opening dashboard in browser...")
                webbrowser.open(f'http://localhost:{port}/dashboard')
                return True
        except:
            pass
        return False

    def kill_port_if_stuck(port):
        """Kill process on port if it's stuck/unresponsive"""
        try:
            if sys.platform == "darwin":  # macOS
                result = subprocess.run(["lsof", "-ti", f":{port}"],
                                      capture_output=True, text=True, timeout=5)
                if result.stdout.strip():
                    pids = result.stdout.strip().split('\n')
                    for pid in pids:
                        if pid:
                            subprocess.run(["kill", "-9", pid], timeout=5)
                    print(f"   Cleared stuck process on port {port}")
            elif sys.platform == "win32":  # Windows
                subprocess.run(f"netsh int ipv4 set dynamicport tcp start=49152 num=16384",
                             shell=True, capture_output=True, timeout=5)
            else:  # Linux
                result = subprocess.run(["lsof", "-ti", f":{port}"],
                                      capture_output=True, text=True, timeout=5)
                if result.stdout.strip():
                    pids = result.stdout.strip().split('\n')
                    for pid in pids:
                        if pid:
                            subprocess.run(["kill", "-9", pid], timeout=5)
        except Exception as e:
            print(f"   Could not clear port: {e}")

    # ========================================================================
    # STARTUP
    # ========================================================================

    print()
    print("="*60)
    print("  ACCID - Automated Code Creation, Integration & Deployment")
    print("="*60)
    print()

    # Check if already running
    print(f"🔍 Checking port {PORT}...")
    if check_if_already_running(PORT):
        sys.exit(0)  # Exit cleanly - already running

    # Port in use but not responding - clear it
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    if sock.connect_ex(('127.0.0.1', PORT)) == 0:
        print(f"⚠️  Port {PORT} is busy but not responding")
        print(f"   Clearing it now...")
        kill_port_if_stuck(PORT)
        time.sleep(1)
    sock.close()

    print(f"✅ Port {PORT} is ready")
    print()

    # Load projects quickly
    print("📦 Loading projects...")
    try:
        load_existing_projects()
        print("✅ Projects loaded")
    except Exception as e:
        print(f"⚠️  Error loading projects: {e}")
        # Continue anyway

    # Quick trash scan
    try:
        trash_count = get_actual_trash_count()
        if trash_count > 0:
            print(f"🗑️  {trash_count} items in trash")
    except:
        pass

    print()
    print(f"🚀 Starting ACCID on http://localhost:{PORT}")
    print()

    # Start server in background thread
    def run_server():
        try:
            uvicorn.run(app, host="0.0.0.0", port=PORT, log_level="warning")
        except Exception as e:
            print(f"❌ Server error: {e}")
            import traceback
            traceback.print_exc()

    server_thread = threading.Thread(target=run_server, daemon=True)
    server_thread.start()

# Wait for server to actually respond
def wait_for_server(port, timeout=10):
    """Wait for server to actually respond"""
    import urllib.request
    start = time.time()
    while time.time() - start < timeout:
        try:
            urllib.request.urlopen(f'http://localhost:{port}/dashboard', timeout=1)
            return True
        except:
            time.sleep(0.2)
    return False

print("⏳ Starting server...")
if wait_for_server(PORT):
    print("✅ Server is ready!")
else:
    print("⚠️  Server starting slowly...")

# Open browser
print("🌐 Opening intake form in browser...")
webbrowser.open(f'http://localhost:{PORT}/')

print()
print("✨ ACCID is ready!")
print("   Press Ctrl+C to stop the server")
print()

# Run validations in background (non-blocking)
def run_validations():
    time.sleep(3)  # Wait a bit before validating
    try:
        print("🔍 Running system validation...")
        validator = ACCIDValidator(DATA_ROOT)
        report = asyncio.run(validator.run_all_validations())
        score = report.get("score", 0)

        if score >= 75:
            print(f"✅ System validation: {score}%")
        elif score >= 50:
            print(f"⚠️  System validation: {score}% (some features limited)")
        else:
            print(f"⚠️  System validation: {score}% (several features unavailable)")
    except Exception as e:
        print(f"⚠️  Validation check: {e}")

threading.Thread(target=run_validations, daemon=True).start()

    # Keep main thread alive
try:
    while True:
        time.sleep(1)
except KeyboardInterrupt:
    print()
    print("👋 Shutting down ACCID...")
    sys.exit(0)


