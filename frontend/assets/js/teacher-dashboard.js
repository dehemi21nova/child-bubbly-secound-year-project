// Teacher Dashboard JavaScript

// Logout function
function logout() {
    // Clear local storage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    localStorage.removeItem('teacherProfile');
    
    // Redirect to home page
    window.location.href = '../../index.html';
}

// Function to navigate to sections
function navigateToSection(sectionId) {
    // Handle special navigation cases
    if (sectionId === 'gallery') {
        window.location.href = 'teacher-gallery.html';
        return;
    }
    
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Event Management
let teacherEvents = [];
let currentLessons = [];

// Dashboard initialization
document.addEventListener('DOMContentLoaded', function() {
    // Load all dashboard data
    loadDashboardData();
    
    // Setup lesson day selector
    setupLessonDaySelector();
});

// Load all dashboard data
async function loadDashboardData() {
    await Promise.all([
        loadTodayLessons(),
        loadWeekLessonsSummary(),
        loadTeacherEvents(),
        loadTodayMealSummary(),
        loadUpcomingEventsFromAdmin()
    ]);
}

// Load today's lessons for dashboard grid
async function loadTodayLessons() {
    const today = getCurrentDayName();
    await loadLessonsForDay(today);
}

// Load lessons for specific day
async function loadLessonsForDay(dayName) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            displayTodayLessons([]);
            return;
        }
        
        // Get current week's lessons for the specified day
        const startOfWeek = getStartOfWeek(new Date());
        const weekOfString = getLocalDateString(startOfWeek);
        
        const response = await fetch(`${API_BASE_URL}/api/lesson-plans/week?weekOf=${weekOfString}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            const sessions = result.data?.[dayName] || {};
            const lessons = [...(sessions.morning || []), ...(sessions.afternoon || [])];
            currentLessons = lessons;
            displayTodayLessons(lessons);
        } else {
            console.error('Failed to load lessons:', response.statusText);
            displayTodayLessons([]);
        }
    } catch (error) {
        console.error('Error loading lessons:', error);
        displayTodayLessons([]);
    }
}

// Load compact day-by-day lessons for the current week
async function loadWeekLessonsSummary() {
    const container = document.getElementById('weekLessonPills');
    const rangeLabel = document.getElementById('lessonWeekRange');

    if (!container) return;

    // Show loading state
    container.innerHTML = `
        <div class="meal-loading">
            <i class="fas fa-spinner fa-spin"></i>
            <span>Loading this week's lessons...</span>
        </div>
    `;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            container.innerHTML = '<div class="lesson-week-empty">Sign in to view this week\'s lessons.</div>';
            return;
        }

        const startOfWeek = getStartOfWeek(new Date());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 4);

        // Show today's date in the label since we're limiting to today
        if (rangeLabel) {
            const today = new Date();
            rangeLabel.textContent = today.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
        }

        const weekOfString = getLocalDateString(startOfWeek);
        const response = await fetch(`${API_BASE_URL}/api/lesson-plans/week?weekOf=${weekOfString}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            container.innerHTML = '<div class="lesson-week-empty">Unable to load this week\'s lessons.</div>';
            return;
        }

        const result = await response.json();
        const lessons = result.data || {};
        const todayKey = getCurrentDayName();
        const todayOnly = { [todayKey]: lessons[todayKey] || {} };
        renderWeekLessonPills(todayOnly, container);
    } catch (error) {
        console.error('Error loading weekly lessons:', error);
        container.innerHTML = '<div class="lesson-week-empty">Error loading lessons.</div>';
    }
}

function renderWeekLessonPills(lessonsByDay, container) {
    const dayKeys = Object.keys(lessonsByDay);

    const content = dayKeys.map(day => {
        const sessions = lessonsByDay[day] || {};
        const morning = sessions.morning?.[0];
        const afternoon = sessions.afternoon?.[0];
        const dayLabel = day.charAt(0).toUpperCase() + day.slice(1,3);

        const renderSession = (lesson, label) => {
            if (!lesson) return `<span class="lesson-session empty">${label}: No lesson</span>`;
            return `<span class="lesson-session"><strong>${label}:</strong> ${lesson.title} <em>${lesson.subject || ''}</em></span>`;
        };

        return `
            <div class="pill lesson-pill">
                <i class="fas fa-calendar-day"></i>
                <div class="pill-body">
                    <strong>${dayLabel}</strong>
                    ${renderSession(morning, 'Morning')}
                    ${renderSession(afternoon, 'Afternoon')}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = content;
}

// Load the full week's lessons for the summary view
async function loadWeekLessons() {
    const container = document.getElementById('weeklyLessonsContainer');
    if (!container) return;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            container.innerHTML = '<p class="muted">Sign in to view lesson plans.</p>';
            return;
        }

        const startOfWeek = getStartOfWeek(new Date());
        const weekOfString = getLocalDateString(startOfWeek);

        const response = await fetch(`${API_BASE_URL}/api/lesson-plans/week?weekOf=${weekOfString}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            container.innerHTML = '<p class="muted">Unable to load weekly lessons.</p>';
            return;
        }

        const result = await response.json();
        const lessons = result.data || {};
        renderWeeklyLessons(lessons, container, weekOfString);
    } catch (error) {
        console.error('Error loading weekly lessons:', error);
        const container = document.getElementById('weeklyLessonsContainer');
        if (container) {
            container.innerHTML = '<p class="muted">Error loading weekly lessons.</p>';
        }
    }
}

function renderWeeklyLessons(lessonsByDay, container, weekOfString) {
    const days = ['monday','tuesday','wednesday','thursday','friday'];
    const sessionLabels = { morning: 'Morning', afternoon: 'Afternoon' };

    const content = days.map(day => {
        const sessions = lessonsByDay[day] || {};
        const morning = sessions.morning || [];
        const afternoon = sessions.afternoon || [];

        const dayTitle = day.charAt(0).toUpperCase() + day.slice(1);

        const renderSession = (list, label) => {
            if (!list.length) return `<div class="session-empty">No ${label} lessons</div>`;
            return list.map(l => `
                <div class="session-chip">
                    <span class="chip-title">${l.title}</span>
                    <span class="chip-subject">${l.subject || ''}</span>
                    <span class="chip-session">${label}</span>
                </div>
            `).join('');
        };

        return `
            <div class="weekly-day">
                <div class="weekly-day-header">
                    <span class="day-name">${dayTitle}</span>
                </div>
                <div class="weekly-sessions">
                    ${renderSession(morning, sessionLabels.morning)}
                    ${renderSession(afternoon, sessionLabels.afternoon)}
                </div>
            </div>
        `;
    }).join('');

    container.innerHTML = `
        <div class="weekly-header">
            <div class="week-label">Week of ${weekOfString}</div>
        </div>
        <div class="weekly-grid">
            ${content}
        </div>
    `;
}

// Display today's lessons in the dashboard grid
function displayTodayLessons(lessons) {
    const container = document.getElementById('todayLessonsContainer');
    
    if (!container) return;
    
    if (lessons.length === 0) {
        const selector = document.getElementById('lessonDaySelector');
        const selectedDay = selector ? selector.value : 'today';
        const dayText = selectedDay === 'today' ? 'today' : selectedDay === 'tomorrow' ? 'tomorrow' : `on ${selectedDay}`;
        
        container.innerHTML = `
            <div class="no-lessons">
                <i class="fas fa-book-open"></i>
                <h4>No Lessons Planned</h4>
                <p>No lessons scheduled ${dayText}</p>
                <button class="btn btn-primary" onclick="window.location.href='lesson-plan.html'" style="margin-top: 10px;">
                    <i class="fas fa-plus"></i> Add Lesson
                </button>
            </div>
        `;
        return;
    }
    
    // Sort lessons by session (morning first, then afternoon)
    const sortedLessons = lessons.sort((a, b) => {
        const order = { morning: 0, afternoon: 1 };
        return order[a.session] - order[b.session];
    });
    
    const currentTime = new Date();
    const currentHour = currentTime.getHours();
    
    container.innerHTML = sortedLessons.map(lesson => {
        // Determine lesson status based on current time and session
        let status = 'upcoming';
        let statusText = 'Upcoming';
        
        if (lesson.day === getCurrentDayName().toLowerCase()) {
            if (lesson.session === 'morning' && currentHour >= 9 && currentHour < 12) {
                status = 'current';
                statusText = 'In Progress';
            } else if (lesson.session === 'afternoon' && currentHour >= 14 && currentHour < 17) {
                status = 'current';
                statusText = 'In Progress';
            } else if ((lesson.session === 'morning' && currentHour >= 12) || 
                       (lesson.session === 'afternoon' && currentHour >= 17)) {
                status = 'completed';
                statusText = 'Completed';
            }
        }
        
        const sessionTime = lesson.session === 'morning' ? '9:00 AM' : '2:00 PM';
        const subjectIcon = getSubjectIcon(lesson.subject);
        
        return `
            <div class="lesson-item">
                <div class="lesson-time">
                    <div class="time">${sessionTime}</div>
                    <div class="session">${lesson.session}</div>
                </div>
                <div class="lesson-subject-icon ${lesson.subject}">
                    <i class="${subjectIcon}"></i>
                </div>
                <div class="lesson-content">
                    <div class="lesson-subject">${lesson.subject}</div>
                    <div class="lesson-title">${lesson.title}</div>
                </div>
                <div class="lesson-status ${status}">
                    ${statusText}
                </div>
            </div>
        `;
    }).join('');
}

// Setup lesson day selector
function setupLessonDaySelector() {
    const selector = document.getElementById('lessonDaySelector');
    if (!selector) return;
    // Force today only
    selector.value = 'today';
    selector.disabled = true;
    
    selector.addEventListener('change', (e) => {
        // Even if changed, always load today
        loadLessonsForDay(getCurrentDayName());
    });
}

// Helper functions
function getCurrentDayName() {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = new Date();
    return days[today.getDay()];
}

function getTomorrowDayName() {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return days[tomorrow.getDay()];
}

function getStartOfWeek(date) {
    // Monday as start of week in local time
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay();
    const diff = (day + 6) % 7; // days since Monday
    d.setDate(d.getDate() - diff);
    return d;
}

function getLocalDateString(date) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function formatWeekRange(start, end) {
    const options = { month: 'short', day: 'numeric' };
    return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}`;
}

function getSubjectIcon(subject) {
    const icons = {
        drawing: 'fas fa-paint-brush',
        coloring: 'fas fa-palette',
        writing: 'fas fa-pencil-alt',
        singing: 'fas fa-music',
        dancing: 'fas fa-user-astronaut',
        other: 'fas fa-star'
    };
    return icons[subject] || icons.other;
}

// Load upcoming events from admin dashboard
async function loadUpcomingEventsFromAdmin() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            displayUpcomingEvents([]);
            return;
        }
        
        // Get all scheduled events
        const response = await fetch(`${API_BASE_URL}/api/events?status=scheduled&limit=100`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            const events = result.data || [];
            
            // Sort events by date (earliest first)
            const sortedEvents = events.sort((a, b) => {
                const dateA = new Date(a.date);
                const dateB = new Date(b.date);
                return dateA - dateB;
            });
            
            displayUpcomingEvents(sortedEvents);
        } else {
            console.error('Failed to load events:', response.statusText);
            displayUpcomingEvents([]);
        }
    } catch (error) {
        console.error('Error loading upcoming events:', error);
        displayUpcomingEvents([]);
    }
}

// Display upcoming events in the dashboard grid
function displayUpcomingEvents(events) {
    const container = document.getElementById('upcomingEventsContainer');
    
    if (!container) return;
    
    if (events.length === 0) {
        container.innerHTML = `
            <div class="no-events">
                <i class="fas fa-calendar-plus"></i>
                <h4>No Scheduled Events</h4>
                <p>No events have been scheduled yet</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="events-list">
            ${events.map(event => {
                const eventDate = new Date(event.date);
                const day = eventDate.getDate();
                const month = eventDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
                const timeString = formatEventTime(event.time);
                const eventType = event.type ? event.type.charAt(0).toUpperCase() + event.type.slice(1) : 'Event';
                
                return `
                    <div class="event-item">
                        <div class="event-date-badge">
                            <div class="day">${day}</div>
                            <div class="month">${month}</div>
                        </div>
                        <div class="event-info">
                            <div class="event-title">${event.name}</div>
                            <div class="event-type-badge">${eventType}</div>
                            <div class="event-details">
                                <span><i class="far fa-clock"></i> ${timeString}</span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function formatEventTime(timeString) {
    if (!timeString) return 'TBA';
    
    try {
        const time = new Date(`2000-01-01T${timeString}`);
        return time.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
        });
    } catch (error) {
        return timeString;
    }
}

function viewEventDetails(eventId) {
    // Find the event from the teacher events or make API call
    alert(`Event details will be shown for event ID: ${eventId}`);
    // TODO: Implement proper event details modal or navigation
    // You can integrate this with the existing event system
}

// Load events for teacher dashboard (keep existing function for compatibility)
async function loadTeacherEvents() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            return;
        }
        
        // Get upcoming events (next 30 days)
        const today = new Date();
        const nextMonth = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
        
        const response = await fetch(`${API_BASE_URL}/api/events?startDate=${today.toISOString()}&endDate=${nextMonth.toISOString()}&status=scheduled&limit=10`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            const result = await response.json();
            teacherEvents = result.data || [];
            displayTeacherEvents(teacherEvents);
            updateTeacherCalendarWithEvents();
            
            // Also update the TeacherCalendar instance if it exists
            if (window.teacherCalendar) {
                window.teacherCalendar.setEvents(teacherEvents);
            }
        } else {
            console.error('Failed to load events:', response.statusText);
            displayTeacherEvents([]);
        }
    } catch (error) {
        console.error('Error loading events:', error);
        displayTeacherEvents([]);
    }
}

// Display events in teacher dashboard
function displayTeacherEvents(events) {
    const eventsList = document.querySelector('.events-list');
    
    if (!eventsList) {

        return;
    }
    
    if (events.length === 0) {
        eventsList.innerHTML = `
            <div class="no-events">
                <i class="fas fa-calendar-plus"></i>
                <p>No upcoming events</p>
            </div>
        `;
        return;
    }
    
    eventsList.innerHTML = events.map(event => {
        const eventDate = new Date(event.date);
        const day = eventDate.getDate();
        const month = eventDate.toLocaleDateString('en-US', { month: 'short' });
        
        const eventTypeLabels = {
            'academic': 'Academic',
            'sports': 'Sports',
            'cultural': 'Cultural',
            'field-trip': 'Field Trip',
            'celebration': 'Celebration',
            'workshop': 'Workshop'
        };
        
        return `
            <article class="event-row">
                <div class="event-date">
                    <span class="day">${day}</span>
                    <span class="month">${month}</span>
                </div>
                <div class="event-body">
                    <h4>${event.name}</h4>
                    <div class="event-meta">
                        <span class="event-type">${eventTypeLabels[event.type] || event.type}</span>
                        <span class="event-time">${formatTime(event.time)}</span>
                    </div>
                </div>
                <div class="event-actions">
                </div>
            </article>
        `;
    }).join('');
}

// Update teacher calendar with event markers
function updateTeacherCalendarWithEvents() {
    const calendarDates = document.querySelectorAll('.calendar-date');
    
    calendarDates.forEach(dateElement => {
        const day = parseInt(dateElement.textContent);
        if (isNaN(day)) return;
        
        // Check if there's an event on this day
        const hasEvent = teacherEvents.some(event => {
            const eventDate = new Date(event.date);
            return eventDate.getDate() === day;
        });
        
        if (hasEvent) {
            dateElement.classList.add('event');
        }
    });
}

// View event details for teachers
function viewTeacherEventDetails(eventId) {
    const event = teacherEvents.find(e => e._id === eventId);
    if (!event) return;
    
    // Create event details modal
    const modal = document.createElement('div');
    modal.className = 'event-details-modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>${event.name}</h3>
                <button class="close-btn" onclick="this.closest('.event-details-modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <div class="event-info">
                    <p><strong>Type:</strong> ${event.type}</p>
                    <p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>
                    <p><strong>Time:</strong> ${formatTime(event.time)}</p>
                    ${event.duration ? `<p><strong>Duration:</strong> ${event.duration}</p>` : ''}
                    ${event.description ? `<p><strong>Description:</strong> ${event.description}</p>` : ''}
                    ${event.additionalInfo ? `<p><strong>Additional Info:</strong> ${event.additionalInfo}</p>` : ''}
                    <p><strong>Status:</strong> ${event.status}</p>
                    <p><strong>Participants:</strong> ${event.currentParticipants || 0}${event.maxParticipants ? ` / ${event.maxParticipants}` : ''}</p>
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn-edit" onclick="editTeacherEvent('${event._id}'); this.closest('.event-details-modal').remove();">Edit Event</button>
                <button class="btn-secondary" onclick="this.closest('.event-details-modal').remove()">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Edit event (redirect to event management page)
function editTeacherEvent(eventId) {
    window.location.href = `event-activity-management.html?edit=${eventId}`;
}

// Format time for display
function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
}

// Calendar functionality
function generateCalendar() {
    const calendarDates = document.getElementById('calendarDates');
    if (!calendarDates) return;
    
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const today = currentDate.getDate();
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Clear previous dates
    calendarDates.innerHTML = '';
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        const emptyDate = document.createElement('div');
        emptyDate.classList.add('calendar-date');
        calendarDates.appendChild(emptyDate);
    }
    
    // Add days of the month
    for (let day = 1; day <= daysInMonth; day++) {
        const dateElement = document.createElement('div');
        dateElement.classList.add('calendar-date');
        dateElement.textContent = day;
        
        // Highlight today
        if (day === today) {
            dateElement.classList.add('today');
        }
        
        // Add event markers for specific dates (15th and 23rd)
        if (day === 15 || day === 23) {
            dateElement.classList.add('event');
        }
        
        // Add click event
        dateElement.addEventListener('click', function() {
            // Remove previous selections
            document.querySelectorAll('.calendar-date.selected').forEach(el => {
                el.classList.remove('selected');
            });
            // Add selection to clicked date
            this.classList.add('selected');
        });
        
        calendarDates.appendChild(dateElement);
    }
}

/* Quick Access function removed */

// Arrow key navigation (left/right)
document.addEventListener('keydown', (e)=>{
    const cards = document.querySelectorAll('.qa-item');
    if (!cards.includes(document.activeElement)) return;
    const idx = Array.from(cards).indexOf(document.activeElement);
    if (e.key==='ArrowRight') { e.preventDefault(); cards[(idx+1)%cards.length].focus(); }
    if (e.key==='ArrowLeft') { e.preventDefault(); cards[(idx-1+cards.length)%cards.length].focus(); }
});

// Progress rings animation
function animateProgressRings() {
    const progressRings = document.querySelectorAll('.progress-ring');
    
    progressRings.forEach(ring => {
        const progress = ring.dataset.progress || 85;
        const percentage = parseInt(progress);
        
        // Animate the progress ring
        ring.style.background = `conic-gradient(#ff8c42 0% ${percentage}%, #e0e0e0 ${percentage}% 100%)`;
    });
}

// Gallery interactions
function initializeGallery() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach((item, index) => {
        // Add background colors for demo
        const colors = ['#ff8c42', '#4285f4', '#34a853', '#ea4335', '#fbbc04', '#9c27b0'];
        item.style.background = colors[index % colors.length];
        
        item.addEventListener('click', function() {
            // Add click animation
            this.style.transform = 'scale(0.95)';
            setTimeout(() => {
                this.style.transform = 'scale(1.05)';
                setTimeout(() => {
                    this.style.transform = 'scale(1)';
                }, 150);
            }, 150);

        });
    });
}

// Contact form handling
function initializeContactForm() {
    const contactForm = document.querySelector('.contact-form');
    if (!contactForm) return;
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const name = this.querySelector('input[placeholder*="Name"]').value;
        const email = this.querySelector('input[placeholder="Email"]').value;
        const subject = this.querySelector('input[placeholder="Subject"]').value;
        const message = this.querySelector('textarea').value;
        
        // Simple validation
        if (!name || !email || !subject || !message) {
            showNotification('Please fill in all fields', 'error');
            return;
        }
        
        if (!isValidEmail(email)) {
            showNotification('Please enter a valid email address', 'error');
            return;
        }
        
        // Simulate form submission
        const submitBtn = this.querySelector('.send-btn');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;
        
        setTimeout(() => {
            showNotification('Message sent successfully!', 'success');
            this.reset();
            submitBtn.textContent = originalText;
            submitBtn.disabled = false;
        }, 2000);
    });
}

// Email validation helper
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// View More buttons functionality
function initializeViewMoreButtons() {
    const viewMoreButtons = document.querySelectorAll('.view-more-btn');
    
    viewMoreButtons.forEach(button => {
        button.addEventListener('click', function() {
            const section = this.closest('.lesson-plan-section, .gallery-section');
            
            if (section && section.classList.contains('lesson-plan-section')) {
                // Add more lesson items
                const lessonList = section.querySelector('.lesson-list');
                for (let i = 0; i < 3; i++) {
                    const newLesson = document.createElement('div');
                    newLesson.className = 'lesson-item';
                    newLesson.innerHTML = `
                        <div class="lesson-indicator"></div>
                        <div class="lesson-content">
                            <h4>Advanced Algorithm</h4>
                            <p>April 2023</p>
                        </div>
                    `;
                    lessonList.appendChild(newLesson);
                }
                this.textContent = this.textContent === 'View More' ? 'Show Less' : 'View More';
            } else if (section && section.classList.contains('gallery-section')) {
                // Add more gallery items
                const galleryGrid = section.querySelector('.gallery-grid');
                for (let i = 0; i < 6; i++) {
                    const newItem = document.createElement('div');
                    newItem.className = 'gallery-item';
                    const colors = ['#ff8c42', '#4285f4', '#34a853', '#ea4335', '#fbbc04', '#9c27b0'];
                    newItem.style.background = colors[Math.floor(Math.random() * colors.length)];
                    galleryGrid.appendChild(newItem);
                    
                    // Add click event to new item
                    newItem.addEventListener('click', function() {
                        this.style.transform = 'scale(0.95)';
                        setTimeout(() => {
                            this.style.transform = 'scale(1.05)';
                            setTimeout(() => {
                                this.style.transform = 'scale(1)';
                            }, 150);
                        }, 150);
                    });
                }
                this.textContent = this.textContent === 'View More' ? 'Show Less' : 'View More';
            }
        });
    });
}

// Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
        color: white;
        border-radius: 12px;
        box-shadow: 0 8px 25px rgba(0,0,0,0.15);
        z-index: 1000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
        font-weight: 500;
    `;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Load teacher profile data
async function loadTeacherProfile() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            window.location.href = '../../login.html';
            return;
        }

        const response = await fetch(`${API_BASE_URL}/api/teacher/profile`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401) {

                localStorage.removeItem('token');
                localStorage.removeItem('user');
                localStorage.removeItem('teacherProfile');
                localStorage.removeItem('userRole');
                window.location.href = '../../login.html';
                return;
            }
            throw new Error(`Failed to load profile: ${response.status}`);
        }

        const data = await response.json();

        if (data.success && data.data && data.data.teacher) {
            const teacher = data.data.teacher;
            
            // Validate that the API response matches any cached user data
            const cachedUser = localStorage.getItem('user');
            if (cachedUser) {
                try {
                    const cached = JSON.parse(cachedUser);
                    if (cached._id !== teacher._id) {

                        localStorage.removeItem('user');
                        localStorage.removeItem('teacherProfile');
                    }
                } catch (e) {

                    localStorage.removeItem('user');
                    localStorage.removeItem('teacherProfile');
                }
            }
            
            populateTeacherDashboard(teacher);

            try {
                localStorage.setItem('teacherProfile', JSON.stringify(teacher));
                if (localStorage.getItem('userRole') === 'teacher') {
                    localStorage.setItem('user', JSON.stringify(teacher));
                }
            } catch (_) {}
        } else {
            console.error('Invalid response format for teacher dashboard:', data);
        }

    } catch (error) {
        console.error('Load teacher profile error:', error);
        // Removed popup notification to prevent refresh error messages
        // showNotification('Failed to load profile data', 'error');
    }
}

// Load teacher's assigned class and students
async function loadTeacherClassAndStudents() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            return;
        }

        // Get teacher's students from API
        const response = await fetch(`${API_BASE_URL}/api/teacher/students`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            console.warn('Failed to load teacher students, status:', response.status);
            return;
        }

        const data = await response.json();
        
        if (data.success && data.data) {
            const { className, classId, students = [], attendance = {} } = data.data;

            
            // Update the class display in profile
            const teacherClass = document.getElementById('teacherClass');
            if (teacherClass && className) {
                teacherClass.textContent = `Class: ${className}`;
            }
            
            // Update attendance card header with class name
            const classNameElement = document.getElementById('teacherClassName');
            if (classNameElement && className) {
                classNameElement.textContent = className;
            }
            
            // Update total students display
            const totalElement = document.getElementById('totalStudents');
            if (totalElement && attendance.totalStudents !== undefined) {
                totalElement.textContent = attendance.totalStudents;
            }
            
            // Update attendance breakdown by gender
            updateAttendanceDisplay(attendance);
            
            // Display students in the attendance section
            displayClassStudents(students, className);
            
            // Store class data in window for later use
            window.teacherClassData = {
                className,
                classId,
                students,
                attendance
            };
            
        } else {
            console.warn('Invalid response format for teacher students:', data);
        }
    } catch (error) {
        console.error('Load teacher students error:', error);
    }
}

// Update the attendance display with real data
function updateAttendanceDisplay(attendance) {
    // Update girls present
    const girlsElement = document.getElementById('girlsPresent');
    const girlsTotalElement = document.getElementById('girlsTotal');
    if (girlsElement && attendance.presentGirlsToday !== undefined) {
        girlsElement.textContent = attendance.presentGirlsToday;
    }
    if (girlsTotalElement && attendance.totalGirls !== undefined) {
        girlsTotalElement.textContent = `of ${attendance.totalGirls} total`;
    }
    
    // Update boys present
    const boysElement = document.getElementById('boysPresent');
    const boysTotalElement = document.getElementById('boysTotal');
    if (boysElement && attendance.presentBoysToday !== undefined) {
        boysElement.textContent = attendance.presentBoysToday;
    }
    if (boysTotalElement && attendance.totalBoys !== undefined) {
        boysTotalElement.textContent = `of ${attendance.totalBoys} total`;
    }
    
    // Update attendance status
    const statusElement = document.getElementById('attendanceStatus');
    if (statusElement) {
        const { totalStudents = 0, presentToday = 0 } = attendance;
        if (presentToday > 0) {
            const attendancePercentage = Math.round((presentToday / totalStudents) * 100);
            statusElement.textContent = `${presentToday}/${totalStudents} present today (${attendancePercentage}%)`;
            statusElement.parentElement.style.borderLeftColor = '#4caf50';
            statusElement.parentElement.style.background = 'rgba(76, 175, 80, 0.1)';
        } else {
            statusElement.textContent = 'No attendance marked today';
            statusElement.parentElement.style.borderLeftColor = '#ff9800';
            statusElement.parentElement.style.background = 'rgba(255, 152, 0, 0.1)';
        }
    }
}

// Display students in the Student Attendance section
function displayClassStudents(students, className) {

    
    // Find the attendance section
    const attendanceWeeklyDays = document.getElementById('attendanceWeeklyDays');
    if (!attendanceWeeklyDays) {
        console.warn('attendanceWeeklyDays element not found');
        return;
    }
    
    // If students array is empty, show empty message
    if (!students || students.length === 0) {
        attendanceWeeklyDays.innerHTML = '<div style="text-align: center; padding: 20px; color: #999;">No students in this class</div>';
        return;
    }
    
    // Build student list HTML
    let studentsHTML = '';
    students.forEach((student, index) => {
        studentsHTML += `
            <div class="student-item" data-student-id="${student.id || student._id}">
                <div class="student-info">
                    <div class="student-name">${student.name}</div>
                    <div class="student-id">${student.indexNo}</div>
                </div>
                <div class="student-actions">
                    <button class="attendance-btn" data-status="present" title="Mark Present">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="attendance-btn" data-status="absent" title="Mark Absent">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    // Replace the content with actual student list
    attendanceWeeklyDays.innerHTML = `
        <div class="students-list">
            ${studentsHTML}
        </div>
    `;
    
    // Add event listeners to attendance buttons
    attachStudentAttendanceListeners();
}

// Attach event listeners to student attendance buttons
function attachStudentAttendanceListeners() {
    const attendanceBtns = document.querySelectorAll('.attendance-btn');
    attendanceBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            const studentItem = this.closest('.student-item');
            const status = this.dataset.status;
            const studentId = studentItem.dataset.studentId;
            
            // Toggle active state
            studentItem.classList.toggle(`marked-${status}`);
            
            // Here you would typically send the attendance data to the backend

        });
    });
}

// Populate dashboard with teacher data
function populateTeacherDashboard(teacher) {

    
    // Update header profile
    const userName = document.getElementById('userName');
    const fullName = `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim();
    if (userName) {
        userName.textContent = fullName || 'Teacher';

    } else {
        console.warn('🎯 TEACHER DASHBOARD: userName element not found!');
    }
    
    // Update teacher ID
    const teacherId = document.getElementById('teacherId');
    if (teacherId) {
        const id = teacher.indexNo || teacher._id || '--';
        teacherId.textContent = `ID: ${id}`;

    }
    
    // Update teacher class
    const teacherClass = document.getElementById('teacherClass');
    if (teacherClass) {
        const assignedClass = teacher.profile?.class || teacher.profile?.classId || '--';
        teacherClass.textContent = `Class: ${assignedClass}`;

    }
    
    // Handle profile picture - use uploaded avatar or default icon
    const profileAvatar = document.getElementById('profileAvatar');

    
    if (profileAvatar) {
        const avatarSrc = teacher.profilePicture || teacher.profile?.avatar;

        
                        const setInitialsFallback = () => {
                                const firstLetter = (teacher.firstName?.[0] || 'T').toUpperCase();
                                const svg = `
                                        <svg xmlns='http://www.w3.org/2000/svg' width='40' height='40'>
                                            <defs>
                                                <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
                                                    <stop offset='0%' stop-color='#4CAF50'/>
                                                    <stop offset='100%' stop-color='#2e7d32'/>
                                                </linearGradient>
                                            </defs>
                                            <rect rx='20' ry='20' width='40' height='40' fill='url(#g)'/>
                                            <text x='50%' y='55%' dominant-baseline='middle' text-anchor='middle'
                                                        font-family='Poppins, Arial, sans-serif' font-size='18' fill='white'>${firstLetter}</text>
                                        </svg>`;
                                const defaultAvatar = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
                                profileAvatar.src = defaultAvatar;

                        };

                        if (avatarSrc) {
                                // Use uploaded profile picture
                                profileAvatar.src = avatarSrc;
                                // If the provided URL fails, fallback to initials avatar
                                profileAvatar.onerror = () => setInitialsFallback();

                        } else {
                                setInitialsFallback();
                        }
    } else {
        console.error('🎯 TEACHER DASHBOARD: ❌ profileAvatar element not found!');
    }

}

// Update teacher profile information (legacy function - now loads from API)
function updateTeacherProfile() {
    // Load real teacher profile data from API
    loadTeacherProfile();
    // Load teacher's class and students
    loadTeacherClassAndStudents();
}

// Add ripple effect CSS
const rippleCSS = `
@keyframes ripple {
    to {
        transform: scale(2);
        opacity: 0;
    }
}
`;

const style = document.createElement('style');
style.textContent = rippleCSS;
document.head.appendChild(style);

// Initialize all functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Hydrate header instantly from cached user profile if role matches
    try {
        const role = localStorage.getItem('userRole');
        if (role === 'teacher') {
            const raw = localStorage.getItem('teacherProfile') || localStorage.getItem('user');
            if (raw) {
                const cached = JSON.parse(raw);
                const nameEl = document.getElementById('userName');
                if (nameEl) {
                    const fullName = (`${cached.firstName || ''} ${cached.lastName || ''}`.trim()) || cached.fullName || 'Teacher';
                    nameEl.textContent = fullName;
                }
                const avatarEl = document.getElementById('profileAvatar');
                if (avatarEl) {
                    const src = (cached.profile && cached.profile.avatar) || cached.profilePhoto;
                    if (src) avatarEl.src = src;
                }
            }
        }
    } catch (_) {}
    generateCalendar();
    loadTeacherEvents(); // Load events for teacher dashboard
    animateProgressRings();
    initializeGallery();
    initializeContactForm();
    initializeViewMoreButtons();
    updateTeacherProfile();
    
    // Load today's meal summary
    loadTodayMealSummary();
    
    // Removed welcome popup notification
    // setTimeout(() => {
    //     showNotification('Welcome to Bubby Teacher Dashboard!', 'success');
    // }, 1000);
    
    // Listen for meal data updates from other pages
    window.addEventListener('mealDataUpdated', function(event) {

        loadTodayMealSummary();
    });
    
    // Listen for event updates from other pages
    window.addEventListener('eventsUpdated', function(event) {

        loadTeacherEvents();
    });
});





// Handle window resize for responsive behavior
window.addEventListener('resize', function() {
    // Regenerate calendar if needed
    generateCalendar();
});

// Add smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Load today's meal summary for teacher dashboard
async function loadTodayMealSummary() {
    try {

        
        const response = await fetch(`${API_BASE_URL}/api/meals/today`, {
            method: 'GET',
            headers: {
                    Authorization: 'Bearer '+localStorage.getItem('token'),
                'Content-Type': 'application/json',
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to load meal summary: ${response.status}`);
        }

        const result = await response.json();

        if (result.success && result.data) {
            displayTeacherMealSummary(result.data);
        } else {
            throw new Error('Invalid response format');
        }

    } catch (error) {
        console.error('Error loading today\'s meal summary for teacher:', error);
        displayTeacherMealSummaryError();
    }
}

// Display today's meal summary in the teacher dashboard
function displayTeacherMealSummary(mealData) {
    const mealPillsContainer = document.getElementById('teacherMealPills');
    const mealDateElement = document.getElementById('teacherMealDate');
    
    if (!mealPillsContainer) {
        console.error('Teacher meal pills container not found');
        return;
    }

    // Update date display
    if (mealDateElement) {
        const date = new Date(mealData.date);
        const dayName = mealData.day.charAt(0).toUpperCase() + mealData.day.slice(1);
        mealDateElement.textContent = `${dayName}, ${date.toLocaleDateString()}`;
    }

    // Clear loading state
    mealPillsContainer.innerHTML = '';

    // Check if today is Saturday or Sunday
    const today = new Date();
    const dayOfWeek = today.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // 0 = Sunday, 6 = Saturday

    if (isWeekend) {

        mealPillsContainer.innerHTML = `
            <div class="meal-empty-state">
                <i class="fas fa-utensils"></i>
                <p>Today is a holiday.</p>
            </div>
        `;
        return;
    }

    // Check if there are any meals
    if (!mealData.hasMeals) {
        mealPillsContainer.innerHTML = `
            <div class="meal-empty-state">
                <i class="fas fa-utensils"></i>
                <p>No meals planned for today</p>
                <small>Check back later for updates</small>
            </div>
        `;
        return;
    }

    // Create meal pills
    const mealTypes = [
        { key: 'breakfast', icon: 'fas fa-mug-hot', label: 'Breakfast' },
        { key: 'snacks', icon: 'fas fa-apple-alt', label: 'Snacks' },
        { key: 'lunch', icon: 'fas fa-utensils', label: 'Lunch' },
        { key: 'dinner', icon: 'fas fa-moon', label: 'Dinner' }
    ];

    mealTypes.forEach(mealType => {
        const items = mealData[mealType.key] || [];
        if (items.length > 0) {
            const pill = document.createElement('div');
            pill.className = 'pill';
            pill.innerHTML = `
                <i class="${mealType.icon}"></i>
                <div class="pill-body">
                    <strong>${mealType.label}</strong>
                    ${items.map(item => `<span>${item}</span>`).join('')}
                </div>
            `;
            mealPillsContainer.appendChild(pill);
        }
    });
}

// Display error state for teacher meal summary
function displayTeacherMealSummaryError() {
    const mealPillsContainer = document.getElementById('teacherMealPills');
    if (!mealPillsContainer) return;

    mealPillsContainer.innerHTML = `
        <div class="meal-error-state">
            <i class="fas fa-exclamation-triangle"></i>
            <p>Unable to load today's meals</p>
            <small>Please check your connection and try again</small>
        </div>
    `;
}

// Add loading animation
window.addEventListener('load', function() {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
});

// Function to show sections for Quick Access navigation
function showSection(sectionId) {
    // Handle special navigation cases
    if (sectionId === 'gallery') {
        window.location.href = 'teacher-gallery.html';
        return;
    }
    
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

// Dynamic Calendar Class for Teacher Dashboard
class TeacherCalendar {
    constructor() {
        this.currentDate = new Date();
        this.displayDate = new Date();
        this.events = [];
        this.holidays = [];
        
        this.monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.render();
        this.loadCalendarData();
    }
    
    bindEvents() {
        const prevBtn = document.getElementById('prevMonth');
        const nextBtn = document.getElementById('nextMonth');
        
        if (prevBtn) prevBtn.addEventListener('click', () => this.previousMonth());
        if (nextBtn) nextBtn.addEventListener('click', () => this.nextMonth());
    }
    
    previousMonth() {
        this.displayDate.setMonth(this.displayDate.getMonth() - 1);
        this.render();
    }
    
    nextMonth() {
        this.displayDate.setMonth(this.displayDate.getMonth() + 1);
        this.render();
    }
    
    setEvents(events) {
        this.events = events || [];
        this.render();
    }
    
    setHolidays(holidays) {
        this.holidays = holidays || [];
        this.render();
    }
    
    render() {
        const monthYearElement = document.getElementById('currentMonthYear');
        const gridElement = document.getElementById('fullCalendarGrid');
        
        if (!monthYearElement || !gridElement) return;
        
        // Update month and year display
        monthYearElement.textContent = `${this.monthNames[this.displayDate.getMonth()]} ${this.displayDate.getFullYear()}`;
        
        // Clear previous calendar
        gridElement.innerHTML = '';
        
        // Get first day of month and number of days
        const firstDay = new Date(this.displayDate.getFullYear(), this.displayDate.getMonth(), 1);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());
        
        // Generate calendar dates (6 weeks)
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dateElement = document.createElement('div');
            dateElement.className = 'calendar-date';
            dateElement.textContent = date.getDate();
            
            // Add classes for styling
            if (date.getMonth() !== this.displayDate.getMonth()) {
                dateElement.classList.add('muted');
            }
            
            if (this.isSameDay(date, this.currentDate)) {
                dateElement.classList.add('today');
            }
            
            if (this.hasEvent(date)) {
                // Check if event is upcoming (in the future)
                if (date >= this.currentDate) {
                    dateElement.classList.add('has-upcoming-event');
                } else {
                    dateElement.classList.add('has-event');
                }
            }
            
            if (this.isHoliday(date)) {
                dateElement.classList.add('holiday');
            }
            
            // Add click event
            dateElement.addEventListener('click', () => this.onDateClick(date));
            
            gridElement.appendChild(dateElement);
        }
    }
    
    isSameDay(date1, date2) {
        return date1.getDate() === date2.getDate() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getFullYear() === date2.getFullYear();
    }
    
    hasEvent(date) {
        return this.events.some(event => {
            const eventDate = new Date(event.date);
            return this.isSameDay(date, eventDate);
        });
    }
    
    isHoliday(date) {
        return this.holidays.some(holiday => {
            const holidayDate = new Date(holiday.date);
            return this.isSameDay(date, holidayDate);
        });
    }
    
    onDateClick(date) {

        // You can add custom logic here for when a date is clicked
        // For example, show events for that day
    }
    
    loadCalendarData() {
        // Simulate loading events and holidays
        // In a real application, this would fetch from an API
        const sampleHolidays = [
            { date: '2025-12-25', name: 'Christmas Day' },
            { date: '2025-12-31', name: 'New Year\'s Eve' },
            { date: '2025-01-01', name: 'New Year\'s Day' }
        ];
        
        this.setHolidays(sampleHolidays);
        
        // Use existing events if available
        if (window.teacherEvents) {
            this.setEvents(window.teacherEvents);
        }
    }
}

// Class Statistics Management
class ClassStatistics {
    constructor() {
        this.classData = {
            className: 'Class 5A',
            totalStudents: 28,
            totalGirls: 15,
            totalBoys: 13,
            presentGirls: 0,
            presentBoys: 0,
            attendanceMarked: false
        };
        
        this.init();
    }
    
    init() {
        this.loadClassData();
        this.updateDisplay();
    }
    
    loadClassData() {
        // In a real application, this would fetch from an API
        // For now, we'll use sample data and localStorage
        
        const savedData = localStorage.getItem('teacherClassData');
        if (savedData) {
            this.classData = { ...this.classData, ...JSON.parse(savedData) };
        }
        
        // Check if attendance was marked today
        const lastAttendanceDate = localStorage.getItem('lastAttendanceDate');
        const today = new Date().toDateString();
        
        if (lastAttendanceDate === today) {
            this.classData.attendanceMarked = true;
            // Load attendance data from localStorage
            const attendanceData = JSON.parse(localStorage.getItem('todayAttendance') || '{}');
            this.classData.presentGirls = attendanceData.presentGirls || 0;
            this.classData.presentBoys = attendanceData.presentBoys || 0;
        } else {
            this.classData.attendanceMarked = false;
            this.classData.presentGirls = 0;
            this.classData.presentBoys = 0;
        }
    }
    
    updateDisplay() {
        // Update class name
        const classNameElement = document.getElementById('teacherClassName');
        if (classNameElement) {
            classNameElement.textContent = this.classData.className;
        }
        
        // Update total students
        const totalElement = document.getElementById('totalStudents');
        if (totalElement) {
            totalElement.textContent = this.classData.totalStudents;
        }
        
        // Update girls present
        const girlsElement = document.getElementById('girlsPresent');
        const girlsTotalElement = document.getElementById('girlsTotal');
        if (girlsElement) {
            girlsElement.textContent = this.classData.presentGirls;
        }
        if (girlsTotalElement) {
            girlsTotalElement.textContent = `of ${this.classData.totalGirls} total`;
        }
        
        // Update boys present
        const boysElement = document.getElementById('boysPresent');
        const boysTotalElement = document.getElementById('boysTotal');
        if (boysElement) {
            boysElement.textContent = this.classData.presentBoys;
        }
        if (boysTotalElement) {
            boysTotalElement.textContent = `of ${this.classData.totalBoys} total`;
        }
        
        // Update attendance status
        const statusElement = document.getElementById('attendanceStatus');
        if (statusElement) {
            if (this.classData.attendanceMarked) {
                const totalPresent = this.classData.presentGirls + this.classData.presentBoys;
                const attendancePercentage = Math.round((totalPresent / this.classData.totalStudents) * 100);
                statusElement.textContent = `Attendance marked - ${totalPresent}/${this.classData.totalStudents} present (${attendancePercentage}%)`;
                statusElement.parentElement.style.borderLeftColor = '#4caf50';
                statusElement.parentElement.style.background = 'rgba(76, 175, 80, 0.1)';
            } else {
                statusElement.textContent = 'Attendance not marked today';
                statusElement.parentElement.style.borderLeftColor = '#ff9800';
                statusElement.parentElement.style.background = 'rgba(255, 152, 0, 0.1)';
            }
        }
    }
    
    markAttendance(presentGirls, presentBoys) {
        this.classData.presentGirls = presentGirls;
        this.classData.presentBoys = presentBoys;
        this.classData.attendanceMarked = true;
        
        // Save to localStorage
        const today = new Date().toDateString();
        localStorage.setItem('lastAttendanceDate', today);
        localStorage.setItem('todayAttendance', JSON.stringify({
            presentGirls,
            presentBoys,
            date: today
        }));
        
        this.updateDisplay();
    }
}


// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize calendar
    window.teacherCalendar = new TeacherCalendar();
    
    // Initialize class statistics
    window.classStats = new ClassStatistics();
    
    // Load the original working meal functionality
    loadTodayMealSummary();
});


// Function to simulate attendance marking (for testing)
function simulateAttendanceMarking() {
    if (window.classStats) {
        // Simulate marking attendance: 12 girls and 11 boys present
        window.classStats.markAttendance(12, 11);
    }
}

// Export for debugging (remove in production)
window.simulateAttendanceMarking = simulateAttendanceMarking;
