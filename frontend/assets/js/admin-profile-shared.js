/**
 * Shared Admin Profile Functions
 * This file contains functions to update admin profile picture across all pages
 */

// Function to load and display admin profile picture in header
function loadAdminProfilePicture() {
    const profilePicture = localStorage.getItem('adminProfilePicture');
    const displayName = localStorage.getItem('adminDisplayName');
    const fullName = localStorage.getItem('adminFullName');
    
    // Use display name if available, otherwise use full name
    const nameToShow = displayName && displayName !== 'null' && displayName !== 'undefined' ? displayName : (fullName || 'Admin User');
    
    // Find all admin profile avatars on the page
    const avatars = document.querySelectorAll('.profile-avatar, #profileAvatarLarge .css-avatar, #adminLayout .profile-avatar');
    
    avatars.forEach(avatar => {
        updateAvatarDisplay(avatar, profilePicture, fullName || 'Admin User');
    });
    
    // Update all possible profile name elements with display name
    const profileNameSelectors = [
        '.profile-name',
        '#adminName',
        '#adminNameKids', 
        '#adminNameTeachers',
        '#adminNameInactive',
        '#adminNameMeal',
        '#mediaAdminName',
        '#classAdminName',
        '#adminNameEvents',
        '#financeAdminName',
        '#teacherAttendanceAdminName',
        '#studentAttendanceAdminName',
        '#classWiseAttendanceAdminName',
        '#teacherAttendanceManagementAdminName',
        '#adminChatName',
        '#settingsAdminName',
        '#profileAdminName',
        '#mediaViewAdminName',
        '#adminNameAttendance',
        '#adminNameEventsSection'
    ];
    
    profileNameSelectors.forEach(selector => {
        const elements = document.querySelectorAll(selector);
        elements.forEach(nameElement => {
            if (nameElement) {
                nameElement.textContent = nameToShow;
            }
        });
    });
}

// Function to update a single avatar element
function updateAvatarDisplay(avatarElement, profilePictureUrl, fullName) {
    if (!avatarElement) return;
    
    if (profilePictureUrl && profilePictureUrl !== 'null' && profilePictureUrl !== '') {
        // Show profile picture
        const img = avatarElement.querySelector('img');
        if (img) {
            // If avatar already has an img element, just update the src
            img.src = profilePictureUrl;
        } else {
            // Replace content with new image
            avatarElement.innerHTML = `<img src="${profilePictureUrl}" alt="Profile" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
        }
        avatarElement.classList.remove('css-avatar');
    } else {
        // Show initials
        const initials = fullName && fullName !== 'undefined undefined' 
            ? fullName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
            : 'A';
        
        avatarElement.innerHTML = initials;
        avatarElement.classList.add('css-avatar');
        avatarElement.setAttribute('data-initial', initials);
    }
}

// Function to fetch fresh profile data from server
function fetchAdminProfile() {
    const token = localStorage.getItem('token');
    const userRole = localStorage.getItem('userRole');
    
    // Only fetch admin profile if the current user is an admin
    if (!token || userRole !== 'admin') {
        return Promise.resolve(null);
    }

    // Use global API_BASE_URL variable from config.js
    const baseUrl = window.API_BASE_URL || API_BASE_URL || window.location.origin;
    
    return fetch(`${baseUrl}/api/admin/profile`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const admin = data.data;
            const fullName = `${admin.firstName} ${admin.lastName}`;
            const displayName = admin.displayName || fullName;
            
            // Update localStorage
            localStorage.setItem('adminProfilePicture', admin.profilePicture || '');
            localStorage.setItem('adminFullName', fullName);
            localStorage.setItem('adminDisplayName', displayName);
            
            // Update display
            loadAdminProfilePicture();
            
            return admin;
        }
        return null;
    })
    .catch(error => {
        console.error('Error fetching admin profile:', error);
        return null;
    });
}

// Listen for profile picture update events
window.addEventListener('profilePictureUpdated', function(event) {
    const { profilePicture, fullName } = event.detail;
    localStorage.setItem('adminProfilePicture', profilePicture || '');
    localStorage.setItem('adminFullName', fullName);
    loadAdminProfilePicture();
});

// Listen for admin profile update events (including display name)
window.addEventListener('adminProfileUpdated', function(event) {
    const { profilePicture, fullName, displayName } = event.detail;
    localStorage.setItem('adminProfilePicture', profilePicture || '');
    localStorage.setItem('adminFullName', fullName);
    localStorage.setItem('adminDisplayName', displayName);
    loadAdminProfilePicture();
});

// Load profile picture when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Try to load from localStorage first
    loadAdminProfilePicture();
    
    // Then fetch fresh data from server
    fetchAdminProfile();
});

// Export functions for use in other scripts
window.AdminProfile = {
    loadAdminProfilePicture,
    updateAvatarDisplay,
    fetchAdminProfile
};