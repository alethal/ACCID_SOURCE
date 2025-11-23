// button-module.js - CTA buttons

window.ButtonModule = {
  type: 'button',

  create: (text = 'Click Me', url = '#', options = {}) => ({
    id: `button-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'button',
    text: text,
    url: url,
    style: options.style || 'primary', // primary, secondary, ghost
    size: options.size || 'medium', // small, medium, large
    layoutClass: options.layoutClass || '',
    order: options.order || 0,
    disabledFields: options.disabledFields || []
  }),

  render: (data) => {
    // Only apply classes for enabled fields
    const btnStyle = data.disabledFields?.includes('style') ? 'primary' : (data.style || 'primary');
    const btnSize = data.disabledFields?.includes('size') ? 'medium' : (data.size || 'medium');

    return `
      <div class="module-button" data-module-id="${data.id}">
        <a href="${data.url}"
           class="button button-${btnStyle} button-${btnSize}">
          ${data.text}
        </a>
      </div>
    `;
  }
};