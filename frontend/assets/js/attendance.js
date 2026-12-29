// Attendance functionality for student dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on the student dashboard
    if (document.getElementById('markAttendanceBtn')) {
        initializeAttendance();
    }
});

// Initialize attendance functionality
function initializeAttendance() {
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    const attendanceMessage = document.getElementById('attendanceMessage');
    
    // Load attendance data when the page loads
    loadAttendanceData();
    
    // Add click event listener to the mark attendance button
    if (markAttendanceBtn) {
        markAttendanceBtn.addEventListener('click', handleMarkAttendance);
    }
}

// Handle marking attendance
async function handleMarkAttendance() {
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    const attendanceMessage = document.getElementById('attendanceMessage');
    
    try {
        // Disable the button and show loading state
        markAttendanceBtn.disabled = true;
        markAttendanceBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Marking...';
        
        if (attendanceMessage) {
            attendanceMessage.textContent = 'Marking attendance...';
            attendanceMessage.className = 'attendance-message';
        }
        
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('You must be logged in to mark attendance');
        }
        
        // Ensure API_BASE_URL is available
        const apiBaseUrl = window.API_BASE_URL || window.location.origin;
        
        // Get student ID from user data
        const userData = JSON.parse(localStorage.getItem('user'));
        const studentId = userData?.id || userData?._id;

        
        if (!studentId) {
            throw new Error('Student ID not found in user data');
        }
        
        // Call the API to mark attendance
        const response = await fetch(`${apiBaseUrl}/api/attendance/mark`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                studentId: studentId,
                status: 'present',
                notes: 'Marked by student'
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.message || 'Failed to mark attendance');
        }
        
        // Show success message
        attendanceMessage.textContent = 'Attendance marked successfully!';
        attendanceMessage.className = 'attendance-message success';
        
        // Update the button state
        markAttendanceBtn.innerHTML = '<i class="fas fa-check-circle"></i> Present';
        markAttendanceBtn.disabled = true;
        
        // Reload attendance data to update the UI
        loadAttendanceData();
        
    } catch (error) {
        console.error('Error marking attendance:', error);
        attendanceMessage.textContent = error.message || 'An error occurred while marking attendance';
        attendanceMessage.className = 'attendance-message error';
        
        // Reset the button
        markAttendanceBtn.innerHTML = '<i class="fas fa-check-circle"></i> Try Again';
        markAttendanceBtn.disabled = false;
    }
}

// Load attendance data for the current month
async function loadAttendanceData() {
    const presentDaysEl = document.getElementById('presentDays');
    const absentDaysEl = document.getElementById('absentDays');
    const markAttendanceBtn = document.getElementById('markAttendanceBtn');
    const attendanceMessage = document.getElementById('attendanceMessage');
    
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('You must be logged in to view attendance');
        }
        
        // Get current date range for this month
        const now = new Date();
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        
        // Get student ID from user data
        const userData = JSON.parse(localStorage.getItem('user'));
        const studentId = userData?.id || userData?._id;
        
        if (!studentId) {
            throw new Error('Student information not found');
        }
        
        // Ensure API_BASE_URL is available
        const apiBaseUrl = window.API_BASE_URL || window.location.origin;
        
        // Call the API to get attendance data
        const response = await fetch(`${apiBaseUrl}/api/attendance/student/${studentId}?startDate=${firstDay.toISOString()}&endDate=${lastDay.toISOString()}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to load attendance data');
        }
        
        const data = await response.json();
        
        // Process attendance data
        let presentCount = 0;
        let absentCount = 0;
        let todayMarked = false;
        
        const today = new Date().toISOString().split('T')[0];
        
        data.forEach(record => {
            const recordDate = new Date(record.date).toISOString().split('T')[0];
            
            if (record.status === 'present') {
                presentCount++;
            } else if (record.status === 'absent') {
                absentCount++;
            }
            
            // Check if today's attendance is already marked
            if (recordDate === today) {
                todayMarked = true;
                
                // Update the button if today's attendance is already marked
                if (markAttendanceBtn) {
                    markAttendanceBtn.innerHTML = record.status === 'present' 
                        ? '<i class="fas fa-check-circle"></i> Present' 
                        : '<i class="fas fa-times-circle"></i> Absent';
                    markAttendanceBtn.disabled = true;
                    
                    // Show a message if attendance was marked by teacher
                    if (record.markedByTeacher) {
                        attendanceMessage.textContent = `Attendance marked by teacher as ${record.status}`;
                        attendanceMessage.className = 'attendance-message info';
                    } else {
                        attendanceMessage.textContent = `You've marked yourself as ${record.status} today`;
                        attendanceMessage.className = 'attendance-message success';
                    }
                }
            }
        });
        
        // Update the UI with attendance counts
        if (presentDaysEl) {
            presentDaysEl.textContent = presentCount;
            presentDaysEl.parentElement.classList.add('stat-present');
        }
        
        if (absentDaysEl) {
            absentDaysEl.textContent = absentCount;
            absentDaysEl.parentElement.classList.add('stat-absent');
        }
        
    } catch (error) {
        console.error('Error loading attendance data:', error);
        
        // Show error message
        if (attendanceMessage) {
            attendanceMessage.textContent = 'Failed to load attendance data';
            attendanceMessage.className = 'attendance-message error';
        }
    }
}

// Export functions for use in other files
window.attendanceModule = {
    initializeAttendance,
    handleMarkAttendance,
    loadAttendanceData
};
