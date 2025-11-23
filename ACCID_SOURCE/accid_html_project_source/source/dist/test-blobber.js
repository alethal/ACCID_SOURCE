<!DOCTYPE html>
<html>
<head>
  <title>HTML Module Blobber Test</title>
  <style>
    body { font-family: -apple-system, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
    .test-section { margin: 20px 0; padding: 15px; border: 1px solid #ddd; border-radius: 4px; }
    button { background: #007bff; color: white; border: none; padding: 10px 20px; border-radius: 4px; cursor: pointer; margin: 5px; }
    button:hover { background: #0056b3; }
    .json-output { background: #f8f8f8; padding: 10px; border-radius: 4px; font-family: monospace; white-space: pre-wrap; max-height: 400px; overflow-y: auto; }
    .status { padding: 10px; border-radius: 4px; margin: 10px 0; }
    .success { background: #d4edda; color: #155724; }
    .error { background: #f8d7da; color: #721c24; }
    .info { background: #d1ecf1; color: #0c5460; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎯 HTML Module Blobber Test</h1>

    <div class="test-section">
      <h3>Test Controls</h3>
      <button onclick="runBlobber()">🚀 Run Blobber</button>
      <button onclick="showLocalStorage()">📱 Show localStorage</button>
      <button onclick="clearLocalStorage()">🗑️ Clear localStorage</button>
      <button onclick="testAddModule()">➕ Add Test Module</button>
      <button onclick="renderPreview()">👁️ Render Preview</button>
    </div>

    <div id="status"></div>

    <div class="test-section">
      <h3>Blobber Output</h3>
      <div id="output" class="json-output">Click "Run Blobber" to see output...</div>
    </div>

    <div class="test-section">
      <h3>Render Preview</h3>
      <div id="preview" style="border: 2px dashed #ddd; padding: 20px; min-height: 200px;">
        Preview will appear here...
      </div>
    </div>
  </div>

  <!-- Load modules -->
  <script src="js/modules/text-module.js"></script>
  <script src="js/modules/image-module.js"></script>
  <script src="js/modules/button-module.js"></script>
  <script src="js/modules/section-module.js"></script>
  <script src="js/modules/canvas-module.js"></script>

  <!-- Load core -->
  <script src="js/html-module-blobber.js"></script>
  <script src="js/module-registry.js"></script>

  <script>
    function showStatus(message, type = 'info') {
      document.getElementById('status').innerHTML = `<div class="${type}">${message}</div>`;
    }

    async function runBlobber() {
      showStatus('🎯 Running blobber...', 'info');
      try {
        const blobber = new HTMLModuleBlobber();
        const result = await blobber.blob();
        document.getElementById('output').textContent = JSON.stringify(result, null, 2);
        showStatus('✅ Blobber complete!', 'success');
      } catch (error) {
        showStatus(`❌ Error: ${error.message}`, 'error');
      }
    }

    function showLocalStorage() {
      const data = HTMLModuleBlobber.getData();
      if (data) {
        document.getElementById('output').textContent = JSON.stringify(data, null, 2);
        showStatus(`✅ Found ${data.modules.length} modules in localStorage`, 'success');
      } else {
        document.getElementById('output').textContent = 'No data in localStorage';
        showStatus('⚠️ No data in localStorage', 'info');
      }
    }

    function clearLocalStorage() {
      localStorage.removeItem('htmlBuilderData');
      showStatus('🗑️ localStorage cleared', 'info');
    }

    function testAddModule() {
      const newModule = TextModule.create('This is a test module added dynamically!', {
        fontSize: '20px',
        textAlign: 'center'
      });

      HTMLModuleBlobber.addModule(newModule);
      showStatus(`✅ Added module: ${newModule.id}`, 'success');
      showLocalStorage();
    }

    function renderPreview() {
      const data = HTMLModuleBlobber.getData();
      if (!data) {
        showStatus('⚠️ No data to render. Run blobber first!', 'error');
        return;
      }

      const preview = document.getElementById('preview');
      preview.innerHTML = '';

      // Render first few modules
      data.modules.slice(0, 3).forEach(module => {
        const html = window.renderModule(module, data.moduleRegistry);
        preview.innerHTML += html;
      });

      showStatus('✅ Preview rendered!', 'success');
    }
  </script>
</body>
</html>