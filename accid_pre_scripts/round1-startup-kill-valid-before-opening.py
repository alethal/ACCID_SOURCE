    # ============================================================================
    # PORT CHECKING - Kill any existing process on PORT
    # ============================================================================
    def check_and_clear_port(port):
        """Check if port is in use and kill the process if needed"""
        try:
            # Try to connect to the port
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            result = sock.connect_ex(('127.0.0.1', port))
            sock.close()

            if result == 0:
                # Port is in use
                print(f"  Port {port} is already in use")

                # Try to kill the process
                try:
                    if sys.platform == "darwin":  # macOS
                        subprocess.run(["lsof", "-ti", f":{port}"],
                                     capture_output=True, text=True, timeout=5, check=False)
                        result = subprocess.run(["lsof", "-ti", f":{port}"],
                                              capture_output=True, text=True, timeout=5)
                        if result.stdout.strip():
                            pids = result.stdout.strip().split('\n')
                            for pid in pids:
                                if pid:
                                    subprocess.run(["kill", "-9", pid], timeout=5)
                            print(f" Killed existing process(es) on port {port}")
                    elif sys.platform == "win32":  # Windows
                        subprocess.run(["netstat", "-ano"], capture_output=True, timeout=5)
                        subprocess.run(f"netsh int ipv4 set dynamicport tcp start=49152 num=16384",
                                     shell=True, capture_output=True, timeout=5)
                        print(f" Cleared port {port} on Windows")
                    else:  # Linux
                        result = subprocess.run(["lsof", "-ti", f":{port}"],
                                              capture_output=True, text=True, timeout=5)
                        if result.stdout.strip():
                            pids = result.stdout.strip().split('\n')
                            for pid in pids:
                                if pid:
                                    subprocess.run(["kill", "-9", pid], timeout=5)
                            print(f" Killed existing process(es) on port {port}")
                except Exception as e:
                    print(f"  Could not kill process: {e}")
                    print(f"   You may need to manually kill the process on port {port}")
        except Exception as e:
            print(f"  Port check failed: {e}")

    # Check port before starting
    print(f" Checking if port {PORT} is available...")
    check_and_clear_port(PORT)
    print(f" Port {PORT} is ready")
    print()

    # Validate system before starting
    print(" Validating system requirements...")
    try:
        validator = ACCIDValidator(DATA_ROOT)
        report = asyncio.run(validator.run_all_validations())

        # Show validation score but don't block startup
        score = report.get("score", 0)
        if score >= 75:
            print(f"\n System validation passed ({score}%)")
        elif score >= 50:
            print(f"\n  System validation score: {score}% (some features may be limited)")
            print("   ACCID will still work - you can use it now!")
        else:
            print(f"\n  System validation score: {score}% (several features unavailable)")
            print("   ACCID will still work - you can use it now!")
    except Exception as e:
        print(f"  Validation check failed: {e}")
        print("   Continuing startup anyway...")
    print(" Using external template files")

    # Load existing projects
    try:
        print(" Loading existing projects...")
        load_existing_projects()
        print(" Projects loaded successfully")
    except Exception as e:
        print(f" Error loading projects: {e}")
        import traceback
        traceback.print_exc()
        print(" Server failed to start!")
        print("Check the error messages above.")
        exit(1)

    # Initialize trash scanning
    try:
        print(" Scanning trash directory...")
        trash_count = get_actual_trash_count()
        print(f" Trash scan complete: {trash_count} items")
        if trash_count > 0:
            print(f" Found {trash_count} projects in trash")
        else:
            print(" Trash is empty")
    except Exception as e:
        print(f" Error scanning trash: {e}")
        import traceback
        traceback.print_exc()
        exit(1)

    print(f" Starting ACCID Project Generator on port {PORT}")
    print(f" Dashboard: http://localhost:{PORT}/dashboard")

    # Check if tester mode is enabled - if so, capture all logs
    log_file = None
    original_stdout = sys.stdout
    original_stderr = sys.stderr

    try:
        micro_dot_path = DATA_ROOT / ".micro-dot"
        if micro_dot_path.exists():
            with open(micro_dot_path, 'r', encoding='utf-8') as f:
                micro_dot = json.load(f)
                if micro_dot.get('tester_mode'):
                    # Safety check for PyInstaller - only enable if stdout is valid
                    if original_stdout is not None and hasattr(original_stdout, 'write'):
                        print("\n BETA TESTER MODE ACTIVE")
                        print("    Capturing all server logs to: server_log.txt")
                        log_file = open(DATA_ROOT / "server_log.txt", "w", buffering=1)

                        # Create tee-like class to write to both console and file
                        class TeeOutput:
                            def __init__(self, *files):
                                self.files = files
                            def write(self, data):
                                for f in self.files:
                                    if f is not None:
                                        f.write(data)
                                        f.flush()
                            def flush(self):
                                for f in self.files:
                                    if f is not None:
                                        f.flush()
                            def isatty(self):
                                # Return isatty() from the first file (original stdout/stderr)
                                return self.files[0].isatty() if hasattr(self.files[0], 'isatty') else False

                        sys.stdout = TeeOutput(original_stdout, log_file)
                        sys.stderr = TeeOutput(original_stderr, log_file)
                        print("    Log capture started\n")
                    else:
                        print("  Tester mode enabled but stdout not available (PyInstaller windowed mode?)")
    except Exception as e:
        print(f"  Could not enable log capture: {e}")

    try:
        print(" Initializing uvicorn server...")
        uvicorn.run(app, host="0.0.0.0", port=PORT)
    except Exception as e:
        print(f" FATAL ERROR starting uvicorn: {e}")
        import traceback
        traceback.print_exc()
        exit(1)
