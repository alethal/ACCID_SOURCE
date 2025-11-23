// modules/navigation-module.js - BASIC nav bar

window.NavigationModule = {
  type: 'navigation',

  create: (options = {}) => {
    let defaultItems = [];

    // 1. First priority: Check if we have a page manager (HTML builder mode)
    if (window.pageManager && typeof window.pageManager.getAllPages === 'function') {
      const pages = window.pageManager.getAllPages();
      defaultItems = Object.values(pages).map(page => ({
        label: page.name || page.title,
        url: page.slug
      }));
      console.log('🧭 Navigation auto-populated from page manager:', defaultItems);
    }
    // 2. Second priority: Gallery/tutorial project mode (if explicitly enabled)
    else if (options.autoDetectGallery === true) {
      defaultItems = [
        { label: 'Grid', url: '../grid/' },
        { label: 'Timeline', url: '../timeline/' },
        { label: 'Mystery', url: '../mystery/' },
        { label: 'Location', url: '../location/' },
        { label: 'Spatial', url: '../spatial/' }
      ];
      console.log('🧭 Navigation using gallery template pages');
    }
    // 3. Fallback: Basic default pages
    else {
      defaultItems = [
        { label: 'Home', url: '/' },
        { label: 'About', url: '/about' },
        { label: 'Contact', url: '/contact' }
      ];
      console.log('🧭 Navigation using default items (no page manager found)');
    }

    return {
      id: `nav-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'navigation',
      items: options.items || defaultItems,
      position: options.position || 'top',  // top, bottom, side
      style: options.style || 'horizontal',  // horizontal, vertical
      backgroundColor: options.backgroundColor || '#2c3e50',
      textColor: options.textColor || '#ffffff',
      order: options.order || 0,
      disabledFields: options.disabledFields || []
    };
  },

  render: (data) => {
    const position = data.disabledFields?.includes('position') ? 'top' : data.position;
    const style = data.disabledFields?.includes('style') ? 'horizontal' : data.style;
    const bgColor = data.disabledFields?.includes('backgroundColor') ? '#2c3e50' : data.backgroundColor;
    const textColor = data.disabledFields?.includes('textColor') ? '#ffffff' : data.textColor;

    return `
      <nav class="module-navigation nav-${position} nav-${style}"
           data-module-id="${data.id}"
           style="background: ${bgColor}; color: ${textColor};">
        <ul class="nav-items">
          ${data.items.map(item => `
            <li class="nav-item">
              <a href="${item.url}" style="color: ${textColor};">
                ${item.label}
              </a>
            </li>
          `).join('')}
        </ul>
      </nav>
    `;
  }
};