// Logout function
function logout() {
    // Clear local storage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    localStorage.removeItem('studentProfile');
    
    // Redirect to home page
    window.location.href = '../../index.html';
}

// Event Management
let studentEvents = [];

// Load events for student dashboard
async function loadStudentEvents() {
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
            studentEvents = result.data || [];
            displayStudentEvents(studentEvents);
            updateCalendarWithEvents();
        } else {
            console.error('Failed to load events:', response.statusText);
            displayStudentEvents([]);
        }
    } catch (error) {
        console.error('Error loading events:', error);
        displayStudentEvents([]);
    }
}

// Display events in student dashboard
function displayStudentEvents(events) {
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
            <div class="event-item clickable" onclick="viewEventDetails('${event._id}')" data-event="${event._id}">
                <div class="event-date">
                    <span class="day">${day}</span>
                    <span class="month">${month}</span>
                </div>
                <div class="event-content">
                    <h4>${event.name}</h4>
                    <div class="event-meta">
                        <span class="event-type">${eventTypeLabels[event.type] || event.type}</span>
                        <span class="event-time">${formatTime(event.time)}</span>
                    </div>
                </div>
                <div class="event-actions">
                    <button class="rsvp-btn" aria-label="RSVP" onclick="rsvpEvent('${event._id}', event)"><i class="fas fa-calendar-check"></i></button>
                </div>
            </div>
        `;
    }).join('');
}

// Update calendar with event markers
function updateCalendarWithEvents() {
    const calendarDates = document.querySelectorAll('.calendar-date');
    
    calendarDates.forEach(dateElement => {
        const day = parseInt(dateElement.textContent);
        if (isNaN(day)) return;
        
        // Check if there's an event on this day
        const hasEvent = studentEvents.some(event => {
            const eventDate = new Date(event.date);
            return eventDate.getDate() === day;
        });
        
        if (hasEvent) {
            dateElement.classList.add('event');
        }
    });
}

// View event details
function viewEventDetails(eventId) {
    const event = studentEvents.find(e => e._id === eventId);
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
                </div>
            </div>
            <div class="modal-footer">
                <button class="rsvp-btn" aria-label="RSVP" onclick="rsvpEvent('${event._id}', event); this.closest('.event-details-modal').remove();"><i class="fas fa-calendar-check"></i></button>
                <button class="btn-secondary" onclick="this.closest('.event-details-modal').remove()">Close</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// RSVP for event
async function rsvpEvent(eventId, event) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE_URL}/api/events/${eventId}/register`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (response.ok) {
            // Update button state (support icon-only buttons)
            const button = event && event.target ? event.target : null;
            if (button) {
                button.innerHTML = '<i class="fas fa-check"></i>';
                button.classList.add('confirmed');
                button.disabled = true;
            }

            // Show success message
            showNotification('Successfully registered for the event!', 'success');
        } else {
            const error = await response.json();
            showNotification(error.message || 'Failed to register for event', 'error');
        }
    } catch (error) {
        console.error('Error registering for event:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

// Format time for display
function formatTime(timeString) {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 1000;
        animation: slideInRight 0.3s ease;
    `;
    
    if (type === 'success') {
        notification.style.background = '#28a745';
    } else if (type === 'error') {
        notification.style.background = '#dc3545';
    } else {
        notification.style.background = '#007bff';
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Calendar state for dynamic month navigation
let calendarState = {
    currentMonth: new Date().getMonth(),
    currentYear: new Date().getFullYear(),
    eventDates: [] // Will store event dates from API
};

// Calendar functionality - Dynamic with month navigation
function generateCalendar() {
    const calendarDates = document.getElementById('calendarDates');
    const currentMonthEl = document.querySelector('.current-month');
    
    // Check if calendar element exists
    if (!calendarDates) {

        return;
    }
    
    const { currentMonth, currentYear } = calendarState;
    const today = new Date();
    const isCurrentMonth = today.getMonth() === currentMonth && today.getFullYear() === currentYear;
    const todayDate = isCurrentMonth ? today.getDate() : null;
    
    // Get first day of month and number of days
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    
    // Update month display
    if (currentMonthEl) {
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                           'July', 'August', 'September', 'October', 'November', 'December'];
        currentMonthEl.textContent = `${monthNames[currentMonth]} ${currentYear}`;
    }
    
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
        if (day === todayDate) {
            dateElement.classList.add('today');
        }
        
        // Check if date has an event from API
        const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        if (calendarState.eventDates.includes(dateStr)) {
            dateElement.classList.add('event');
            dateElement.title = 'Event scheduled';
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

// Setup calendar navigation
function setupCalendarNavigation() {
    const prevMonthBtn = document.querySelector('.prev-month');
    const nextMonthBtn = document.querySelector('.next-month');
    
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener('click', () => {
            calendarState.currentMonth--;
            if (calendarState.currentMonth < 0) {
                calendarState.currentMonth = 11;
                calendarState.currentYear--;
            }
            generateCalendar();
        });
    }
    
    if (nextMonthBtn) {
        nextMonthBtn.addEventListener('click', () => {
            calendarState.currentMonth++;
            if (calendarState.currentMonth > 11) {
                calendarState.currentMonth = 0;
                calendarState.currentYear++;
            }
            generateCalendar();
        });
    }
}

// Update calendar with event dates from API
function updateCalendarWithEvents() {
    if (!studentEvents || studentEvents.length === 0) {
        calendarState.eventDates = [];
        generateCalendar();
        return;
    }
    
    // Extract unique date strings from events
    calendarState.eventDates = studentEvents
        .map(event => {
            if (!event.date) return null;
            const eventDate = new Date(event.date);
            return `${eventDate.getFullYear()}-${String(eventDate.getMonth() + 1).padStart(2, '0')}-${String(eventDate.getDate()).padStart(2, '0')}`;
        })
        .filter(date => date !== null);
    
    // Regenerate calendar with event markers
    generateCalendar();
}

// Menu card interactions
function initializeMenuCards() {
    const menuCards = document.querySelectorAll('.menu-card');
    
    menuCards.forEach(card => {
        card.addEventListener('click', function() {
            const cardTitle = this.querySelector('span').textContent;
            
            // Add ripple effect
            const ripple = document.createElement('div');
            ripple.style.position = 'absolute';
            ripple.style.borderRadius = '50%';
            ripple.style.background = 'rgba(255, 140, 66, 0.3)';
            ripple.style.transform = 'scale(0)';
            ripple.style.animation = 'ripple 0.6s linear';
            ripple.style.left = '50%';
            ripple.style.top = '50%';
            ripple.style.width = '100px';
            ripple.style.height = '100px';
            ripple.style.marginLeft = '-50px';
            ripple.style.marginTop = '-50px';
            
            this.style.position = 'relative';
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
            
            // Log the action (in a real app, this would navigate or open a modal)

        });
    });
}

// Progress circles animation
function animateProgressCircles() {
    const progressCircles = document.querySelectorAll('.progress-circle');
    
    progressCircles.forEach(circle => {
        const percentage = circle.querySelector('span').textContent;
        const numericPercentage = parseInt(percentage);
        
        // Animate the progress circle
        circle.style.background = `conic-gradient(#ff8c42 0% ${numericPercentage}%, #e0e0e0 ${numericPercentage}% 100%)`;
    });
}

// Gallery interactions
function initializeGallery() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    
    galleryItems.forEach((item, index) => {
        // Add background images (placeholder)
        const colors = ['#ff8c42', '#4285f4', '#34a853', '#ea4335', '#fbbc04'];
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
    
    // Check if contact form exists
    if (!contactForm) {

        return;
    }
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = new FormData(this);
        const name = this.querySelector('input[placeholder="Your Name"]').value;
        const email = this.querySelector('input[placeholder="Email"]').value;
        const subject = this.querySelector('input[placeholder="Subject"]').value;
        const message = this.querySelector('textarea').value;
        
        // Simple validation
        if (!name || !email || !subject || !message) {
            alert('Please fill in all fields');
            return;
        }
        
        if (!isValidEmail(email)) {
            alert('Please enter a valid email address');
            return;
        }
        
        // Simulate form submission
        const submitBtn = this.querySelector('.send-btn');
        const originalText = submitBtn.textContent;
        submitBtn.textContent = 'Sending...';
        submitBtn.disabled = true;
        
        setTimeout(() => {
            alert('Message sent successfully!');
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
            const section = this.closest('.lesson-plan, .gallery-section');
            
            if (section.classList.contains('lesson-plan')) {
                // Add more lesson items
                const lessonItems = section.querySelector('.lesson-items');
                for (let i = 0; i < 3; i++) {
                    const newLesson = document.createElement('div');
                    newLesson.className = 'lesson-item';
                    newLesson.innerHTML = `
                        <div class="lesson-color blue"></div>
                        <div class="lesson-content">
                            <h4>Advanced Algorithm</h4>
                            <p>April 2023</p>
                        </div>
                    `;
                    lessonItems.appendChild(newLesson);
                }
                this.textContent = 'Show Less';
            } else if (section.classList.contains('gallery-section')) {
                // Add more gallery items
                const galleryGrid = section.querySelector('.gallery-grid');
                for (let i = 0; i < 6; i++) {
                    const newItem = document.createElement('div');
                    newItem.className = 'gallery-item';
                    galleryGrid.appendChild(newItem);
                }
                this.textContent = 'Show Less';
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
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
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
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Mobile menu toggle
function initializeMobileMenu() {
    // Add mobile menu button if screen is small
    if (window.innerWidth <= 768) {
        const navbar = document.querySelector('.navbar');
        const navMenu = document.querySelector('.nav-menu');
        
        // Check if navbar and navMenu elements exist
        if (!navbar || !navMenu) {

            return;
        }
        
        const menuToggle = document.createElement('button');
        menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
        menuToggle.style.cssText = `
            background: none;
            border: none;
            color: white;
            font-size: 1.5rem;
            cursor: pointer;
            display: none;
        `;
        
        if (window.innerWidth <= 768) {
            menuToggle.style.display = 'block';
            navbar.insertBefore(menuToggle, navMenu);
            
            menuToggle.addEventListener('click', function() {
                navMenu.style.display = navMenu.style.display === 'none' ? 'flex' : 'none';
            });
        }
    }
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

// Quick access navigation behavior
function setupQuickAccessNavigation() {
    const cards = Array.from(document.querySelectorAll('.qa-item'));
    if (!cards.length) return;

    const setActive = (target) => {
        cards.forEach(c => {
            const active = c.dataset.section === target;
            c.classList.toggle('active', active);
            c.setAttribute('aria-selected', String(active));
        });
    };

    // Scroll and set active
    window.navigateToSection = function(sectionId) {
        // Handle special navigation cases
        if (sectionId === 'gallery') {
            window.location.href = 'student-gallery.html';
            return;
        }
        
        const el = document.getElementById(sectionId);
        if (el) {
            setActive(sectionId);
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    // Keyboard support
    cards.forEach(card => {
        card.tabIndex = 0;
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                window.navigateToSection(card.dataset.section);
            }
        });
    });

    // Hotkeys 1..4
    window.addEventListener('keydown', (e) => {
        if (['1','2','3','4'].includes(e.key) && !/input|textarea/i.test(document.activeElement.tagName)) {
            const idx = parseInt(e.key, 10) - 1;
            if (cards[idx]) {
                e.preventDefault();
                cards[idx].click();
            }
        }
    });
    // Basic click focus styling reset (optional placeholder)
}

// Global fallback function to ensure navigateToSection is always available
window.navigateToSection = function(sectionId) {
    // Handle special navigation cases
    if (sectionId === 'gallery') {
        window.location.href = 'student-gallery.html';
        return;
    }
    
    const el = document.getElementById(sectionId);
    if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

// Initialize all functionality when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Only hydrate header from cache if we have a valid token and role
    try {
        const token = localStorage.getItem('token');
        const role = localStorage.getItem('userRole');
        
        if (!token || role !== 'student') {

            return;
        }
        
        let cached = null;
        // Prefer role-specific cache
        const rawStudent = localStorage.getItem('studentProfile');
        if (rawStudent) {
            try { const obj = JSON.parse(rawStudent); if (!obj.role || obj.role === 'student') cached = obj; } catch (_) {}
        }
        // If not found, consider generic cache but validate role
        if (!cached) {
            const rawUser = localStorage.getItem('user');
            if (rawUser) {
                try {
                    const obj = JSON.parse(rawUser);
                    if (obj && (obj.role === 'student' || !obj.role) && (role === 'student' || !role)) {
                        cached = obj;
                    }
                } catch (_) {}
            }
        }
        if (cached) {
            const nameEl = document.getElementById('userName');
            if (nameEl) {
                const displayName = (`${cached.firstName || ''} ${cached.lastName || ''}`.trim()) || cached.fullName || 'Student';
                nameEl.textContent = displayName;
            }
            const avatarEl = document.getElementById('profileAvatar');
            if (avatarEl) {
                const src = (cached.profile && cached.profile.avatar) || cached.profilePhoto;
                if (src) avatarEl.src = src;
            }
        }
        // If role is missing but cached object is a student, set role to student for future loads
        if (!role && cached && (!cached.role || cached.role === 'student')) {
            try { localStorage.setItem('userRole', 'student'); } catch (_) {}
        }
    } catch (_) {}
    generateCalendar();
    setupCalendarNavigation();
    loadStudentEvents(); // Load events for student dashboard
    initializeMenuCards();
    animateProgressCircles();
    initializeGallery();
    initializeContactForm();
    initializeViewMoreButtons();
    initializeMobileMenu();
    loadStudentProfile(); // Load student profile data
    loadTodayMealSummary(); // Load today's meal summary
    initStudentClassChat(); // Initialize real-time class chat
        // Initialize redesigned quick access metrics
        enhanceQuickAccessInteractivity();
    // Suppress login/refresh welcome notification on dashboard load
    setupQuickAccessNavigation();
    
    // Listen for meal data updates from other pages
    window.addEventListener('mealDataUpdated', function(event) {

        loadTodayMealSummary();
    });
    
    // Listen for event updates from other pages
    window.addEventListener('eventsUpdated', function(event) {

        loadStudentEvents();
    });
});

// Load student profile data
async function loadStudentProfile() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            window.location.href = '../../login.html';
            return;
        }

        const response = await fetch(`${API_BASE_URL}/api/student/profile`, {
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
                localStorage.removeItem('studentProfile');
                localStorage.removeItem('userRole');
                window.location.href = '../../login.html';
                return;
            }
            // If role-restricted or not found, try generic profile endpoint
            if (response.status === 403 || response.status === 404) {
                try {
                    const alt = await fetch(`${API_BASE_URL}/api/auth/profile`, {
                        method: 'GET',
                        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
                    });
                    if (alt.ok) {
                        const altData = await alt.json();
                        const u = altData && altData.data && altData.data.user;
                        if (u && u.role === 'student') {
                            populateDashboard(u);
                            try {
                                localStorage.setItem('studentProfile', JSON.stringify(u));
                                localStorage.setItem('user', JSON.stringify(u));
                                localStorage.setItem('userRole', 'student');
                            } catch (_) {}
                            return; // success via fallback
                        }
                    }
                } catch (e) { /* ignore fallback error */ }
            }
            throw new Error(`Failed to load profile: ${response.status}`);
        }

        const data = await response.json();

        if (data.success && data.data && data.data.student) {
            const student = data.data.student;
            
            // Validate that the API response matches any cached user data
            const cachedUser = localStorage.getItem('user');
            if (cachedUser) {
                try {
                    const cached = JSON.parse(cachedUser);
                    if (cached._id !== student._id) {

                        localStorage.removeItem('user');
                        localStorage.removeItem('studentProfile');
                    }
                } catch (e) {

                    localStorage.removeItem('user');
                    localStorage.removeItem('studentProfile');
                }
            }
            
            populateDashboard(student);

            // Persist latest student profile for instant hydration on next load
            try {
                if (!student.role) student.role = 'student';
                localStorage.setItem('studentProfile', JSON.stringify(student));
                // Ensure role is consistent
                if (!localStorage.getItem('userRole')) {
                    localStorage.setItem('userRole', 'student');
                }
                // Keep generic 'user' only when active role is student
                if (localStorage.getItem('userRole') === 'student') {
                    localStorage.setItem('user', JSON.stringify(student));
                }
            } catch (_) {}
        } else {
            console.error('Invalid response format for dashboard:', data);
        }

    } catch (error) {
        console.error('Load profile error for dashboard:', error);
        // Removed popup notification to prevent refresh error messages
        // showNotification('Failed to load profile data', 'error');
    }
}

    // Add richer interaction for redesigned quick access
    function enhanceQuickAccessInteractivity() {
        const panel = document.getElementById('quickAccessPanel');
        if (!panel) return;
        const items = Array.from(panel.querySelectorAll('.qa-item'));
        const setActive = (el) => {
            items.forEach(i => i.classList.toggle('active', i === el));
        };
        items.forEach(item => {
            item.addEventListener('click', () => setActive(item));
            item.addEventListener('keydown', e => {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); item.click(); }
            });
            item.tabIndex = 0;
        });
        // Keyboard arrow navigation
        panel.addEventListener('keydown', e => {
            const idx = items.indexOf(document.activeElement);
            if (idx >= 0) {
                if (['ArrowRight','ArrowDown'].includes(e.key)) {
                    const next = items[(idx + 1) % items.length]; next.focus(); setActive(next); e.preventDefault();
                } else if (['ArrowLeft','ArrowUp'].includes(e.key)) {
                    const prev = items[(idx - 1 + items.length) % items.length]; prev.focus(); setActive(prev); e.preventDefault();
                }
            }
        });
    }

// Populate dashboard with student data
function populateDashboard(student) {


    
    // Update header profile
    const userName = document.getElementById('userName');
    const displayName = (`${student.firstName || ''} ${student.lastName || ''}`.trim()) || student.fullName || 'Student';
    if (userName) {
        userName.textContent = displayName;

    }
    
    // Update student ID
    const studentId = document.getElementById('studentId');
    if (studentId) {
        const id = student.indexNo || student._id || '--';
        studentId.textContent = `ID: ${id}`;
    }
    
    const studentClass = document.getElementById('studentClass');
    if (studentClass) studentClass.textContent = 'Class: ' + (student.profile?.class || student.profile?.classId || '--');

    // Handle profile picture - use uploaded avatar or default icon
    const profileAvatar = document.getElementById('profileAvatar');
    if (profileAvatar) {
        const avatarSrc = student.profile?.avatar || student.profilePhoto;
        if (avatarSrc) {
            // Use uploaded profile picture
            profileAvatar.src = avatarSrc;

        } else {
            // Use default student icon with first letter of first name
            const defaultAvatar = 'https://via.placeholder.com/40x40/FF6B35/white?text=' + 
                                 encodeURIComponent((student.firstName?.[0] || 'S').toUpperCase());
            profileAvatar.src = defaultAvatar;

        }
    }

}

// Handle window resize
window.addEventListener('resize', function() {
    initializeMobileMenu();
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

// Load today's meal summary for student dashboard
async function loadTodayMealSummary() {
    try {

        
        const apiBaseUrl = window.CUBBY_CONFIG?.api?.baseUrl || window.location.origin + '/api';

        const response = await fetch(`${apiBaseUrl}/meals/today`, {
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

            displayStudentMealSummary(result.data);
        } else {

            throw new Error('Invalid response format');
        }

    } catch (error) {
        console.error('Error loading today\'s meal summary for student:', error);
        displayStudentMealSummaryError();
    }
}

// Display today's meal summary in the student dashboard
function displayStudentMealSummary(mealData) {
    const mealCardsContainer = document.getElementById('studentMealCards');
    const mealDateElement = document.getElementById('studentMealDate');
    
    if (!mealCardsContainer) {
        console.error('Student meal cards container not found');
        return;
    }

    // Update date display
    if (mealDateElement) {
        const date = new Date(mealData.date);
        const dayName = mealData.day.charAt(0).toUpperCase() + mealData.day.slice(1);
        mealDateElement.textContent = `${dayName}, ${date.toLocaleDateString()}`;
    }

    // Clear loading state
    mealCardsContainer.innerHTML = '';

    // Check if today is Saturday or Sunday
    const today = new Date();
    const dayOfWeek = today.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // 0 = Sunday, 6 = Saturday

    if (isWeekend) {

        mealCardsContainer.innerHTML = `
            <div class="meal-empty-state">
                <i class="fas fa-utensils"></i>
                <p>Today is a holiday.</p>
            </div>
        `;
        return;
    }

    // Check if there are any meals
    if (!mealData.hasMeals) {
        mealCardsContainer.innerHTML = `
            <div class="meal-empty-state">
                <i class="fas fa-utensils"></i>
                <p>No meals planned for today</p>
                <small>Check back later for updates</small>
            </div>
        `;
        return;
    }

    // Create meal cards
    const mealTypes = [
        { key: 'breakfast', emoji: '🍞', label: 'Breakfast', cardClass: 'breakfast-card' },
        { key: 'snacks', emoji: '🍎', label: 'Snacks', cardClass: 'snacks-card' },
        { key: 'lunch', emoji: '🍱', label: 'Lunch', cardClass: 'lunch-card' },
        { key: 'dinner', emoji: '🌙', label: 'Dinner', cardClass: 'dinner-card' }
    ];

    mealTypes.forEach(mealType => {
        const items = mealData[mealType.key] || [];
        if (items.length > 0) {
            const mealCard = document.createElement('div');
            mealCard.className = `meal-card ${mealType.cardClass}`;
            mealCard.innerHTML = `
                <div class="meal-icon">${mealType.emoji}</div>
                <span class="meal-title">${mealType.label}</span>
                <ul class="meal-items">
                    ${items.map(item => `<li>${item}</li>`).join('')}
                </ul>
            `;
            mealCardsContainer.appendChild(mealCard);
        }
    });
}

// Display error state for student meal summary
function displayStudentMealSummaryError() {
    const mealCardsContainer = document.getElementById('studentMealCards');
    if (!mealCardsContainer) return;

    mealCardsContainer.innerHTML = `
        <div class="meal-error-state">
            <i class="fas fa-exclamation-triangle"></i>
            <p>Unable to load today's meals</p>
            <small>Please check your connection and try again</small>
        </div>
    `;
}

// ===== Class Chat (Student) =====
let studentChatSocket = null;
let studentChatRoomId = null;

function getCurrentStudentIdFromCache() {
    try {
        const rawStudent = localStorage.getItem('studentProfile');
        if (rawStudent) {
            const s = JSON.parse(rawStudent);
            if (s && s._id) return s._id;
        }
        const rawUser = localStorage.getItem('user');
        if (rawUser) {
            const u = JSON.parse(rawUser);
            if (u && u._id) return u._id;
        }
    } catch (e) {
        console.error('Error reading cached student id for chat:', e);
    }
    return null;
}

async function initStudentClassChat() {
    const headerEl = document.getElementById('studentChatHeader');
    const messagesEl = document.getElementById('studentChatMessages');
    const formEl = document.getElementById('studentChatForm');
    const inputEl = document.getElementById('studentChatInput');

    if (!headerEl || !messagesEl || !formEl || !inputEl) {
        return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
        headerEl.textContent = 'Please login again to use class chat.';
        inputEl.disabled = true;
        return;
    }

    const role = localStorage.getItem('userRole');
    if (role && role !== 'student') {
        headerEl.textContent = 'Chat is only available for student accounts on this page.';
        inputEl.disabled = true;
        return;
    }

    headerEl.textContent = 'Loading class chat...';

    const apiBase = (typeof API_BASE_URL !== 'undefined' && API_BASE_URL) ? API_BASE_URL : (window.location && window.location.origin ? window.location.origin : '');
    if (!apiBase) {
        headerEl.textContent = 'Unable to determine API base URL for chat.';
        inputEl.disabled = true;
        return;
    }

    try {
        const roomResp = await fetch(`${apiBase}/api/chat/class-rooms`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        if (!roomResp.ok) {
            headerEl.textContent = 'Unable to load class chat.';
            console.error('Class chat rooms load error:', roomResp.status, roomResp.statusText);
            return;
        }

        const roomData = await roomResp.json();
        const rooms = (roomData && roomData.data) || [];
        if (!rooms.length) {
            headerEl.textContent = 'No class chat found for your profile yet.';
            return;
        }

        const room = rooms[0];
        studentChatRoomId = room._id;

        const className = room.classId && room.classId.name ? room.classId.name : 'Class Group';
        headerEl.textContent = `${className} – Class Chat`;

        const currentUserId = getCurrentStudentIdFromCache();

        // Load initial messages
        try {
            const msgResp = await fetch(`${apiBase}/api/chat/rooms/${studentChatRoomId}/messages?limit=50`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            if (msgResp.ok) {
                const msgData = await msgResp.json();
                const messages = (msgData && msgData.data) || [];
                renderStudentChatMessages(messages, currentUserId);
            } else {
                console.warn('Failed to load initial chat messages:', msgResp.status, msgResp.statusText);
            }
        } catch (err) {
            console.error('Error loading initial class chat messages:', err);
        }

        // Setup Socket.IO connection
        if (typeof io === 'undefined') {
            console.error('Socket.IO client library not found; chat will not be real-time.');
        } else {
            try {
                studentChatSocket = io(apiBase, {
                    auth: { token }
                });

                studentChatSocket.on('connect', () => {
                    headerEl.textContent = `${className} – Class Chat (Connected)`;
                    if (studentChatRoomId) {
                        studentChatSocket.emit('joinRoom', { roomId: studentChatRoomId });
                    }
                });

                studentChatSocket.on('connect_error', (err) => {
                    console.error('Student chat socket connect_error:', err);
                    headerEl.textContent = `${className} – Class Chat (Connection issue)`;
                });

                studentChatSocket.on('message', (payload) => {
                    try {
                        if (!payload || payload.roomId !== studentChatRoomId || !payload.message) return;
                        appendStudentChatMessage(payload.message, currentUserId);
                    } catch (e) {
                        console.error('Error handling incoming chat message:', e);
                    }
                });
            } catch (socketErr) {
                console.error('Error initializing student chat socket:', socketErr);
            }
        }

        // Send message handler
        formEl.addEventListener('submit', function(e) {
            e.preventDefault();
            const value = inputEl.value.trim();
            if (!value) return;

            if (!studentChatSocket || !studentChatRoomId) {
                showNotification('Chat connection is not ready yet.', 'error');
                return;
            }

            studentChatSocket.emit('sendMessage', {
                roomId: studentChatRoomId,
                content: value
            });

            inputEl.value = '';
        });

    } catch (error) {
        console.error('Student class chat initialization error:', error);
        headerEl.textContent = 'Unable to initialize class chat.';
    }
}

function renderStudentChatMessages(messages, currentUserId) {
    const messagesEl = document.getElementById('studentChatMessages');
    if (!messagesEl) return;

    messagesEl.innerHTML = '';

    if (!messages || !messages.length) {
        const empty = document.createElement('div');
        empty.className = 'student-chat-empty';
        empty.textContent = 'No messages yet. Say hello to your class!';
        messagesEl.appendChild(empty);
        return;
    }

    messages.forEach(msg => appendStudentChatMessage(msg, currentUserId));
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

function appendStudentChatMessage(message, currentUserId) {
    const messagesEl = document.getElementById('studentChatMessages');
    if (!messagesEl || !message) return;

    const sender = message.sender || {};
    const senderId = sender._id || sender.id || sender.userId;
    const isOwn = currentUserId && senderId && String(senderId) === String(currentUserId);

    const wrapper = document.createElement('div');
    wrapper.className = 'student-chat-message' + (isOwn ? ' student-chat-message-own' : '');

    const name = (sender.firstName || sender.lastName) ? `${sender.firstName || ''} ${sender.lastName || ''}`.trim() : (sender.role || 'User');
    const createdAt = message.createdAt ? new Date(message.createdAt) : null;
    const timeLabel = createdAt ? createdAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';

    wrapper.innerHTML = `
        <div class="student-chat-message-meta">
            <span class="student-chat-sender">${name || 'User'}</span>
            ${timeLabel ? `<span class="student-chat-time">${timeLabel}</span>` : ''}
        </div>
        <div class="student-chat-message-body">${message.content || ''}</div>
    `;

    messagesEl.appendChild(wrapper);
    messagesEl.scrollTop = messagesEl.scrollHeight;
}

// Add loading animation
window.addEventListener('load', function() {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 100);
});