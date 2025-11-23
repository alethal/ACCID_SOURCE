/**
 * ACCID Waypoint Universe Integration
 * Easy integration helper for galleries to participate in the waypoint universe
 *
 * Usage in your gallery:
 *
 * 1. Include the bridge script:
 *    <script src="../shared/waypoint-data-bridge.js"></script>
 *    <script src="../shared/waypoint-universe-integration.js"></script>
 *
 * 2. Initialize with your gallery data:
 *    WaypointUniverseIntegration.init({
 *      projectId: 'my-gallery',
 *      galleryData: galleryData,
 *      participateInUniverse: true
 *    });
 *
 * 3. Optionally add an opt-out toggle to your UI:
 *    WaypointUniverseIntegration.createOptOutToggle('#settings-container');
 */

const WaypointUniverseIntegration = (function() {
    let bridge = null;

    // Auto-detect: Use be-origo.com if on live URL, localhost for local development
    const isLocalhost = window.location.href.includes('localhost') || window.location.href.includes('127.0.0.1');
    const defaultUniverseUrl = isLocalhost
        ? 'http://localhost:9847/waypoint-universe'
        : 'https://be-origo.com/waypoint_universe/';

    let config = {
        projectId: 'unknown',
        universeUrl: defaultUniverseUrl,
        storageKey: 'accid_waypoint_universe_participation'
    };

    /**
     * Initialize the waypoint universe integration
     */
    function init(options = {}) {
        config = { ...config, ...options };

        // Check localStorage for saved preference
        const savedPreference = getSavedParticipation();
        const participateInUniverse = savedPreference !== null
            ? savedPreference
            : (options.participateInUniverse !== false);

        // Create bridge
        bridge = new WaypointDataBridge({
            projectId: config.projectId,
            universeUrl: config.universeUrl,
            participateInUniverse: participateInUniverse
        });

        // Auto-share on init if participating
        if (participateInUniverse && config.galleryData) {
            setTimeout(() => {
                shareGalleryData(config.galleryData);
            }, 1000); // Small delay to let iframe load
        }

        // Listen for bridge events
        setupEventListeners();

        console.log('🌌 Waypoint Universe Integration initialized', {
            projectId: config.projectId,
            participating: participateInUniverse
        });

        return bridge;
    }

    /**
     * Setup event listeners for bridge events
     */
    function setupEventListeners() {
        if (!bridge) return;

        bridge.on('ready', () => {
            console.log('✅ Universe bridge ready');

            // Share gallery data if we have it
            if (config.galleryData) {
                shareGalleryData(config.galleryData);
            }
        });

        bridge.on('waypoint-received', (data) => {
            console.log('📨 Received waypoints from:', data.sourceProject);
            // You can handle received waypoints here
            // For example, highlight related waypoints in your gallery
        });

        bridge.on('waypoint-sync', (data) => {
            console.log('🔄 Universe sync received');
            // Handle universe data sync
        });

        bridge.on('waypoint-query-result', (data) => {
            console.log('🔍 Query results:', data.results.length, 'waypoints');
            // Handle query results
        });
    }

    /**
     * Share gallery data with the universe
     */
    function shareGalleryData(galleryData) {
        if (!bridge || !bridge.isParticipating()) {
            console.log('⏭️ Not participating in universe, skipping share');
            return;
        }

        bridge.shareWaypoints(galleryData);
        console.log('📤 Gallery data shared with universe');
    }

    /**
     * Get saved participation preference from localStorage
     */
    function getSavedParticipation() {
        try {
            const saved = localStorage.getItem(config.storageKey);
            return saved !== null ? JSON.parse(saved) : null;
        } catch (error) {
            console.warn('Failed to load participation preference:', error);
            return null;
        }
    }

    /**
     * Save participation preference to localStorage
     */
    function saveParticipation(participate) {
        try {
            localStorage.setItem(config.storageKey, JSON.stringify(participate));
        } catch (error) {
            console.warn('Failed to save participation preference:', error);
        }
    }

    /**
     * Enable universe participation
     */
    function enableParticipation() {
        if (!bridge) {
            console.warn('Bridge not initialized');
            return;
        }

        bridge.enableUniverseParticipation();
        saveParticipation(true);

        // Share current gallery data
        if (config.galleryData) {
            shareGalleryData(config.galleryData);
        }

        console.log('✅ Universe participation enabled');
    }

    /**
     * Disable universe participation
     */
    function disableParticipation() {
        if (!bridge) {
            console.warn('Bridge not initialized');
            return;
        }

        bridge.disableUniverseParticipation();
        saveParticipation(false);

        console.log('⏸️ Universe participation disabled');
    }

    /**
     * Toggle universe participation
     */
    function toggleParticipation() {
        const currentState = bridge ? bridge.isParticipating() : false;

        if (currentState) {
            disableParticipation();
        } else {
            enableParticipation();
        }

        return !currentState;
    }

    /**
     * Get current participation status
     */
    function isParticipating() {
        return bridge ? bridge.isParticipating() : false;
    }

    /**
     * Create an opt-out toggle UI element
     * @param {string} containerSelector - CSS selector for container
     * @param {object} options - Customization options
     */
    function createOptOutToggle(containerSelector, options = {}) {
        const container = document.querySelector(containerSelector);
        if (!container) {
            console.warn('Container not found:', containerSelector);
            return;
        }

        const defaults = {
            label: 'Share waypoints with universe',
            description: 'Allow your waypoints to be shared with other galleries',
            className: 'waypoint-universe-toggle'
        };

        const opts = { ...defaults, ...options };

        const toggleHTML = `
            <div class="${opts.className}">
                <label class="toggle-switch">
                    <input type="checkbox" id="universe-toggle" ${isParticipating() ? 'checked' : ''}>
                    <span class="toggle-slider"></span>
                </label>
                <div class="toggle-info">
                    <strong>${opts.label}</strong>
                    <p>${opts.description}</p>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', toggleHTML);

        // Add styles
        addToggleStyles();

        // Add event listener
        const checkbox = document.getElementById('universe-toggle');
        checkbox.addEventListener('change', (e) => {
            const newState = toggleParticipation();
            console.log('🔄 Universe participation:', newState ? 'ON' : 'OFF');

            // Optional callback
            if (options.onChange) {
                options.onChange(newState);
            }
        });

        return checkbox;
    }

    /**
     * Add CSS styles for the toggle
     */
    function addToggleStyles() {
        if (document.getElementById('waypoint-universe-toggle-styles')) {
            return; // Already added
        }

        const styles = `
            <style id="waypoint-universe-toggle-styles">
                .waypoint-universe-toggle {
                    display: flex;
                    align-items: center;
                    gap: 1rem;
                    padding: 1rem;
                    background: rgba(255, 255, 255, 0.05);
                    border-radius: 8px;
                    margin: 1rem 0;
                }

                .toggle-switch {
                    position: relative;
                    display: inline-block;
                    width: 60px;
                    height: 34px;
                    flex-shrink: 0;
                }

                .toggle-switch input {
                    opacity: 0;
                    width: 0;
                    height: 0;
                }

                .toggle-slider {
                    position: absolute;
                    cursor: pointer;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background-color: #ccc;
                    transition: 0.4s;
                    border-radius: 34px;
                }

                .toggle-slider:before {
                    position: absolute;
                    content: "";
                    height: 26px;
                    width: 26px;
                    left: 4px;
                    bottom: 4px;
                    background-color: white;
                    transition: 0.4s;
                    border-radius: 50%;
                }

                input:checked + .toggle-slider {
                    background-color: #667eea;
                }

                input:checked + .toggle-slider:before {
                    transform: translateX(26px);
                }

                .toggle-info {
                    flex: 1;
                }

                .toggle-info strong {
                    display: block;
                    margin-bottom: 0.25rem;
                }

                .toggle-info p {
                    margin: 0;
                    font-size: 0.9rem;
                    opacity: 0.8;
                }
            </style>
        `;

        document.head.insertAdjacentHTML('beforeend', styles);
    }

    /**
     * Query waypoints from the universe
     */
    function queryWaypoints(searchTerm) {
        if (!bridge) {
            console.warn('Bridge not initialized');
            return;
        }

        bridge.queryWaypoints(searchTerm);
    }

    /**
     * Request all waypoints from the universe
     */
    function requestAllWaypoints() {
        if (!bridge) {
            console.warn('Bridge not initialized');
            return;
        }

        bridge.requestWaypoints();
    }

    // Public API
    return {
        init,
        shareGalleryData,
        enableParticipation,
        disableParticipation,
        toggleParticipation,
        isParticipating,
        createOptOutToggle,
        queryWaypoints,
        requestAllWaypoints,
        getBridge: () => bridge
    };
})();

// Global access
window.WaypointUniverseIntegration = WaypointUniverseIntegration;

console.log('✅ Waypoint Universe Integration module loaded');
