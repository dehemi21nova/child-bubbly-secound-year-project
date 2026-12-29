// Event & Activity Management JavaScript with Full CRUD Operations

class EventActivityManager {
    constructor() {
        this.currentDate = new Date();
        this.selectedDate = null;
        this.events = [];
        this.editingEventId = null;
        this.deletingEventId = null;
        this.apiBaseUrl = window.API_BASE_URL || window.location.origin;
        this.init();
    }

    async init() {



        
        this.setupEventListeners();
        await this.loadEvents();
        this.generateCalendar();
        this.populateFormDefaults();
        await this.loadEventsTable(); // Wait for table to load
        
        // Initialize with today's date selected and events shown
        const today = new Date();
        this.selectedDate = today;

        this.updateEventSummary(today);
        this.selectDateOnCalendar(today);

    }

    setupEventListeners() {
        // Form submission
        const form = document.getElementById('event-form');
        if (form) {
            form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        }

        // Add event form submission
        const addEventForm = document.getElementById('add-event-form');
        if (addEventForm) {
            addEventForm.addEventListener('submit', (e) => this.handleAddEventFormSubmit(e));
        }

        // Edit form submission
        const editForm = document.getElementById('edit-event-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => this.handleEditFormSubmit(e));
        }

        // Cancel buttons
        const cancelBtn = document.querySelector('.btn-cancel');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.resetForm());
        }

        // New event button
        const newEventBtn = document.getElementById('btn-new-event');
        if (newEventBtn) {
            newEventBtn.addEventListener('click', () => this.showNewEventForm());
        }

        // Filter changes
        const filterType = document.getElementById('filter-type');
        const filterStatus = document.getElementById('filter-status');
        if (filterType) {
            filterType.addEventListener('change', () => this.loadEventsTable());
        }
        if (filterStatus) {
            filterStatus.addEventListener('change', () => this.loadEventsTable());
        }

        // Modal close events
        this.setupModalEvents();

        // Month selector
        const monthSelector = document.querySelector('.month-selector');
        if (monthSelector) {
            monthSelector.addEventListener('click', () => this.showMonthSelector());
        }

        // Date input change
        const dateInput = document.getElementById('event-date');
        if (dateInput) {
            dateInput.addEventListener('change', (e) => this.handleDateChange(e));
        }

        // View More button
        const viewMoreBtn = document.getElementById('view-more-btn');
        if (viewMoreBtn) {
            viewMoreBtn.addEventListener('click', () => this.handleViewMore());
        }
    }

    setupModalEvents() {
        // Success modal
        const successModal = document.getElementById('success-modal');
        const successModalClose = successModal.querySelector('.modal-close');
        const successBtnOk = successModal.querySelector('.btn-ok');
        
        successModalClose.addEventListener('click', () => this.closeModal('success-modal'));
        successBtnOk.addEventListener('click', () => this.closeModal('success-modal'));
        
        // Close modal when clicking outside
        successModal.addEventListener('click', (e) => {
            if (e.target === successModal) {
                this.closeModal('success-modal');
            }
        });

        // Edit modal
        const editModal = document.getElementById('edit-event-modal');
        const editModalClose = editModal.querySelector('.modal-close');
        
        editModalClose.addEventListener('click', () => this.closeModal('edit-event-modal'));
        
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) {
                this.closeModal('edit-event-modal');
            }
        });

        // Delete modal
        const deleteModal = document.getElementById('delete-modal');
        const deleteModalClose = deleteModal.querySelector('.modal-close');
        
        deleteModalClose.addEventListener('click', () => this.closeModal('delete-modal'));
        
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) {
                this.closeModal('delete-modal');
            }
        });

        // Confirm delete button
        const confirmDeleteBtn = document.getElementById('confirm-delete');
        confirmDeleteBtn.addEventListener('click', () => this.confirmDelete());
    }

    async loadEvents() {
        try {

            const token = localStorage.getItem('token');

            
            const response = await fetch(`${this.apiBaseUrl}/api/events`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                this.events = result.data || [];

                
                // Update stats cards after loading events
                this.updateStatsCards();
            } else {
                const errorText = await response.text();
                console.error('❌ Failed to load events:', response.status, response.statusText);
                console.error('❌ Error response:', errorText);
                this.events = [];
            }
        } catch (error) {
            console.error('❌ Error loading events:', error);
            this.events = [];
        }
    }

    // Calculate dynamic status based on event date and time
    calculateEventStatus(event) {
        const today = new Date();
        const eventDate = new Date(event.date);
        const eventDateTime = new Date(event.date);
        
        // Parse event time and set hours/minutes
        if (event.time) {
            const [hours, minutes] = event.time.split(':');
            eventDateTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        }
        
        today.setHours(0, 0, 0, 0);
        eventDate.setHours(0, 0, 0, 0);
        
        const now = new Date();
        
        // Event date has passed - mark as completed
        if (eventDate < today) {
            return 'completed';
        }
        
        // Event is today - mark as ongoing
        if (eventDate.getTime() === today.getTime()) {
            return 'ongoing';
        }
        
        // Event is in future - scheduled
        return 'scheduled';
    }

    updateStatsCards() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const total = this.events.length;
        
        // Count events based on calculated status
        let upcoming = 0;
        let ongoing = 0;
        let completed = 0;
        
        this.events.forEach(event => {
            const calculatedStatus = this.calculateEventStatus(event);
            if (calculatedStatus === 'completed') {
                completed++;
            } else if (calculatedStatus === 'ongoing') {
                ongoing++;
            } else if (calculatedStatus === 'scheduled') {
                upcoming++;
            }
        });

        // Update the stats in the DOM
        const totalElement = document.getElementById('totalEvents');
        const upcomingElement = document.getElementById('upcomingEvents');
        const ongoingElement = document.getElementById('ongoingEvents');
        const completedElement = document.getElementById('completedEvents');

        if (totalElement) totalElement.textContent = total;
        if (upcomingElement) upcomingElement.textContent = upcoming;
        if (ongoingElement) ongoingElement.textContent = ongoing;
        if (completedElement) completedElement.textContent = completed;

    }

    async loadEventsTable() {
        try {

            const token = localStorage.getItem('token');
            const filterType = document.getElementById('filter-type')?.value || 'all';
            const filterStatus = document.getElementById('filter-status')?.value || 'all';

            
            let url = `${this.apiBaseUrl}/api/events?limit=50`;
            if (filterType && filterType !== 'all') url += `&type=${filterType}`;
            if (filterStatus && filterStatus !== 'all') url += `&status=${filterStatus}`;


            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();

                this.populateEventsTable(result.data || []);
            } else {
                const errorText = await response.text();
                console.error('❌ Failed to load events table:', response.status, response.statusText);
                console.error('❌ Error response:', errorText);
                // Fallback: Use already loaded events from this.events

                this.populateEventsTable(this.events || []);
            }
        } catch (error) {
            console.error('❌ Error loading events table:', error);
            // Fallback: Use already loaded events from this.events

            this.populateEventsTable(this.events || []);
        }
    }

    populateEventsTable(events) {

        
        // Sort events: ongoing first, then scheduled, then completed at the bottom
        const sortedEvents = [...events].sort((a, b) => {
            const statusA = this.calculateEventStatus(a);
            const statusB = this.calculateEventStatus(b);
            
            // Define priority: ongoing > scheduled > completed
            const statusPriority = {
                'ongoing': 0,
                'scheduled': 1,
                'completed': 2
            };
            
            return statusPriority[statusA] - statusPriority[statusB];
        });
        
        // Populate the card-based events list (if exists)
        const container = document.getElementById('events-list-container');
        if (container) {

            container.innerHTML = '';

            if (sortedEvents.length === 0) {

                container.innerHTML = `
                    <div class="no-events-message">
                        <i class="fas fa-calendar-times"></i>
                        No events found
                    </div>
                `;
            } else {
                sortedEvents.forEach(event => {
                    const eventCard = document.createElement('div');
                    eventCard.className = 'event-management-item';
                    
                    const eventDate = new Date(event.date);
                    const formattedDate = eventDate.toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                    });
                    
                    const eventInitial = event.name.charAt(0).toUpperCase();
                    const eventTypeColor = this.getEventTypeColor(event.type);
                    
                    eventCard.innerHTML = `
                        <div class="event-management-header">
                            <div class="event-management-title">${event.name}</div>
                            <div class="event-management-date">${formattedDate}</div>
                        </div>
                        <div class="event-management-content">
                            <div class="event-management-info">
                                <div class="event-management-name">${event.name}</div>
                                <div class="event-management-category">${event.type.toUpperCase()}</div>
                                <div class="event-management-details">
                                    <div class="event-detail-row">
                                        <i class="fas fa-calendar"></i>
                                        <span>${eventDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                                    </div>
                                    <div class="event-detail-row">
                                        <i class="fas fa-clock"></i>
                                        <span>${this.formatTime(event.time)}</span>
                                    </div>
                                </div>
                            </div>
                            <div class="event-management-actions">
                                <div class="event-avatar" style="background: ${eventTypeColor}">
                                    ${eventInitial}
                                </div>
                                <div class="event-management-buttons">
                                    <button class="btn-edit-card" onclick="eventManager.editEvent('${event._id}')">
                                        Edit
                                    </button>
                                    <button class="btn-delete-card" onclick="eventManager.deleteEvent('${event._id}')">
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                    
                    container.appendChild(eventCard);
                });
            }
        }

        // Populate the table view (if exists)
        const tableBody = document.getElementById('events-table-body');
        if (tableBody) {

            tableBody.innerHTML = '';

            if (sortedEvents.length === 0) {

                tableBody.innerHTML = `
                    <tr>
                        <td colspan="6" style="text-align: center; padding: 40px; color: #999;">
                            <i class="fas fa-calendar-times" style="font-size: 48px; margin-bottom: 10px; display: block;"></i>
                            <p>No events found</p>
                        </td>
                    </tr>
                `;
            } else {
                sortedEvents.forEach(event => {
                    const row = document.createElement('tr');
                    
                    const eventDate = new Date(event.date);
                    const formattedDate = eventDate.toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                    });
                    
                    const formattedTime = this.formatTime(event.time);
                    const eventType = this.getEventTypeLabel(event.type);
                    
                    // Use calculated status instead of stored status
                    const calculatedStatus = this.calculateEventStatus(event);
                    const statusClass = calculatedStatus.toLowerCase();
                    const statusText = calculatedStatus.charAt(0).toUpperCase() + calculatedStatus.slice(1);
                    
                    row.innerHTML = `
                        <td><strong>${event.name}</strong></td>
                        <td><span class="event-type-badge">${eventType}</span></td>
                        <td>${formattedDate}</td>
                        <td>${formattedTime}</td>
                        <td><span class="event-status ${statusClass}">${statusText}</span></td>
                        <td>
                            <div class="event-actions">
                                <button class="action-btn btn-edit" onclick="eventManager.editEvent('${event._id}')" title="Edit">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <button class="action-btn btn-delete" onclick="eventManager.deleteEvent('${event._id}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    `;
                    
                    tableBody.appendChild(row);
                });
            }
        }

    }

    getEventTypeLabel(type) {
        const labels = {
            'academic': 'Academic',
            'sports': 'Sports',
            'cultural': 'Cultural',
            'field-trip': 'Field Trip',
            'celebration': 'Celebration',
            'workshop': 'Workshop'
        };
        return labels[type] || type;
    }

    getEventTypeColor(type) {
        const colors = {
            'academic': 'linear-gradient(135deg, #4CAF50, #45a049)',
            'sports': 'linear-gradient(135deg, #2196F3, #1976D2)',
            'cultural': 'linear-gradient(135deg, #9C27B0, #7B1FA2)',
            'field-trip': 'linear-gradient(135deg, #FF9800, #F57C00)',
            'celebration': 'linear-gradient(135deg, #ff6b35, #f7931e)',
            'workshop': 'linear-gradient(135deg, #607D8B, #455A64)'
        };
        return colors[type] || 'linear-gradient(135deg, #ff6b35, #f7931e)';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    }

    formatTime(timeString) {
        const [hours, minutes] = timeString.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes} ${ampm}`;
    }

    addDurationToTime(timeString, duration) {
        const [hours, minutes] = timeString.split(':');
        const startTime = new Date();
        startTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
        
        // Parse duration (assuming format like "2 hours" or "90 minutes")
        let durationMinutes = 0;
        if (duration.includes('hour')) {
            durationMinutes = parseInt(duration) * 60;
        } else if (duration.includes('minute')) {
            durationMinutes = parseInt(duration);
        } else {
            // Default to 1 hour if format is unclear
            durationMinutes = 60;
        }
        
        const endTime = new Date(startTime.getTime() + durationMinutes * 60000);
        const endHours = endTime.getHours();
        const endMinutes = endTime.getMinutes();
        
        return `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
    }

    generateCalendar() {
        const calendarDays = document.getElementById('calendar-days');
        const currentMonth = this.currentDate.getMonth();
        const currentYear = this.currentDate.getFullYear();
        
        // Update month display
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        document.getElementById('current-month').textContent = 
            `${monthNames[currentMonth]} ${currentYear}`;

        // Get first day of month and number of days
        const firstDay = new Date(currentYear, currentMonth, 1);
        const lastDay = new Date(currentYear, currentMonth + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();

        // Clear previous calendar
        calendarDays.innerHTML = '';

        // Add empty cells for days before the first day of the month
        for (let i = 0; i < startingDayOfWeek; i++) {
            const prevMonth = new Date(currentYear, currentMonth, -startingDayOfWeek + i + 1);
            const dayElement = this.createDayElement(prevMonth.getDate(), true, prevMonth);
            calendarDays.appendChild(dayElement);
        }

        // Add days of the current month
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(currentYear, currentMonth, day);
            const dayElement = this.createDayElement(day, false, date);
            calendarDays.appendChild(dayElement);
        }

        // Add empty cells for days after the last day of the month
        const totalCells = calendarDays.children.length;
        const remainingCells = 42 - totalCells; // 6 weeks * 7 days
        for (let i = 1; i <= remainingCells; i++) {
            const nextMonth = new Date(currentYear, currentMonth + 1, i);
            const dayElement = this.createDayElement(i, true, nextMonth);
            calendarDays.appendChild(dayElement);
        }
    }

    createDayElement(day, isOtherMonth, date) {
        const dayElement = document.createElement('div');
        dayElement.className = 'calendar-day';
        dayElement.textContent = day;

        if (isOtherMonth) {
            dayElement.classList.add('other-month');
        }

        // Check if it's today
        const today = new Date();
        if (date.toDateString() === today.toDateString()) {
            dayElement.classList.add('today');
        }

        // Check if there are events on this day
        const dayEvents = this.getEventsForDate(date);
        if (dayEvents.length > 0) {
            dayElement.classList.add('has-event');
            // Add color class based on event type
            const eventType = dayEvents[0].type;
            dayElement.classList.add(`event-${eventType}`);
            
            // Add tooltip with event names
            const eventNames = dayEvents.map(e => e.name).join(', ');
            dayElement.title = eventNames;
        }

        // Add click event
        dayElement.addEventListener('click', () => this.selectDate(date, dayElement));

        return dayElement;
    }

    selectDate(date, element) {
        // Remove previous selection
        const previousSelected = document.querySelector('.calendar-day.selected');
        if (previousSelected) {
            previousSelected.classList.remove('selected');
        }

        // Add selection to clicked element
        element.classList.add('selected');
        this.selectedDate = date;

        // Update form date input
        const dateInput = document.getElementById('event-date');
        dateInput.value = this.formatDateForInput(date);

        // Update event summary
        this.updateEventSummary(date);
    }

    updateEventSummary(date) {

        
        const summaryDate = document.getElementById('summary-date');
        const eventList = document.getElementById('event-list');
        const viewMoreBtn = document.getElementById('view-more-btn');
        
        const formattedDate = date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        
        summaryDate.textContent = formattedDate;
        
        const dayEvents = this.getEventsForDate(date);

        
        if (dayEvents.length === 0) {
            eventList.innerHTML = `
                <div class="no-events">
                    <i class="fas fa-calendar-plus"></i>
                    <p>No events scheduled for this date</p>
                </div>
            `;
            viewMoreBtn.style.display = 'none';
        } else {
            eventList.innerHTML = dayEvents.map(event => `
                <div class="event-item event-${event.type}">
                    <div class="event-item-info">
                        <div class="event-item-name">${event.name}</div>
                        <div class="event-item-category">${this.getEventTypeLabel(event.type)}</div>
                        <div class="event-item-details">
                            <div class="event-detail-row">
                                <i class="fas fa-calendar"></i>
                                <span>${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                            </div>
                            <div class="event-detail-row">
                                <i class="fas fa-clock"></i>
                                <span>${this.formatTime(event.time)}${event.duration ? ` - ${this.formatTime(this.addDurationToTime(event.time, event.duration))}` : ''}</span>
                            </div>
                        </div>
                    </div>
                    <div class="event-item-actions">
                        <div class="event-avatar">${event.name.charAt(0).toUpperCase()}</div>
                        <button class="btn-edit" onclick="eventManager.editEvent('${event._id}')" title="Edit Event">
                            Edit
                        </button>
                        <button class="btn-delete" onclick="eventManager.deleteEvent('${event._id}')" title="Delete Event">
                            Delete
                        </button>
                    </div>
                </div>
            `).join('');
            
            // Show view more button if there are more than 2 events
            if (dayEvents.length > 2) {
                viewMoreBtn.style.display = 'block';
            } else {
                viewMoreBtn.style.display = 'none';
            }
        }
    }

    formatDateForInput(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    handleDateChange(e) {
        const selectedDate = new Date(e.target.value);
        this.selectedDate = selectedDate;
        
        // Update calendar selection
        const calendarDays = document.querySelectorAll('.calendar-day');
        calendarDays.forEach(day => {
            day.classList.remove('selected');
            const dayNumber = parseInt(day.textContent);
            const dayDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), dayNumber);
            
            if (dayDate.toDateString() === selectedDate.toDateString()) {
                day.classList.add('selected');
            }
        });

        // Update event summary
        this.updateEventSummary(selectedDate);
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        
        // Validate required fields
        if (!this.validateForm(formData)) {
            return;
        }

        // Show loading state
        this.showLoadingState();

        try {
            const token = localStorage.getItem('token');
            const eventData = {
                type: formData.get('eventType'),
                name: formData.get('activityName'),
                description: formData.get('description'),
                date: formData.get('eventDate'),
                time: formData.get('eventTime'),
                duration: formData.get('duration'),
                additionalInfo: formData.get('additionalInfo')
            };



            const response = await fetch(`${this.apiBaseUrl}/api/events`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });

            if (response.ok) {
                const result = await response.json();

                this.showSuccessModal('Event created successfully!');
                this.resetForm();
                await this.loadEvents();
                this.generateCalendar();
                this.loadEventsTable();
                
                // Update event summary to show the newly created event
                const eventDate = new Date(eventData.date);
                this.selectedDate = eventDate;

                this.updateEventSummary(eventDate);
                
                // Select the date on the calendar
                this.selectDateOnCalendar(eventDate);
                
                // Trigger cross-dashboard synchronization
                this.refreshEventsAcrossDashboards();

            } else {
                const errorText = await response.text();
                console.error('❌ Failed to create event:', response.status, response.statusText);
                console.error('❌ Error response:', errorText);
                try {
                    const error = JSON.parse(errorText);
                    this.showError(error.message || 'Failed to create event');
                } catch (parseError) {
                    this.showError('Failed to create event: ' + errorText);
                }
            }
        } catch (error) {
            console.error('❌ Error creating event:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.hideLoadingState();
        }
    }

    async handleAddEventFormSubmit(e) {
        e.preventDefault();
        
        const form = e.target;
        const formData = new FormData(form);
        
        // Validate required fields
        const eventType = formData.get('eventType');
        const activityName = formData.get('activityName');
        const eventDate = formData.get('eventDate');
        const eventTime = formData.get('eventTime');

        if (!eventType || !activityName || !eventDate || !eventTime) {
            alert('Please fill in all required fields');
            return;
        }

        // Show loading state
        this.showLoadingState();

        try {
            const token = localStorage.getItem('token');
            const eventData = {
                type: eventType,
                name: activityName,
                description: formData.get('description') || '',
                date: eventDate,
                time: eventTime,
                duration: formData.get('duration') || '',
                status: 'scheduled' // Default status for new events
            };


            const response = await fetch(`${this.apiBaseUrl}/api/events`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });

            if (response.ok) {
                const result = await response.json();

                
                // Close the modal first
                this.closeAddEventModal();
                
                // Reload events and update all displays
                await this.loadEvents();
                this.generateCalendar();
                this.loadEventsTable();
                
                // Update event summary if date is selected
                const eventDate = new Date(eventData.date);
                this.selectedDate = eventDate;
                this.updateEventSummary(eventDate);
                this.selectDateOnCalendar(eventDate);
                
                // Trigger cross-dashboard synchronization
                this.refreshEventsAcrossDashboards();
                
                // Show success message and navigate back to event page
                this.showSuccessModal('Event created successfully!');
                
                // Navigate back to event & activity page after 1.5 seconds
                setTimeout(() => {
                    window.location.href = 'event-activity-management.html';
                }, 1500);

            } else {
                const errorText = await response.text();
                console.error('❌ Failed to create event:', response.status, response.statusText);
                console.error('❌ Error response:', errorText);
                try {
                    const error = JSON.parse(errorText);
                    alert(error.message || 'Failed to create event');
                } catch (parseError) {
                    alert('Failed to create event: ' + errorText);
                }
            }
        } catch (error) {
            console.error('❌ Error creating event:', error);
            alert('Network error. Please try again.');
        } finally {
            this.hideLoadingState();
        }
    }

    async handleEditFormSubmit(e) {
        e.preventDefault();

        
        const form = e.target;
        const formData = new FormData(form);
        
        // Validate required fields
        if (!this.validateForm(formData)) {
            return;
        }

        // Show loading state
        this.showLoadingState();

        try {
            const token = localStorage.getItem('token');
            const eventData = {
                type: formData.get('eventType'),
                name: formData.get('activityName'),
                description: formData.get('description'),
                date: formData.get('eventDate'),
                time: formData.get('eventTime'),
                duration: formData.get('duration'),
                additionalInfo: formData.get('additionalInfo'),
                status: formData.get('status')
            };



            const response = await fetch(`${this.apiBaseUrl}/api/events/${this.editingEventId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(eventData)
            });

            if (response.ok) {
                const result = await response.json();

                
                this.showSuccessModal('Event updated successfully!');
                this.closeModal('edit-event-modal');
                
                // Refresh all event displays
                await this.loadEvents();
                this.generateCalendar();
                this.loadEventsTable();
                this.updateEventSummary(this.selectedDate);
                
                // Trigger cross-dashboard synchronization
                this.refreshEventsAcrossDashboards();
                
                // Clear editing state
                this.editingEventId = null;
                
                // Navigate back to event & activity page after 1.5 seconds
                setTimeout(() => {
                    window.location.href = 'event-activity-management.html';
                }, 1500);

            } else {
                const errorText = await response.text();
                console.error('❌ Failed to update event:', response.status, response.statusText);
                console.error('❌ Error response:', errorText);
                try {
                    const error = JSON.parse(errorText);
                    this.showError(error.message || 'Failed to update event');
                } catch (parseError) {
                    this.showError('Failed to update event');
                }
            }
        } catch (error) {
            console.error('❌ Error updating event:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.hideLoadingState();
        }
    }

    validateForm(formData) {
        const requiredFields = ['eventType', 'activityName', 'eventDate', 'eventTime'];
        
        for (const field of requiredFields) {
            if (!formData.get(field)) {
                this.showError(`Please fill in the ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`);
                return false;
            }
        }

        return true;
    }

    showError(message) {
        // Create error notification
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-notification';
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #dc3545;
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(220, 53, 69, 0.3);
            z-index: 1001;
            animation: slideInRight 0.3s ease;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        // Remove after 3 seconds
        setTimeout(() => {
            errorDiv.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                if (document.body.contains(errorDiv)) {
                document.body.removeChild(errorDiv);
                }
            }, 300);
        }, 3000);
    }

    showLoadingState() {
        const forms = document.querySelectorAll('form');
        const saveBtns = document.querySelectorAll('.btn-save');
        
        forms.forEach(form => form.classList.add('form-submitting'));
        saveBtns.forEach(btn => {
            btn.disabled = true;
            btn.textContent = btn.textContent.includes('Update') ? 'Updating...' : 'Saving...';
        });
    }

    hideLoadingState() {
        const forms = document.querySelectorAll('form');
        const saveBtns = document.querySelectorAll('.btn-save');
        
        forms.forEach(form => form.classList.remove('form-submitting'));
        saveBtns.forEach(btn => {
            btn.disabled = false;
            btn.textContent = btn.textContent.includes('Updating') ? 'Update Event' : 'Save';
        });
    }

    showSuccessModal(message) {
        const modal = document.getElementById('success-modal');
        const messageElement = document.getElementById('success-message');
        messageElement.textContent = message;
        modal.classList.add('show');
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.remove('show');
        
        // Reset edit form when closing edit modal
        if (modalId === 'edit-event-modal') {
            const editForm = document.getElementById('edit-event-form');
            if (editForm) {
                editForm.reset();
            }
            this.editingEventId = null;

        }
        
        // Reset add event form when closing add event modal
        if (modalId === 'add-event-modal') {
            const addForm = document.getElementById('add-event-form');
            if (addForm) {
                addForm.reset();
            }

        }
    }

    showAddEventModal() {
        const modal = document.getElementById('add-event-modal');
        if (modal) {
            modal.style.display = 'flex';
            modal.classList.add('show');

        } else {
            console.error('❌ Add event modal not found');
        }
    }

    closeAddEventModal() {
        this.closeModal('add-event-modal');
        // Navigate back to event & activity page
        setTimeout(() => {
            window.location.href = 'event-activity-management.html';
        }, 300);
    }

    // Global function for closing edit modal (called from HTML onclick)
    closeEditModal() {
        if (window.eventManager) {
            window.eventManager.closeModal('edit-event-modal');
        }
    }

    // Refresh events across all dashboards
    async refreshEventsAcrossDashboards() {

        
        // Send a custom event to notify other dashboard instances
        window.dispatchEvent(new CustomEvent('eventsUpdated', {
            detail: { events: this.events }
        }));

    }

    resetForm() {
        const form = document.getElementById('event-form');
        form.reset();
        this.selectedDate = null;
        
        // Remove calendar selection
        const selectedDay = document.querySelector('.calendar-day.selected');
        if (selectedDay) {
            selectedDay.classList.remove('selected');
        }

        // Reset event summary
        const summaryDate = document.getElementById('summary-date');
        const eventList = document.getElementById('event-list');
        summaryDate.textContent = 'Select a date to view events';
        eventList.innerHTML = `
            <div class="no-events">
                <i class="fas fa-calendar-plus"></i>
                <p>No events scheduled for this date</p>
            </div>
        `;
    }

    populateFormDefaults() {
        // Set default date to today
        const dateInput = document.getElementById('event-date');
        dateInput.value = this.formatDateForInput(new Date());
        
        // Set default time to current time + 1 hour
        const timeInput = document.getElementById('event-time');
        const now = new Date();
        now.setHours(now.getHours() + 1);
        timeInput.value = now.toTimeString().slice(0, 5);
    }

    showNewEventForm() {
        this.resetForm();
        // Scroll to form
        document.querySelector('.event-form-card').scrollIntoView({ behavior: 'smooth' });
    }

    async editEvent(eventId) {
        try {

            
            const token = localStorage.getItem('token');

            
            const response = await fetch(`${this.apiBaseUrl}/api/events/${eventId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const result = await response.json();
                const event = result.data;

                
                this.editingEventId = eventId;
                
                // Populate edit form
                document.getElementById('edit-event-type').value = event.type;
                document.getElementById('edit-activity-name').value = event.name;
                document.getElementById('edit-description').value = event.description || '';
                document.getElementById('edit-event-date').value = this.formatDateForInput(new Date(event.date));
                document.getElementById('edit-event-time').value = event.time;
                document.getElementById('edit-duration').value = event.duration || '';
                document.getElementById('edit-additional-info').value = event.additionalInfo || '';
                document.getElementById('edit-status').value = event.status;

                
                // Show edit modal
                document.getElementById('edit-event-modal').classList.add('show');

            } else {
                const errorText = await response.text();
                console.error('❌ Failed to load event details:', response.status, response.statusText);
                console.error('❌ Error response:', errorText);
                this.showError('Failed to load event details');
            }
        } catch (error) {
            console.error('❌ Error loading event:', error);
            this.showError('Network error. Please try again.');
        }
    }

    deleteEvent(eventId) {

        this.deletingEventId = eventId;
        document.getElementById('delete-modal').classList.add('show');

    }

    async confirmDelete() {
        if (!this.deletingEventId) return;



        try {
            const token = localStorage.getItem('token');

            
            const response = await fetch(`${this.apiBaseUrl}/api/events/${this.deletingEventId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                this.showSuccessModal('Event deleted successfully!');
                this.closeModal('delete-modal');
                await this.loadEvents();
                this.generateCalendar();
                this.loadEventsTable();
                this.updateEventSummary(this.selectedDate);
                
                // Trigger cross-dashboard synchronization
                this.refreshEventsAcrossDashboards();
            } else {
                const error = await response.json();
                this.showError(error.message || 'Failed to delete event');
            }
        } catch (error) {
            console.error('Error deleting event:', error);
            this.showError('Network error. Please try again.');
        } finally {
            this.deletingEventId = null;
        }
    }

    getEventsForDate(date) {
        const dateString = this.formatDateForInput(date);
        return this.events.filter(event => {
            const eventDate = new Date(event.date);
            return this.formatDateForInput(eventDate) === dateString;
        });
    }

    showMonthSelector() {
        // Simple month navigation for now
        const currentMonth = this.currentDate.getMonth();
        const currentYear = this.currentDate.getFullYear();
        
        // Create month picker (simplified version)
        const months = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        const monthPicker = document.createElement('div');
        monthPicker.className = 'month-picker';
        monthPicker.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #dee2e6;
            border-radius: 10px;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            z-index: 100;
            max-height: 200px;
            overflow-y: auto;
        `;
        
        months.forEach((month, index) => {
            const monthOption = document.createElement('div');
            monthOption.textContent = month;
            monthOption.style.cssText = `
                padding: 0.75rem 1rem;
                cursor: pointer;
                transition: background 0.2s;
                border-bottom: 1px solid #f0f0f0;
            `;
            
            if (index === currentMonth) {
                monthOption.style.background = '#FF971F';
                monthOption.style.color = 'white';
            }
            
            monthOption.addEventListener('click', () => {
                this.currentDate.setMonth(index);
                this.generateCalendar();
                document.body.removeChild(monthPicker);
            });
            
            monthOption.addEventListener('mouseenter', () => {
                if (index !== currentMonth) {
                    monthOption.style.background = '#f8f9fa';
                }
            });
            
            monthOption.addEventListener('mouseleave', () => {
                if (index !== currentMonth) {
                    monthOption.style.background = 'white';
                }
            });
            
            monthPicker.appendChild(monthOption);
        });
        
        const monthSelector = document.querySelector('.month-selector');
        monthSelector.style.position = 'relative';
        monthSelector.appendChild(monthPicker);
        
        // Close picker when clicking outside
        setTimeout(() => {
            document.addEventListener('click', (e) => {
                if (!monthSelector.contains(e.target)) {
                    if (monthPicker.parentNode) {
                        monthPicker.parentNode.removeChild(monthPicker);
                    }
                }
            });
        }, 100);
    }

    handleViewMore() {
        // Scroll to the event management section or show all events
        const eventManagementCard = document.querySelector('.event-management-card');
        if (eventManagementCard) {
            eventManagementCard.scrollIntoView({ behavior: 'smooth' });
        }
        
        // Optionally, you could also expand the event list to show all events
        // or open a modal with all events for the selected date
    }

    selectDateOnCalendar(date) {
        // Remove previous selection
        const previousSelected = document.querySelector('.calendar-day.selected');
        if (previousSelected) {
            previousSelected.classList.remove('selected');
        }

        // Find and select the correct date on the calendar
        const calendarDays = document.querySelectorAll('.calendar-day');
        calendarDays.forEach(day => {
            const dayNumber = parseInt(day.textContent);
            if (!isNaN(dayNumber)) {
                const dayDate = new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), dayNumber);
                if (dayDate.toDateString() === date.toDateString()) {
                    day.classList.add('selected');
                }
            }
        });
    }
}

// Global functions for onclick handlers
function closeEditModal() {
    eventManager.closeModal('edit-event-modal');
}

function closeDeleteModal() {
    eventManager.closeModal('delete-modal');
}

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
`;
document.head.appendChild(style);

// Initialize the application when DOM is loaded
let eventManager;
document.addEventListener('DOMContentLoaded', () => {
    eventManager = new EventActivityManager();
    window.eventManager = eventManager; // Make it globally available
});

// Make closeEditModal globally available
window.closeEditModal = function() {
    if (window.eventManager) {
        window.eventManager.closeModal('edit-event-modal');
        // Navigate back to event & activity page
        setTimeout(() => {
            window.location.href = 'event-activity-management.html';
        }, 300);
    }
};
// Make showAddEventModal and closeAddEventModal globally available
window.showAddEventModal = function() {
    if (window.eventManager) {
        window.eventManager.showAddEventModal();
    }
};

window.closeAddEventModal = function() {
    if (window.eventManager) {
        window.eventManager.closeAddEventModal();
    }
};
