# Gallery API: Overall-Point and Sub-Points Implementation

## Overview
This document describes the implementation of the new location structure for ACCID gallery projects, including `overall-point` (main country/region) and `sub-points` (specific locations with grid positions).

## Data Structure

### Complete JSON Format
```json
{
  "trip": {
    "title": "Set To Germany",
    "subtitle": "Location data not saving",
    "duration": "Unknown",
    "travelers": [],
    "overall-point": "germany",
    "mapImage": ""
  },
  "sub-points": [
    {
      "sub-point-name": "Berlin",
      "sub-point-position": "A2"
    },
    {
      "sub-point-name": "Munich",
      "sub-point-position": "B4"
    }
  ],
  "photos": [
    {
      "filename": "example.png",
      "location": "Berlin",
      "sub-point-name": "Berlin",
      "sub-point-position": "A2",
      "day": 1,
      "title": "Brandenburg Gate",
      "notes": "Amazing architecture!",
      "faces": [],
      "back_of_pic": "Story behind the photo",
      "mood": "excited",
      "emoji": "🏛️",
      "favorite": true,
      "color": "var(--c1)",
      "aspect_ratio": "16:9",
      "cloudUrl": "https://...",
      "backupUrl": "",
      "localPath": "./assets/example.png"
    }
  ],
  "locations": {
    "Berlin": {
      "color": "var(--c1)",
      "emoji": "🏛️",
      "gps": { "lat": 52.5200, "lng": 13.4050 },
      "description": "Capital of Germany"
    }
  }
}
```

## Backend API Endpoints

### 1. GET Full Gallery Data
**Endpoint:** `GET /api/gallery/{project}/data`

**Response:**
```json
{
  "trip": { ... },
  "sub-points": [ ... ],
  "photos": [ ... ],
  "locations": { ... }
}
```

**Example:**
```javascript
const response = await fetch('/api/gallery/my-project/data', {
  cache: 'no-store'
});
const data = await response.json();
console.log(data.trip['overall-point']); // "germany"
console.log(data['sub-points']); // Array of sub-locations
```

### 2. PUT Update Trip Data
**Endpoint:** `PUT /api/gallery/{project}/trip/update`

**Payload:**
```json
{
  "trip": {
    "overall-point": "germany",
    "sub-points": [
      {
        "sub-point-name": "Berlin",
        "sub-point-position": "A2"
      }
    ],
    "mapImage": "https://..."
  }
}
```

**Response:**
```json
{
  "success": true,
  "updated_keys": ["overall-point", "sub-points", "mapImage"]
}
```

**Example:**
```javascript
async function saveCountryAndLocations(country, locations, mapImage) {
  const response = await fetch('/api/gallery/my-project/trip/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      trip: {
        "overall-point": country,
        "sub-points": locations,
        "mapImage": mapImage
      }
    })
  });
  return await response.json();
}

// Usage
await saveCountryAndLocations('germany', [
  { "sub-point-name": "Berlin", "sub-point-position": "A2" },
  { "sub-point-name": "Munich", "sub-point-position": "B4" }
], 'https://example.com/map.png');
```

### 3. PUT Update Photos
**Endpoint:** `PUT /api/gallery/{project}/photos/update`

**Payload:**
```json
{
  "updates": [
    {
      "filename": "photo1.jpg",
      "fields": {
        "sub-point-name": "Berlin",
        "sub-point-position": "A2",
        "location": "Berlin",
        "title": "Brandenburg Gate"
      }
    }
  ]
}
```

**Response:**
```json
{
  "success": true,
  "updated_count": 1
}
```

**Example:**
```javascript
async function updatePhotoLocation(filename, subPointName, subPointPosition) {
  const response = await fetch('/api/gallery/my-project/photos/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      updates: [
        {
          filename: filename,
          fields: {
            "sub-point-name": subPointName,
            "sub-point-position": subPointPosition
          }
        }
      ]
    })
  });
  return await response.json();
}

// Usage
await updatePhotoLocation('photo1.jpg', 'Berlin', 'A2');
```

### 4. PUT Update Locations
**Endpoint:** `PUT /api/gallery/{project}/locations/update`

**Payload:**
```json
{
  "overall-point": "germany",
  "sub-points": [
    {
      "sub-point-name": "Berlin",
      "sub-point-position": "A2"
    }
  ],
  "mapImage": "https://...",
  "locations": {
    "Berlin": {
      "color": "var(--c1)",
      "emoji": "🏛️"
    }
  }
}
```

**Response:**
```json
{
  "success": true,
  "locations_count": 1,
  "overall-point": "germany",
  "sub-points-count": 1
}
```

## Frontend Implementation Examples

### Load and Display Data
```javascript
async function loadGalleryData() {
  const response = await fetch('/api/gallery/my-project/data', {
    cache: 'no-store'
  });
  const data = await response.json();
  
  // Display overall point (country)
  const country = data.trip['overall-point'] || '';
  document.getElementById('country-select').value = country;
  
  // Display sub-points
  const subPoints = data['sub-points'] || [];
  subPoints.forEach(sp => {
    console.log(`Location: ${sp['sub-point-name']} at grid ${sp['sub-point-position']}`);
  });
  
  // Display photos with sub-point data
  const photos = data.photos || [];
  photos.forEach(photo => {
    if (photo['sub-point-name']) {
      console.log(`Photo ${photo.filename} is at ${photo['sub-point-name']} (${photo['sub-point-position']})`);
    }
  });
  
  return data;
}
```

### Save Complete Trip with Locations
```javascript
async function saveCompleteTrip(country, subPoints, mapImage) {
  // First update trip data
  const tripResponse = await fetch('/api/gallery/my-project/trip/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      trip: {
        "overall-point": country,
        "sub-points": subPoints,
        "mapImage": mapImage
      }
    })
  });
  
  const result = await tripResponse.json();
  console.log('Trip updated:', result);
  return result;
}

// Usage
await saveCompleteTrip('germany', [
  { "sub-point-name": "Berlin", "sub-point-position": "A2" },
  { "sub-point-name": "Munich", "sub-point-position": "B4" }
], 'https://example.com/germany-map.png');
```

### Batch Update Photos with Sub-Points
```javascript
async function assignPhotosToLocations(photoLocationMap) {
  const updates = Object.entries(photoLocationMap).map(([filename, location]) => ({
    filename: filename,
    fields: {
      "sub-point-name": location.name,
      "sub-point-position": location.position,
      "location": location.name
    }
  }));
  
  const response = await fetch('/api/gallery/my-project/photos/update', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ updates })
  });
  
  return await response.json();
}

// Usage
await assignPhotosToLocations({
  'photo1.jpg': { name: 'Berlin', position: 'A2' },
  'photo2.jpg': { name: 'Munich', position: 'B4' }
});
```

## Notes

1. **Dual Storage**: `sub-points` is stored both at the top level and within `trip` for easier access.

3. **Photo Fields**: Each photo can have:
   - `location`: Legacy location name
   - `sub-point-name`: Specific sub-location name
   - `sub-point-position`: Grid position (e.g., "A2", "B4")

4. **Grid System**: The `sub-point-position` uses a grid system (letters for columns, numbers for rows) to position locations on a map overlay.

5. **All Updates Sync**: Updates are automatically synced to all gallery-data.json locations:
   - `{project}_trip/gallery-data.json` (live)
   - `{project}/source/dist/gallery-data.json`
   - `{project}/source/src/gallery-data.json`
   - `{project}/source/gallery-data.json`

