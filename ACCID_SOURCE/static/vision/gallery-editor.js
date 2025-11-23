// Gallery Editor Functions
// Shared functions for gallery editing across all templates

async function showDropboxFolderSelector() {
  const dev_project = (location.hostname.split('.')[0] || '').toLowerCase();

  // Create folder selector UI
  const selector = document.createElement('div');
  selector.id = 'dropbox-folder-selector';
  selector.style.cssText = `
    position: fixed;
    top: 60px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 10000;
    background: white;
    padding: 20px;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
    min-width: 320px;
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    border: 1px solid #ddd;
  `;
  
  selector.innerHTML = `
    <h3 style="margin: 0 0 16px 0; color: #333;">Connect Your Photos</h3>
    <p style="margin: 0 0 16px 0; color: #666; font-size: 14px;">Choose a folder from your Dropbox to populate this gallery:</p>
    <div id="folder-list" style="margin-bottom: 16px;">
      <div style="padding: 8px; color: #666;">Loading folders...</div>
    </div>
    <div style="display: flex; gap: 8px; justify-content: flex-end;">
      <button id="cancel-folder-selection" style="padding: 8px 16px; border: 1px solid #ddd; background: white; border-radius: 6px; cursor: pointer;">Cancel</button>
      <button id="generate-gallery" style="padding: 8px 16px; border: 0; background: #0a84ff; color: white; border-radius: 6px; cursor: pointer;" disabled>Generate Gallery</button>
    </div>
  `;
  
  document.body.appendChild(selector);
  
  let selectedFolder = null;
  
  // Load available folders
  try {
    const response = await fetch(`/api/project/${dev_project}/dropbox/list`);
    const data = await response.json();
    
    const folderList = document.getElementById('folder-list');
    folderList.innerHTML = '';
    
    if (data.folders && data.folders.length > 0) {
      data.folders.forEach(folder => {
        const folderItem = document.createElement('div');
        folderItem.style.cssText = `
          padding: 12px;
          border: 1px solid #eee;
          border-radius: 6px;
          margin-bottom: 8px;
          cursor: pointer;
          transition: all 0.2s;
        `;
        folderItem.innerHTML = `
          <div style="font-weight: 600; color: #333;">${folder.name}</div>
          <div style="font-size: 12px; color: #666;">${folder.file_count} photos</div>
        `;
        
        folderItem.addEventListener('click', () => {
          // Deselect all others
          document.querySelectorAll('#folder-list > div').forEach(item => {
            item.style.backgroundColor = '';
            item.style.borderColor = '#eee';
          });
          
          // Select this one
          folderItem.style.backgroundColor = '#e3f2fd';
          folderItem.style.borderColor = '#0a84ff';
          
          selectedFolder = folder.path;
          document.getElementById('generate-gallery').disabled = false;
        });
        
        folderItem.addEventListener('mouseenter', () => {
          if (folderItem.style.backgroundColor !== '#e3f2fd') {
            folderItem.style.backgroundColor = '#f5f5f5';
          }
        });
        
        folderItem.addEventListener('mouseleave', () => {
          if (folderItem.style.backgroundColor !== '#e3f2fd') {
            folderItem.style.backgroundColor = '';
          }
        });
        
        folderList.appendChild(folderItem);
      });
    } else {
      folderList.innerHTML = '<div style="padding: 12px; text-align: center; color: #666;">No photo folders found in your Dropbox</div>';
    }
  } catch (error) {
    console.error('Error loading folders:', error);
    document.getElementById('folder-list').innerHTML = '<div style="padding: 12px; color: #dc3545;">Error loading folders. Please try again.</div>';
  }
  
  // Handle cancel
  document.getElementById('cancel-folder-selection').addEventListener('click', () => {
    document.body.removeChild(selector);
  });
  
  // Handle generate gallery
  document.getElementById('generate-gallery').addEventListener('click', async () => {
    if (!selectedFolder) return;
    
    const generateButton = document.getElementById('generate-gallery');
    generateButton.textContent = 'Generating...';
    generateButton.disabled = true;
    
    try {
      const response = await fetch(`/api/gallery/${dev_project}/generate-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ folder_path: selectedFolder })
      });
      
      if (response.ok) {
        // Success - reload the page to show new photos
        location.reload();
      } else {
        const error = await response.text();
        alert('Error generating gallery: ' + error);
        generateButton.textContent = 'Generate Gallery';
        generateButton.disabled = false;
      }
    } catch (error) {
      console.error('Error generating gallery:', error);
      alert('Error generating gallery. Please try again.');
      generateButton.textContent = 'Generate Gallery';
      generateButton.disabled = false;
    }
  });
  
  // Close on ESC key
  document.addEventListener('keydown', function escHandler(e) {
    if (e.key === 'Escape' && document.getElementById('dropbox-folder-selector')) {
      document.body.removeChild(selector);
      document.removeEventListener('keydown', escHandler);
    }
  });
}