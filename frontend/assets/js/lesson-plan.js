// Lesson Plan Management System

class LessonPlanManager {
    constructor() {
        // Always start from the current local week's Monday to avoid drift after refresh
        this.currentWeek = this.getStartOfWeek(this.getTodayLocal());
        this.lessons = {};
        this.currentModal = null;
        this.editingLessonId = null;
        this.apiBase = this.getApiBaseUrl();
        this.init();
    }

    getApiBaseUrl() {
        // Check for CUBBY_CONFIG first, then fallback to default
        if (window.CUBBY_CONFIG && window.CUBBY_CONFIG.api && window.CUBBY_CONFIG.api.baseUrl) {
            return `${window.CUBBY_CONFIG.api.baseUrl}/lesson-plans`;
        }
        // Fallback to localhost
        return window.location.origin + '/api/lesson-plans';
    }

    async init() {
        this.setupEventListeners();
        this.renderWeekView();
        await this.loadLessons();
        
        // Set up automatic refresh every 30 seconds
        this.startAutoRefresh();
        
        // Listen for custom events from other pages
        window.addEventListener('lessonPlanUpdated', () => {
            this.loadLessons();
        });
    }

    startAutoRefresh() {
        // Refresh lesson data every 30 seconds
        this.refreshInterval = setInterval(() => {
            this.loadLessons();
        }, 30000); // 30 seconds
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
    }

    // Cleanup on page unload
    destroy() {
        this.stopAutoRefresh();
    }

    // API Methods
    async makeApiCall(endpoint, method = 'GET', data = null) {
        try {
            const token = localStorage.getItem('token');
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...(token && { 'Authorization': `Bearer ${token}` })
                }
            };

            if (data && (method === 'POST' || method === 'PUT')) {
                options.body = JSON.stringify(data);
            }

            const response = await fetch(endpoint, options);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'API call failed');
            }

            return result;
        } catch (error) {
            console.error('API call error:', error);
            this.showNotification(error.message || 'An error occurred', 'error');
            throw error;
        }
    }

    async loadLessons(showLoading = false) {
        try {
            if (showLoading) {
                this.showLoadingState();
            }
            
            const weekOf = this.getLocalDateString(this.getStartOfWeek(this.currentWeek));

            
            const response = await this.makeApiCall(`${this.apiBase}/week?weekOf=${weekOf}`);

            
            if (response.success) {
                this.lessons = response.data || {};

                this.renderLessons();
                
                if (showLoading) {
                    this.hideLoadingState();
                }
            } else {
                console.warn('API returned success: false', response);
                // Still try to render even if success is false
                this.lessons = response.data || {};
                this.renderLessons();
            }
        } catch (error) {
            console.error('Failed to load lessons:', error);

            if (showLoading) {
                this.hideLoadingState();
            }
        }
    }

    showLoadingState() {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        const sessions = ['morning', 'afternoon'];

        days.forEach(day => {
            sessions.forEach(session => {
                const sessionElement = document.querySelector(`[data-day="${day}"] .session[data-session="${session}"] .lessons-list`);
                if (sessionElement) {
                    sessionElement.innerHTML = `
                        <div class="loading-state">
                            <i class="fas fa-spinner fa-spin"></i>
                            <p>Loading...</p>
                        </div>
                    `;
                }
            });
        });
    }

    hideLoadingState() {
        // Loading state will be replaced by actual content in renderLessons()
    }

    setupEventListeners() {
        // Week navigation
        document.getElementById('prevWeek').addEventListener('click', async () => {
            this.currentWeek.setDate(this.currentWeek.getDate() - 7);
            this.renderWeekView();
            await this.loadLessons(true);
        });

        document.getElementById('nextWeek').addEventListener('click', async () => {
            this.currentWeek.setDate(this.currentWeek.getDate() + 7);
            this.renderWeekView();
            await this.loadLessons(true);
        });

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => this.closeModal());
        });

        // Modal overlay clicks
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal();
                }
            });
        });

        // Header add lesson button
        const addLessonBtn = document.getElementById('addLessonBtn');
        if (addLessonBtn) {
            addLessonBtn.addEventListener('click', () => {
                // Open modal for multi-day/session selection
                this.openLessonModal();
            });
        }

        // Form submissions
        document.getElementById('lessonForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.saveLessonFromForm();
        });

        // Cancel button
        const cancelBtn = document.getElementById('cancelBtn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.closeModal();
            });
        }

        // Quick actions
        const quickLessonBtn = document.getElementById('addQuickLesson');
        if (quickLessonBtn) {
            quickLessonBtn.addEventListener('click', () => {
                this.openQuickLessonModal();
            });
        }

        const exportWeekBtn = document.getElementById('exportWeek');
        if (exportWeekBtn) {
            exportWeekBtn.addEventListener('click', () => {
                this.exportWeekData();
            });
        }
    }

    renderWeekView() {
        const startOfWeek = this.getStartOfWeek(this.currentWeek);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 4); // Friday

        document.getElementById('currentWeek').textContent = `Week of ${this.formatDate(startOfWeek)}`;
        document.getElementById('weekRange').textContent = 
            `${this.formatDate(startOfWeek)} - ${this.formatDate(endOfWeek)}`;

        // Update day cards with current dates
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        days.forEach((day, index) => {
            const currentDate = new Date(startOfWeek);
            currentDate.setDate(startOfWeek.getDate() + index);
            
            const dayCard = document.querySelector(`[data-day="${day}"]`);
            if (dayCard) {
                const dateElement = dayCard.querySelector('.date');
                if (dateElement) {
                    dateElement.textContent = this.formatDate(currentDate, 'short');
                }
            }
        });
    }

    renderLessons() {
        const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
        const sessions = ['morning', 'afternoon'];

        days.forEach(day => {
            sessions.forEach(session => {
                const sessionElement = document.querySelector(`[data-day="${day}"] .session[data-session="${session}"] .lessons-list`);
                if (!sessionElement) return;

                const sessionLessons = this.lessons[day]?.[session] || [];
                this.renderSessionLessons(sessionElement, sessionLessons, day, session);
            });
        });
    }

    renderSessionLessons(container, lessons, day, session) {
        if (lessons.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-calendar-plus"></i>
                    <p>No lessons planned</p>
                    <button class="btn btn-sm btn-outline" onclick="lessonPlan.openLessonModal('${day}', '${session}')" title="Add Lesson">
                        <i class="fas fa-plus"></i> Add Lesson
                    </button>
                </div>
            `;
            return;
        }

        container.innerHTML = lessons.map(lesson => `
            <div class="lesson-item" data-subject="${lesson.subject}" data-lesson-id="${lesson._id}">
                <div class="lesson-header">
                    <h5 class="lesson-title">${lesson.title}</h5>
                    <span class="lesson-subject" data-subject="${lesson.subject}">${lesson.subject}</span>
                </div>
                <div class="lesson-actions">
                    <button class="lesson-action-btn edit-btn" onclick="lessonPlan.editLesson('${lesson._id}', '${day}', '${session}')" title="Edit Lesson">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="lesson-action-btn delete-btn" onclick="lessonPlan.deleteLesson('${lesson._id}', '${day}', '${session}')" title="Delete Lesson">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    openLessonModal(day = null, session = null, lessonData = null) {
        const modal = document.getElementById('lessonModal');
        const form = document.getElementById('lessonForm');
        const modalTitle = modal.querySelector('.modal-header h3');
        
        this.currentModal = { day, session };
        this.editingLessonId = lessonData ? lessonData._id : null;

        // Update modal title
        if (lessonData) {
            modalTitle.textContent = 'Edit Lesson';
        } else if (day && session) {
            modalTitle.textContent = `Add New Lesson - ${this.capitalize(day)}`;
        } else {
            modalTitle.textContent = 'Add New Lesson';
        }

        // Show/hide day selection based on context
        const daySelection = document.querySelector('.day-selection');
        if (lessonData || day) {
            // Hide day selection for editing or specific day context
            daySelection.style.display = 'none';
        } else {
            // Show day selection for general add
            daySelection.style.display = 'flex';
        }

        // Clear all form fields first
        form.reset();

        // Populate form
        if (lessonData) {
            // For editing, populate the appropriate session fields
            if (lessonData.session === 'morning') {
                document.getElementById('morningSubject').value = lessonData.subject;
                document.getElementById('morningTitle').value = lessonData.title;
            } else {
                document.getElementById('afternoonSubject').value = lessonData.subject;
                document.getElementById('afternoonTitle').value = lessonData.title;
            }
            
            // Set day checkboxes for editing (disabled)
            document.querySelectorAll('.day-selection input[type="checkbox"]').forEach(cb => {
                cb.checked = cb.value === lessonData.day;
                cb.disabled = true;
            });
        } else {
            // Enable all checkboxes for new lessons
            document.querySelectorAll('.day-selection input[type="checkbox"]').forEach(cb => {
                cb.disabled = false;
            });
            
            // Pre-select the clicked day if specified
            if (day) {
                const dayCheckbox = document.querySelector(`input[name="selectedDays"][value="${day}"]`);
                if (dayCheckbox) dayCheckbox.checked = true;
            }
        }

        modal.classList.add('active');
        
        // Focus on the first available input
        const firstInput = form.querySelector('input:not([type="checkbox"]):not([type="hidden"]), select');
        if (firstInput) firstInput.focus();
    }

    closeModal() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
        this.currentModal = null;
        this.editingLessonId = null;
    }

    async saveLessonFromForm() {
        const form = document.getElementById('lessonForm');
        const submitBtn = document.getElementById('submitBtn');
        const selectedDays = [];
        const lessonsToCreate = [];
        
        // Disable submit button during save
        const originalBtnText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
        
        try {
            // Get selected days
            const dayCheckboxes = document.querySelectorAll('input[name="selectedDays"]:checked');
            dayCheckboxes.forEach(checkbox => {
                selectedDays.push(checkbox.value);
            });

            // For editing or specific day context, use the current modal context
            if (this.editingLessonId || this.currentModal.day) {
                selectedDays.length = 0; // Clear array
                selectedDays.push(this.currentModal.day);
            }

            // Get morning session data
            const morningSubject = document.getElementById('morningSubject').value;
            const morningTitle = document.getElementById('morningTitle').value;
            
            // Get afternoon session data
            const afternoonSubject = document.getElementById('afternoonSubject').value;
            const afternoonTitle = document.getElementById('afternoonTitle').value;

            // Validate that at least one session has both subject and title
            const hasMorningLesson = morningSubject && morningTitle;
            const hasAfternoonLesson = afternoonSubject && afternoonTitle;

            if (!hasMorningLesson && !hasAfternoonLesson) {
                this.showNotification('Please fill in at least one session with both subject and title.', 'error');
                return;
            }

            if (selectedDays.length === 0) {
                this.showNotification('Please select at least one day.', 'error');
                return;
            }

            if (this.editingLessonId) {
                // Update existing lesson
                let lessonData;
                if (this.currentModal.session === 'morning') {
                    lessonData = { title: morningTitle, subject: morningSubject };
                } else {
                    lessonData = { title: afternoonTitle, subject: afternoonSubject };
                }

                const response = await this.makeApiCall(`${this.apiBase}/${this.editingLessonId}`, 'PUT', lessonData);

                
                if (response.success) {
                    this.showNotification('Lesson updated successfully!', 'success');
                } else {
                    this.showNotification('Failed to update lesson: ' + (response.message || 'Unknown error'), 'error');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnText;
                    return;
                }
            } else {
                // Create new lessons for each selected day and session combination
                selectedDays.forEach(day => {
                    if (hasMorningLesson) {
                        lessonsToCreate.push({
                            title: morningTitle,
                            subject: morningSubject,
                            day,
                            session: 'morning',
                            weekOf: this.getLocalDateString(this.getStartOfWeek(this.currentWeek))
                        });
                    }
                    if (hasAfternoonLesson) {
                        lessonsToCreate.push({
                            title: afternoonTitle,
                            subject: afternoonSubject,
                            day,
                            session: 'afternoon',
                            weekOf: this.getLocalDateString(this.getStartOfWeek(this.currentWeek))
                        });
                    }
                });

                const promises = lessonsToCreate.map(lessonData => 
                    this.makeApiCall(this.apiBase, 'POST', lessonData)
                );

                const results = await Promise.all(promises);

                
                const successCount = results.filter(r => r.success).length;
                const totalLessons = lessonsToCreate.length;
                
                if (successCount === totalLessons) {
                    this.showNotification(`${totalLessons} lesson${totalLessons > 1 ? 's' : ''} created successfully!`, 'success');
                } else if (successCount > 0) {
                    this.showNotification(`${successCount}/${totalLessons} lessons created successfully.`, 'warning');
                } else {
                    this.showNotification('Failed to create lessons. Please try again.', 'error');
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnText;
                    return;
                }
            }

            this.closeModal();
            await this.loadLessons();
            
            // Dispatch custom event for other pages to listen
            window.dispatchEvent(new CustomEvent('lessonPlanUpdated', { 
                detail: { week: this.getStartOfWeek(this.currentWeek) }
            }));
            
        } catch (error) {
            console.error('Save lesson error:', error);
            this.showNotification('Error saving lesson: ' + error.message, 'error');
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnText;
        } finally {
            // Reset button state
            setTimeout(() => {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }, 1000);
        }
    }

    showQuickAddModal() {
        this.showNotification('Please select a specific day and session to add a lesson.', 'info');
    }

    async editLesson(lessonId, day, session) {
        try {
            const response = await this.makeApiCall(`${this.apiBase}/${lessonId}`);
            if (response.success) {
                const lesson = response.data;
                this.openLessonModal(day, session, lesson);
            }
        } catch (error) {
            console.error('Edit lesson error:', error);
        }
    }

    async viewLesson(lessonId, day, session) {
        try {
            const response = await this.makeApiCall(`${this.apiBase}/${lessonId}`);
            if (response.success) {
                const lesson = response.data;
                this.showLessonDetails(lesson, day, session);
            }
        } catch (error) {
            console.error('View lesson error:', error);
        }
    }

    async deleteLesson(lessonId, day, session) {
        if (confirm('Are you sure you want to delete this lesson?')) {
            try {
                const response = await this.makeApiCall(`${this.apiBase}/${lessonId}`, 'DELETE');
                if (response.success) {
                    await this.loadLessons();
                    this.showNotification('Lesson deleted successfully!', 'success');
                    
                    // Dispatch custom event for other pages to listen
                    window.dispatchEvent(new CustomEvent('lessonPlanUpdated', { 
                        detail: { week: this.getStartOfWeek(this.currentWeek) }
                    }));
                }
            } catch (error) {
                console.error('Delete lesson error:', error);
            }
        }
    }

    showLessonDetails(lesson, day, session) {
        const modal = document.getElementById('viewLessonModal');
        if (!modal) {
            // Create view modal dynamically
            this.createViewModal();
            return this.showLessonDetails(lesson, day, session);
        }

        // Populate modal content
        document.getElementById('viewLessonTitle').textContent = lesson.title;
        document.getElementById('viewLessonSubject').textContent = lesson.subject;
        document.getElementById('viewLessonTime').textContent = `${lesson.startTime} - ${lesson.endTime} (${lesson.duration}min)`;
        document.getElementById('viewLessonDay').textContent = `${this.capitalize(day)}, ${this.capitalize(session)}`;
        document.getElementById('viewLessonObjectives').textContent = lesson.objectives;
        document.getElementById('viewLessonMaterials').textContent = lesson.materials || 'Not specified';
        document.getElementById('viewLessonNotes').textContent = lesson.notes || 'No additional notes';
        document.getElementById('viewLessonActivities').textContent = lesson.activities || 'No activities specified';

        modal.classList.add('active');
    }

    createViewModal() {
        const modalHTML = `
            <div id="viewLessonModal" class="modal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h3>Lesson Details</h3>
                        <button type="button" class="modal-close">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div style="padding: 0 24px 24px 24px;">
                        <div style="margin-bottom: 20px;">
                            <h4 id="viewLessonTitle" style="font-size: 20px; margin: 0 0 8px 0; color: var(--brand);"></h4>
                            <div style="display: flex; gap: 16px; margin-bottom: 16px;">
                                <span id="viewLessonSubject" style="background: var(--brand); color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600;"></span>
                                <span id="viewLessonTime" style="color: #666; font-weight: 500;"></span>
                            </div>
                            <p id="viewLessonDay" style="color: #999; margin: 0; font-size: 14px;"></p>
                        </div>
                        <div style="margin-bottom: 20px;">
                            <h5 style="margin: 0 0 8px 0; color: #333;">Learning Objectives</h5>
                            <p id="viewLessonObjectives" style="margin: 0; line-height: 1.5;"></p>
                        </div>
                        <div style="margin-bottom: 20px;">
                            <h5 style="margin: 0 0 8px 0; color: #333;">Activities & Methods</h5>
                            <p id="viewLessonActivities" style="margin: 0; line-height: 1.5;"></p>
                        </div>
                        <div style="margin-bottom: 20px;">
                            <h5 style="margin: 0 0 8px 0; color: #333;">Materials Needed</h5>
                            <p id="viewLessonMaterials" style="margin: 0; line-height: 1.5;"></p>
                        </div>
                        <div>
                            <h5 style="margin: 0 0 8px 0; color: #333;">Additional Notes</h5>
                            <p id="viewLessonNotes" style="margin: 0; line-height: 1.5;"></p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Add event listeners for the new modal
        const modal = document.getElementById('viewLessonModal');
        modal.querySelector('.modal-close').addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });
    }

    openQuickLessonModal() {
        // Implementation for quick lesson creation
        this.showNotification('Quick lesson feature coming soon!', 'info');
    }

    exportWeekData() {
        const weekKey = this.getWeekKey(this.currentWeek);
        const weekData = this.lessons[weekKey] || {};
        
        const startOfWeek = this.getStartOfWeek(this.currentWeek);
        const weekTitle = `Lesson Plan - Week of ${this.formatDate(startOfWeek)}`;
        
        // Create exportable data
        const exportData = {
            title: weekTitle,
            weekOf: this.formatDate(startOfWeek),
            lessons: weekData,
            exportedAt: new Date().toISOString()
        };

        // Download as JSON
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lesson-plan-${this.formatDate(startOfWeek, 'file')}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('Week data exported successfully!', 'success');
    }

    // Utility methods
    getStartOfWeek(date) {
        // Return Monday as the start of week using local time to avoid timezone drift
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const day = d.getDay(); // 0 (Sun) - 6 (Sat)
        const diff = (day + 6) % 7; // Days since Monday
        d.setDate(d.getDate() - diff);
        return d;
    }

    getWeekKey(date) {
        const startOfWeek = this.getStartOfWeek(date);
        return this.getLocalDateString(startOfWeek);
    }

    formatDate(date, format = 'long') {
        const options = {
            long: { month: 'long', day: 'numeric', year: 'numeric' },
            short: { month: 'short', day: 'numeric' },
            file: { year: 'numeric', month: '2-digit', day: '2-digit' }
        };

        return format === 'file' 
            ? this.getLocalDateString(date)
            : date.toLocaleDateString('en-US', options[format]);
    }

    getLocalDateString(date) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }

    getTodayLocal() {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        return d;
    }

    generateLessonId() {
        return 'lesson_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
            color: white;
            padding: 16px 24px;
            border-radius: 8px;
            font-weight: 500;
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            max-width: 400px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
        `;
        notification.textContent = message;

        // Add close button
        const closeBtn = document.createElement('button');
        closeBtn.innerHTML = '&times;';
        closeBtn.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 20px;
            float: right;
            margin-left: 10px;
            cursor: pointer;
            padding: 0;
            margin-top: -2px;
        `;
        closeBtn.onclick = () => notification.remove();
        notification.appendChild(closeBtn);

        document.body.appendChild(notification);

        // Auto remove after 4 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.style.animation = 'slideOutRight 0.3s ease';
                setTimeout(() => notification.remove(), 300);
            }
        }, 4000);

        // Add CSS animations if not already added
        if (!document.getElementById('notificationStyles')) {
            const style = document.createElement('style');
            style.id = 'notificationStyles';
            style.textContent = `
                @keyframes slideInRight {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
                @keyframes slideOutRight {
                    from { transform: translateX(0); opacity: 1; }
                    to { transform: translateX(100%); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
    }
}

// Global functions for onclick handlers
function cancelLesson() {
    if (window.lessonPlan) {
        window.lessonPlan.closeModal();
    }
}

// Initialize the lesson plan manager when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.lessonPlan = new LessonPlanManager();
});

// Export for use in other modules if needed
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LessonPlanManager;
}