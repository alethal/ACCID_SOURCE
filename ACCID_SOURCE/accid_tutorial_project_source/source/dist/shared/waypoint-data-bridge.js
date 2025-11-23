/**
 * ACCID Waypoint Data Bridge
 * Enables secure cross-origin data sharing between waypoint galleries using iframes and postMessage
 *
 * Features:
 * - Secure iframe communication using window.postMessage()
 * - Bidirectional data sync between galleries
 * - Optional universe participation (opt-in/opt-out)
 * - Event-driven architecture
 * - Supports both project galleries and standalone tools
 *
 * Usage:
 *   const bridge = new WaypointDataBridge({
 *     projectId: 'my-gallery',
 *     universeUrl: 'http://localhost:9847/waypoint-universe',
 *     participateInUniverse: true
 *   });
 *
 *   bridge.shareWaypoints(galleryData);
 *   bridge.on('waypoint-received', (data) => { ... });
 */

class WaypointDataBridge {
    constructor(options = {}) {
        this.projectId = options.projectId || 'unknown';
        this.universeUrl = options.universeUrl || 'http://localhost:9847/waypoint-universe';
        this.participateInUniverse = options.participateInUniverse !== false; // Default: opt-in
        this.trustedOrigins = options.trustedOrigins || ['http://localhost:9847', 'http://localhost:5173', 'https://be-origo.com'];

        this.iframe = null;
        this.messageQueue = [];
        this.ready = false;
        this.listeners = {};

        console.log('🌉 Waypoint Data Bridge initializing...', {
            projectId: this.projectId,
            participateInUniverse: this.participateInUniverse
        });

        if (this.participateInUniverse) {
            this.initialize();
        }
    }

    /**
     * Initialize the iframe communication channel
     */
    initialize() {
        // Create hidden iframe for universe connection
        this.createIframe();

        // Set up message listener
        window.addEventListener('message', this.handleMessage.bind(this));

        console.log('✅ Waypoint Data Bridge ready');
    }

    /**
     * Create the iframe for universe communication
     */
    createIframe() {
        // Create iframe container
        const container = document.createElement('div');
        container.id = 'waypoint-bridge-iframe-container';
        container.style.cssText = 'position: absolute; width: 0; height: 0; overflow: hidden; opacity: 0; pointer-events: none;';

        // Create iframe
        this.iframe = document.createElement('iframe');
        this.iframe.id = 'waypoint-universe-bridge';
        this.iframe.src = this.universeUrl;
        this.iframe.style.cssText = 'width: 1px; height: 1px; border: none;';

        // Handle iframe load
        this.iframe.addEventListener('load', () => {
            console.log('🌉 Universe iframe loaded');
            this.ready = true;
            this.emit('ready');

            // Process queued messages
            this.processQueue();
        });

        container.appendChild(this.iframe);
        document.body.appendChild(container);

        console.log('📡 Universe iframe created:', this.universeUrl);
    }

    /**
     * Handle incoming postMessage
     */
    handleMessage(event) {
        // Security: Verify origin
        if (!this.isTrustedOrigin(event.origin)) {
            console.warn('⚠️ Untrusted message origin:', event.origin);
            return;
        }

        const data = event.data;

        // Validate message structure
        if (!data || !data.type || data.type !== 'waypoint-data') {
            return; // Not a waypoint message
        }

        console.log('📨 Received waypoint message:', data);

        // Handle different message actions
        switch (data.action) {
            case 'share':
                this.handleWaypointShare(data);
                break;
            case 'request':
                this.handleWaypointRequest(data);
                break;
            case 'sync':
                this.handleWaypointSync(data);
                break;
            case 'query':
                this.handleWaypointQuery(data);
                break;
            default:
                console.warn('Unknown waypoint action:', data.action);
        }
    }

    /**
     * Handle waypoint share from another gallery
     */
    handleWaypointShare(data) {
        this.emit('waypoint-received', {
            sourceProject: data.sourceProject,
            waypoints: data.waypoints,
            timestamp: data.timestamp
        });
    }

    /**
     * Handle waypoint request
     */
    handleWaypointRequest(data) {
        this.emit('waypoint-request', {
            requestingProject: data.sourceProject,
            query: data.query
        });
    }

    /**
     * Handle waypoint sync
     */
    handleWaypointSync(data) {
        this.emit('waypoint-sync', {
            universeData: data.universeData,
            timestamp: data.timestamp
        });
    }

    /**
     * Handle waypoint query results
     */
    handleWaypointQuery(data) {
        this.emit('waypoint-query-result', {
            results: data.results,
            query: data.query
        });
    }

    /**
     * Share waypoints with the universe
     */
    shareWaypoints(galleryData, options = {}) {
        if (!this.participateInUniverse) {
            console.log('⏭️ Universe participation disabled, skipping share');
            return;
        }

        // Extract waypoints from gallery data
        const waypoints = this.extractWaypoints(galleryData);

        const message = {
            type: 'waypoint-data',
            action: 'share',
            sourceProject: this.projectId,
            waypoints: waypoints,
            metadata: {
                galleryTitle: galleryData.metadata?.title || 'Untitled',
                photoCount: galleryData.photos?.length || 0,
                timestamp: new Date().toISOString()
            },
            options: options
        };

        this.sendMessage(message);

        console.log('📤 Shared waypoints:', waypoints.length);
    }

    /**
     * Extract waypoints from gallery data
     */
    extractWaypoints(galleryData) {
        const waypoints = [];

        if (!galleryData.photos) return waypoints;

        galleryData.photos.forEach(photo => {
            if (!photo['sub-points']) return;

            photo['sub-points'].forEach(wp => {
                waypoints.push({
                    title: wp.title,
                    description: wp.description,
                    infoTerms: wp.infoTerms || [],
                    type: wp.type || 'info',
                    emoji: wp.emoji || '📍',
                    sourcePhoto: photo.filename,
                    location: photo.location,
                    // Perspective data
                    perspective: wp.perspective,
                    perspectiveDesc: wp.perspectiveDesc,
                    xPercent: wp.xPercent,
                    yPercent: wp.yPercent,
                    linkedPhotoId: wp.linkedPhotoId,
                    agreement: wp.agreement,
                    similarity: wp.similarity,
                    opacity: wp.opacity
                });
            });
        });

        return waypoints;
    }

    /**
     * Request waypoints from the universe
     */
    requestWaypoints(query = {}) {
        const message = {
            type: 'waypoint-data',
            action: 'request',
            sourceProject: this.projectId,
            query: query,
            timestamp: new Date().toISOString()
        };

        this.sendMessage(message);
    }

    /**
     * Query waypoints by term
     */
    queryWaypoints(searchTerm) {
        const message = {
            type: 'waypoint-data',
            action: 'query',
            sourceProject: this.projectId,
            query: {
                term: searchTerm
            },
            timestamp: new Date().toISOString()
        };

        this.sendMessage(message);
    }

    /**
     * Send message to iframe
     */
    sendMessage(message) {
        if (!this.participateInUniverse) {
            return;
        }

        if (!this.ready || !this.iframe) {
            // Queue message for later
            this.messageQueue.push(message);
            console.log('📦 Message queued (iframe not ready)');
            return;
        }

        try {
            this.iframe.contentWindow.postMessage(message, this.universeUrl);
            console.log('📤 Message sent:', message.action);
        } catch (error) {
            console.error('❌ Failed to send message:', error);
        }
    }

    /**
     * Process queued messages
     */
    processQueue() {
        while (this.messageQueue.length > 0) {
            const message = this.messageQueue.shift();
            this.sendMessage(message);
        }
    }

    /**
     * Check if origin is trusted
     */
    isTrustedOrigin(origin) {
        return this.trustedOrigins.some(trusted => origin.startsWith(trusted));
    }

    /**
     * Event emitter: Register listener
     */
    on(event, callback) {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        this.listeners[event].push(callback);
    }

    /**
     * Event emitter: Emit event
     */
    emit(event, data) {
        if (!this.listeners[event]) return;

        this.listeners[event].forEach(callback => {
            try {
                callback(data);
            } catch (error) {
                console.error('❌ Event listener error:', error);
            }
        });
    }

    /**
     * Enable universe participation
     */
    enableUniverseParticipation() {
        if (this.participateInUniverse) return;

        this.participateInUniverse = true;
        this.initialize();

        console.log('✅ Universe participation enabled');
    }

    /**
     * Disable universe participation
     */
    disableUniverseParticipation() {
        if (!this.participateInUniverse) return;

        this.participateInUniverse = false;

        // Remove iframe
        if (this.iframe) {
            this.iframe.remove();
            this.iframe = null;
        }

        this.ready = false;

        console.log('⏸️ Universe participation disabled');
    }

    /**
     * Get participation status
     */
    isParticipating() {
        return this.participateInUniverse;
    }
}

// Export for module systems
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WaypointDataBridge;
}

// Global access
window.WaypointDataBridge = WaypointDataBridge;

console.log('✅ Waypoint Data Bridge module loaded');