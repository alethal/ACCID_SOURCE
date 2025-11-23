/**
 * ACCID Universal Image Picker
 *
 * Opens a popup window to select images from ImgBB, Dropbox, or Direct URL
 * Works from any subdomain or page in ACCID
 *
 * Usage:
 *   ACCIDImagePicker.open({
 *     project: 'html_builder_template',
 *     onSelect: (url, filename) => {
 *       console.log('Selected:', url, filename);
 *     }
 *   });
 */

window.ACCIDImagePicker = {
  popup: null,
  callback: null,
  messageHandler: null,

  /**
   * Open the image picker popup
   * @param {Object} options - Configuration options
   * @param {string} options.project - Project name (e.g., 'html_builder_template')
   * @param {function} options.onSelect - Callback when image is selected (url, filename)
   */
  open(options = {}) {
    const project = options.project || 'html_builder_template';
    const onSelect = options.onSelect || (() => {});

    // Store callback for later
    this.callback = onSelect;

    // Build popup URL - must route to root domain to hit Flask route
    // Projects run on subdomains (e.g., tutorialcheck3.localhost:9847)
    // But /image-picker Flask route only exists on root (localhost:9847)
    const hostname = window.location.hostname;
    const port = window.location.port;
    let baseUrl = '';

    if (hostname.includes('.localhost')) {
      // On subdomain like tutorialcheck3.localhost:9847
      // Route to root: localhost:9847
      baseUrl = `http://localhost:${port}`;
    }
    // else: already on root domain, use relative path

    const popupUrl = `${baseUrl}/image-picker?project=${encodeURIComponent(project)}`;

    // Popup window features
    const features = [
      'width=800',
      'height=700',
      'menubar=no',
      'toolbar=no',
      'location=no',
      'status=no',
      'resizable=yes',
      'scrollbars=yes',
      'left=100',
      'top=100'
    ].join(',');

    // Open popup
    this.popup = window.open(popupUrl, 'ACCID_Image_Picker', features);

    if (!this.popup) {
      alert('Popup blocked! Please allow popups for this site and try again.');
      return;
    }

    // Focus the popup
    if (this.popup.focus) {
      this.popup.focus();
    }

    // Set up message listener if not already set up
    if (!this.messageHandler) {
      this.messageHandler = this._handleMessage.bind(this);
      window.addEventListener('message', this.messageHandler);
    }
  },

  /**
   * Handle postMessage from popup
   * @private
   */
  _handleMessage(event) {
    // Only accept messages from our popup
    if (event.data && event.data.type === 'ACCID_IMAGE_SELECTED') {
      const { url, filename } = event.data;

      // Call the callback
      if (this.callback) {
        this.callback(url, filename);
      }

      // Clean up
      this.callback = null;

      console.log('✅ Image selected:', url, filename);
    }
  },

  /**
   * Close the popup if it's open
   */
  close() {
    if (this.popup && !this.popup.closed) {
      this.popup.close();
    }
    this.popup = null;
    this.callback = null;
  }
};

// Auto-close popup if parent window is closed
window.addEventListener('beforeunload', () => {
  ACCIDImagePicker.close();
});
