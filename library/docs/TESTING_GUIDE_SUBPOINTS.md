# Testing Guide: Sub-Points Implementation

## What Changed

### Backend (app.py)
1. ✅ Added `sub-point-position` support to photo updates
2. ✅ Added dual storage of `sub-points` (trip level + top level)
3. ✅ Created new `GET /api/gallery/{project}/data` endpoint
4. ✅ Enhanced locations endpoint to handle `overall-point`, `sub-points`, `mapImage`

### Templates
1. ✅ Updated `accid_gallery_multi_project_source/source/src/gallery-data.json`
2. ✅ Updated `static/vision/gallery-data.json`

### Documentation
1. ✅ Created `docs/GALLERY_API_SUBPOINTS.md` - Complete API reference
2. ✅ Created `docs/IMPLEMENTATION_SUMMARY_SUBPOINTS.md` - Implementation details
3. ✅ Created `docs/QUICK_REFERENCE_SUBPOINTS.md` - Quick reference card
4. ✅ Created `static/test-subpoints.html` - Interactive test page

## How to Test

### Method 1: Using the Test Page (Easiest)

1. **Start your server** (if not already running)

2. **Open the test page:**
   ```
   http://localhost:9847/test-subpoints.html
   ```

3. **Test sequence:**
   - Page auto-loads data from the "vision" project
   - Change project name if testing a different gallery
   - Click "Load Data" to see current structure
   - Enter an overall point (e.g., "germany") and click "Save Overall Point"
   - Add locations with grid positions and click "Save Locations"
   - Assign a photo to a location
   - Click "Refresh Summary" to see the results

### Method 2: Using Browser Console

1. **Open any gallery project page**

2. **Open browser console** (F12 or Cmd+Option+I)

3. **Test GET endpoint:**
   ```javascript
   fetch('/api/gallery/vision/data')
     .then(r => r.json())
     .then(data => {
       console.log('Overall point:', data.trip['overall-point']);
       console.log('Sub-points:', data['sub-points']);
       console.log('Photos:', data.photos);
     });
   ```

4. **Test saving overall point:**
   ```javascript
   fetch('/api/gallery/vision/trip/update', {
     method: 'PUT',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({
       trip: { "overall-point": "germany" }
     })
   }).then(r => r.json()).then(console.log);
   ```

5. **Test saving locations:**
   ```javascript
   fetch('/api/gallery/vision/trip/update', {
     method: 'PUT',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({
       trip: {
         "overall-point": "germany",
         "sub-points": [
           { "sub-point-name": "Berlin", "sub-point-position": "A2" },
           { "sub-point-name": "Munich", "sub-point-position": "B4" }
         ]
       }
     })
   }).then(r => r.json()).then(console.log);
   ```

6. **Test assigning photo:**
   ```javascript
   fetch('/api/gallery/vision/photos/update', {
     method: 'PUT',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({
       updates: [{
         filename: "airport-departure.jpg",
         fields: {
           "sub-point-name": "Berlin",
           "sub-point-position": "A2"
         }
       }]
     })
   }).then(r => r.json()).then(console.log);
   ```

### Method 3: Using curl

1. **GET data:**
   ```bash
   curl http://localhost:9847/api/gallery/vision/data | jq
   ```

2. **Save overall point:**
   ```bash
   curl -X PUT http://localhost:9847/api/gallery/vision/trip/update \
     -H "Content-Type: application/json" \
     -d '{"trip":{"overall-point":"germany"}}'
   ```

3. **Save locations:**
   ```bash
   curl -X PUT http://localhost:9847/api/gallery/vision/trip/update \
     -H "Content-Type: application/json" \
     -d '{
       "trip": {
         "overall-point": "germany",
         "sub-points": [
           {"sub-point-name": "Berlin", "sub-point-position": "A2"},
           {"sub-point-name": "Munich", "sub-point-position": "B4"}
         ]
       }
     }'
   ```

4. **Assign photo:**
   ```bash
   curl -X PUT http://localhost:9847/api/gallery/vision/photos/update \
     -H "Content-Type: application/json" \
     -d '{
       "updates": [{
         "filename": "airport-departure.jpg",
         "fields": {
           "sub-point-name": "Berlin",
           "sub-point-position": "A2"
         }
       }]
     }'
   ```

## Verification Checklist

After testing, verify:

- [ ] GET endpoint returns complete data structure
- [ ] `overall-point` is saved and persists
- [ ] `sub-points` array is saved at both trip level and top level
- [ ] Photos can be assigned `sub-point-name` and `sub-point-position`
- [ ] Changes persist after page reload
- [ ] All gallery-data.json files are synced:
  - [ ] `{project}_trip/gallery-data.json`
  - [ ] `{project}/source/src/gallery-data.json`
  - [ ] `{project}/source/dist/gallery-data.json` (if exists)

## File Locations to Check

After making changes, check these files to verify sync:

```bash
# For "vision" project
cat static/vision_trip/gallery-data.json | jq '.trip["overall-point"]'
cat static/vision_trip/gallery-data.json | jq '.["sub-points"]'

# Or for any gallery project
cat data/{PROJECT}_trip/gallery-data.json | jq '.trip["overall-point"]'
cat data/{PROJECT}/source/src/gallery-data.json | jq '.["sub-points"]'
```

## Expected Results

### After saving overall point:
```json
{
  "trip": {
    "overall-point": "germany"
  }
}
```

### After saving locations:
```json
{
  "trip": {
    "overall-point": "germany",
    "sub-points": [
      {
        "sub-point-name": "Berlin",
        "sub-point-position": "A2"
      }
    ]
  },
  "sub-points": [
    {
      "sub-point-name": "Berlin",
      "sub-point-position": "A2"
    }
  ]
}
```

### After assigning photo:
```json
{
  "photos": [
    {
      "filename": "airport-departure.jpg",
      "sub-point-name": "Berlin",
      "sub-point-position": "A2"
    }
  ]
}
```

## Troubleshooting

### Issue: "Project not found"
- Verify the project name is correct
- Check that the project exists in the registry
- Ensure it's a gallery project type

### Issue: Data not persisting
- Check file permissions on gallery-data.json files
- Verify the project's _trip directory exists
- Check server logs for write errors

### Issue: Fields not saving
- Verify exact field names (use hyphens, not underscores)
- Check JSON syntax in request body
- Ensure Content-Type header is set

### Issue: Old data showing
- Clear browser cache
- Use `cache: 'no-store'` in fetch calls
- Check that you're reading from the correct file

## Next Steps

Once testing is complete:

1. Integrate into your frontend UI
2. Add map overlay visualization
3. Create location picker interface
4. Add photo assignment UI
5. Test with real Dropbox photos

## Support

- API Reference: `docs/GALLERY_API_SUBPOINTS.md`
- Quick Reference: `docs/QUICK_REFERENCE_SUBPOINTS.md`
- Implementation Details: `docs/IMPLEMENTATION_SUMMARY_SUBPOINTS.md`

