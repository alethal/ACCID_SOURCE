// Quick test - fetch ONE iFixit guide
const https = require('https');
const fs = require('fs');

async function fetchGuide(guideId) {
  return new Promise((resolve, reject) => {
    const url = `https://www.ifixit.com/api/2.0/guides/${guideId}`;

    console.log(`🔧 Fetching guide ${guideId}...`);

    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch (e) {
          reject(new Error('Failed to parse JSON: ' + e.message));
        }
      });
    }).on('error', reject);
  });
}

async function searchGuides(query) {
  return new Promise((resolve, reject) => {
    const url = `https://www.ifixit.com/api/2.0/search/${encodeURIComponent(query)}?limit=5`;

    console.log(`🔍 Searching for: ${query}...`);

    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch (e) {
          reject(new Error('Failed to parse JSON: ' + e.message));
        }
      });
    }).on('error', reject);
  });
}

async function test() {
  try {
    // First, search for iPhone guides
    const searchResults = await searchGuides('iphone battery');

    console.log('\n✅ Search results:');
    fs.writeFileSync('./ifixit-search-results.json', JSON.stringify(searchResults, null, 2));
    console.log('💾 Saved to: ifixit-search-results.json\n');

    if (searchResults.results && searchResults.results.length > 0) {
      console.log(`📱 Found ${searchResults.results.length} guides:`);
      searchResults.results.slice(0, 5).forEach((result, i) => {
        console.log(`  ${i + 1}. ${result.title || result.dataType} (ID: ${result.guideid || result.id})`);
      });

      // Try fetching the first guide
      const firstGuideId = searchResults.results[0].guideid || searchResults.results[0].id;
      if (firstGuideId) {
        console.log(`\n🔧 Fetching guide ${firstGuideId}...`);
        const guide = await fetchGuide(firstGuideId);

        console.log('\n✅ Guide details:');
        fs.writeFileSync('./ifixit-guide-detail.json', JSON.stringify(guide, null, 2));
        console.log('💾 Saved to: ifixit-guide-detail.json');
        return;
      }
    }

    const guide = await fetchGuide(38281);

    console.log('\n✅ Guide fetched successfully!');
    console.log(`📱 Title: ${guide.title}`);
    console.log(`🔧 Steps: ${guide.steps?.length || 0}`);
    console.log(`⚙️  Difficulty: ${guide.difficulty}`);
    console.log(`⏱️  Time: ${guide.time_required_min} min`);
    console.log(`🔨 Tools: ${guide.tools?.length || 0}`);
    console.log(`🔩 Parts: ${guide.parts?.length || 0}`);

    // Save raw response to examine
    fs.writeFileSync('./ifixit-test-raw.json', JSON.stringify(guide, null, 2));
    console.log('\n💾 Saved raw response to: ifixit-test-raw.json');

    console.log('\n📋 First 3 steps:');
    guide.steps?.slice(0, 3).forEach((step, i) => {
      console.log(`\n  Step ${i + 1}: ${step.title}`);
      console.log(`    Lines: ${step.lines?.length || 0}`);
      console.log(`    Image: ${step.media?.image ? 'Yes ✅' : 'No ❌'}`);
    });

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

test();
