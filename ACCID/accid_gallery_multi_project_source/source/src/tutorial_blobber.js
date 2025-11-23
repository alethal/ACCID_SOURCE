// ============================================================================
// TUTORIAL BLOBBER - Clean pattern like HTML builder
// ============================================================================

class TutorialBlobber {
  async blob() {
    try {
      console.log('🎯 Starting tutorial blobber...');

      // 1. READ source files (tutorial pattern)
      const [blotter, tutorialContent] = await Promise.all([
        fetch('/accid_blotter.json').then(r => r.json()).catch(() => ({})),
        this.loadTutorialContent()
      ]);

      console.log('📁 Loaded source files');

      // 2. EXTRACT nodes
      const nodes = tutorialContent.nodes || [];

      console.log(`📦 Extracted ${nodes.length} tutorial nodes`);

      // 3. CREATE blob data
      const blobData = {
        metadata: {
          projectName: blotter.project_name || 'tutorial-project',
          projectType: 'tutorial',
          lastModified: new Date().toISOString(),
          blobVersion: '1.0'
        },
        nodes: nodes,
        settings: tutorialContent.settings || { viewMode: 'location', theme: 'white-room' },
        backgrounds: tutorialContent.backgrounds || { current: { type: 'none' }, available: [] },
        // Create node registry for quick lookup
        nodeRegistry: {}
      };

      // Build registry
      this.buildNodeRegistry(nodes, blobData.nodeRegistry);

      // 4. BLOB to localStorage
      localStorage.setItem('tutorialBuilderData', JSON.stringify(blobData));

      console.log('✅ Tutorial blobber complete! Data in localStorage');

      return blobData;

    } catch (error) {
      console.error('❌ Tutorial blobber error:', error);
      throw error;
    }
  }

  async loadTutorialContent() {
    // Try tutorial-content.json first, fallback to gallery-data.json
    try {
      const response = await fetch('/tutorial-content.json');
      return await response.json();
    } catch {
      console.log('📄 Fallback to gallery-data.json structure');
      const response = await fetch('/gallery-data.json');
      const data = await response.json();
      return {
        nodes: data.nodes || [],
        settings: { viewMode: 'location', theme: 'white-room' },
        backgrounds: data.project?.background ? {
          current: data.project.background,
          available: []
        } : { current: { type: 'none' }, available: [] }
      };
    }
  }

  buildNodeRegistry(nodes, registry) {
    // Recursive registry building for nested nodes
    nodes.forEach(node => {
      registry[node.id] = node;
      if (node.children && node.children.length > 0) {
        this.buildNodeRegistry(node.children, registry);
      }
    });
  }

  // Extract positions from gallery data
  extractPositions() {
    const positions = {};

    // Get sub-points (locations with positions)
    if (this.galleryData.trip && this.galleryData.trip['sub-points']) {
      this.galleryData.trip['sub-points'].forEach(point => {
        positions[point.name] = {
          x: point.xPercent,
          y: point.yPercent,
          gridPosition: point.gridPosition
        };
      });
    }

    // Get photo positions if they have location data
    if (this.galleryData.photos) {
      this.galleryData.photos.forEach(photo => {
        if (photo.location && positions[photo.location]) {
          // Photo inherits location position
          positions[photo.filename] = {
            ...positions[photo.location],
            type: 'photo',
            location: photo.location
          };
        }
      });
    }

    return positions;
  }

  // Extract tutorial config from dropper data
  extractTutorialConfig() {
    const config = {};

    // Extract all tutorial_* fields from dropper data
    Object.keys(this.dropperData).forEach(key => {
      if (key.startsWith('tutorial_')) {
        config[key.replace('tutorial_', '')] = this.dropperData[key];
      }
    });

    return config;
  }

  // Extract content nodes from gallery data
  extractContentNodes() {
    const nodes = [];

    // Convert photos to tutorial nodes
    if (this.galleryData.photos) {
      this.galleryData.photos.forEach(photo => {
        nodes.push({
          id: photo.filename.replace(/\.[^/.]+$/, ""), // Remove extension
          type: 'info',
          title: photo.title || photo.filename,
          description: photo.notes || '',
          location: photo.location,
          media: {
            type: 'image',
            filename: photo.filename
          },
          metadata: {
            day: photo.day,
            faces: photo.faces || []
          }
        });
      });
    }

    // Add location groupers
    if (this.galleryData.trip && this.galleryData.trip['sub-points']) {
      this.galleryData.trip['sub-points'].forEach(point => {
        nodes.push({
          id: point.name.toLowerCase().replace(/\s+/g, '-'),
          type: 'grouper',
          title: point.name,
          description: `Location: ${point.name}`,
          location: point.name
        });
      });
    }

    return nodes;
  }

  // Create the tutorial blob
  createTutorialBlob() {
    const positions = this.extractPositions();
    const config = this.extractTutorialConfig();
    const nodes = this.extractContentNodes();

    this.tutorialBlob = {
      // Project info from blotter
      project: {
        name: this.blotterData.project_name || 'Tutorial Project',
        type: 'tutorial',
        version: this.blotterData.accid_version || '2.0'
      },

      // Tutorial metadata from gallery trip data
      tutorial: {
        title: this.galleryData.trip?.title || 'My Tutorial',
        subtitle: this.galleryData.trip?.subtitle || '',
        duration: this.galleryData.trip?.duration || '',
        background: this.galleryData.trip?.['overall-point'] || 'none'
      },

      // Tutorial configuration from dropper
      config: config,

      // Content nodes
      nodes: nodes,

      // Position data
      positions: positions,

      // Connections (empty for now - to be built)
      connections: [],

      // Metadata
      metadata: {
        created: new Date().toISOString(),
        lastModified: new Date().toISOString(),
        source: 'blobber',
        version: '1.0'
      }
    };

    return this.tutorialBlob;
  }

  // Save to localStorage
  saveToLocalStorage(key = 'tutorialData') {
    if (!this.tutorialBlob) {
      console.error('❌ No tutorial blob to save');
      return false;
    }

    try {
      localStorage.setItem(key, JSON.stringify(this.tutorialBlob));
      console.log('✅ Tutorial blob saved to localStorage');
      return true;
    } catch (error) {
      console.error('❌ Failed to save to localStorage:', error);
      return false;
    }
  }

  // Load from localStorage
  loadFromLocalStorage(key = 'tutorialData') {
    try {
      const data = localStorage.getItem(key);
      if (data) {
        this.tutorialBlob = JSON.parse(data);
        console.log('✅ Tutorial blob loaded from localStorage');
        return this.tutorialBlob;
      }
    } catch (error) {
      console.error('❌ Failed to load from localStorage:', error);
    }
    return null;
  }



  // Get the blob data
  getBlob() {
    return this.tutorialBlob;
  }
}

// Usage:
// const blobber = new TutorialBlobber();
// await blobber.blob();
// const tutorialData = blobber.getBlob();

// Export for use
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TutorialBlobber;
}
