// modules/image-module.js - SIMPLIFIED!

window.ImageModule = {
  type: 'image',

  create: (src = '', options = {}) => ({
    id: `image-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'image',
    src: src,
    caption: options.caption || '',
    sizingMode: options.sizingMode || 'auto',  // auto, aspect, maxWidth
    aspectRatio: options.aspectRatio || '16:9',  // 16:9, 4:3, 1:1, etc.
    maxWidth: options.maxWidth || '100%',  // for maxWidth mode
    layoutClass: options.layoutClass || '',
    order: options.order || 0,
    disabledFields: options.disabledFields || []
  }),

  render: (data) => {
    // Check which fields are enabled
    const showCaption = !data.disabledFields?.includes('caption') && data.caption;
    const sizingMode = data.disabledFields?.includes('sizingMode') ? 'auto' : (data.sizingMode || 'auto');

    let imgStyles = [];
    let containerStyles = [];

    if (sizingMode === 'auto') {
      // Natural aspect ratio - just constrain width
      imgStyles.push('width: 100%');
      imgStyles.push('height: auto');
      imgStyles.push('object-fit: contain');
    } else if (sizingMode === 'aspect') {
      // Fixed aspect ratio with cropping
      const aspectRatio = data.disabledFields?.includes('aspectRatio') ? '16:9' : (data.aspectRatio || '16:9');
      const [w, h] = aspectRatio.split(':').map(Number);
      const paddingBottom = (h / w * 100).toFixed(2);

      containerStyles.push('position: relative');
      containerStyles.push(`padding-bottom: ${paddingBottom}%`);
      containerStyles.push('overflow: hidden');

      imgStyles.push('position: absolute');
      imgStyles.push('top: 0');
      imgStyles.push('left: 0');
      imgStyles.push('width: 100%');
      imgStyles.push('height: 100%');
      imgStyles.push('object-fit: cover');
    } else if (sizingMode === 'maxWidth') {
      // Custom max width
      const maxWidth = data.disabledFields?.includes('maxWidth') ? '100%' : (data.maxWidth || '100%');
      imgStyles.push(`max-width: ${maxWidth}`);
      imgStyles.push('width: 100%');
      imgStyles.push('height: auto');
      imgStyles.push('object-fit: contain');
    }

    const containerStyleStr = containerStyles.length ? `style="${containerStyles.join('; ')};"` : '';
    const imgStyleStr = `style="${imgStyles.join('; ')};"`;

    return `
      <div class="module-image" data-module-id="${data.id}">
        <div class="image-container" ${containerStyleStr}>
          <img src="${data.src}"
               ${imgStyleStr}
               alt="${showCaption ? data.caption : ''}" />
        </div>
        ${showCaption ? `<p class="caption">${data.caption}</p>` : ''}
      </div>
    `;
  }
};

//export default ImageModule;