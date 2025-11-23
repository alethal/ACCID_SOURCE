#!/usr/bin/env node
/**
 * iFixit → Gallery Converter
 * Converts iFixit repair guides to ACCID Gallery format with waypoints
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

class iFixitConverter {
  constructor() {
    this.outputDir = './ifixit-galleries';
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  async fetchGuide(guideId) {
    return new Promise((resolve, reject) => {
      const url = `https://www.ifixit.com/api/2.0/guides/${guideId}`;

      https.get(url, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (parsed.message) {
              reject(new Error(parsed.message));
            } else {
              resolve(parsed);
            }
          } catch (e) {
            reject(e);
          }
        });
      }).on('error', reject);
    });
  }

  convertToGallery(guide) {
    const gallery = {
      metadata: {
        title: guide.title || "Repair Guide",
        author: guide.author?.username || "iFixit",
        difficulty: guide.difficulty || "Moderate",
        time_required: this.formatDuration(guide.time_required_min),
        source: `https://www.ifixit.com/Guide/${guide.guideid}`,
        type: guide.type || "repair",
        category: guide.category || "Unknown"
      },
      trip: {
        title: guide.title || "Repair Guide",
        subtitle: `${guide.difficulty || "Moderate"} - ${this.formatDuration(guide.time_required_min)}`,
        duration: this.formatDuration(guide.time_required_min),
        tools: (guide.tools || []).map(t => t.text)
      },
      photos: [],
      last_modified: new Date().toISOString()
    };

    // Convert each step to a photo with waypoints
    (guide.steps || []).forEach((step, index) => {
      // Get first image from step (if available)
      const images = step.media?.data || [];
      const primaryImage = images[0];

      if (!primaryImage) {
        console.log(`⚠️  Step ${index + 1} has no image, skipping...`);
        return;
      }

      const stepText = (step.lines || []).map(l => l.text_raw || l.text_rendered || '').join(' ');

      const photo = {
        filename: `step-${index + 1}.jpg`,
        location: guide.category || "Workshop",
        day: 1,
        title: step.title || `Step ${index + 1}`,
        notes: stepText,
        faces: [],
        back_of_pic: "",
        mood: "instructional",
        emoji: this.getStepEmoji(stepText, index),
        favorite: false,
        color: `var(--c${(index % 3) + 1})`,
        aspect_ratio: "4:3",
        cloudUrl: primaryImage.original || primaryImage.large,
        backupUrl: primaryImage.standard || primaryImage.medium,
        localPath: `./images/step-${index + 1}.jpg`,
        size: 0,
        modified: new Date().toISOString(),
        caption: step.title || `Step ${index + 1}`,
        order: index,
        waypoints: this.extractWaypoints(step, guide, stepText)
      };

      gallery.photos.push(photo);
    });

    return gallery;
  }

  extractWaypoints(step, guide, stepText) {
    const waypoints = [];
    const textLower = stepText.toLowerCase();

    // Get all images for this step (for zoom views)
    const images = step.media?.data || [];

    // PRIORITY 1: Detect TINY/SPECIFIC parts that need zoom
    const zoomKeywords = [
      'connector', 'cable', 'ribbon', 'flex', 'antenna', 'screw',
      'latch', 'clip', 'socket', 'port', 'pin', 'contact', 'spring'
    ];

    let zoomIndex = 0;
    zoomKeywords.forEach(keyword => {
      if (textLower.includes(keyword)) {
        // Create ZOOM waypoint - uses additional images as zoom targets
        const zoomImage = images[zoomIndex + 1] || images[0]; // Use next image as zoom, or fallback to main

        waypoints.push({
          id: `zoom-${Date.now()}-${zoomIndex}`,
          type: 'zoom',  // ← SPECIAL TYPE for zoom targets
          title: `🔍 ${keyword.charAt(0).toUpperCase() + keyword.slice(1)}`,
          emoji: '🔍',
          description: `Click to zoom: ${keyword} detail`,
          x: 30 + (zoomIndex * 20),
          y: 35,
          // Store zoom image URL for close-up view
          zoomImage: zoomImage?.large || zoomImage?.medium || zoomImage?.standard,
          infoTerms: ['zoom', 'detail', keyword, 'small-part']
        });
        zoomIndex++;
      }
    });

    // PRIORITY 2: Extract tools mentioned in this step
    (guide.tools || []).forEach((tool, idx) => {
      if (textLower.includes(tool.text.toLowerCase())) {
        waypoints.push({
          id: `tool-${Date.now()}-${idx}`,
          type: 'info',
          title: `🔧 ${tool.text}`,
          emoji: '🔧',
          description: `Tool needed: ${tool.text}`,
          x: 15 + (idx * 15),
          y: 65,
          infoTerms: ['tool', this.slugify(tool.text), 'repair', 'equipment']
        });
      }
    });

    // PRIORITY 3: Extract parts mentioned
    (guide.parts || []).forEach((part, idx) => {
      if (textLower.includes(part.text.toLowerCase())) {
        waypoints.push({
          id: `part-${Date.now()}-${idx}`,
          type: 'info',
          title: `🔩 ${part.text}`,
          emoji: '🔩',
          description: `Part: ${part.text}`,
          x: 15 + (idx * 15),
          y: 85,
          infoTerms: ['part', this.slugify(part.text), 'component', 'replacement']
        });
      }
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

  getStepEmoji(text, index) {
    const lower = text.toLowerCase();

    if (lower.includes('battery')) return '🔋';
    if (lower.includes('screen')) return '📱';
    if (lower.includes('screw')) return '🔩';
    if (lower.includes('disconnect')) return '🔌';
    if (lower.includes('remove')) return '🔧';
    if (lower.includes('clean')) return '🧹';
    if (lower.includes('test')) return '✅';
    if (lower.includes('lift') || lower.includes('pry')) return '↗️';
    if (lower.includes('attach') || lower.includes('connect')) return '🔗';

    return '🔧';
  }

  formatDuration(minutes) {
    if (!minutes) return '30 minutes';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    }
    return `${mins} minutes`;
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
      const guide = await this.fetchGuide(guideId);

      console.log(`✅ ${guide.title}`);
      console.log(`   📷 Steps: ${guide.steps?.length || 0}`);
      console.log(`   ⚙️  Difficulty: ${guide.difficulty}`);
      console.log(`   ⏱️  Time: ${this.formatDuration(guide.time_required_min)}`);

      const gallery = this.convertToGallery(guide);
      const filename = `${this.slugify(guide.title)}.json`;
      await this.saveGallery(gallery, filename);

      console.log(`   ✨ Created ${gallery.photos.length} photos with waypoints`);

      return gallery;
    } catch (error) {
      console.error(`❌ Failed: ${error.message}`);
      return null;
    }
  }
}

// CLI Usage
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log(`
🔧 iFixit → Gallery Converter

Usage:
  node ifixit-converter.js <guide-id> [guide-id...]

Example:
  node ifixit-converter.js 4000 3792 3843

Popular Guides:
  4000  - Nokia 6310i Speaker Replacement
  3792  - Nokia 6310i Battery Replacement
  3843  - Nokia 6310i Antenna Replacement

Output:
  ./ifixit-galleries/*.json

Then import via HTML Builder → Import JSON → ACCID Gallery
    `);
    process.exit(0);
  }

  const converter = new iFixitConverter();

  console.log('🚀 Starting iFixit converter...');
  console.log(`📦 Processing ${args.length} guide(s)\n`);

  for (const guideId of args) {
    await converter.processGuide(parseInt(guideId));
    // Be polite - wait between requests
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  console.log('\n✅ All done!');
  console.log(`📁 Check ${converter.outputDir}/ for gallery files`);
  console.log('\n💡 Next: Import into HTML Builder');
  console.log('   1. Open HTML Builder with ?edit=1');
  console.log('   2. Click "📥 Import JSON"');
  console.log('   3. Select "ACCID Gallery" type');
  console.log('   4. Paste JSON and import!');
}

main().catch(console.error);
