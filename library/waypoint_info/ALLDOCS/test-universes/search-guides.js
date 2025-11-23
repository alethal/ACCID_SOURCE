const https = require('https');

async function search(query) {
  return new Promise((resolve) => {
    const url = `https://www.ifixit.com/api/2.0/search/${encodeURIComponent(query)}?limit=3`;
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed.results || []);
        } catch (e) {
          resolve([]);
        }
      });
    }).on('error', () => resolve([]));
  });
}

async function main() {
  console.log('🔍 Searching for popular repair guides...\n');
  
  const queries = [
    'iPhone screen',
    'MacBook battery',
    'AirPods',
    'iPad screen',
    'PlayStation controller'
  ];
  
  for (const query of queries) {
    console.log(`📱 ${query}:`);
    const results = await search(query);
    results.slice(0, 3).forEach(r => {
      if (r.guideid) {
        console.log(`   ${r.guideid} - ${r.title}`);
      }
    });
    console.log();
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
}

main();
