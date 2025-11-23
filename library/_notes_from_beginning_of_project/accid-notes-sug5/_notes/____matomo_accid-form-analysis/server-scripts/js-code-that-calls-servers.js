
    document.addEventListener('DOMContentLoaded', () => {
        console.log('🚀 Initializing ACCID form…');

        // load info from launcher
        async function loadLauncherInfo() {
            try {
                const response = await fetch('.accid_launcher_info.json');
                const info = await response.json();

                window.ACCID_DIR = info.ACCID_DIR;
                window.ACCID_PATH = info.ACCID_DIR;
                window.LAUNCH_TIME = info.LAUNCH_TIME;
                window.LAUNCHER_VERSION = info.LAUNCHER_VERSION;

                console.log('📁 ACCID_PATH:', window.ACCID_PATH);

                // Set hidden form fields
                document.getElementById('ACCID_DIR').value = window.ACCID_PATH || '';
                document.getElementById('CREATED_DATE').value = new Date().toISOString();

            } catch (error) {
                console.error('❌ Failed to load launcher info:', error);
                // Set defaults if file doesn't exist
                document.getElementById('ACCID_DIR').value = '';
                document.getElementById('CREATED_DATE').value = new Date().toISOString();
            }
        }





        fetch('/.demo_mode', { method: 'HEAD' })
            .then(response => {
                // Don't log 404s as errors for expected checks
            })
            .catch(err => {
                // Only log if it's NOT a 404
                if (!err.message.includes('404')) {
                    console.error('Demo-mode check failed:', err);
                }
            });


        // Call the function
        loadLauncherInfo().then(() => {
            // Check for demo-mode flag AFTER launcher info loads
            fetch('/.demo_mode', { method: 'HEAD' })
                .then(response => {
                    if (response.ok) {
                        loadExistingConfig();
                    } else {
                       loadDemoConfig();
                    }
                })
                .catch(err => {
                    console.error('Demo-mode check failed:', err);
                    loadExistingConfig();
                });
        });
    });

    /*

    // Wrapper that suppresses 404 logging visually
        async function quietFileCheck(path) {
            const originalConsoleError = console.error;

            try {
                // Temporarily reduce console noise
                console.error = () => { };

                const response = await fetch(path, { method: 'HEAD' });
                return response.ok;
            } catch {
                return false;
            } finally {
                // Restore console
                console.error = originalConsoleError;
            }
        }

        // Your existing logic, just quieter
        if (await quietFileCheck('/.demo_mode')) {
            loadDemoConfig();
        } else {
            loadExistingConfig();
        }
*/

    // === EXISTING CONFIG LOADER ===
    function loadExistingConfig() {
        fetch('/.accid_default_blotter.json')
            .then(r => r.json())
            .then(populateFormFromConfig)
            .catch(() => {
                console.log('⚠️ No existing config found, using defaults');
            });
    }

    // === DEMO CONFIG LOADER ===
    function loadDemoConfig() {
        fetch('.accid_demo_blotter.json')
            .then(r => r.json())
            .then(populateFormFromConfig)
            .catch(() => {
                console.log('⚠️ No demo config found, using defaults');
            });
    }

    // You'll need this function too:
    function populateFormFromConfig(config) {
        // Add your form population logic here
        console.log('Config loaded:', config);
    }
