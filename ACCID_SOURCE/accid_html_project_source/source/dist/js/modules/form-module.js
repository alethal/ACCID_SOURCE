// form-module.js - Simple, clean form module

window.FormModule = {
  type: 'form',
  name: 'Form',
  icon: '📝',

  create: (options = {}) => ({
    id: `form-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type: 'form',
    action: options.action || '', // User sets this
    method: 'POST',
    fields: options.fields || [
      { type: 'text', name: 'name', label: 'Name', placeholder: 'Your Name', required: true },
      { type: 'email', name: 'email', label: 'Email', placeholder: 'your@email.com', required: true },
      { type: 'textarea', name: 'message', label: 'Message', placeholder: 'Your message...', required: true }
    ],
    submitText: 'Send Message',
    successMessage: 'Thank you! Your message has been sent.',
    layoutClass: options.layoutClass || '',
    order: options.order || 0,
    disabledFields: []
  }),

  render: (data, moduleRegistry, isEditMode = false) => {
    const fieldsHTML = data.fields.map(field => {
      const labelHTML = field.label ? `<label style="display: block; font-weight: 600; margin-bottom: 5px; color: #333;">${field.label}${field.required ? ' *' : ''}</label>` : '';

      if (field.type === 'textarea') {
        return `
          <div style="margin-bottom: 15px;">
            ${labelHTML}
            <textarea name="${field.name}"
                      placeholder="${field.placeholder || ''}"
                      ${field.required ? 'required' : ''}
                      style="width: 100%;
                             padding: 12px;
                             border: 1px solid #ddd;
                             border-radius: 4px;
                             font-family: inherit;
                             font-size: 14px;
                             min-height: 100px;
                             resize: vertical;
                             box-sizing: border-box;"></textarea>
          </div>
        `;
      } else {
        return `
          <div style="margin-bottom: 15px;">
            ${labelHTML}
            <input type="${field.type}"
                   name="${field.name}"
                   placeholder="${field.placeholder || ''}"
                   ${field.required ? 'required' : ''}
                   style="width: 100%;
                          padding: 12px;
                          border: 1px solid #ddd;
                          border-radius: 4px;
                          font-size: 14px;
                          box-sizing: border-box;">
          </div>
        `;
      }
    }).join('');

    // In edit mode, disable actual submission and show warning
    const formAction = isEditMode ? '#' : (data.action || '#');
    const onSubmit = isEditMode
      ? 'event.preventDefault(); alert("⚠️ Form disabled in edit mode. Switch to Preview to test!");'
      : data.action
        ? ''
        : 'event.preventDefault(); alert("⚠️ Form action URL not set! Click to edit this form and add your endpoint.");';

    // Show setup warning if no action URL
    const warningHTML = (!data.action && isEditMode) ? `
      <div style="background: #fff3cd;
                  border: 2px dashed #ffc107;
                  padding: 15px;
                  border-radius: 8px;
                  margin-bottom: 15px;
                  text-align: center;">
        <strong>⚠️ Form Not Configured</strong><br>
        <span style="font-size: 13px;">Click to edit and set your form endpoint URL</span>
      </div>
    ` : '';

    return `
      <div class="module-form" data-module-id="${data.id}">
        ${warningHTML}
        <form action="${formAction}"
              method="${data.method}"
              onsubmit="${onSubmit}"
              style="max-width: 600px;
                     margin: 0 auto;
                     padding: 30px;
                     background: white;
                     border-radius: 8px;
                     box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          ${fieldsHTML}
          <button type="submit"
                  style="width: 100%;
                         padding: 14px;
                         background: #007bff;
                         color: white;
                         border: none;
                         border-radius: 4px;
                         cursor: pointer;
                         font-weight: 600;
                         font-size: 16px;
                         transition: background 0.2s;"
                  onmouseover="this.style.background='#0056b3'"
                  onmouseout="this.style.background='#007bff'">
            ${data.submitText}
          </button>
        </form>
      </div>
    `;
  }
};