simple codeto sagve data





<!-- ============================================================================
SIMPLE JAVASCRIPT - Just Handle Loading/Saving
============================================================================ -->
<!--- PYTHON BRIDGE -->
<!--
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
        fetch('/start_bridge', { method: 'POST' })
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
-->





        <script>
            function openModal() {
                document.getElementById('ssh-modal').style.display = 'block';
            }

            function closeModal() {
                document.getElementById('ssh-modal').style.display = 'none';
            }

            function toggleSSHFields() {
                const sshValue = document.querySelector('input[name="ssh"]:checked')?.value;
                const sshFields = document.getElementById('ssh-fields');

                if (sshValue === 'Y') {
                    sshFields.style.display = 'block';
                } else {
                    sshFields.style.display = 'none';
                }
            }

            function toggleRemoteFields() {
                const remoteValue = document.querySelector('input[name="remote"]:checked')?.value;
                const remoteFields = document.getElementById('remote-fields');

                if (remoteValue === 'Y') {
                    remoteFields.style.display = 'block';
                } else {
                    remoteFields.style.display = 'none';
                }
            }

            function showStatus(message, isError = false) {
                const statusDiv = document.getElementById('status-message');
                statusDiv.textContent = message;
                statusDiv.className = 'status-message ' + (isError ? 'error' : 'success');
                statusDiv.style.display = 'block';

                // Hide after 5 seconds
                setTimeout(() => {
                    statusDiv.style.display = 'none';
                }, 5000);
            }

            // Form submission handler
            document.getElementById('ssh-config-form').addEventListener('submit', function (e) {
                e.preventDefault();

                const formData = new FormData(this);
                const config = {};

                // Collect form data
                for (let [key, value] of formData.entries()) {
                    config[key] = value;
                }

                // Send to backend (integrate with existing accid_config)
                fetch('/accid_drop', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(config)
                })
                    .then(response => response.json())
                    .then(data => {
                        if (data.success) {
                            showStatus('✅ SSH configuration saved and applied successfully!');
                            setTimeout(() => {
                                closeModal();
                            }, 2000);
                        } else {
                            showStatus('❌ Error: ' + (data.message || 'Configuration failed'), true);
                        }
                    })
                    .catch(error => {
                        showStatus('❌ Error: Could not save configuration', true);
                        console.error('Error:', error);
                    });
            });

            // Close modal when clicking outside
            window.onclick = function (event) {
                const modal = document.getElementById('ssh-modal');
                if (event.target == modal) {
                    closeModal();
                }
            }
        </script>
<script>
  function switchPanels() {
    const one = document.getElementById('panel-one');
    const two = document.getElementById('panel-two');
    const showingOne = one.style.display !== 'none';
    one.style.display = showingOne ? 'none' : 'block';
    two.style.display = showingOne ? 'block' : 'none';
  }
</script>
