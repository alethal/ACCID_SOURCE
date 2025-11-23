// row-module.js - Flexible row container with configurable columns

window.RowModule = {
  type: 'row',
  name: 'Row',
  icon: '➖',

  create: (options = {}) => {
    const columnCount = options.columnCount || 2;
    // Pre-allocate children array with null slots for each column
    const children = options.children || Array(columnCount).fill(null);

    return {
      id: `row-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'row',
      columnCount: columnCount,
      children: children, // Array of module IDs, one per column
      gap: options.gap || '20px',
      padding: options.padding || '20px',
      backgroundColor: options.backgroundColor || 'transparent',
      order: options.order || 0
    };
  },

  render: (data, moduleRegistry, isEditMode = false) => {
    const columnCount = data.columnCount || 2;
    const flexBasis = `calc(${100 / columnCount}% - ${data.gap || '20px'})`;

    // Build columns array - filled with modules or empty placeholders
    const columns = [];
    for (let i = 0; i < columnCount; i++) {
      // Children now contains the ACTUAL module data, not IDs!
      const childModule = data.children ? data.children[i] : null;

      if (childModule) {
        // EDIT MODE: Show borders, badges, drop zone indicators
        if (isEditMode) {
          columns.push(`<div class="row-column row-drop-zone row-column-filled"
                       data-column-index="${i}"
                       data-row-id="${data.id}"
                       data-module-id="${childModule.id}"
                       data-module-type="${childModule.type}"
                       style="flex: 1 1 ${flexBasis};
                              min-width: 0;
                              max-width: 100%;
                              box-sizing: border-box;
                              border: 2px solid rgba(0, 123, 255, 0.2);
                              border-radius: 8px;
                              padding: 15px;
                              background: white;
                              transition: all 0.2s;
                              position: relative;">
                        <div style="position: absolute;
                                    top: 50%;
                                    left: 50%;
                                    transform: translate(-50%, -50%);
                                    font-size: 60px;
                                    opacity: 0.03;
                                    pointer-events: none;
                                    z-index: 0;
                                    color: #007bff;
                                    font-weight: bold;">📦</div>
                        <div class="row-child-module-content"
                             data-child-module-id="${childModule.id}"
                             data-child-module-type="${childModule.type}"
                             style="position: relative;
                                    z-index: 1;
                                    cursor: pointer;
                                    max-width: 100%;
                                    overflow: hidden;">
                          ${window.renderModule(childModule, isEditMode)}
                        </div>
                        <div class="delete-badge"
                             style="position: absolute;
                                    top: 5px;
                                    right: 5px;
                                    cursor: pointer;
                                    font-size: 20px;
                                    z-index: 10;
                                    background: rgba(255, 255, 255, 0.9);
                                    border-radius: 4px;
                                    padding: 2px 6px;">🗑️</div>
                        <div class="edit-badge"
                             style="position: absolute;
                                    top: 5px;
                                    right: 40px;
                                    cursor: pointer;
                                    font-size: 20px;
                                    z-index: 10;
                                    background: rgba(255, 255, 255, 0.9);
                                    border-radius: 4px;
                                    padding: 2px 6px;">✏️</div>
                      </div>`);
        } else {
          // PREVIEW MODE: Clean, no borders, no badges
          columns.push(`<div class="row-column"
                       style="flex: 1 1 ${flexBasis};
                              min-width: 0;
                              max-width: 100%;
                              box-sizing: border-box;">
                        ${window.renderModule(childModule, isEditMode)}
                      </div>`);
        }
      } else {
        // Empty column - only show in EDIT MODE
        if (isEditMode) {
          columns.push(`<div class="row-column row-drop-zone row-column-empty"
                     data-column-index="${i}"
                     data-row-id="${data.id}"
                     style="flex: 1 1 ${flexBasis};
                            min-width: 0;
                            max-width: 100%;
                            min-height: 150px;
                            box-sizing: border-box;
                            border: 3px dashed rgba(0, 123, 255, 0.5);
                            border-radius: 8px;
                            padding: 15px;
                            background: repeating-linear-gradient(
                              45deg,
                              rgba(0, 123, 255, 0.03),
                              rgba(0, 123, 255, 0.03) 10px,
                              rgba(0, 123, 255, 0.08) 10px,
                              rgba(0, 123, 255, 0.08) 20px
                            );
                            display: flex;
                            align-items: center;
                            justify-content: center;
                            color: #007bff;
                            font-size: 14px;
                            font-weight: 600;
                            transition: all 0.2s;
                            cursor: pointer;">
                      📦 Drop module here
                    </div>`);
        }
        // In preview mode, don't render empty columns at all
      }
    }

    const childrenHTML = columns.join('');

    // Build row controls (only in edit mode)
    const rowControls = isEditMode ? `
      <div class="row-controls" style="position: absolute;
                                        right: 0px;
                                        top: -30px;
                                        transform: translateY(-50%);
                                        display: flex;
                                        flex-direction: row;
                                        align-items: center;
                                        gap: 8px;
                                        background: white;
                                        border: 2px solid #007bff;
                                        border-radius: 8px;
                                        padding: 8px;
                                        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
                                        z-index:100;">
        <div style="text-align: center; font-size: 11px; font-weight: 600; color: #666;">Columns</div>
        <button class="row-column-btn" data-row-id="${data.id}" data-column-count="1"
                style="width: 40px; height: 32px; border: 2px solid ${data.columnCount === 1 ? '#007bff' : '#ddd'};
                       background: ${data.columnCount === 1 ? '#007bff' : 'white'}; color: ${data.columnCount === 1 ? 'white' : '#666'};
                       border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 12px;">1</button>
        <button class="row-column-btn" data-row-id="${data.id}" data-column-count="2"
                style="width: 40px; height: 32px; border: 2px solid ${data.columnCount === 2 ? '#007bff' : '#ddd'};
                       background: ${data.columnCount === 2 ? '#007bff' : 'white'}; color: ${data.columnCount === 2 ? 'white' : '#666'};
                       border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 12px;">2</button>
        <button class="row-column-btn" data-row-id="${data.id}" data-column-count="3"
                style="width: 40px; height: 32px; border: 2px solid ${data.columnCount === 3 ? '#007bff' : '#ddd'};
                       background: ${data.columnCount === 3 ? '#007bff' : 'white'}; color: ${data.columnCount === 3 ? 'white' : '#666'};
                       border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 12px;">3</button>
        <button class="row-column-btn" data-row-id="${data.id}" data-column-count="4"
                style="width: 40px; height: 32px; border: 2px solid ${data.columnCount === 4 ? '#007bff' : '#ddd'};
                       background: ${data.columnCount === 4 ? '#007bff' : 'white'}; color: ${data.columnCount === 4 ? 'white' : '#666'};
                       border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 12px;">4</button>
        <hr style="margin: 4px 0; border: none; border-top: 1px solid #ddd;">
        <button class="row-add-btn" data-row-id="${data.id}"
                style="width: 40px; height: 40px; background: #28a745; color: white; border: none;
                       border-radius: 6px; cursor: pointer; font-size: 24px; font-weight: bold;
                       box-shadow: 0 2px 4px rgba(0,0,0,0.2);">+</button>
      </div>` : '';

    // Row container styles - different for edit vs preview mode
    const containerStyle = isEditMode
      ? `display: flex;
         gap: ${data.gap};
         padding: ${data.padding};
         background: ${data.backgroundColor};
         flex-wrap: wrap;
         position: relative;
         border: 2px solid rgba(0, 123, 255, 0.2);
         border-radius: 8px;
         margin: 10px 0;`
      : `display: flex;
         gap: ${data.gap};
         padding: ${data.padding};
         background: ${data.backgroundColor};
         flex-wrap: wrap;
         position: relative;`;

    return `
      <div class="module-row row-columns-${data.columnCount}"
           data-module-id="${data.id}"
           style="${containerStyle}">
        ${rowControls}
        ${childrenHTML}
      </div>
    `;
  }
};
