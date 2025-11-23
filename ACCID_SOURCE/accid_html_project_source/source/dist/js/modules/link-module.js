// modules/link-module.js - Simple hyperlink module

window.LinkModule = {
  type: 'link',

  create: (options = {}) => {
    return {
      id: `link-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'link',
      text: options.text || 'Click here',
      url: options.url || '#',
      target: options.target || '_self',  // _self, _blank, _parent, _top
      textColor: options.textColor || '#007bff',
      underline: options.underline !== undefined ? options.underline : true,
      order: options.order || 0
    };
  },

  render: (data) => {
    const textColor = data.textColor || '#007bff';
    const underline = data.underline !== false ? 'underline' : 'none';

    return `
      <div class="module-link" data-module-id="${data.id}">
        <a href="${data.url}"
           target="${data.target}"
           ${data.target === '_blank' ? 'rel="noopener noreferrer"' : ''}
           style="color: ${textColor}; text-decoration: ${underline}; font-size: 16px;">
          ${data.text}
        </a>
      </div>
    `;
  }
};
