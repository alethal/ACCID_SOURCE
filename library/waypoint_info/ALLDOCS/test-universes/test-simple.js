const https = require('https');
const fs = require('fs');

async function fetchGuide(guideId) {
  return new Promise((resolve, reject) => {
    const url = `https://www.ifixit.com/api/2.0/guides/${guideId}`;
    console.log(`🔧 Fetching: ${url}`);

    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(new Error('Parse error: ' + e.message));
        }
      });
    }).on('error', reject);
  });
}

async function test() {
  try {
    // Try guide ID from docs: 4000 (Nokia 6310i Speaker)
    const guide = await fetchGuide(4000);
    
    console.log('\n✅ Success!');
    console.log(`📱 Title: ${guide.title}`);
    console.log(`🔧 Steps: ${guide.steps?.length}`);
    console.log(`⏱️  Time: ${guide.time_required_min} min`);
    
    // Save it
    fs.writeFileSync('./ifixit-guide-4000.json', JSON.stringify(guide, null, 2));
    console.log('\n💾 Saved to: ifixit-guide-4000.json');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

test();
