// row-module.js - Row layout MARKER (uses CSS to position next N modules side-by-side)

window.RowModule = {
  type: 'row',
  name: 'Row',
  icon: '➖',

  create: (options = {}) => ({
    id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'row',
    columnCount: options.columnCount || 2,
    gap: options.gap || '20px',
    order: options.order || 0,
    disabledFields: []
  }),

  render: (data, moduleRegistry, isEditMode = false) => {
    // In edit mode, show a visual marker
    // In view mode, this is invisible (just a layout instruction)
    if (isEditMode) {
      return `
        <div class="module-row-marker"
             data-module-id="${data.id}"
             data-column-count="${data.columnCount}"
             style="
               padding: 12px 20px;
               background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
               color: white;
               border-radius: 8px;
               text-align: center;
               font-weight: 600;
               font-size: 14px;
               margin: 10px 0;
             ">
          ➖ ${data.columnCount}-Column Row (Next ${data.columnCount} modules appear side-by-side)
        </div>
      `;
    } else {
      // In view mode, invisible marker
      return `<div class="row-marker" data-column-count="${data.columnCount}" style="display: none;"></div>`;
    }
  }
};