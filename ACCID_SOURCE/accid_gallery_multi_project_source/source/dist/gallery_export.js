// GALLERY UTILS - Gets embedded into exported standalone galleries
// This file contains the utilities that enable offline editing in exported galleries

// GALLERY UTILS - Universal functionality for standalone galleries
const GalleryUtils = {
    interceptAPICalls() {
        const originalFetch = window.fetch;
        window.fetch = function(url, options) {
            if (url.includes('/api/gallery/') && ['PUT', 'POST'].includes(options?.method)) {
                
                if (url.includes('/photos/update') || url.includes('/photos/reorder') || url.includes('/trip/update')) {
                    setTimeout(() => GalleryUtils.saveGalleryData(), 100);
                    
                    return Promise.resolve({
                        ok: true,
                        json: () => Promise.resolve({success: true})
                    });
                }
            }
            
            return originalFetch.apply(this, arguments);
        };
    },

    collectGalleryState() {
        const currentData = {...galleryData};
        
        const photoElements = document.querySelectorAll('[data-filename]');
        const updatedPhotos = [];
        
        photoElements.forEach(element => {
            const filename = element.dataset.filename;
            const existingPhoto = currentData.photos.find(p => p.filename === filename);
            
            if (existingPhoto) {
                const updatedPhoto = {...existingPhoto};
                
                const titleField = element.querySelector('.ef-title');
                if (titleField) updatedPhoto.title = titleField.value;
                
                const locationField = element.querySelector('.ef-location');
                if (locationField) updatedPhoto.location = locationField.value;
                
                const dayField = element.querySelector('.ef-day');
                if (dayField) updatedPhoto.day = parseInt(dayField.value || 0);
                
                const notesField = element.querySelector('.ef-notes');
                if (notesField) updatedPhoto.notes = notesField.value;
                
                const backField = element.querySelector('.ef-back');
                if (backField) updatedPhoto.back_of_pic = backField.value;
                
                const emojiField = element.querySelector('.ef-emoji');
                if (emojiField) updatedPhoto.emoji = emojiField.value;
                
                const favField = element.querySelector('.ef-fav');
                if (favField) updatedPhoto.favorite = favField.checked;
                
                const captionElement = element.querySelector('.caption');
                if (captionElement && captionElement.contentEditable === 'true') {
                    updatedPhoto.title = captionElement.textContent.trim();
                }
                
                updatedPhotos.push(updatedPhoto);
            }
        });
        
        if (updatedPhotos.length > 0) {
            currentData.photos = updatedPhotos;
        }
        
        return currentData;
    },

    saveGalleryData() {
        const currentState = this.collectGalleryState();
        
        const blob = new Blob([JSON.stringify(currentState, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'gallery-data.json';
        a.click();
        URL.revokeObjectURL(url);
        
        galleryData = currentState;
        
        this.showNotification('Gallery data saved! Replace your gallery-data.json file and refresh.');
    },

    showNotification(message, type = 'success') {
        const div = document.createElement('div');
        const bgColor = type === 'success' ? '#28a745' : '#dc3545';
        div.style.cssText = \`
            position: fixed; top: 20px; right: 20px; z-index: 10000;
            background: \${bgColor}; color: white; padding: 1rem; border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2); font-weight: 600; max-width: 300px;
        \`;
        div.textContent = message;
        document.body.appendChild(div);
        setTimeout(() => div.remove(), 4000);
    },

    init() {
        this.interceptAPICalls();
        this.addStandaloneIndicator();
        
        const params = new URLSearchParams(location.search);
        if (params.get('edit')) {
            this.enableEditMode();
        }
    },

    enableEditMode() {
        document.body.classList.add('standalone-edit-mode');
        
        if (!document.getElementById('standalone-save')) {
            const saveBtn = document.createElement('button');
            saveBtn.id = 'standalone-save';
            saveBtn.textContent = '💾 Save Changes';
            saveBtn.style.cssText = \`
                position: fixed; top: 20px; left: 20px; z-index: 1000;
                padding: 8px 16px; background: #28a745; color: white; border: none;
                border-radius: 6px; font-weight: 600; cursor: pointer;
                box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            \`;
            saveBtn.onclick = () => this.saveGalleryData();
            document.body.appendChild(saveBtn);
        }
    },

    addStandaloneIndicator() {
        const templateType = this.detectTemplateType();
        const indicator = document.createElement('div');
        indicator.style.cssText = \`
            position: fixed; bottom: 20px; right: 20px; 
            background: rgba(0,0,0,0.7); color: white; 
            padding: 8px 12px; border-radius: 6px; 
            font-size: 12px; z-index: 1000;
        \`;
        indicator.textContent = \`📱 Standalone \${templateType}\`;
        document.body.appendChild(indicator);
    },

    detectTemplateType() {
        if (document.querySelector('.mystery-map')) return 'Mystery';
        if (document.querySelector('.timeline')) return 'Timeline';
        return 'Grid';
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    GalleryUtils.init();
});

// This file only contains GalleryUtils - gets embedded into exported galleries
// For live gallery export functionality, see standalone-export.js