# 🌍 Waypoint Universe - Testing Guide

## 📁 Test Files Created

I've created 5 complete test gallery.json files in `/test-universes/`:

1. **cooking-steak.json** - 🥩 Cooking Steak (4 waypoints)
2. **soccer-training.json** - ⚽ Soccer Training (3 waypoints)
3. **investment-401k.json** - 💰 Investment 401K (3 waypoints)
4. **travel-massachusetts.json** - 🗺️ Travel Massachusetts (3 waypoints)
5. **college-prep.json** - 🎓 College Prep (3 waypoints)

**Total: 16 waypoints across 5 different domains**

---

## 🧪 Test Scenarios

### Test 1: Single Topic Import
**Goal:** Verify basic import and waypoint extraction

```bash
# Import cooking steak guide
POST /api/waypoint-universe/import
{
  "gallery_id": "cooking-steak-guide",
  "user_id": "user123",
  "gallery_data": { /* cooking-steak.json */ }
}
```

**Expected Results:**
- ✅ 4 waypoints extracted
- ✅ Connections built between related waypoints
- ✅ Term index created
- ✅ Universe file saved

**Verify:**
```json
{
  "waypoints": [
    {
      "id": "wp-steak-marbling-001",
      "title": "Marbling Quality",
      "frequency": 1,
      "sources": [{"gallery": "cooking-steak-guide"}]
    },
    // ... 3 more waypoints
  ]
}
```

---

### Test 2: Multiple Topics Import
**Goal:** Verify multi-topic universe building

```bash
# Import all 5 topics sequentially
POST /api/waypoint-universe/import (cooking-steak.json)
POST /api/waypoint-universe/import (soccer-training.json)
POST /api/waypoint-universe/import (investment-401k.json)
POST /api/waypoint-universe/import (travel-massachusetts.json)
POST /api/waypoint-universe/import (college-prep.json)
```

**Expected Results:**
- ✅ 16 waypoints total in universe
- ✅ Each topic isolated (no cross-topic merging)
- ✅ Connections built within each topic
- ✅ Term index includes all terms

**Verify:**
```
Total waypoints: 16
Cooking: 4 waypoints
Soccer: 3 waypoints
Investment: 3 waypoints
Travel: 3 waypoints
College: 3 waypoints
```

---

### Test 3: Search Functionality
**Goal:** Verify search across universe

```bash
# Search for "technique"
GET /api/waypoint-universe/search?query=technique

# Expected: Should find waypoints from cooking and soccer
```

**Expected Results:**
```json
{
  "results": [
    {
      "id": "wp-steak-seasoning-001",
      "title": "Salt & Pepper",
      "frequency": 1,
      "galleries": ["cooking-steak-guide"]
    },
    {
      "id": "wp-steak-searing-001",
      "title": "High Heat Searing",
      "frequency": 1,
      "galleries": ["cooking-steak-guide"]
    },
    {
      "id": "wp-soccer-dribbling-001",
      "title": "Dribbling Basics",
      "frequency": 1,
      "galleries": ["soccer-training"]
    },
    // ... more results
  ]
}
```

---

### Test 4: Related Waypoints
**Goal:** Verify connection graph

```bash
# Get waypoints related to "Marbling Quality"
GET /api/waypoint-universe/related/wp-steak-marbling-001
```

**Expected Results:**
```json
{
  "waypoint": {
    "id": "wp-steak-marbling-001",
    "title": "Marbling Quality",
    "infoTerms": ["marbling", "quality", "selection", "beef", "fat"]
  },
  "related": [
    {
      "waypoint_id": "wp-steak-selection-001",
      "shared_terms": ["selection", "beef"],
      "strength": 0.4
    }
  ]
}
```

---

### Test 5: Duplicate Topic Import
**Goal:** Verify deduplication

```bash
# Import cooking steak guide twice (simulating different user)
POST /api/waypoint-universe/import (cooking-steak.json - User A)
POST /api/waypoint-universe/import (cooking-steak.json - User B)
```

**Expected Results:**
- ✅ Waypoints merged (not duplicated)
- ✅ Frequency increased for each waypoint
- ✅ Both users tracked in sources
- ✅ Variants recorded

**Verify:**
```json
{
  "id": "wp-steak-marbling-001",
  "title": "Marbling Quality",
  "frequency": 2,  // Increased from 1
  "sources": [
    {"gallery": "cooking-steak-guide", "user_id": "user123"},
    {"gallery": "cooking-steak-guide", "user_id": "user456"}
  ]
}
```

---

### Test 6: Cross-Domain Discovery
**Goal:** Verify pattern discovery across domains

```bash
# Search for "strategy"
GET /api/waypoint-universe/search?query=strategy
```

**Expected Results:**
```
Found in:
- Investment 401K: "Employer Match" [strategy]
- College Prep: "Essay Writing" [strategy]
- College Prep: "FAFSA & Scholarships" [strategy]

User discovers: "Strategy is important across domains!"
```

---

### Test 7: Frequency Analysis
**Goal:** Verify frequency tracking

```bash
# Get most common terms
GET /api/waypoint-universe/stats/top-terms
```

**Expected Results:**
```json
{
  "top_terms": [
    {"term": "technique", "frequency": 4, "waypoints": 4},
    {"term": "preparation", "frequency": 3, "waypoints": 3},
    {"term": "strategy", "frequency": 3, "waypoints": 3},
    {"term": "skill", "frequency": 3, "waypoints": 3},
    {"term": "nature", "frequency": 2, "waypoints": 2}
  ]
}
```

---

## 🎯 Manual Testing Checklist

### Phase 1: Single Import
- [ ] Load cooking-steak.json
- [ ] Verify 4 waypoints extracted
- [ ] Check connections built
- [ ] Verify term index created
- [ ] Check universe file saved

### Phase 2: Multiple Imports
- [ ] Import all 5 topics
- [ ] Verify 16 total waypoints
- [ ] Check no cross-topic merging
- [ ] Verify connections within topics
- [ ] Check term index complete

### Phase 3: Search
- [ ] Search "technique" → 4 results
- [ ] Search "strategy" → 3 results
- [ ] Search "preparation" → 3 results
- [ ] Search "skill" → 3 results
- [ ] Search "nature" → 2 results

### Phase 4: Related Waypoints
- [ ] Click "Marbling Quality" → shows "Cut Selection"
- [ ] Click "Dribbling" → shows "Passing" and "Shooting"
- [ ] Click "Employer Match" → shows "Asset Allocation"
- [ ] Click "Freedom Trail" → shows "Autumn Colors"
- [ ] Click "SAT/ACT Prep" → shows "Essay Writing"

### Phase 5: Deduplication
- [ ] Import cooking-steak.json twice
- [ ] Verify frequency increased to 2
- [ ] Check both users in sources
- [ ] Verify no duplicate waypoints

### Phase 6: Analytics
- [ ] Get top terms
- [ ] Get frequency distribution
- [ ] Get gallery statistics
- [ ] Get user statistics

---

## 📊 Expected Universe Structure

After all 5 imports:

```json
{
  "metadata": {
    "total_waypoints": 16,
    "total_galleries": 5,
    "total_users": 5,
    "total_connections": 12
  },
  "waypoints": [
    // 16 waypoints total
  ],
  "term_index": {
    "technique": ["wp-steak-seasoning-001", "wp-steak-searing-001", "wp-soccer-dribbling-001", "wp-soccer-passing-001"],
    "strategy": ["wp-401k-match-001", "wp-college-essay-001", "wp-college-fafsa-001"],
    "preparation": ["wp-college-sat-001", "wp-college-essay-001", "wp-college-fafsa-001"],
    // ... more terms
  ],
  "galleries": [
    {"gallery_id": "cooking-steak-guide", "waypoint_count": 4},
    {"gallery_id": "soccer-training", "waypoint_count": 3},
    {"gallery_id": "investment-401k", "waypoint_count": 3},
    {"gallery_id": "travel-massachusetts", "waypoint_count": 3},
    {"gallery_id": "college-prep", "waypoint_count": 3}
  ]
}
```

---

## 🚀 Running Tests

### Step 1: Prepare Test Environment
```bash
cd /Volumes/SpiffyMagic/ACCID_SINGLE
mkdir -p waypoint-universe-data
```

### Step 2: Load Test Files
```bash
# Copy test files to accessible location
cp test-universes/*.json waypoint-universe-data/
```

### Step 3: Run Import Tests
```bash
# Test 1: Single import
curl -X POST http://localhost:9847/api/waypoint-universe/import \
  -H "Content-Type: application/json" \
  -d @test-universes/cooking-steak.json

# Test 2: Multiple imports
for file in test-universes/*.json; do
  curl -X POST http://localhost:9847/api/waypoint-universe/import \
    -H "Content-Type: application/json" \
    -d @$file
done
```

### Step 4: Run Search Tests
```bash
# Search for "technique"
curl http://localhost:9847/api/waypoint-universe/search?query=technique

# Search for "strategy"
curl http://localhost:9847/api/waypoint-universe/search?query=strategy
```

### Step 5: Verify Results
```bash
# Check universe file
cat waypoint-universe-data/waypoint-universe.json | jq '.metadata'

# Check term index
cat waypoint-universe-data/waypoint-universe.json | jq '.term_index'
```

---

## ✅ Success Criteria

### All Tests Pass When:
- ✅ 16 waypoints created (no duplicates)
- ✅ Connections built correctly
- ✅ Search returns expected results
- ✅ Related waypoints show connections
- ✅ Deduplication works on duplicate imports
- ✅ Term index is complete
- ✅ Frequency tracking works
- ✅ Attribution preserved

---

## 📝 Notes

- All test files use the same 3 placeholder photos (ponte-vecchio, airport, colosseum)
- Each topic has different waypoint metadata
- No cross-topic merging should occur (different domains)
- Connections only within same topic
- Perfect for testing deduplication with duplicate imports

---

## 🎯 Next Steps

1. **Implement import API** using test files
2. **Run Test 1** (single import)
3. **Run Test 2** (multiple imports)
4. **Run Test 3** (search)
5. **Run Test 4** (related waypoints)
6. **Run Test 5** (deduplication)
7. **Run Test 6** (cross-domain)
8. **Run Test 7** (analytics)

**Ready to test!** 🚀

