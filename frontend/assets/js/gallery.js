const API_BASE = window.API_BASE_URL || window.location.origin;

let allMediaData = [];
let currentFolderFiles = [];

async function loadGallery() {
    const contentEl = document.getElementById('galleryContent');
    
    try {
        const response = await fetch(`${API_BASE}/api/media?view=folders`, {headers:{Authorization:'Bearer '+localStorage.getItem('token')}});
        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message || 'Failed to load gallery');
        }
        
        allMediaData = result.data;
        
        if (result.data.length === 0) {
            contentEl.innerHTML = `
                <div class="gallery-header">
                    <a href="${dashboardPage}" class="back-button" title="Back to Dashboard">
                        <i class="fas fa-arrow-left"></i>
                    </a>
                    <h1>Media Gallery</h1>
                </div>
                <div class="empty-state">
                    <i class="fas fa-images"></i>
                    <h3>No media available</h3>
                    <p>The gallery is empty. Check back later for photos and videos!</p>
                </div>
            `;
            return;
        }
        
        contentEl.innerHTML = `
            <div class="gallery-header">
                <a href="${dashboardPage}" class="back-button" title="Back to Dashboard">
                    <i class="fas fa-arrow-left"></i>
                </a>
                <h1>Media Gallery</h1>
            </div>
            ${renderFolderView(result.data)}`;
        
    } catch (error) {
        console.error('Error loading gallery:', error);
        contentEl.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-triangle"></i>
                <h3>Error loading gallery</h3>
                <p>Unable to load media. Please try again later.</p>
            </div>
        `;
    }
}

function renderFolderView(mediaData) {
    let foldersHtml = '';

    // Create a folder for each media collection (using the admin's media name)
    mediaData.forEach(collection => {
        const totalFiles = (collection.rootFiles ? collection.rootFiles.length : 0) + 
                         Object.values(collection.folders).reduce((sum, files) => sum + files.length, 0);
        
        if (totalFiles > 0) {
            // Get the first image file as cover photo
            const coverPhoto = getFirstImageFile(collection);
            
            foldersHtml += `
                <div class="folder-card" onclick="openCollection(${galleryArg(collection._id)}, ${galleryArg(collection.title)})">
                    <div class="folder-cover">
                        ${coverPhoto ? 
                            `<img src="${galleryEscape(coverPhoto.url)}" alt="${galleryEscape(collection.title)}" class="cover-image" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                             <div class="folder-icon-fallback" style="display: none;">
                                 <i class="fas fa-folder"></i>
                             </div>` :
                            `<div class="folder-icon-fallback">
                                 <i class="fas fa-folder"></i>
                             </div>`
                        }
                        <div class="folder-overlay">
                            <i class="fas fa-folder-open"></i>
                        </div>
                    </div>
                    <div class="folder-info">
                        <div class="folder-name">${galleryEscape(collection.title)}</div>
                        <div class="folder-meta">
                            <span>${totalFiles} files</span>
                            <span class="folder-count">${totalFiles}</span>
                        </div>
                        <div class="folder-description">${galleryEscape(collection.description || 'No description')}</div>
                    </div>
                </div>
            `;
        }
    });

    return `
        <div class="media-collection">
            <div class="collection-header">
                <h2 class="collection-title">Media Collections</h2>
                <span class="collection-date">${mediaData.length} collections</span>
            </div>
            <div class="collection-description">Click on any collection to view and download its contents</div>
            <div class="folders-container">
                <div class="media-grid">
                    ${foldersHtml}
                </div>
            </div>
        </div>
    `;
}

function getFirstImageFile(collection) {
    // First check root files for images
    if (collection.rootFiles && collection.rootFiles.length > 0) {
        const firstImage = collection.rootFiles.find(file => 
            file.kind === 'image' || (file.mimeType && file.mimeType.startsWith('image'))
        );
        if (firstImage) return firstImage;
    }
    
    // Then check folder files for images
    for (const folderPath of Object.keys(collection.folders)) {
        const files = collection.folders[folderPath];
        const firstImage = files.find(file => 
            file.kind === 'image' || (file.mimeType && file.mimeType.startsWith('image'))
        );
        if (firstImage) return firstImage;
    }
    
    return null;
}

function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function truncateFilename(filename) {
    if (filename.length <= 20) return filename;
    return filename.substring(0, 17) + '...';
}

function downloadMedia(url, filename, event) {
    event?.stopPropagation();
    
    // Create a temporary link element
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    
    // Trigger download
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function openCollection(collectionId, collectionName) {
    // Find the specific collection
    const collection = allMediaData.find(c => c._id === collectionId);
    if (!collection) {
        alert('Collection not found');
        return;
    }

    // Collect all files from the collection
    currentFolderFiles = [];
    
    // Add root files
    if (collection.rootFiles && collection.rootFiles.length > 0) {
        currentFolderFiles.push(...collection.rootFiles);
    }
    
    // Add files from all folders
    Object.values(collection.folders).forEach(folderFiles => {
        currentFolderFiles.push(...folderFiles);
    });

    // Update modal title
    document.getElementById('folderTitle').textContent = collectionName;

    // Update description panel
    const descriptionEl = document.getElementById('collectionDescription');
    if (collection.description) {
        descriptionEl.textContent = collection.description;
    } else {
        descriptionEl.textContent = 'No description available for this collection.';
    }

    // Render collection contents - single flat grid without section headers
    const contentsEl = document.getElementById('folderContents');
    if (currentFolderFiles.length === 0) {
        contentsEl.innerHTML = `
            <div class="collection-info-header">
                <h3 class="collection-info-title">${galleryEscape(collectionName)}</h3>
                <p class="collection-info-description">${galleryEscape(collection.description || 'No description available')}</p>
            </div>
            <div class="empty-state">
                <i class="fas fa-folder-open"></i>
                <h3>Empty Collection</h3>
                <p>This collection contains no files.</p>
            </div>
        `;
    } else {
        // Combine all files into single flat grid with collection info at top
        let contentsHtml = `
            <div class="collection-info-header">
                <h3 class="collection-info-title">${galleryEscape(collectionName)}</h3>
                <p class="collection-info-description">${galleryEscape(collection.description || 'No description available')}</p>
            </div>
            <div class="folder-contents-grid">`;
        
        // Add root files
        if (collection.rootFiles && collection.rootFiles.length > 0) {
            contentsHtml += collection.rootFiles.map(renderMediaItem).join('');
        }
        
        // Add folder files
        Object.keys(collection.folders).forEach(folderPath => {
            const files = collection.folders[folderPath];
            contentsHtml += files.map(renderMediaItem).join('');
        });
        
        contentsHtml += `</div>`;
        contentsEl.innerHTML = contentsHtml;
    }

    // Show modal
    document.getElementById('folderModal').style.display = 'flex';
}

function closeFolderModal() {
    document.getElementById('folderModal').style.display = 'none';
    currentFolderFiles = [];
}

function downloadAllFromFolder() {
    if (currentFolderFiles.length === 0) {
        alert('No files to download');
        return;
    }

    // Download all files in the folder
    currentFolderFiles.forEach((file, index) => {
        setTimeout(() => {
            downloadMedia(file.url, file.filename);
        }, index * 500); // Stagger downloads to avoid browser blocking
    });

    alert(`Starting download of ${currentFolderFiles.length} files...`);
}


// Close modal when clicking outside
document.addEventListener('click', function(event) {
    const modal = document.getElementById('folderModal');
    if (event.target === modal) {
        closeFolderModal();
    }
});
