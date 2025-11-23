# 🌌 ACCID Waypoint Universe - iframe Integration Guide

## Overview

The ACCID Waypoint Universe allows multiple galleries to share waypoint data using secure iframe communication via `window.postMessage()`. This creates a shared knowledge graph connecting waypoints across all your galleries.

## Architecture

```
┌─────────────────────┐
│   Gallery #1        │
│   (spatial viewer)  │◄───┐
└─────────────────────┘    │
                           │
┌─────────────────────┐    │   postMessage
│   Gallery #2        │◄───┼──  (secure)
│   (standalone tool) │    │
└─────────────────────┘    │
                           │
┌─────────────────────┐    │
│  Waypoint Universe  │◄───┘
│  (central hub)      │
│  localhost:9847/    │
│  waypoint-universe  │
└─────────────────────┘
```

## Files Created

### 1. Core Bridge Module
**Location:** `/ACCID_SINGLE/accid_tutorial_project_source/source/dist/shared/waypoint-data-bridge.js`

The core postMessage bridge that handles:
- Secure cross-origin communication
- Bidirectional data sync
- Event-driven architecture
- Message queuing

### 2. Integration Helper
**Location:** `/ACCID_SINGLE/accid_tutorial_project_source/source/dist/shared/waypoint-universe-integration.js`

Easy-to-use integration helper with:
- Simple initialization
- Opt-out toggle UI
- localStorage persistence
- Event handling

### 3. Universe Receiver
**Location:** `/ACCID_SINGLE/templates/waypoint_universe.html`

Enhanced with iframe bridge support:
- postMessage listener
- Data aggregation
- Multi-gallery coordination

## Quick Start

### For Gallery Projects (Spatial Viewer, etc.)

**1. Include the scripts in your HTML:**

```html
<!-- In your gallery HTML file -->
<script src="../shared/waypoint-data-bridge.js"></script>
<script src="../shared/waypoint-universe-integration.js"></script>
```

**2. Initialize after your gallery data loads:**

```javascript
// After gallery-data.json is loaded
WaypointUniverseIntegration.init({
    projectId: 'my-gallery',
    galleryData: galleryData,
    participateInUniverse: true  // Default: true
});
```

**3. Add an opt-out toggle to your settings:**

```javascript
// Add toggle to settings panel
WaypointUniverseIntegration.createOptOutToggle('#settings-panel', {
    label: 'Share waypoints with universe',
    description: 'Allow your waypoints to be shared with other galleries',
    onChange: (isParticipating) => {
        console.log('Participation changed:', isParticipating);
    }
});
```

### For Standalone Waypoint Creator

**In your waypoint creator tool:**

```javascript
// After creating waypoint data
const galleryData = {
    metadata: {
        title: 'My Cooking Guide',
        gallery_id: 'cooking-101'
    },
    photos: [/* ... photos with waypoints ... */]
};

// Initialize universe connection
WaypointUniverseIntegration.init({
    projectId: 'cooking-101',
    galleryData: galleryData
});

// Share updates when data changes
function onWaypointAdded(newGalleryData) {
    WaypointUniverseIntegration.shareGalleryData(newGalleryData);
}
```

## API Reference

### WaypointDataBridge Class

```javascript
const bridge = new WaypointDataBridge({
    projectId: 'my-gallery',
    universeUrl: 'http://localhost:9847/waypoint-universe',
    participateInUniverse: true,
    trustedOrigins: ['http://localhost:9847']
});

// Share waypoints
bridge.shareWaypoints(galleryData);

// Query waypoints
bridge.queryWaypoints('cooking technique');

// Request all waypoints
bridge.requestWaypoints();

// Listen for events
bridge.on('waypoint-received', (data) => {
    console.log('Received waypoints:', data.waypoints);
});

// Enable/disable participation
bridge.enableUniverseParticipation();
bridge.disableUniverseParticipation();
```

### WaypointUniverseIntegration Helper

```javascript
// Initialize
WaypointUniverseIntegration.init({
    projectId: 'gallery-1',
    galleryData: data,
    participateInUniverse: true
});

// Share data
WaypointUniverseIntegration.shareGalleryData(galleryData);

// Toggle participation
WaypointUniverseIntegration.toggleParticipation();

// Check status
const isSharing = WaypointUniverseIntegration.isParticipating();

// Create UI toggle
WaypointUniverseIntegration.createOptOutToggle('#container');

// Query waypoints
WaypointUniverseIntegration.queryWaypoints('search term');
```

## Security

The system implements multiple security measures:

1. **Origin Verification:** Only trusted origins are accepted
2. **Message Validation:** All messages are validated for correct structure
3. **Type Checking:** Messages must have type='waypoint-data'
4. **User Consent:** Users can opt-out at any time

Trusted origins by default:
- `http://localhost:9847` (ACCID server)
- `http://localhost:5173` (Vite dev server)
- `http://127.0.0.1:9847`

## postMessage Protocol

### Message Structure

```javascript
{
    type: 'waypoint-data',
    action: 'share' | 'request' | 'query' | 'sync',
    sourceProject: 'gallery-id',
    waypoints: [/* waypoint objects */],
    metadata: {
        galleryTitle: 'Title',
        timestamp: '2025-11-01T...'
    }
}
```

### Actions

- **`share`**: Share waypoints with the universe
- **`request`**: Request all waypoints from universe
- **`query`**: Search for specific waypoints
- **`sync`**: Sync universe data
- **`ack`**: Acknowledgment response

## localStorage Integration

User preferences are saved to localStorage:

```javascript
// Key: 'accid_waypoint_universe_participation'
// Value: true | false (JSON)
```

This persists the user's opt-in/opt-out choice across sessions.

## Example: Spatial Viewer Integration

```html
<!DOCTYPE html>
<html>
<head>
    <title>Spatial Gallery</title>
    <!-- Include waypoint universe bridge -->
    <script src="../shared/waypoint-data-bridge.js"></script>
    <script src="../shared/waypoint-universe-integration.js"></script>
</head>
<body>
    <div id="gallery-container"></div>
    <div id="settings-panel">
        <!-- Opt-out toggle will be inserted here -->
    </div>

    <script>
        // Load gallery data
        fetch('gallery-data.json')
            .then(r => r.json())
            .then(galleryData => {
                // Initialize gallery viewer
                renderGallery(galleryData);

                // Initialize waypoint universe
                WaypointUniverseIntegration.init({
                    projectId: galleryData.metadata.gallery_id,
                    galleryData: galleryData
                });

                // Add opt-out toggle
                WaypointUniverseIntegration.createOptOutToggle('#settings-panel');
            });
    </script>
</body>
</html>
```

## Testing

1. **Start ACCID server:** `python app.py`
2. **Open universe:** `http://localhost:9847/waypoint-universe`
3. **Open gallery:** `http://gallery-1.localhost:9847/spatial/`
4. **Check console:** Look for bridge messages
5. **Verify sharing:** Waypoints should appear in universe

## Debugging

Enable detailed logging:

```javascript
// In browser console
localStorage.setItem('accid_debug_waypoints', 'true');
```

Look for these console messages:
- `🌉 Waypoint Data Bridge initializing...`
- `📡 Universe iframe created`
- `📤 Shared waypoints: X`
- `📨 Received waypoint message`

## Next Steps

1. **Add to Spatial Viewer** (`/spatial/index.html`)
2. **Add to Creator** (`/creator/index.html`)
3. **Add to Standalone Tool** (waypoint_creator_enhanced.py)
4. **Customize UI toggles** for each template

## Support

For issues or questions:
- Check browser console for error messages
- Verify origins match trusted list
- Ensure universe page is accessible
- Check localStorage for saved preferences

---

**Created:** 2025-11-01
**ACCID Version:** 1.0.0
**Status:** ✅ Ready for integration
