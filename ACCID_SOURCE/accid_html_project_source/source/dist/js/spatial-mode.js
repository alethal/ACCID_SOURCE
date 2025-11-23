// spatial-mode.js - Spatial canvas layout for HTML Builder
// Converts linear module list into spatial, connected graph
// Based on spatial gallery template from accid_tutorial_project

class SpatialMode {
  constructor() {
    this.active = false;
    this.centerModuleId = null;
    this.commonalityMatrix = {};
    this.init();
  }

  init() {
    console.log('🌌 Spatial Mode initialized');
  }

  toggle() {
    this.active = !this.active;

    if (this.active) {
      this.enterSpatialMode();
    } else {
      this.exitSpatialMode();
    }

    console.log(`🌌 Spatial Mode: ${this.active ? 'ON' : 'OFF'}`);
  }

  enterSpatialMode() {
    const container = document.getElementById('moduleContainer');
    if (!container) return;

    // Add spatial class to body
    document.body.classList.add('spatial-mode-active');

    // Get all modules
    const builderData = HTMLModuleBlobber.getData();
    const modules = builderData.modules || [];

    // Calculate commonality matrix
    this.calculateCommonality(modules);

    // Set first module as center if no center is set
    if (!this.centerModuleId && modules.length > 0) {
      this.centerModuleId = modules[0].id;
    }

    // Render spatially
    this.renderSpatial(modules);
  }

  exitSpatialMode() {
    document.body.classList.remove('spatial-mode-active');

    // Re-render normally
    const builderData = HTMLModuleBlobber.getData();
    if (typeof renderModulesForEditing === 'function') {
      renderModulesForEditing(builderData);
    }
  }

  calculateCommonality(modules) {
    // Build commonality matrix based on shared infoTerms
    this.commonalityMatrix = {};

    modules.forEach((moduleA, i) => {
      this.commonalityMatrix[moduleA.id] = {};

      modules.forEach((moduleB, j) => {
        if (i === j) {
          this.commonalityMatrix[moduleA.id][moduleB.id] = 1.0; // 100% similar to self
        } else {
          const termsA = moduleA.infoTerms || [];
          const termsB = moduleB.infoTerms || [];

          if (termsA.length === 0 || termsB.length === 0) {
            this.commonalityMatrix[moduleA.id][moduleB.id] = 0; // No connection
          } else {
            // Calculate Jaccard similarity
            const intersection = termsA.filter(t => termsB.includes(t)).length;
            const union = new Set([...termsA, ...termsB]).size;
            this.commonalityMatrix[moduleA.id][moduleB.id] = union > 0 ? intersection / union : 0;
          }
        }
      });
    });

    console.log('📊 Commonality matrix calculated', this.commonalityMatrix);
  }

  renderSpatial(modules) {
    const container = document.getElementById('moduleContainer');
    if (!container) return;

    container.innerHTML = '';
    container.style.position = 'relative';
    container.style.width = '100vw';
    container.style.height = '100vh';
    container.style.overflow = 'hidden';

    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    // Calculate positions based on commonality
    const positions = this.calculatePositions(modules, centerX, centerY);

    // Render each module
    modules.forEach((module, idx) => {
      const pos = positions[module.id];
      if (!pos) return;

      // Calculate distance from center
      const centerIdx = modules.findIndex(m => m.id === this.centerModuleId);
      const isCenter = idx === centerIdx;
      const commonality = this.commonalityMatrix[this.centerModuleId]?.[module.id] || 0;
      const distance = 1 - commonality;

      // Create module wrapper
      const moduleEl = document.createElement('div');
      moduleEl.className = 'spatial-module';
      moduleEl.dataset.moduleId = module.id;
      moduleEl.dataset.moduleType = module.type;

      // Add depth classes
      if (isCenter) {
        moduleEl.classList.add('spatial-center');
      } else if (distance < 0.25) {
        moduleEl.classList.add('spatial-near');
      } else if (distance < 0.55) {
        moduleEl.classList.add('spatial-far');
      } else {
        moduleEl.classList.add('spatial-distant');
      }

      // Position absolutely
      moduleEl.style.position = 'absolute';
      moduleEl.style.left = pos.x + 'px';
      moduleEl.style.top = pos.y + 'px';
      moduleEl.style.transform = 'translate(-50%, -50%)';
      moduleEl.style.width = isCenter ? '30%' : '20%';
      moduleEl.style.minWidth = '200px';
      moduleEl.style.zIndex = isCenter ? 100 : Math.floor((1 - distance) * 50);

      // Render module content
      moduleEl.innerHTML = window.renderModule(module, false);

      // Add info terms display if they exist
      if (module.infoTerms && module.infoTerms.length > 0) {
        const termsDiv = document.createElement('div');
        termsDiv.className = 'spatial-terms';
        termsDiv.innerHTML = module.infoTerms.map(term =>
          `<span class="term-tag">${term}</span>`
        ).join('');
        moduleEl.appendChild(termsDiv);
      }

      // Add commonality indicator
      if (!isCenter) {
        const commonalityDiv = document.createElement('div');
        commonalityDiv.className = 'spatial-commonality';
        commonalityDiv.textContent = `${Math.round(commonality * 100)}% related`;
        moduleEl.appendChild(commonalityDiv);
      }

      // Click to center
      if (!isCenter) {
        moduleEl.style.cursor = 'pointer';
        moduleEl.addEventListener('click', () => {
          this.centerModuleId = module.id;
          this.renderSpatial(modules);
        });
      }

      container.appendChild(moduleEl);
    });

    // Draw connection lines
    setTimeout(() => this.drawConnectionLines(modules, positions), 100);
  }

  calculatePositions(modules, centerX, centerY) {
    const positions = {};
    const centerIdx = modules.findIndex(m => m.id === this.centerModuleId);

    if (centerIdx === -1) return positions;

    // Center module at center
    positions[this.centerModuleId] = { x: centerX, y: centerY };

    // Sort others by commonality
    const others = modules
      .map((m, idx) => ({
        module: m,
        idx,
        commonality: this.commonalityMatrix[this.centerModuleId]?.[m.id] || 0
      }))
      .filter(item => item.module.id !== this.centerModuleId)
      .sort((a, b) => b.commonality - a.commonality);

    // Trapezoid layout (like spatial gallery)
    const maxVerticalAngle = 15;
    const maxVerticalRad = (maxVerticalAngle * Math.PI) / 180;

    others.forEach((item, i) => {
      const commonality = item.commonality;
      const distance = 1 - commonality;

      // Depth factor
      const depthFactor = Math.min(1, distance * 2);

      // Horizontal distribution
      const totalOthers = others.length;
      const horizontalIndex = i % totalOthers;
      const horizontalRatio = totalOthers > 1
        ? (horizontalIndex / (totalOthers - 1)) - 0.5
        : 0;

      // Vertical spread
      const verticalAngle = maxVerticalRad * depthFactor * (Math.random() - 0.5) * 2;

      // Position calculation
      const baseDistance = 150 + depthFactor * 400;
      const horizontalSpread = 150 + depthFactor * 500;

      const x = centerX + horizontalRatio * horizontalSpread;
      const y = centerY + Math.tan(verticalAngle) * baseDistance;

      positions[item.module.id] = { x, y };

      // Save position to module data
      item.module.spatialX = x;
      item.module.spatialY = y;
    });

    return positions;
  }

  drawConnectionLines(modules, positions) {
    // Remove existing SVG
    const existingSvg = document.querySelector('svg.connection-lines');
    if (existingSvg) existingSvg.remove();

    // Create SVG for connection lines
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('connection-lines');
    svg.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 0;
    `;

    const centerModule = modules.find(m => m.id === this.centerModuleId);
    if (!centerModule) return;

    const centerPos = positions[this.centerModuleId];
    if (!centerPos) return;

    // Draw lines to related modules
    modules.forEach(module => {
      if (module.id === this.centerModuleId) return;

      const commonality = this.commonalityMatrix[this.centerModuleId]?.[module.id] || 0;

      // Only draw lines if there's some commonality
      if (commonality > 0.1) {
        const pos = positions[module.id];
        if (!pos) return;

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', centerPos.x);
        line.setAttribute('y1', centerPos.y);
        line.setAttribute('x2', pos.x);
        line.setAttribute('y2', pos.y);
        line.setAttribute('stroke', `rgba(102, 126, 234, ${commonality * 0.5})`);
        line.setAttribute('stroke-width', Math.max(1, commonality * 3));

        svg.appendChild(line);
      }
    });

    document.body.appendChild(svg);
  }
}

// Global instance
window.spatialMode = new SpatialMode();

console.log('✅ spatial-mode.js loaded');
