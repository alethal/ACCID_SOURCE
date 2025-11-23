

    function openACCIDdrop() {
        const config = collectFormConfig(); // from earlier
        config.BLOTTER_DIR = `${config.PROJECT_NAME}/sugarcube/`;

        if (!config.GITLAB_USER || !config.PROJECT_NAME) {
            alert('Please fill in GitLab User and Project Name');
            return;
        }

        fetch('http://localhost:9848/accid_drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(config)
        })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    showTerminalWithInstructions(result);
                } else {
                    alert('❌ Setup failed: ' + result.error);
                }
            })
            .catch(error => {
                alert('❌ Could not connect to Python bridge. Make sure accid_drop.py is running.');
            });
    }



<!--
<script>
    window.PROJECT_NAME = 'test-name';
    window.DEV_PROJECT = window.PROJECT_NAME;  // Fixed: added dot, changed > to .
    console.log('window.PROJECT_NAME', window.PROJECT_NAME);  // Fixed: conmsole → console

    function runACCIDSetup() {
        console.log('🚀 Starting setup with immediate server...');

        const data = {
            GITLAB_USER: document.getElementById('GITLAB_USER')?.value || '',
            DEV_PROJECT: document.getElementById('DEV_PROJECT')?.value || '',
            PROJECT_TYPE: document.getElementById('PROJECT_TYPE')?.value || 'standard',
            GITLAB_HOST: document.getElementById('GITLAB_HOST')?.value || 'gitlab.com',
            GITLAB_GROUP: document.getElementById('GITLAB_GROUP')?.value || ''
        };

        if (!data.GITLAB_USER || !data.DEV_PROJECT) {
            alert('Please fill in GitLab User and Project Name');
            return;
        }

        // Start the bridge AND setup script together
        fetch('http://localhost:9848/accid_drop', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        })
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    alert('✅ Setup started! Dashboard will open automatically...');
                    // Dashboard should already be starting from the setup script
                } else {
                    alert('❌ Setup failed: ' + result.error);
                }
            })
            .catch(error => {
                alert('❌ Could not connect to Python bridge. Make sure python3 run_setup.py is running.');
            });
    }
</script>

-->

<script>


    fetch('/.demo_mode', { method: 'HEAD' })
        .then(response => {
            if (response.ok) {
                // Marker exists — show demo banner and hide console
                document.getElementById('site-demo-banner').style.display = 'block';
                document.getElementById('accid-project-manager-console').style.display = 'none';
                loadDemoConfig();
            } else if (response.status === 404) {
                // Marker is absent — do nothing (normal)
                console.info('Demo mode marker not found — running in normal mode.');
            } else {
                console.warn('Unexpected response from /.demo_mode:', response.status);
            }
        })
        .catch(err => {
            // Network or CORS failure — still don't crash
            console.error('Demo mode check failed (non-fatal):', err);
        });






    // Try to start the bridge
    fetch('/accid_drop.py', { method: 'POST' })
        .catch(() => {
            // If that fails, try to spawn it directly
            console.log('🔧 Attempting to start bridge via subprocess...');

            // For now, just show a helpful message
            setTimeout(() => {
                console.log('💡 Bridge should be starting. Testing connection...');
                testBridgeConnection();
            }, 2000);
        });

    function testBridgeConnection() {
        fetch('http://localhost:9848/')
            .then(response => {
                if (response.ok) {
                    console.log('✅ Python bridge is ready!');
                    showBridgeStatus('✅ Bridge ready!', 'success');
                }
            })
            .catch(() => {
                console.log('⚠️ Bridge not ready yet - will retry when form is submitted');
                showBridgeStatus('⚠️ Bridge not running. Run: python3 run_setup.py', 'warning');
            });
    }

    function showBridgeStatus(message, type) {
        // Create or update status indicator
        let status = document.getElementById('bridge-status');
        if (!status) {
            status = document.createElement('div');
            status.id = 'bridge-status';
            status.style.cssText = 'position: fixed; top: 10px; right: 10px; padding: 10px; border-radius: 5px; z-index: 1000;';
            document.body.appendChild(status);
        }

        status.textContent = message;
        status.style.backgroundColor = type === 'success' ? '#4CAF50' : '#FF9800';
        status.style.color = 'white';
    }


</script>






<!-- ============================================================================
SIMPLE JAVASCRIPT - Just Handle Loading/Saving
============================================================================ -->
<!--- PYTHON BRIDGE -->

<script>

    document.addEventListener('DOMContentLoaded', () => {
        console.log('🚀 Initializing ACCID form…');

        // Start Python bridge automatically
        startPythonBridge();

        // Check for demo-mode flag
        fetch('/.demo_mode', { method: 'HEAD' })
            .then(response => {
                if (response.ok) {
                    loadDemoConfig();
                } else {
                    loadExistingConfig();
                }
            })
            .catch(err => {
                console.error('Demo-mode check failed:', err);
                loadExistingConfig();
            });
    });

    function startPythonBridge() {
        console.log('🐍 Starting Python bridge...');

        // Try to start the bridge
        fetch('/dancingbears.py', { method: 'POST' })
            .catch(() => {
                // If that fails, try to spawn it directly
                console.log('🔧 Attempting to start bridge via subprocess...');

                // For now, just show a helpful message
                setTimeout(() => {
                    console.log('💡 Bridge should be starting. Testing connection...');
                    testBridgeConnection();
                }, 2000);
            });
    }

    function testBridgeConnection() {
        fetch('http://localhost:9848/')
            .then(response => {
                if (response.ok) {
                    console.log('✅ Python bridge is ready!');
                    showBridgeStatus('✅ Bridge ready!', 'success');
                }
            })
            .catch(() => {
                console.log('⚠️ Bridge not ready yet - will retry when form is submitted');
                showBridgeStatus('⚠️ Bridge not running. Run: python3 run_setup.py', 'warning');
            });
    }

    function showBridgeStatus(message, type) {
        // Create or update status indicator
        let status = document.getElementById('bridge-status');
        if (!status) {
            status = document.createElement('div');
            status.id = 'bridge-status';
            status.style.cssText = 'position: fixed; top: 10px; right: 10px; padding: 10px; border-radius: 5px; z-index: 1000;';
            document.body.appendChild(status);
        }

        status.textContent = message;
        status.style.backgroundColor = type === 'success' ? '#4CAF50' : '#FF9800';
        status.style.color = 'white';
    }


</script>


<script>
    const projectName = document.getElementById('header-page-title')?.textContent;
    console.log(PROJECT_NAME); // e.g. "My Awesome Project"
</script>

</head>
