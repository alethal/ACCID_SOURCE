// dropbox-picker.js - Dropbox image picker for HTML Builder

class DropboxImagePicker {
  constructor() {
    this.accessToken = null;
    this.currentFolder = '';
    this.selectedCallback = null;
  }

  // Initialize and open picker
  async open(onSelectCallback) {
    this.selectedCallback = onSelectCallback;

    // Check if we have Dropbox token
    const hasToken = await this.checkDropboxAuth();

    if (!hasToken) {
      this.showAuthPrompt();
      return;
    }

    // Show picker modal
    this.showPicker();

    // Load root folder
    await this.loadFolder('');
  }

  // Check if user has Dropbox connected
  async checkDropboxAuth() {
    try {
      // Check if token exists in accid_blotter
      const response = await fetch('/accid_blotter.json');
      const blotter = await response.json();

      if (blotter.dropbox_config?.access_token) {
        this.accessToken = blotter.dropbox_config.access_token;
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error checking Dropbox auth:', error);
      return false;
    }
  }

  // Show auth prompt if no token
  showAuthPrompt() {
    const modal = document.createElement('div');
    modal.className = 'dropbox-modal';
    modal.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-content">
          <h2>📁 Connect Dropbox</h2>
          <p>To use Dropbox images, you need to connect your Dropbox account.</p>
          <div style="margin: 20px 0;">
            <button onclick="window.connectDropbox()" class="btn-primary">
              Connect Dropbox
            </button>
            <button onclick="window.closeDropboxModal()" class="btn-secondary">
              Cancel
            </button>
          </div>
          <p style="font-size: 12px; color: #666;">
            You can also use placeholder images or upload your own.
          </p>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  // Show picker modal
  showPicker() {
    const modal = document.createElement('div');
    modal.id = 'dropboxPickerModal';
    modal.className = 'dropbox-modal';
    modal.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-content dropbox-picker-content">
          <div class="picker-header">
            <h2>📁 Choose Image from Dropbox</h2>
            <button onclick="window.closeDropboxModal()" class="close-btn">✕</button>
          </div>

          <div class="picker-breadcrumb">
            <span id="folderPath">📁 /</span>
          </div>

          <div class="picker-body">
            <div id="dropboxFileList" class="file-list">
              <div class="loading">Loading...</div>
            </div>
          </div>

          <div class="picker-footer">
            <span id="selectedInfo" class="selected-info"></span>
            <button onclick="window.closeDropboxModal()" class="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
  }

  // Load folder contents
  async loadFolder(path) {
    this.currentFolder = path;
    const fileList = document.getElementById('dropboxFileList');
    fileList.innerHTML = '<div class="loading">Loading...</div>';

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

      const data = await response.json();
      this.renderFileList(data.entries);

      // Update breadcrumb
      document.getElementById('folderPath').textContent =
        `📁 ${path || '/'} (${data.entries.length} items)`;

    } catch (error) {
      console.error('Error loading Dropbox folder:', error);
      fileList.innerHTML = '<div class="error">Error loading folder. Please try again.</div>';
    }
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
      fileList.innerHTML = '<div class="empty-state">No images found in this folder</div>';
      return;
    }

    fileList.innerHTML = items.map(entry => {
      if (entry['.tag'] === 'folder') {
        return `
          <div class="file-item folder-item" onclick="window.dropboxPicker.loadFolder('${entry.path_lower}')">
            <div class="file-icon">📁</div>
            <div class="file-name">${entry.name}</div>
          </div>
        `;
      } else {
        return `
          <div class="file-item image-item" onclick="window.dropboxPicker.selectImage('${entry.path_lower}', '${entry.name}')">
            <div class="file-icon">🖼️</div>
            <div class="file-name">${entry.name}</div>
            <div class="file-size">${this.formatFileSize(entry.size)}</div>
          </div>
        `;
      }
    }).join('');
  }

  // Select image
  async selectImage(path, filename) {
    try {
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

      const data = await response.json();

      // Call the callback with image URL
      if (this.selectedCallback) {
        this.selectedCallback(data.link, filename);
      }

      // Close modal
      window.closeDropboxModal();

      // Show success notification
      this.showNotification('✅ Image selected!');

    } catch (error) {
      console.error('Error getting image link:', error);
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
    notification.className = `notification ${type}`;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => notification.remove(), 3000);
  }
}

// Global instance
window.dropboxPicker = new DropboxImagePicker();

// Global helper functions
window.closeDropboxModal = function() {
  document.querySelector('.dropbox-modal')?.remove();
};

window.connectDropbox = function() {
  // Redirect to Dropbox OAuth
  // TODO: Implement OAuth flow like in galleries
  alert('🚧 Dropbox OAuth setup - copy from gallery implementation!');
};