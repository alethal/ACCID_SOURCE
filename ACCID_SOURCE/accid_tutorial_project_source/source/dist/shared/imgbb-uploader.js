// imgbb-uploader.js - Unified image upload component for ACCID projects
// Can be used by Gallery, Tutorial, HTML projects

class ACCIDImageUploader {
  constructor() {
    this.modal = null;
    this.callback = null;
  }

  /**
   * Show image upload modal
   * @param {Object} options - { onSelect: (url) => {}, allowDropbox: true/false }
   */
  show(options = {}) {
    this.callback = options.onSelect || (() => {});
    const allowDropbox = options.allowDropbox !== false; // default true

    // Create modal if doesn't exist
    if (!this.modal) {
      this.modal = this.createModal(allowDropbox);
      document.body.appendChild(this.modal);
    }

    this.modal.style.display = 'flex';
  }

  hide() {
    if (this.modal) {
      this.modal.style.display = 'none';
    }
  }

  createModal(allowDropbox) {
    const modal = document.createElement('div');
    modal.className = 'accid-image-modal';
    modal.innerHTML = `
      <div class="accid-image-modal-content">
        <div class="accid-image-modal-header">
          <h3>Select Image Source</h3>
          <button class="accid-modal-close" onclick="window.accidImageUploader.hide()">&times;</button>
        </div>

        <div class="accid-image-modal-body">
          <!-- ImgBB Upload -->
          <div class="accid-upload-option">
            <div class="accid-upload-icon">🎯</div>
            <h4>ImgBB Upload</h4>
            <p>Upload from your computer - free & unlimited!</p>
            <input type="file" id="accid-imgbb-file" accept="image/*" style="display: none;">
            <button class="accid-btn accid-btn-primary" onclick="document.getElementById('accid-imgbb-file').click()">
              Choose Image
            </button>
            <div id="accid-imgbb-status" class="accid-upload-status"></div>
          </div>

          ${allowDropbox ? `
          <!-- Dropbox -->
          <div class="accid-upload-option">
            <div class="accid-upload-icon">📦</div>
            <h4>Dropbox</h4>
            <p>Select from your Dropbox folders</p>
            <button class="accid-btn accid-btn-secondary" onclick="window.accidImageUploader.openDropbox()">
              Browse Dropbox
            </button>
          </div>
          ` : ''}

          <!-- Direct URL -->
          <div class="accid-upload-option">
            <div class="accid-upload-icon">🔗</div>
            <h4>Direct URL</h4>
            <p>Paste a link to any hosted image</p>
            <input type="text" id="accid-direct-url" class="accid-url-input" placeholder="https://example.com/image.jpg">
            <button class="accid-btn accid-btn-secondary" onclick="window.accidImageUploader.useDirectURL()">
              Use URL
            </button>
          </div>
        </div>
      </div>
    `;

    // Setup ImgBB file handler
    const fileInput = modal.querySelector('#accid-imgbb-file');
    fileInput.addEventListener('change', (e) => this.uploadToImgBB(e.target.files[0]));

    return modal;
  }

  async uploadToImgBB(file) {
    if (!file) return;

    const statusEl = document.getElementById('accid-imgbb-status');
    statusEl.innerHTML = '<div class="accid-spinner"></div> Uploading to ImgBB...';
    statusEl.className = 'accid-upload-status accid-uploading';

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('/api/images/upload-imgbb', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (result.success) {
        statusEl.innerHTML = '✅ Upload successful!';
        statusEl.className = 'accid-upload-status accid-success';

        // Return URL to callback
        if (this.callback) {
          this.callback(result.url);
        }

        // Hide modal after short delay
        setTimeout(() => this.hide(), 1000);
      } else {
        throw new Error(result.error || 'Upload failed');
      }

    } catch (error) {
      statusEl.innerHTML = `❌ ${error.message}`;
      statusEl.className = 'accid-upload-status accid-error';
      console.error('ImgBB upload error:', error);
    }
  }

  useDirectURL() {
    const urlInput = document.getElementById('accid-direct-url');
    const url = urlInput.value.trim();

    if (!url) {
      alert('Please enter a URL');
      return;
    }

    // Basic URL validation
    try {
      new URL(url);
    } catch {
      alert('Invalid URL format');
      return;
    }

    if (this.callback) {
      this.callback(url);
    }

    this.hide();
  }

  openDropbox() {
    // Call existing Dropbox functionality if it exists
    if (typeof showDropboxFolderSelector === 'function') {
      showDropboxFolderSelector();
      this.hide();
    } else {
      alert('Dropbox integration not available. Please connect Dropbox first from Project Settings.');
    }
  }
}

// Global instance
window.accidImageUploader = new ACCIDImageUploader();
