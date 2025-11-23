/**
 * iFixit Guide Scraper → Waypoint Gallery Generator
 * Converts repair guides into visual waypoint tutorials
 *
 * iFixit has a PUBLIC API - no scraping needed!
 * API: https://www.ifixit.com/api/2.0/guides/{guideid}
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

class iFixitScraper {
  constructor(apiKey = null) {
    // iFixit API is public, but rate-limited
    // Get free key at: https://www.ifixit.com/api/2.0/user/token
    this.apiKey = apiKey;
    this.baseUrl = 'https://www.ifixit.com/api/2.0';
    this.outputDir = './ifixit-galleries';
    this.imageDir = './ifixit-images';

    // Create directories
    [this.outputDir, this.imageDir].forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  async fetchGuide(guideId) {
    return new Promise((resolve, reject) => {
      const url = `${this.baseUrl}/guides/${guideId}`;

      https.get(url, (res) => {
        let data = '';

        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error('Failed to parse JSON'));
          }
        });
      }).on('error', reject);
    });
  }

  async searchGuides(query, limit = 10) {
    // Search for guides by keyword
    return new Promise((resolve, reject) => {
      const url = `${this.baseUrl}/search/${encodeURIComponent(query)}?limit=${limit}`;

      https.get(url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            resolve(result.results || []);
          } catch (e) {
            reject(e);
          }
        });
      }).on('error', reject);
    });
  }

  convertToGallery(guideData) {
    const guide = guideData;

    const gallery = {
      "metadata": {
        "title": guide.title || "Repair Guide",
        "author": guide.author?.text || "iFixit",
        "difficulty": guide.difficulty || "Moderate",
        "time_required": this.estimateDuration(guide),
        "source": `https://www.ifixit.com/Guide/${guide.guideid}`
      },
      "trip": {
        "title": guide.title || "Repair Guide",
        "subtitle": `${guide.type || "Repair"} - ${guide.difficulty || "Moderate"}`,
        "duration": this.estimateDuration(guide),
        "tools": this.extractToolsAndParts(guide)
      },
      "photos": [],
      "last_modified": new Date().toISOString()
    };

    // Convert each step to a photo with waypoints
    guide.steps.forEach((step, index) => {
      const photo = {
        "filename": `step-${index + 1}.jpg`,
        "location": guide.category || "Workshop",
        "day": 1,
        "title": step.title || `Step ${index + 1}`,
        "notes": this.cleanText(step.lines.map(l => l.text).join(' ')),
        "faces": [],
        "back_of_pic": "",
        "mood": "instructional",
        "emoji": this.getStepEmoji(step, index),
        "favorite": false,
        "color": `var(--c${(index % 3) + 1})`,
        "aspect_ratio": "4:3",
        "cloudUrl": step.media?.image?.original || "",
        "backupUrl": step.media?.image?.standard || "",
        "localPath": `../ifixit-images/step-${index + 1}.jpg`,
        "size": 0,
        "modified": new Date().toISOString(),
        "caption": step.title || `Step ${index + 1}`,
        "order": index,
        "sub-points": this.extractWaypoints(step, guide)
      };

      gallery.photos.push(photo);
    });

    return gallery;
  }

  extractWaypoints(step, guide) {
    const waypoints = [];
    let waypointIndex = 0;

    // Extract tools mentioned in this step
    const stepText = step.lines.map(l => l.text).join(' ').toLowerCase();

    if (guide.tools) {
      guide.tools.forEach(tool => {
        if (stepText.includes(tool.text.toLowerCase())) {
          waypoints.push({
            "name": `tool-${waypointIndex}`,
            "xPercent": 25 + (waypointIndex * 20),
            "yPercent": 30,
            "gridPosition": `${25 + (waypointIndex * 20)}%, 30%`,
            "type": "info",
            "title": tool.text,
            "description": `Tool needed: ${tool.text}`,
            "infoTerms": [
              "tool",
              this.slugify(tool.text),
              "repair",
              "equipment"
            ]
          });
          waypointIndex++;
        }
      });
    }

    // Extract parts mentioned
    if (guide.parts) {
      guide.parts.forEach(part => {
        if (stepText.includes(part.text.toLowerCase())) {
          waypoints.push({
            "name": `part-${waypointIndex}`,
            "xPercent": 25 + (waypointIndex * 20),
            "yPercent": 50,
            "gridPosition": `${25 + (waypointIndex * 20)}%, 50%`,
            "type": "info",
            "title": part.text,
            "description": `Part: ${part.text}`,
            "infoTerms": [
              "part",
              this.slugify(part.text),
              "component",
              "replacement"
            ]
          });
          waypointIndex++;
        }
      });
    }

    // Extract action verbs (techniques)
    const actions = this.extractActions(stepText);
    actions.forEach(action => {
      waypoints.push({
        "name": `action-${waypointIndex}`,
        "xPercent": 25 + (waypointIndex * 20),
        "yPercent": 70,
        "gridPosition": `${25 + (waypointIndex * 20)}%, 70%`,
        "type": "info",
        "title": action.charAt(0).toUpperCase() + action.slice(1),
        "description": `Technique: ${action}`,
        "infoTerms": [
          "technique",
          action,
          "repair",
          "method"
        ]
      });
      waypointIndex++;
    });

    return waypoints;
  }

  extractActions(text) {
    const actionVerbs = [
      'remove', 'unscrew', 'disconnect', 'pull', 'push', 'lift',
      'press', 'hold', 'insert', 'attach', 'connect', 'replace',
      'pry', 'slide', 'twist', 'turn', 'flip', 'rotate', 'tighten',
      'loosen', 'plug', 'unplug', 'reset', 'power off', 'power on'
    ];

    return actionVerbs.filter(verb => text.includes(verb));
  }

  extractToolsAndParts(guide) {
    const items = [];

    if (guide.tools) {
      guide.tools.forEach(tool => {
        items.push({
          "type": "tool",
          "name": tool.text,
          "quantity": tool.quantity || 1
        });
      });
    }

    if (guide.parts) {
      guide.parts.forEach(part => {
        items.push({
          "type": "part",
          "name": part.text,
          "quantity": 1
        });
      });
    }

    return items;
  }

  estimateDuration(guide) {
    const minutes = guide.time_required_min || 30;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins} minutes`;
  }

  getStepEmoji(step, index) {
    const text = step.lines.map(l => l.text).join(' ').toLowerCase();

    if (text.includes('battery')) return '🔋';
    if (text.includes('screen')) return '📱';
    if (text.includes('screw')) return '🔩';
    if (text.includes('disconnect')) return '🔌';
    if (text.includes('remove')) return '🔧';
    if (text.includes('clean')) return '🧹';
    if (text.includes('test')) return '✅';

    return '🔧';
  }

  cleanText(text) {
    return text
      .replace(/\s+/g, ' ')
      .replace(/[\r\n]+/g, ' ')
      .trim();
  }

  slugify(text) {
    return text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }

  async saveGallery(gallery, filename) {
    const filepath = path.join(this.outputDir, filename);
    fs.writeFileSync(filepath, JSON.stringify(gallery, null, 2));
    console.log(`💾 Saved: ${filepath}`);
    return filepath;
  }

  async processGuide(guideId) {
    console.log(`\n🔧 Fetching guide ${guideId}...`);

    try {
      const guideData = await this.fetchGuide(guideId);
      console.log(`✅ Found: ${guideData.title}`);
      console.log(`   Steps: ${guideData.steps.length}`);
      console.log(`   Difficulty: ${guideData.difficulty}`);

      const gallery = this.convertToGallery(guideData);
      const filename = `${this.slugify(guideData.title)}.json`;
      await this.saveGallery(gallery, filename);

      return gallery;
    } catch (error) {
      console.error(`❌ Failed to process guide ${guideId}:`, error.message);
      return null;
    }
  }

  async batchProcess(guideIds, delayMs = 2000) {
    const results = [];

    for (const guideId of guideIds) {
      const result = await this.processGuide(guideId);
      results.push(result);

      // Be polite - wait between requests
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }

    return results;
  }
}

// ==========================================
// USAGE EXAMPLES
// ==========================================

async function main() {
  const scraper = new iFixitScraper();

  // TOP 20 MOST USEFUL GUIDES (actual iFixit guide IDs)
  const topGuides = [
    // Smart Home
    1279,    // How to Reset Amazon Echo
    137655,  // How to Reset Google Home
    98308,   // Smart Bulb Setup

    // Phone Repairs
    38281,   // iPhone Battery Replacement
    125311,  // iPhone Screen Replacement
    2183,    // Android Screen Replacement

    // Home Fixes
    2280,    // How to Unclog a Toilet
    23427,   // Fix Running Toilet
    1840,    // Replace Air Filter

    // Car Basics
    564,     // How to Jump Start a Car
    737,     // Change a Flat Tire

    // Common Tech
    140145,  // Reset WiFi Router
    45446,   // Connect Bluetooth Speaker
    3318,    // Replace Laptop Battery

    // Home Appliances
    76936,   // Fix Garbage Disposal
    1273,    // Replace Smoke Detector Battery
    890,     // Dishwasher Not Draining

    // HVAC
    49501,   // Replace Furnace Filter
    2290     // Bleed Radiator
  ];

  console.log('🚀 Starting iFixit scraper...');
  console.log(`📦 Processing ${topGuides.length} guides\n`);

  await scraper.batchProcess(topGuides);

  console.log('\n✅ All done!');
  console.log(`📁 Check ${scraper.outputDir} for gallery files`);
  console.log('\n💡 Next: Import these into Waypoint Universe');
}

// Run it
main().catch(console.error);