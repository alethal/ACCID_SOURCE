// dropbox-unified.js - Unified Dropbox connector with key management
// Can be used in galleries, HTML builder, or anywhere else

class UnifiedDropboxConnector {
  constructor(options = {}) {
    this.projectName = options.projectName || 'html_builder_template';
    this.onConnected = options.onConnected || null;
    this.onImageSelected = options.onImageSelected || null;
    this.accessToken = null;
    this.currentFolder = '';
    this.usingSharedKey = false;
  }

  // Main entry point - show the unified modal
  async connect() {
    // Check if already connected
    const status = await this.checkConnection();

    if (status.connected) {
      this.accessToken = status.token;
      this.usingSharedKey = status.usingSharedKey;
      this.showFolderPicker();
    } else {
      this.showKeySelectionModal();
    }
  }

  // Check current connection status
  async checkConnection() {
    try {
      const response = await fetch(`/api/project/${this.projectName}/dropbox/status`);

      // If project doesn't exist yet, that's OK - OAuth will create it
      if (!response.ok) {
        console.log(`Project ${this.projectName} not found yet - will be created on OAuth`);
        return { connected: false };
      }

      const data = await response.json();

      if (data.connected) {
        // Get the token
        const tokenResponse = await fetch(`/api/project/${this.projectName}/dropbox/token`);
        const tokenData = await tokenResponse.json();

        return {
          connected: true,
          token: tokenData.access_token,
          usingSharedKey: tokenData.using_shared_key || false
        };
      }

      return { connected: false };
    } catch (error) {
      console.error('Error checking Dropbox connection:', error);
      return { connected: false };
    }
  }

  // Step 1: Show key selection modal
  showKeySelectionModal() {
    const modal = document.createElement('div');
    modal.className = 'unified-dropbox-modal';
    modal.id = 'unifiedDropboxModal';

    modal.innerHTML = `
      <div class="modal-overlay" onclick="window.closeUnifiedDropbox()">
        <div class="modal-content" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h2>📁 Connect to Dropbox</h2>
            <button class="close-btn" onclick="window.closeUnifiedDropbox()">✕</button>
          </div>

          <div class="modal-body">
            <div class="key-selection-step">
              <h3>Choose Your Setup</h3>

              <!-- Shared Key Option -->
              <div class="key-option shared-key-option">
                <div class="option-header">
                  <div class="option-icon">🚀</div>
                  <div class="option-title">
                    <strong>Quick Start (Shared Key)</strong>
                    <span class="badge">Recommended for demos</span>
                  </div>
                </div>
                <div class="option-details">
                  <ul>
                    <li>✅ Zero setup - works immediately</li>
                    <li>✅ Perfect for testing and demos</li>
                    <li>⚠️ Limited to 12 images per gallery</li>
                  </ul>
                </div>
                <button class="btn-primary" onclick="window.unifiedDropbox.useSharedKey()">
                  Use Shared Key
                </button>
              </div>

              <!-- Own Key Option -->
              <div class="key-option own-key-option">
                <div class="option-header">
                  <div class="option-icon">🔑</div>
                  <div class="option-title">
                    <strong>Your Own Key (Unlimited)</strong>
                    <span class="badge badge-pro">Production Ready</span>
                  </div>
                </div>
                <div class="option-details">
                  <ul>
                    <li>✅ Unlimited images</li>
                    <li>✅ Dedicated rate limits</li>
                    <li>✅ Full control</li>
                    <li>⏱️ 5 minutes setup</li>
                  </ul>
                </div>
                <button class="btn-secondary" onclick="window.unifiedDropbox.showKeyEntry()">
                  Enter Your Key
                </button>
                <a href="/static/Dropbox_Setup_Guide.md" target="_blank" class="setup-guide-link">
                  📖 Setup Guide
                </a>
              </div>
            </div>

            <!-- Setup Instructions (hidden initially) -->
            <div class="key-entry-form" id="keyEntryForm" style="display: none;">
              <h3>🔐 Set Up Your Own Dropbox Key (Secure)</h3>

              <div style="background: #e3f2fd; border-left: 4px solid #0a84ff; padding: 16px; margin: 16px 0; border-radius: 6px;">
                <strong>🔒 Security First</strong><br>
                <p style="margin: 8px 0 0 0; font-size: 14px; color: #555;">
                  For security, Dropbox app keys should be set via environment variables or secure config files,
                  not entered through web forms.
                </p>
              </div>

              <div style="margin: 20px 0;">
                <h4 style="margin: 0 0 12px 0; font-size: 16px; color: #111;">Quick Setup (5 minutes):</h4>

                <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 12px 0;">
                  <strong>1. Create Dropbox App</strong>
                  <p style="margin: 8px 0 0 0; font-size: 14px; color: #666;">
                    Go to <a href="https://www.dropbox.com/developers/apps" target="_blank" style="color: #0a84ff;">Dropbox App Console</a>
                    and create a new app (free)
                  </p>
                </div>

                <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 12px 0;">
                  <strong>2. Set Your Key Securely</strong>
                  <p style="margin: 8px 0 8px 0; font-size: 14px; color: #666;">Choose one method (⚠️ Set BEFORE starting ACCID):</p>

                  <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 4px; padding: 12px; margin: 8px 0; font-family: monospace; font-size: 13px;">
                    <strong>Option A: Shell (~/.zshrc or ~/.bashrc)</strong><br>
                    <code style="color: #0066cc;">export DROPBOX_APP_KEY="your_key_here"</code><br>
                    <span style="font-family: system-ui; font-size: 12px; color: #666;">Then: <code>source ~/.zshrc</code></span>
                  </div>

                  <div style="background: #fff; border: 1px solid #e5e7eb; border-radius: 4px; padding: 12px; margin: 8px 0; font-family: monospace; font-size: 13px;">
                    <strong>Option B: Secure Config File (Recommended)</strong><br>
                    <code style="color: #0066cc;">.accid/security/dropbox_app_key.txt</code><br>
                    <span style="font-family: system-ui; font-size: 12px; color: #666;">Create file, paste your key, save</span>
                  </div>
                </div>

                <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; margin: 12px 0;">
                  <strong>3. Restart ACCID Server</strong>
                  <p style="margin: 8px 0 0 0; font-size: 14px; color: #666;">
                    Stop and restart your ACCID server for the new key to take effect
                  </p>
                </div>

                <div style="background: #dcfce7; border-left: 4px solid #16a34a; padding: 12px; margin: 16px 0; border-radius: 4px;">
                  <p style="margin: 0; font-size: 14px; color: #166534;">
                    ✅ Once set, you'll have <strong>unlimited images</strong> and dedicated rate limits!
                  </p>
                </div>
              </div>

              <div class="form-actions">
                <a href="/static/Dropbox_Setup_Guide.md" target="_blank" class="btn-primary" style="text-decoration: none; text-align: center; display: block;">
                  📖 Full Setup Guide
                </a>
                <button class="btn-secondary" onclick="window.unifiedDropbox.backToKeySelection()">
                  Back
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
  }

  // Use shared ACCID key
  async useSharedKey() {
    this.usingSharedKey = true;
    await this.startOAuthFlow();
  }

  // Show setup instructions instead of key entry form
  showKeyEntry() {
    document.querySelector('.key-selection-step').style.display = 'none';
    document.getElementById('keyEntryForm').style.display = 'block';
  }

  // Back to key selection
  backToKeySelection() {
    document.querySelector('.key-selection-step').style.display = 'block';
    document.getElementById('keyEntryForm').style.display = 'none';
  }

  // Step 2: Start OAuth flow
  async startOAuthFlow() {
    // Close the key selection modal
    document.getElementById('unifiedDropboxModal')?.remove();

    // Show progress message
    const progress = document.createElement('div');
    progress.className = 'dropbox-progress-toast';
    progress.innerHTML = '🔄 Connecting to Dropbox...';
    document.body.appendChild(progress);

    // Redirect to OAuth start
    window.location.href = `/auth/dropbox/start/${this.projectName}`;
  }

  // Step 3: Show folder picker (after OAuth success)
  async showFolderPicker() {
    // Close any existing modal
    document.getElementById('unifiedDropboxModal')?.remove();

    const modal = document.createElement('div');
    modal.className = 'unified-dropbox-modal';
    modal.id = 'unifiedDropboxModal';

    modal.innerHTML = `
      <div class="modal-overlay" onclick="window.closeUnifiedDropbox()">
        <div class="modal-content folder-picker-content" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h2>📁 Choose Images from Dropbox</h2>
            <div class="header-info">
              ${this.usingSharedKey ?
                '<span class="badge">Shared Key - 12 images max</span>' :
                '<span class="badge badge-pro">Your Key - Unlimited</span>'
              }
            </div>
            <button class="close-btn" onclick="window.closeUnifiedDropbox()">✕</button>
          </div>

          <div class="folder-breadcrumb">
            <span id="folderPath">📁 /</span>
            <button class="btn-small" onclick="window.unifiedDropbox.goUp()" id="upButton" style="display: none;">
              ⬆️ Up
            </button>
          </div>

          <div class="modal-body">
            <div id="dropboxFileList" class="file-list">
              <div class="loading">Loading...</div>
            </div>
          </div>

          <div class="modal-footer">
            <span id="selectedInfo" class="selected-info"></span>
            <button class="btn-secondary" onclick="window.closeUnifiedDropbox()">
              Close
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Load root folder
    await this.loadFolder('');
  }

  // Load folder contents from Dropbox
  async loadFolder(path) {
    this.currentFolder = path;
    const fileList = document.getElementById('dropboxFileList');
    fileList.innerHTML = '<div class="loading">Loading...</div>';

    // Show/hide up button
    const upButton = document.getElementById('upButton');
    if (upButton) {
      upButton.style.display = path ? 'inline-block' : 'none';
    }

    try {
      const response = await fetch('https://api.dropboxapi.com/2/files/list_folder', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: path || '',
          limit: 100
        })
      });

      if (!response.ok) {
        throw new Error(`Dropbox API error: ${response.status}`);
      }

      const data = await response.json();
      this.renderFileList(data.entries);

      // Update breadcrumb
      document.getElementById('folderPath').textContent =
        `📁 ${path || '/'} (${data.entries.length} items)`;

    } catch (error) {
      console.error('Error loading Dropbox folder:', error);
      fileList.innerHTML = `
        <div class="error">
          <p>Error loading folder. Please try again.</p>
          <button class="btn-primary" onclick="window.unifiedDropbox.loadFolder('${path}')">
            Retry
          </button>
        </div>
      `;
    }
  }

  // Go up one folder
  goUp() {
    if (!this.currentFolder) return;

    const parts = this.currentFolder.split('/').filter(p => p);
    parts.pop();
    const parentPath = parts.length ? '/' + parts.join('/') : '';

    this.loadFolder(parentPath);
  }

  // Render file list
  renderFileList(entries) {
    const fileList = document.getElementById('dropboxFileList');

    // Filter for images and folders
    const items = entries.filter(entry =>
      entry['.tag'] === 'folder' ||
      this.isImageFile(entry.name)
    );

    if (items.length === 0) {
      fileList.innerHTML = '<div class="empty-state">No images or folders found</div>';
      return;
    }

    // Sort: folders first, then images
    items.sort((a, b) => {
      if (a['.tag'] === 'folder' && b['.tag'] !== 'folder') return -1;
      if (a['.tag'] !== 'folder' && b['.tag'] === 'folder') return 1;
      return a.name.localeCompare(b.name);
    });

    fileList.innerHTML = items.map(entry => {
      if (entry['.tag'] === 'folder') {
        return `
          <div class="file-item folder-item" onclick="window.unifiedDropbox.loadFolder('${entry.path_lower}')">
            <div class="file-icon">📁</div>
            <div class="file-info">
              <div class="file-name">${entry.name}</div>
            </div>
          </div>
        `;
      } else {
        return `
          <div class="file-item image-item" onclick="window.unifiedDropbox.selectImage('${entry.path_lower}', '${entry.name}')">
            <div class="file-icon">🖼️</div>
            <div class="file-info">
              <div class="file-name">${entry.name}</div>
              <div class="file-size">${this.formatFileSize(entry.size)}</div>
            </div>
          </div>
        `;
      }
    }).join('');
  }

  // Select an image
  async selectImage(path, filename) {
    try {
      // Show loading state
      document.getElementById('selectedInfo').textContent = '⏳ Loading image...';

      // Get temporary link for the image
      const response = await fetch('https://api.dropboxapi.com/2/files/get_temporary_link', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          path: path
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to get image link: ${response.status}`);
      }

      const data = await response.json();

      // Call the callback
      if (this.onImageSelected) {
        this.onImageSelected(data.link, filename);
      }

      // Close modal
      window.closeUnifiedDropbox();

      // Show success notification
      this.showNotification('✅ Image selected!');

    } catch (error) {
      console.error('Error getting image link:', error);
      document.getElementById('selectedInfo').textContent = '❌ Error loading image';
      this.showNotification('❌ Error loading image', 'error');
    }
  }

  // Helper: Check if file is an image
  isImageFile(filename) {
    const ext = filename.toLowerCase().split('.').pop();
    return ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext);
  }

  // Helper: Format file size
  formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // Helper: Show notification
  showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.remove(), 3000);
  }
}

// Global instance
window.unifiedDropbox = null;

// Initialize unified Dropbox connector
window.initUnifiedDropbox = function(options = {}) {
  window.unifiedDropbox = new UnifiedDropboxConnector(options);
  return window.unifiedDropbox;
};

// Global helper to close modal
window.closeUnifiedDropbox = function() {
  document.getElementById('unifiedDropboxModal')?.remove();
};
