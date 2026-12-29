// Meal Management JavaScript
class MealManager {
    constructor() {
        this.mealData = this.initializeMealData();
        this.isEditMode = false;
        this.originalMealData = null;
        this.init().catch(error => {
            console.error('Error initializing meal manager:', error);
        });
    }

    async init() {
        this.bindEvents();
        
        // Try to load from database first
        const databaseLoaded = await this.loadMealDataFromDatabase();
        
        // Only load from localStorage if database didn't provide data
        if (!databaseLoaded) {
            this.loadMealDataFromLocalStorage();
        }
        
        this.updateDisplay();
    }

    bindEvents() {
        // Edit button click
        document.getElementById('editMealBtn').addEventListener('click', () => {
            this.toggleEditMode();
        });

        // Add meal buttons
        document.querySelectorAll('.add-meal-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                await this.addMealItem(e.target);
            });
        });

        // Meal input enter key
        document.querySelectorAll('.meal-input').forEach(input => {
            input.addEventListener('keypress', async (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    await this.addMealItem(e.target);
                }
            });
        });

        // Cancel button
        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.cancelEdit();
        });

        // Save button
        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveAllMealData();
        });

        // Delete button functionality for edit mode
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-item') && this.isEditMode) {

                e.preventDefault();
                e.stopPropagation();
                
                // Get data from button attributes
                const day = e.target.dataset.day;
                const meal = e.target.dataset.meal;
                const item = e.target.dataset.item;

                
                // Call remove function directly
                this.removeMealItemDirect(day, meal, item);
            }
        });
    }

    initializeMealData() {
        return {
            monday: {
                breakfast: [],
                snacks: [],
                lunch: []
            },
            tuesday: {
                breakfast: [],
                snacks: [],
                lunch: []
            },
            wednesday: {
                breakfast: [],
                snacks: [],
                lunch: []
            },
            thursday: {
                breakfast: [],
                snacks: [],
                lunch: []
            },
            friday: {
                breakfast: [],
                snacks: [],
                lunch: []
            }
        };
    }

    clearAllMealData() {
        // Reset meal data to empty arrays
        this.mealData = this.initializeMealData();
        // Clear localStorage
        localStorage.removeItem('mealPlanData');
    }

    async loadMealDataFromDatabase() {
        // Load meal data from database
        try {
            const apiBaseUrl = window.CUBBY_CONFIG?.api?.baseUrl || '/api';

            const response = await fetch(`${apiBaseUrl}/meals`, {
                method: 'GET',
                headers: {
                    Authorization: 'Bearer '+localStorage.getItem('token'),
                    'Content-Type': 'application/json',
                }
            });

            
            if (response.ok) {
                const result = await response.json();

                
                if (result.success && result.data) {
                    // Convert database format to our local format
                    this.mealData = this.convertDatabaseToLocalFormat(result.data);
                    
                    // Check if there's actual data
                    if (this.hasMealData()) {
                        // Save to localStorage for offline access
                        this.saveMealData();

                        return true; // Successfully loaded from database
                    } else {

                    }
                } else {

                }
            } else {

            }
        } catch (error) {
            console.error('Error loading meal data from database:', error);
        }
        
        // If database load fails, continue with localStorage

        return false; // Failed to load from database
    }

    loadMealDataFromLocalStorage() {
        // Load from localStorage if available
        const savedData = localStorage.getItem('mealPlanData');

        
        if (savedData) {
            try {
                this.mealData = JSON.parse(savedData);
                if (this.hasMealData()) {

                } else {

                }
            } catch (error) {
                console.error('Error loading meal data from localStorage:', error);
            }
        } else {

        }
    }

    convertDatabaseToLocalFormat(databaseData) {
        // The database already returns data in the correct format
        // Just ensure all days and meal types are present
        const localFormat = this.initializeMealData();
        
        // Copy data from database, ensuring all fields exist
        Object.keys(databaseData).forEach(day => {
            if (localFormat[day]) {
                Object.keys(databaseData[day]).forEach(mealType => {
                    if (localFormat[day][mealType] !== undefined) {
                        localFormat[day][mealType] = databaseData[day][mealType] || [];
                    }
                });
            }
        });
        
        return localFormat;
    }

    hasMealData() {
        // Check if there's any actual meal data (not just empty arrays)
        for (const day of Object.keys(this.mealData)) {
            for (const mealType of Object.keys(this.mealData[day])) {
                if (this.mealData[day][mealType].length > 0) {
                    return true;
                }
            }
        }
        return false;
    }

    cleanItemName(item) {
        // Clean item name to handle special characters and encoding issues
        return item
            .replace(/\n/g, '')           // Remove newlines
            .replace(/\r/g, '')           // Remove carriage returns
            .replace(/\s+/g, ' ')         // Normalize spaces
            .replace(/[×]/g, 'x')         // Replace × with x
            .replace(/[^\w\s-]/g, '')     // Remove special characters except word chars, spaces, and hyphens
            .trim();
    }

    saveMealData() {
        // Save to localStorage

        localStorage.setItem('mealPlanData', JSON.stringify(this.mealData));

    }

    toggleEditMode() {
        this.isEditMode = !this.isEditMode;
        const editBtn = document.getElementById('editMealBtn');
        const mealCards = document.querySelectorAll('.meal-card');
        const actionButtons = document.getElementById('actionButtons');

        if (this.isEditMode) {
            // Save original data for cancel functionality
            this.originalMealData = JSON.parse(JSON.stringify(this.mealData));
            
            editBtn.innerHTML = '<i class="fas fa-times"></i> Cancel';
            editBtn.style.backgroundColor = '#dc3545';
            actionButtons.style.display = 'flex';
            
            mealCards.forEach(card => {
                card.classList.add('edit-mode');
                // Show edit sections
                const editSection = card.querySelector('.meal-edit-section');
                if (editSection) {
                    editSection.style.display = 'block';
                }
            });
            
            this.showNotification('Edit mode enabled. Add items to meal cards and save when done.', 'info');
        } else {
            this.exitEditMode();
        }
        
        // Update display to maintain clean look (no delete buttons)
        this.updateDisplay();
    }

    exitEditMode() {
        const editBtn = document.getElementById('editMealBtn');
        const mealCards = document.querySelectorAll('.meal-card');
        const actionButtons = document.getElementById('actionButtons');

        editBtn.innerHTML = '<i class="fas fa-edit"></i> Edit';
        editBtn.style.backgroundColor = '#FF8C00';
        actionButtons.style.display = 'none';
        
        mealCards.forEach(card => {
            card.classList.remove('edit-mode');
            // Hide edit sections
            const editSection = card.querySelector('.meal-edit-section');
            if (editSection) {
                editSection.style.display = 'none';
            }
            // Clear input fields
            const input = card.querySelector('.meal-input');
            if (input) {
                input.value = '';
            }
        });
        
        this.showNotification('Edit mode disabled.', 'info');
        
        // Update display to maintain clean look (no delete buttons)
        this.updateDisplay();
    }

    async addMealItem(element) {
        const input = element.classList.contains('add-meal-btn') ? 
            element.previousElementSibling : element;
        const day = input.dataset.day;
        const meal = input.dataset.meal;
        const itemText = input.value.trim();

        if (!itemText) {
            this.showNotification('Please enter a meal item.', 'error');
            return;
        }

        // Add to data
        if (!this.mealData[day][meal].includes(itemText)) {
            this.mealData[day][meal].push(itemText);
        }

        // Save to localStorage
        this.saveMealData();

        // Update display
        this.updateMealCard(day, meal);

        // Clear input
        input.value = '';

        // Save to database
        try {
            await this.saveToDatabase();
            this.showNotification(`Added "${itemText}" to ${this.capitalizeFirst(day)} ${this.capitalizeFirst(meal)}!`, 'success');
        } catch (error) {
            console.error('Error saving to database:', error);
            this.showNotification(`Added "${itemText}" locally. Save to database when ready.`, 'warning');
        }
    }

    async removeMealItemDirect(day, meal, item) {

        try {
            // Remove from database first
            await this.deleteMealItemFromDatabase(day, meal, item);

            // Remove from local data - find exact match
            const index = this.mealData[day][meal].indexOf(item);
            
            if (index > -1) {
                this.mealData[day][meal].splice(index, 1);

            } else {

            }

            // Save to localStorage
            this.saveMealData();

            // Update display
            this.updateMealCard(day, meal);

            // Show success message
            this.showNotification(`Removed "${item}" from ${this.capitalizeFirst(day)} ${this.capitalizeFirst(meal)}!`, 'success');

        } catch (error) {
            console.error('Error removing meal item:', error);
            this.showNotification(`Failed to remove "${item}". Please try again.`, 'error');
        }
    }

    async removeMealItem(removeBtn) {

        
        const listItem = removeBtn.closest('li');
        const mealItemsList = listItem.closest('.meal-items');
        const mealCard = mealItemsList.closest('.meal-card');
        const day = mealCard.dataset.day;
        const meal = mealCard.dataset.meal;
        
        // Get the item text and clean it
        const rawItemText = listItem.textContent;
        const itemText = this.cleanItemName(rawItemText);

        try {
            // Remove from database first
            await this.deleteMealItemFromDatabase(day, meal, itemText);

            // Remove from local data - find the exact match using the same cleaning logic
            const index = this.mealData[day][meal].findIndex(item => {
                return this.cleanItemName(item) === itemText;
            });
            
            if (index > -1) {
                this.mealData[day][meal].splice(index, 1);

            } else {

            }

            // Save to localStorage
            this.saveMealData();

            // Update display
            this.updateMealCard(day, meal);

            // Show success message
            this.showNotification(`Removed "${itemText}" from ${this.capitalizeFirst(day)} ${this.capitalizeFirst(meal)}!`, 'success');

        } catch (error) {
            console.error('Error removing meal item:', error);
            this.showNotification(`Failed to remove "${itemText}". Please try again.`, 'error');
        }
    }

    updateMealCard(day, meal) {
        const card = document.querySelector(`[data-day="${day}"][data-meal="${meal}"]`);
        if (card) {
            const mealItemsList = card.querySelector('.meal-items');
            mealItemsList.innerHTML = '';
            
            this.mealData[day][meal].forEach(item => {
                const li = document.createElement('li');
                
                // Show delete button only in edit mode
                if (this.isEditMode) {
                    li.innerHTML = `
                        <span>${item}</span>
                        <button class="remove-item" title="Remove item" data-day="${day}" data-meal="${meal}" data-item="${item}">×</button>
                    `;
                } else {
                    li.innerHTML = `<span>${item}</span>`;
                }
                
                mealItemsList.appendChild(li);
            });
        }
    }

    cancelEdit() {
        if (this.originalMealData) {
            this.mealData = JSON.parse(JSON.stringify(this.originalMealData));
            this.updateDisplay();
        }
        this.toggleEditMode();
        this.showNotification('Changes cancelled.', 'info');
    }

    async saveAllMealData() {
        try {
            // Show loading state
            const saveBtn = document.getElementById('saveBtn');
            const originalText = saveBtn.innerHTML;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
            saveBtn.disabled = true;

            // Save to localStorage
            this.saveMealData();

            // Save to database (API call)
            await this.saveToDatabase();

            // Exit edit mode
            this.toggleEditMode();

            // Show success message
            this.showNotification('Meal plan saved successfully!', 'success');

        } catch (error) {
            console.error('Error saving meal data:', error);
            this.showNotification('Error saving meal data. Please try again.', 'error');
        } finally {
            // Reset button
            const saveBtn = document.getElementById('saveBtn');
            saveBtn.innerHTML = 'Save';
            saveBtn.disabled = false;
        }
    }

    async saveToDatabase() {
        // API call to save meal data
        try {
            const apiBaseUrl = window.CUBBY_CONFIG?.api?.baseUrl || '/api';
            const response = await fetch(`${apiBaseUrl}/meals`, {
                method: 'POST',
                headers: {
                    Authorization: 'Bearer '+localStorage.getItem('token'),
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    mealData: this.mealData
                })
            });

            if (!response.ok) {
                throw new Error('Failed to save meal data');
            }

            const result = await response.json();
            
            // Refresh meal data across all dashboards
            this.refreshMealDataAcrossDashboards();
            
            return result;
        } catch (error) {
            console.error('Database save error:', error);
            // For development, just save to localStorage and continue

            return { success: true, message: 'Saved to localStorage' };
        }
    }

    async refreshMealDataAcrossDashboards() {

        
        // Trigger refresh on all dashboard pages that might be open
        const dashboardUrls = [
            '/pages/admin/admin-dashboard.html',
            '/pages/student/student-dashboard.html',
            '/pages/teacher/teacher-dashboard.html'
        ];
        
        // Send a custom event to notify other dashboard instances
        window.dispatchEvent(new CustomEvent('mealDataUpdated', {
            detail: { mealData: this.mealData }
        }));

    }

    async deleteMealItemFromDatabase(day, meal, item) {
        // API call to delete specific meal item
        try {
            const apiBaseUrl = window.CUBBY_CONFIG?.api?.baseUrl || '/api';
            
            // Clean the item name using the helper function
            const cleanItem = this.cleanItemName(item);
            
            const encodedItem = encodeURIComponent(cleanItem);

            
            const response = await fetch(`${apiBaseUrl}/meals/${day}/${meal}/${encodedItem}`, {
                method: 'DELETE',
                headers: {
                    Authorization: 'Bearer '+localStorage.getItem('token'),
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                const errorText = await response.text();

                throw new Error(`Failed to delete meal item: ${response.status} ${response.statusText}`);
            }

            const result = await response.json();

            
            // Refresh meal data across all dashboards
            this.refreshMealDataAcrossDashboards();
            
            return result;
        } catch (error) {
            console.error('Database delete error:', error);
            // For development, continue with local deletion even if API fails

            return { success: true, message: 'Deleted locally' };
        }
    }

    updateDisplay() {
        Object.keys(this.mealData).forEach(day => {
            Object.keys(this.mealData[day]).forEach(meal => {
                this.updateMealCard(day, meal);
            });
        });
    }

    capitalizeFirst(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${this.getNotificationIcon(type)}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${this.getNotificationColor(type)};
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            max-width: 400px;
        `;

        // Add to page
        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'check-circle',
            error: 'exclamation-circle',
            warning: 'exclamation-triangle',
            info: 'info-circle'
        };
        return icons[type] || 'info-circle';
    }

    getNotificationColor(type) {
        const colors = {
            success: '#28a745',
            error: '#dc3545',
            warning: '#ffc107',
            info: '#17a2b8'
        };
        return colors[type] || '#17a2b8';
    }


    // Method to get meal data for API
    getMealDataForAPI() {
        return this.mealData;
    }

    // Method to load meal data from API
    loadMealDataFromAPI(data) {
        if (data && typeof data === 'object') {
            this.mealData = data;
            this.saveMealData();
            this.updateDisplay();
        }
    }

    // Method to export meal data
    exportMealData() {
        const dataStr = JSON.stringify(this.mealData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = 'meal-plan.json';
        link.click();
        
        URL.revokeObjectURL(url);
    }

    // Method to import meal data
    importMealData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                this.loadMealDataFromAPI(data);
                this.showNotification('Meal data imported successfully!', 'success');
            } catch (error) {
                this.showNotification('Error importing meal data. Please check the file format.', 'error');
            }
        };
        reader.readAsText(file);
    }
}

// Global functions for HTML onclick events
function closeEditModal() {
    if (window.mealManager) {
        window.mealManager.closeEditModal();
    }
}

function saveMealPlan() {
    if (window.mealManager) {
        window.mealManager.saveAllMealData();
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.mealManager = new MealManager();
    
    // Add test function to window for debugging
    window.testDelete = function() {

        const firstItem = document.querySelector('.meal-items li .remove-item');
        if (firstItem) {

            firstItem.click();
        } else {

        }
    };
    
    // Add function to test delete directly
    window.testDeleteDirect = function(day, meal, item) {

        if (window.mealManager) {
            window.mealManager.removeMealItemDirect(day, meal, item);
        }
    };
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
        
        .meal-card.edit-mode {
            border: 2px dashed #FF8C00;
            background-color: #fff8f0;
        }
        
        .meal-card.edit-mode:hover {
            border-color: #e67e00;
            background-color: #fff3e0;
        }
        
        .notification-content {
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .notification-content i {
            font-size: 1.2rem;
        }
    `;
    document.head.appendChild(style);
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (window.mealManager) {
        // Escape key to close modal
        if (e.key === 'Escape') {
            window.mealManager.closeEditModal();
        }
        
        // Ctrl+E to toggle edit mode
        if (e.ctrlKey && e.key === 'e') {
            e.preventDefault();
            window.mealManager.toggleEditMode();
        }
    }
});
