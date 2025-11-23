// section-module.js - Flexible section (child of Row)
/**
 * SECTION MODULE - Column inside a Row
 *
 * Sections are flex children that live inside Row modules.
 * They can contain text, images, buttons, etc.
 */

window.SectionModule = {
  type: 'section',

  create: (options = {}) => ({
    id: `section-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'section',
    position: options.position || 1, // Which column (1, 2, 3, 4)
    children: options.children || [], // Array of module IDs inside this section
    backgroundColor: options.backgroundColor || 'transparent',
    padding: options.padding || '20px',
    order: options.order || 0
  }),

  render: (data, moduleRegistry) => {
    // Render children modules inside this section
    const childrenHTML = data.children
      .map(childId => {
        const childModule = moduleRegistry[childId];
        if (!childModule) return '';
        return window.renderModule(childModule, moduleRegistry);
      })
      .join('');

    return `
      <div class="module-section"
           data-module-id="${data.id}"
           style="flex: 1;
                  min-width: 200px;
                  background: ${data.backgroundColor};
                  padding: ${data.padding};
                  display: flex;
                  flex-direction: column;
                  gap: 15px;">
        ${childrenHTML || '<div class="section-empty-state">Add content here</div>'}
      </div>
    `;
  }
};