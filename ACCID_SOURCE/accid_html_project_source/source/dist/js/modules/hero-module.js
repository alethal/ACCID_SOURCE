// hero-module.js - Hero header with background, text, and logo

window.HeroModule = {
  type: 'hero',

  create: (options = {}) => ({
    id: `hero-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'hero',
    backgroundImage: options.backgroundImage || '../placeholder/hero.jpg',
    headline: options.headline || 'Welcome to Your Site',
    subheadline: options.subheadline || 'Create something amazing with your content',
    logo: options.logo || null, // Optional logo
    logoPosition: options.logoPosition || 'top-left', // top-left, top-center, top-right
    logoSize: options.logoSize || '120px', // logo width
    textAlign: options.textAlign || 'center', // left, center, right
    overlayOpacity: options.overlayOpacity || 0.4, // Dark overlay for text readability
    minHeight: options.minHeight || '500px',
    order: options.order || 0,
    disabledFields: options.disabledFields || []
  }),

  render: (data, moduleRegistry, isEditMode = false) => {
    const heroId = `hero-${data.id}`;

    return `
      <div class="module-hero"
           data-module-id="${data.id}"
           data-module-type="hero"
           id="${heroId}"
           style="position: relative;
                  width: 100%;
                  min-height: ${data.minHeight};
                  background-image: url('${data.backgroundImage}');
                  background-size: cover;
                  background-position: center;
                  background-repeat: no-repeat;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  overflow: hidden;
                  border-radius: 8px;
                  margin-bottom: 20px;">

        <!-- Dark Overlay for text readability -->
        <div style="position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    bottom: 0;
                    background: rgba(0, 0, 0, ${data.overlayOpacity});
                    z-index: 1;"></div>

        <!-- Logo (if present) -->
        ${data.logo ? `
          <div style="position: absolute;
                      ${data.logoPosition === 'top-left' ? 'top: 20px; left: 20px;' : ''}
                      ${data.logoPosition === 'top-center' ? 'top: 20px; left: 50%; transform: translateX(-50%);' : ''}
                      ${data.logoPosition === 'top-right' ? 'top: 20px; right: 20px;' : ''}
                      z-index: 10;">
            <img src="${data.logo}"
                 alt="Logo"
                 style="width: ${data.logoSize};
                        height: auto;
                        object-fit: contain;
                        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));">
          </div>
        ` : ''}

        <!-- Hero Text Content -->
        <div style="position: relative;
                    z-index: 5;
                    text-align: ${data.textAlign};
                    color: white;
                    padding: 40px 20px;
                    max-width: 900px;
                    width: 100%;">

          <!-- Headline -->
          <h1 ${isEditMode ? `contenteditable="true"` : ''}
              data-field="headline"
              onblur="${isEditMode ? `window.updateHeroField('${data.id}', 'headline', this.textContent)` : ''}"
              style="font-size: 3.5rem;
                     font-weight: 700;
                     margin: 0 0 20px 0;
                     line-height: 1.2;
                     text-shadow: 2px 2px 8px rgba(0, 0, 0, 0.7);
                     ${isEditMode ? 'cursor: text; outline: none;' : ''}">
            ${data.headline}
          </h1>

          <!-- Subheadline -->
          <p ${isEditMode ? `contenteditable="true"` : ''}
             data-field="subheadline"
             onblur="${isEditMode ? `window.updateHeroField('${data.id}', 'subheadline', this.textContent)` : ''}"
             style="font-size: 1.5rem;
                    font-weight: 300;
                    margin: 0;
                    line-height: 1.5;
                    text-shadow: 1px 1px 6px rgba(0, 0, 0, 0.7);
                    ${isEditMode ? 'cursor: text; outline: none;' : ''}">
            ${data.subheadline}
          </p>
        </div>

        ${isEditMode ? `
          <!-- Edit Controls -->
          <div style="position: absolute;
                     bottom: 15px;
                     left: 50%;
                     transform: translateX(-50%);
                     z-index: 10;
                     display: flex;
                     gap: 10px;
                     background: rgba(0, 0, 0, 0.8);
                     padding: 10px 15px;
                     border-radius: 8px;">

            <button onclick="window.editHeroBackground('${data.id}')"
                    style="padding: 8px 14px;
                           background: #007bff;
                           color: white;
                           border: none;
                           border-radius: 4px;
                           cursor: pointer;
                           font-weight: 600;
                           font-size: 13px;">
              🖼️ Change Background
            </button>

            <button onclick="window.editHeroLogo('${data.id}')"
                    style="padding: 8px 14px;
                           background: ${data.logo ? '#28a745' : '#6c757d'};
                           color: white;
                           border: none;
                           border-radius: 4px;
                           cursor: pointer;
                           font-weight: 600;
                           font-size: 13px;">
              ${data.logo ? '✏️ Change Logo' : '📤 Add Logo'}
            </button>

            ${data.logo ? `
              <button onclick="window.removeHeroLogo('${data.id}')"
                      style="padding: 8px 14px;
                             background: #dc3545;
                             color: white;
                             border: none;
                             border-radius: 4px;
                             cursor: pointer;
                             font-weight: 600;
                             font-size: 13px;">
                🗑️ Remove Logo
              </button>
            ` : ''}
          </div>
        ` : ''}
      </div>
    `;
  }
};

// Hero field editing (inline contenteditable)
window.updateHeroField = function(heroId, field, value) {
  const data = HTMLModuleBlobber.getData();
  const hero = data.modules.find(m => m.id === heroId);

  if (!hero) return;

  hero[field] = value.trim();
  HTMLModuleBlobber.updateModule(heroId, hero);

  console.log(`✅ Updated ${field} for hero ${heroId}`);
};

// Edit background image via ACCID Image Picker
window.editHeroBackground = function(heroId) {
  // Open ACCID Image Picker popup
  if (typeof ACCIDImagePicker === 'undefined') {
    alert('Image picker not loaded. Please refresh the page.');
    return;
  }

  ACCIDImagePicker.open({
    project: (location.hostname.split('.')[0] || '').toLowerCase(),
    onSelect: (imageUrl, filename) => {
      const data = HTMLModuleBlobber.getData();
      const hero = data.modules.find(m => m.id === heroId);

      if (!hero) return;

      hero.backgroundImage = imageUrl;
      HTMLModuleBlobber.updateModule(heroId, hero);

      // Re-render
      const heroEl = document.querySelector(`[data-module-id="${heroId}"]`).closest('.module-editable');
      if (heroEl) {
        const builderData = HTMLModuleBlobber.getData();
        const renderedHTML = window.renderModule(hero, builderData.moduleRegistry, true);
        heroEl.querySelector('.module-hero').outerHTML = renderedHTML;
      }

      // Show success notification
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-size: 14px;
        font-weight: 500;
      `;
      notification.textContent = `✅ Background updated to "${filename}"!`;
      document.body.appendChild(notification);
      setTimeout(() => notification.remove(), 3000);
    }
  });
};

// Edit logo via ACCID Image Picker
window.editHeroLogo = function(heroId) {
  // Open ACCID Image Picker popup
  if (typeof ACCIDImagePicker === 'undefined') {
    alert('Image picker not loaded. Please refresh the page.');
    return;
  }

  ACCIDImagePicker.open({
    project: (location.hostname.split('.')[0] || '').toLowerCase(),
    onSelect: (imageUrl, filename) => {
      const data = HTMLModuleBlobber.getData();
      const hero = data.modules.find(m => m.id === heroId);

      if (!hero) return;

      hero.logo = imageUrl;
      HTMLModuleBlobber.updateModule(heroId, hero);

      // Re-render
      const heroEl = document.querySelector(`[data-module-id="${heroId}"]`).closest('.module-editable');
      if (heroEl) {
        const builderData = HTMLModuleBlobber.getData();
        const renderedHTML = window.renderModule(hero, builderData.moduleRegistry, true);
        heroEl.querySelector('.module-hero').outerHTML = renderedHTML;
      }

      // Show success notification
      const notification = document.createElement('div');
      notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-size: 14px;
        font-weight: 500;
      `;
      notification.textContent = `✅ Logo updated to "${filename}"!`;
      document.body.appendChild(notification);
      setTimeout(() => notification.remove(), 3000);
    }
  });
};

// Remove logo
window.removeHeroLogo = function(heroId) {
  const data = HTMLModuleBlobber.getData();
  const hero = data.modules.find(m => m.id === heroId);

  if (!hero) return;

  hero.logo = null;
  HTMLModuleBlobber.updateModule(heroId, hero);

  // Re-render
  const heroEl = document.querySelector(`[data-module-id="${heroId}"]`).closest('.module-editable');
  if (heroEl) {
    const builderData = HTMLModuleBlobber.getData();
    const renderedHTML = window.renderModule(hero, builderData.moduleRegistry, true);
    heroEl.querySelector('.module-hero').outerHTML = renderedHTML;
  }

  alert('✅ Logo removed!');
};
