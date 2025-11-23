# Quick Reference: Sub-Points API

## JSON Structure
```json
{
  "trip": {
    "overall-point": "germany",
    "sub-points": [...]
  },
  "sub-points": [...],
  "photos": [
    {
      "sub-point-name": "Berlin",
      "sub-point-position": "A2"
    }
  ]
}
```

## API Calls

### Load Everything
```javascript
const data = await fetch('/api/gallery/PROJECT/data').then(r => r.json());
```

### Save Country
```javascript
await fetch('/api/gallery/PROJECT/trip/update', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    trip: { "overall-point": "germany" }
  })
});
```

### Save Locations + Map
```javascript
await fetch('/api/gallery/PROJECT/trip/update', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    trip: {
      "overall-point": "germany",
      "sub-points": [
        { "sub-point-name": "Berlin", "sub-point-position": "A2" },
        { "sub-point-name": "Munich", "sub-point-position": "B4" }
      ],
      "mapImage": "https://..."
    }
  })
});
```

### Assign Photo to Location
```javascript
await fetch('/api/gallery/PROJECT/photos/update', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    updates: [{
      filename: "photo.jpg",
      fields: {
        "sub-point-name": "Berlin",
        "sub-point-position": "A2"
      }
    }]
  })
});
```

## Field Names (Exact)
- `overall-point` (not overall_point)
- `sub-points` (not sub_points)
- `sub-point-name` (not sub_point_name)
- `sub-point-position` (not sub_point_position)
- `mapImage` (camelCase)

## Grid Positions
Format: `{Letter}{Number}`
- Examples: "A2", "B4", "C3", "D1"
- Letters = columns (A, B, C, D, E...)
- Numbers = rows (1, 2, 3, 4, 5...)

