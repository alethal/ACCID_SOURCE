// Gallery JSON Import - Import ACCID Gallery projects into HTML Builder
// Follows the same pattern as blob-actions.js and pattern-manager.js

let galleryData = null;
let selectedMethod = 'by-location';

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    initializeDropZone();
    initializeOptions();
    initializeImportButton();
    initializeExampleButtons();
});

// ============================================================================
// FILE DROP ZONE
// ============================================================================

function initializeDropZone() {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');

    // Click to select file
    dropZone.addEventListener('click', () => {
        fileInput.click();
    });

    // File selected via input
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handleFile(file);
    });

    // Drag and drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('dragover');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');

        const file = e.dataTransfer.files[0];
        if (file && file.name.endsWith('.json')) {
            handleFile(file);
        } else {
            showStatus('Please drop a valid JSON file', 'error');
        }
    });
}

// ============================================================================
// EXAMPLE GALLERIES
// ============================================================================

function initializeExampleButtons() {
    const exampleBtns = document.querySelectorAll('.example-btn');

    exampleBtns.forEach(btn => {
        btn.addEventListener('click', async () => {
            const exampleFile = btn.dataset.example;
            await loadExampleGallery(exampleFile);
        });
    });
}

async function loadExampleGallery(filename) {
    try {
        const response = await fetch(`/example-galleries/${filename}`);

        if (!response.ok) {
            showStatus(`Example not found: ${filename}`, 'error');
            return;
        }

        const data = await response.json();

        // Validate it's a gallery JSON
        if (!data.photos || !Array.isArray(data.photos)) {
            showStatus('Invalid gallery JSON - missing photos array', 'error');
            return;
        }

        galleryData = data;
        displayFileInfo(`Example: ${filename}`, data);
        showOptionsSection();
        showImportSection();

        showStatus(`✅ Loaded example: ${filename}`, 'success');

    } catch (error) {
        showStatus('Failed to load example: ' + error.message, 'error');
    }
}

// ============================================================================
// FILE HANDLING
// ============================================================================

function handleFile(file) {
    const reader = new FileReader();

    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);

            // Validate it's a gallery JSON
            if (!data.photos || !Array.isArray(data.photos)) {
                showStatus('Invalid gallery JSON - missing photos array', 'error');
                return;
            }

            galleryData = data;
            displayFileInfo(file.name, data);
            showOptionsSection();
            showImportSection();

        } catch (error) {
            showStatus('Failed to parse JSON file: ' + error.message, 'error');
        }
    };

    reader.readAsText(file);
}

function displayFileInfo(fileName, data) {
    const dropZone = document.getElementById('dropZone');
    const fileNameEl = document.getElementById('fileName');
    const preview = document.getElementById('preview');
    const stats = document.getElementById('stats');

    // Update drop zone
    dropZone.classList.add('has-file');
    fileNameEl.textContent = `✅ ${fileName}`;
    fileNameEl.style.display = 'block';

    // Calculate stats
    const totalPhotos = data.photos.length;
    const locations = [...new Set(data.photos.map(p => p.location).filter(Boolean))];
    const days = [...new Set(data.photos.map(p => p.day).filter(Boolean))];
    const favorites = data.photos.filter(p => p.favorite).length;

    // Display stats
    stats.innerHTML = `
        <div class="stat">
            <div class="stat-value">${totalPhotos}</div>
            <div class="stat-label">Photos</div>
        </div>
        <div class="stat">
            <div class="stat-value">${locations.length}</div>
            <div class="stat-label">Locations</div>
        </div>
        <div class="stat">
            <div class="stat-value">${days.length}</div>
            <div class="stat-label">Days</div>
        </div>
        <div class="stat">
            <div class="stat-value">${favorites}</div>
            <div class="stat-label">Favorites</div>
        </div>
    `;

    preview.style.display = 'block';
}

// ============================================================================
// IMPORT OPTIONS
// ============================================================================

function initializeOptions() {
    const options = document.querySelectorAll('.option');

    options.forEach(option => {
        option.addEventListener('click', () => {
            // Remove selected from all
            options.forEach(opt => opt.classList.remove('selected'));

            // Add selected to clicked
            option.classList.add('selected');

            // Store selected method
            selectedMethod = option.dataset.method;
        });
    });
}

function showOptionsSection() {
    document.getElementById('optionsSection').style.display = 'block';
}

function showImportSection() {
    document.getElementById('importSection').style.display = 'block';
}

// ============================================================================
// IMPORT PROCESS (Following blob-actions.js pattern)
// ============================================================================

function initializeImportButton() {
    const importBtn = document.getElementById('importBtn');
    const cancelBtn = document.getElementById('cancelBtn');

    importBtn.addEventListener('click', performImport);
    cancelBtn.addEventListener('click', () => {
        if (window.parent !== window) {
            window.parent.postMessage({ action: 'closePanel' }, '*');
        } else {
            window.close();
        }
    });
}

async function performImport() {
    if (!galleryData) {
        showStatus('No gallery data loaded', 'error');
        return;
    }

    const importBtn = document.getElementById('importBtn');
    importBtn.disabled = true;
    importBtn.textContent = '⏳ Importing...';

    showProgress(0);
    showStatus('Starting import...', 'info');

    try {
        // Step 1: Get current builder data (20%)
        showProgress(20);
        showStatus('Loading current project...', 'info');
        const builderData = getBuilderData();

        // Step 2: Transform gallery data to modules (40%)
        showProgress(40);
        showStatus('Transforming gallery data...', 'info');
        const newModules = transformGalleryToModules(galleryData, selectedMethod);

        // Step 3: Add modules to builder data (60%)
        showProgress(60);
        showStatus('Adding modules to project...', 'info');
        addModulesToBuilder(builderData, newModules);

        // Step 4: Save to localStorage (80%)
        showProgress(80);
        showStatus('Saving to project...', 'info');
        saveBuilderData(builderData);

        // Step 5: Done! (100%)
        showProgress(100);
        showStatus(`✅ Successfully imported ${galleryData.photos.length} photos as ${newModules.length} modules!`, 'success');

        importBtn.textContent = '✅ Import Complete';

        // Record in action history if available
        try {
            if (window.parent && window.parent.actionHistory) {
                window.parent.actionHistory.record('gallery_imported', {
                    photoCount: galleryData.photos.length,
                    moduleCount: newModules.length,
                    method: selectedMethod
                }, `Imported gallery: ${galleryData.photos.length} photos`);
            }
        } catch (e) {
            console.log('Action history not available:', e.message);
        }

        // Auto-reload parent page after 2 seconds
        setTimeout(() => {
            if (window.parent && window.parent !== window) {
                window.parent.location.reload();
            } else {
                window.location.reload();
            }
        }, 2000);

    } catch (error) {
        console.error('Import error:', error);
        showStatus('Import failed: ' + error.message, 'error');
        importBtn.disabled = false;
        importBtn.textContent = '✨ Import Gallery';
        hideProgress();
    }
}

// ============================================================================
// DATA TRANSFORMATION (Creates modules following pattern-templates.js style)
// ============================================================================

function transformGalleryToModules(galleryData, method) {
    const modules = [];

    switch (method) {
        case 'by-location':
            return createModulesByLocation(galleryData);

        case 'by-day':
            return createModulesByDay(galleryData);

        case 'single-page':
            return createModulesSinglePage(galleryData);

        default:
            return createModulesByLocation(galleryData);
    }
}

function createModulesByLocation(galleryData) {
    const modules = [];
    const photosByLocation = {};

    // Group photos by location
    galleryData.photos.forEach(photo => {
        const location = photo.location || 'Ungrouped';
        if (!photosByLocation[location]) {
            photosByLocation[location] = [];
        }
        photosByLocation[location].push(photo);
    });

    // Create modules for each location
    Object.keys(photosByLocation).forEach(location => {
        // Add location header
        modules.push({
            type: 'text',
            content: `<h2>📍 ${location}</h2>`,
            fontSize: '32px',
            textAlign: 'center'
        });

        // Add photos from this location
        photosByLocation[location].forEach(photo => {
            modules.push(createPhotoModule(photo));
        });

        // Add separator
        modules.push({
            type: 'text',
            content: '<hr style="border: none; border-top: 2px solid #e2e8f0; margin: 40px 0;">',
            fontSize: '16px',
            textAlign: 'center'
        });
    });

    return modules;
}

function createModulesByDay(galleryData) {
    const modules = [];
    const photosByDay = {};

    // Group photos by day
    galleryData.photos.forEach(photo => {
        const day = photo.day || 0;
        if (!photosByDay[day]) {
            photosByDay[day] = [];
        }
        photosByDay[day].push(photo);
    });

    // Create modules for each day
    Object.keys(photosByDay).sort((a, b) => a - b).forEach(day => {
        // Add day header
        modules.push({
            type: 'text',
            content: `<h2>📅 Day ${day}</h2>`,
            fontSize: '32px',
            textAlign: 'center'
        });

        // Add photos from this day
        photosByDay[day].forEach(photo => {
            modules.push(createPhotoModule(photo));
        });

        // Add separator
        modules.push({
            type: 'text',
            content: '<hr style="border: none; border-top: 2px solid #e2e8f0; margin: 40px 0;">',
            fontSize: '16px',
            textAlign: 'center'
        });
    });

    return modules;
}

function createModulesSinglePage(galleryData) {
    const modules = [];

    // Add title
    const title = galleryData.metadata?.title || galleryData.trip?.title || 'Photo Gallery';
    modules.push({
        type: 'text',
        content: `<h1>${title}</h1>`,
        fontSize: '48px',
        textAlign: 'center'
    });

    // Add subtitle if exists
    const subtitle = galleryData.metadata?.subtitle || galleryData.trip?.subtitle;
    if (subtitle) {
        modules.push({
            type: 'text',
            content: `<p style="font-size: 20px; color: #718096;">${subtitle}</p>`,
            fontSize: '20px',
            textAlign: 'center'
        });
    }

    // Add all photos
    galleryData.photos.forEach(photo => {
        modules.push(createPhotoModule(photo));
    });

    return modules;
}

function createPhotoModule(photo) {
    // Create an image module with enhanced metadata
    const imageSrc = photo.localPath || photo.cloudUrl || photo.backupUrl || '../placeholder/placeholder.gif';

    // Build caption with all the rich metadata
    let caption = photo.title || photo.caption || '';

    // Add emoji if exists
    if (photo.emoji) {
        caption = `${photo.emoji} ${caption}`;
    }

    // Add notes as description
    let description = '';
    if (photo.notes) {
        description += `<p style="font-style: italic; color: #718096;">${photo.notes}</p>`;
    }

    // Add back of pic (the fun stuff!)
    if (photo.back_of_pic) {
        description += `<p style="margin-top: 10px; padding: 10px; background: #f7fafc; border-radius: 6px; font-size: 14px;">💭 ${photo.back_of_pic}</p>`;
    }

    // Add location and day badges
    let badges = '';
    if (photo.location) {
        badges += `<span style="display: inline-block; padding: 4px 12px; background: #667eea; color: white; border-radius: 12px; font-size: 12px; margin-right: 8px;">📍 ${photo.location}</span>`;
    }
    if (photo.day) {
        badges += `<span style="display: inline-block; padding: 4px 12px; background: #48bb78; color: white; border-radius: 12px; font-size: 12px; margin-right: 8px;">📅 Day ${photo.day}</span>`;
    }
    if (photo.mood) {
        badges += `<span style="display: inline-block; padding: 4px 12px; background: #ed8936; color: white; border-radius: 12px; font-size: 12px;">😊 ${photo.mood}</span>`;
    }
    if (badges) {
        description += `<div style="margin-top: 10px;">${badges}</div>`;
    }

    // Combine caption and description
    const fullCaption = caption + (description ? '<br>' + description : '');

    return {
        type: 'image',
        src: imageSrc,
        caption: fullCaption,
        sizingMode: 'auto',
        aspectRatio: photo.aspect_ratio || '16:9',
        maxWidth: '100%',
        // Store original gallery metadata for future reference
        _galleryMetadata: {
            favorite: photo.favorite,
            faces: photo.faces,
            subPoints: photo['sub-points'],
            waypointType: photo.waypointType,
            color: photo.color
        }
    };
}

// ============================================================================
// BUILDER DATA ACCESS (Works in iframe context)
// ============================================================================

function getBuilderData() {
    // Get builder data - works in iframe or main window

    // Try parent window first (if in iframe)
    if (window.parent && window.parent !== window) {
        if (window.parent.HTMLModuleBlobber) {
            return window.parent.HTMLModuleBlobber.getData();
        }
    }

    // Fallback: Read from localStorage directly
    const stored = localStorage.getItem('htmlBuilderData');
    if (stored) {
        return JSON.parse(stored);
    }

    // Default empty structure
    return {
        modules: [],
        moduleRegistry: {},
        currentPage: 'index',
        pages: {}
    };
}

function saveBuilderData(data) {
    // Save builder data - works in iframe or main window

    // Save to localStorage (always)
    localStorage.setItem('htmlBuilderData', JSON.stringify(data));

    // Also notify parent if available
    if (window.parent && window.parent !== window) {
        try {
            window.parent.postMessage({
                action: 'builderDataUpdated',
                data: data
            }, '*');
        } catch (e) {
            console.log('Could not notify parent:', e.message);
        }
    }
}

// ============================================================================
// MODULE INSERTION (Following blob-actions.js pattern)
// ============================================================================

function addModulesToBuilder(builderData, newModules) {
    // Get highest current order
    const maxOrder = Math.max(0, ...builderData.modules.map(m => m.order || 0));

    // Add each module with proper ID and order
    newModules.forEach((moduleTemplate, index) => {
        const moduleType = moduleTemplate.type;

        // Generate new ID (same pattern as blob-actions.js)
        const newId = `${moduleType}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        // Create module (merge template data)
        const newModule = {
            ...moduleTemplate,
            id: newId,
            order: maxOrder + index + 1,
            disabledFields: moduleTemplate.disabledFields || []
        };

        // Add to builder data
        builderData.modules.push(newModule);
        builderData.moduleRegistry[newId] = newModule;
    });

    console.log(`✅ Added ${newModules.length} modules to builder`);
}

// ============================================================================
// UI HELPERS
// ============================================================================

function showProgress(percent) {
    const progress = document.getElementById('progress');
    const progressBar = document.getElementById('progressBar');

    progress.classList.add('active');
    progressBar.style.width = percent + '%';
}

function hideProgress() {
    const progress = document.getElementById('progress');
    progress.classList.remove('active');
}

function showStatus(message, type) {
    const statusMessage = document.getElementById('statusMessage');

    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type} active`;
}

console.log('✅ gallery-json-import.js loaded');
console.log('📸 Ready to import ACCID Gallery projects!');
