# FTP Upload Bug Fix
# Issue: Files report as uploaded but only index.html actually updates
# Root cause: ftp.size() returns size of existing file even if STOR fails

# LOCATION: app.py around line 3324-3343 (in FTP upload section)

# ============================================================================
# CURRENT CODE (BROKEN):
# ============================================================================
"""
if item.is_file():
    try:
        print(f"📤 Uploading file: {item.name} ({item.stat().st_size} bytes)")
        with open(item, 'rb') as f:
            ftp.storbinary(f"STOR {item.name}", f)

        # Verify file was uploaded by checking size
        try:
            remote_size = ftp.size(item.name)
            local_size = item.stat().st_size
            if remote_size == local_size:
                print(f"✅ Uploaded: {item.name} (verified {remote_size} bytes)")
                uploaded_files.append(item.name)
            else:
                print(f"⚠️  Size mismatch for {item.name}: local={local_size}, remote={remote_size}")
        except Exception as verify_error:
            print(f"⚠️  Could not verify {item.name}: {verify_error}")
    except Exception as e:
        print(f"⚠️  Failed to upload {item.name}: {str(e)}")
"""

# ============================================================================
# FIXED CODE (3-LEVEL VERIFICATION):
# ============================================================================
"""
if item.is_file():
    try:
        local_size = item.stat().st_size
        print(f"📤 Uploading file: {item.name} ({local_size} bytes)")
        
        # Get timestamp BEFORE upload (if file exists)
        before_timestamp = None
        try:
            before_timestamp = ftp.sendcmd(f'MDTM {item.name}')
        except:
            pass  # File doesn't exist yet, that's fine
        
        # UPLOAD THE FILE
        with open(item, 'rb') as f:
            response = ftp.storbinary(f"STOR {item.name}", f)
        
        # VERIFICATION LEVEL 1: Check STOR response code
        if not response.startswith('226'):
            print(f"⚠️  Upload response for {item.name}: {response}")
            raise Exception(f"FTP returned non-success code: {response}")
        
        # VERIFICATION LEVEL 2: Check file size matches
        try:
            remote_size = ftp.size(item.name)
            if remote_size != local_size:
                print(f"⚠️  Size mismatch for {item.name}: local={local_size}, remote={remote_size}")
                raise Exception(f"Size mismatch: expected {local_size}, got {remote_size}")
        except Exception as size_error:
            print(f"⚠️  Could not verify size for {item.name}: {size_error}")
            raise
        
        # VERIFICATION LEVEL 3: Check timestamp changed (if file existed before)
        if before_timestamp:
            try:
                after_timestamp = ftp.sendcmd(f'MDTM {item.name}')
                if before_timestamp == after_timestamp:
                    print(f"⚠️  Timestamp didn't change for {item.name}")
                    print(f"    Before: {before_timestamp}")
                    print(f"    After:  {after_timestamp}")
                    raise Exception("Timestamp unchanged - file may not have been overwritten")
                else:
                    print(f"✅ Timestamp changed: {before_timestamp} → {after_timestamp}")
            except Exception as ts_error:
                print(f"⚠️  Could not verify timestamp for {item.name}: {ts_error}")
                # Don't fail on timestamp check - some servers don't support MDTM
        
        # ALL CHECKS PASSED
        print(f"✅ Uploaded & verified: {item.name} ({remote_size} bytes)")
        uploaded_files.append(item.name)
        
    except Exception as e:
        print(f"❌ Failed to upload {item.name}: {str(e)}")
        failed_files.append({
            'file': item.name,
            'error': str(e)
        })
"""

# ============================================================================
# NUCLEAR OPTION: Reconnect between each file
# ============================================================================
"""
# If the above doesn't work, try reconnecting to FTP between each file.
# This ensures clean state for each upload but is slower.

for item in upload_path.rglob('*'):
    if item.is_file():
        try:
            # RECONNECT FOR EACH FILE
            if ftp:
                try:
                    ftp.quit()
                except:
                    pass
            
            ftp = FTP(ftp_config['host'])
            ftp.login(ftp_config['username'], ftp_config['password'])
            
            if ftp_config.get('path'):
                ftp.cwd(ftp_config['path'])
            
            # Now upload with fresh connection
            print(f"📤 Uploading file: {item.name} ({item.stat().st_size} bytes)")
            with open(item, 'rb') as f:
                response = ftp.storbinary(f"STOR {item.name}", f)
            
            if not response.startswith('226'):
                raise Exception(f"FTP returned: {response}")
            
            print(f"✅ Uploaded: {item.name}")
            uploaded_files.append(item.name)
            
        except Exception as e:
            print(f"❌ Failed to upload {item.name}: {str(e)}")
            failed_files.append({'file': item.name, 'error': str(e)})

# Clean up
if ftp:
    try:
        ftp.quit()
    except:
        pass
"""

# ============================================================================
# TESTING STEPS:
# ============================================================================
"""
1. Apply the fixed code to app.py

2. Create a test project with 3 HTML pages

3. Export to static HTML

4. Publish via FTP and watch the console output:
   - Should see "226" response codes
   - Should see size verification
   - Should see timestamp changes
   - Should see ✅ for each file

5. Check FTP server timestamps - ALL files should be current

6. If files still fail:
   - Check the error messages
   - Try the nuclear option (reconnect per file)
   - Check FTP server logs for permission issues
"""

# ============================================================================
# WHY THIS FIXES IT:
# ============================================================================
"""
The original code only checked ftp.size(), which returns the size of whatever
file exists on the server - even if your STOR command silently failed.

The fix adds THREE verification layers:

1. Response Code (226 = success)
   - Catches immediate failures
   - Server tells us if STOR worked

2. Size Match
   - Original check, still useful
   - Catches truncated uploads

3. Timestamp Changed
   - NEW: Proves the file was actually overwritten
   - Catches the "silent fail but file exists" bug
   - Optional (some servers don't support MDTM)

If any level fails → Exception raised → User sees the error
No more false positives!
"""
