/**
 * FLASHBACK.JS - The Time Machine for Static HTML
 * ================================================
 * Makes static HTML dynamically reload when files change.
 * Works in development AND after export!
 *
 * "The most dynamic static HTML ever."
 */

(function() {
    'use strict';

    // Configuration from accid_dropper.json (injected as window.accidDropper)
    const config = window.accidDropper || {};

    // Only run if explicitly enabled
    if (!config.flashbackEnabled) {
        console.log('⏸️ Flashback.js: Disabled in config');
        return;
    }

    console.log('🎬 Flashback.js: Initializing live reload...');

    // Track last modification time
    let lastModified = Date.now();
    let checkInterval = config.flashbackInterval || 1000; // Default: 1 second
    let consecutiveErrors = 0;
    const maxErrors = 5;

    /**
     * Check if current page has been modified
     */
    async function checkForChanges() {
        try {
            const res = await fetch(window.location.href, {
                method: 'HEAD',
                cache: 'no-cache',
                headers: {
                    'X-Flashback': 'check'
                }
            });

            const modified = res.headers.get('last-modified');
            if (!modified) {
                // No last-modified header, try ETag approach
                const etag = res.headers.get('etag');
                if (etag && window._flashbackETag && etag !== window._flashbackETag) {
                    console.log('🎬 Flashback: ETag changed - reloading!');
                    location.reload();
                }
                window._flashbackETag = etag;
                return;
            }

            const newTime = new Date(modified).getTime();

            if (newTime > lastModified) {
                console.log('🎬 Flashback: File changed - reloading!');

                // Visual feedback before reload
                if (config.flashbackVisualFeedback) {
                    showFlashbackIndicator();
                }

                // Small delay to show feedback
                setTimeout(() => location.reload(), 200);
            }

            lastModified = newTime;
            consecutiveErrors = 0; // Reset error count on success

        } catch (error) {
            consecutiveErrors++;

            if (consecutiveErrors >= maxErrors) {
                console.warn('⏸️ Flashback: Too many errors, pausing checks');
                clearInterval(window._flashbackInterval);
                return;
            }

            // Fail silently - server might be down during export
            if (config.flashbackDebug) {
                console.debug('Flashback check failed:', error.message);
            }
        }
    }

    /**
     * Show visual indicator before reload
     */
    function showFlashbackIndicator() {
        const indicator = document.createElement('div');
        indicator.id = 'flashback-indicator';
        indicator.innerHTML = '🎬 Reloading...';
        indicator.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            font-size: 14px;
            font-weight: 600;
            z-index: 999999;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            animation: flashbackSlideIn 0.3s ease;
        `;

        // Add animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes flashbackSlideIn {
                from { transform: translateX(400px); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(indicator);
    }

    /**
     * Start monitoring for changes
     */
    function start() {
        // Initial check after page load
        setTimeout(checkForChanges, 1000);

        // Set up interval
        window._flashbackInterval = setInterval(checkForChanges, checkInterval);

        console.log(`✅ Flashback.js: Monitoring every ${checkInterval}ms`);

        // Add visual indicator in dev mode
        if (config.flashbackShowStatus) {
            addStatusIndicator();
        }
    }

    /**
     * Add persistent status indicator
     */
    function addStatusIndicator() {
        const status = document.createElement('div');
        status.id = 'flashback-status';
        status.innerHTML = '🎬';
        status.title = 'Flashback.js is active';
        status.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            width: 40px;
            height: 40px;
            background: rgba(102, 126, 234, 0.9);
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            z-index: 999998;
            cursor: help;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
            transition: transform 0.2s;
        `;

        status.addEventListener('mouseenter', () => {
            status.style.transform = 'scale(1.1)';
        });

        status.addEventListener('mouseleave', () => {
            status.style.transform = 'scale(1)';
        });

        // Wait for body to be available
        if (document.body) {
            document.body.appendChild(status);
        } else {
            document.addEventListener('DOMContentLoaded', () => {
                document.body.appendChild(status);
            });
        }
    }

    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }

    // Expose API for manual control
    window.Flashback = {
        pause: () => {
            if (window._flashbackInterval) {
                clearInterval(window._flashbackInterval);
                console.log('⏸️ Flashback: Paused');
            }
        },
        resume: () => {
            start();
            console.log('▶️ Flashback: Resumed');
        },
        checkNow: () => {
            checkForChanges();
        },
        config: config
    };

})();
