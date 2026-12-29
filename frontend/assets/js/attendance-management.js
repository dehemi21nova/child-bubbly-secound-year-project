// Attendance Management for Teachers
document.addEventListener('DOMContentLoaded', function () {
    // Initialize the page
    initAttendanceManagement();
});

// Global variables
let currentPage = 1;
const itemsPerPage = 10;
let selectedAttendances = new Set();
let allAttendances = [];
let filteredAttendances = [];

// Initialize the attendance management page
async function initAttendanceManagement() {
    // Load user data
    await loadUserData();

    // Load classes for the teacher
    await loadTeacherClasses();

    // Set up event listeners
    setupEventListeners();
    
    // Removed initial load to prevent 'Please select a class' message
    // Attendance data will load when user selects a class and clicks Apply Filters
}

// Load user data from local storage
function loadUserData() {
    try {
        const userData = JSON.parse(localStorage.getItem('user'));
        if (userData) {
            // Update UI with user data
            if (userData.name) {
                document.getElementById('userName').textContent = userData.name;
            }
            if (userData.avatar) {
                document.getElementById('profileAvatar').src = userData.avatar;
            }
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Load classes that the teacher teaches
async function loadTeacherClasses() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const classSelect = document.getElementById('classFilter');
        classSelect.innerHTML = '<option value="">Loading classes...</option>';

        // Fetch classes from the API
        const response = await fetch(`${API_BASE_URL}/api/teacher/classes`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load classes');
        }

        const resJson = await response.json();

        // Support both wrapped and flat formats
        const classes = Array.isArray(resJson)
            ? resJson
            : (resJson.data && Array.isArray(resJson.data.classes) ? resJson.data.classes : []);

        // Populate the class dropdown
        classSelect.innerHTML = '<option value="">Select Class</option>';
        classes.forEach(cls => {
            const option = document.createElement('option');
            option.value = cls._id;
            option.textContent = cls.name; // from Class model
            classSelect.appendChild(option);
        });

        // If only one class, select by default
        if (classes.length === 1) {
            classSelect.value = classes[0]._id;
        }

        return classes;
    } catch (error) {
        console.error('Error loading teacher classes:', error);
        showNotification('Failed to load classes. Please try again.', 'error');
        return [];
    }
}

// Set up event listeners
function setupEventListeners() {
    // Filter buttons
    document.getElementById('applyFiltersBtn').addEventListener('click', applyFilters);
    document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);

    // Pagination
    document.getElementById('prevPageBtn').addEventListener('click', goToPreviousPage);
    document.getElementById('nextPageBtn').addEventListener('click', goToNextPage);

    // Table actions
    document.getElementById('markAllPresentBtn').addEventListener('click', markAllAsPresent);
    document.getElementById('saveAttendanceBtn').addEventListener('click', saveAttendanceChanges);

    // Bulk actions
    document.addEventListener('change', handleBulkSelection);
    document.getElementById('saveBulkChangesBtn').addEventListener('click', saveBulkChanges);
    document.getElementById('cancelBulkActionBtn').addEventListener('click', cancelBulkAction);

    // Status dropdown in bulk actions
    document.querySelectorAll('.dropdown-item[data-status]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const status = e.currentTarget.getAttribute('data-status');
            updateBulkStatus(status);
        });
    });

    // Print and export buttons
    document.getElementById('printAttendanceBtn').addEventListener('click', printAttendance);
    document.getElementById('exportAttendanceBtn').addEventListener('click', exportAttendance);

    // Open modal when clicking on a student row (ignore clicks on interactive controls)
    const tbody = document.getElementById('attendanceTableBody');
    if (tbody) {
        tbody.addEventListener('click', (e) => {
            // Ignore clicks on controls inside the row
            if (e.target.closest('button, a, input, select, textarea, .dropdown-menu')) return;
            const row = e.target.closest('tr');
            if (!row) return;
            const attendanceId = row.dataset.id;
            if (!attendanceId) return;
            const attendance = allAttendances.find(a => a._id === attendanceId) ||
                                filteredAttendances.find(a => a._id === attendanceId);
            if (attendance) {
                openEditModal(attendance);
            }
        });
    }
}

// Load attendance data based on filters
async function loadAttendanceData() {
    try {

        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        // Get filter values
        const classId = document.getElementById('classFilter').value;
        const date = document.getElementById('dateFilter').value;
        const status = document.getElementById('statusFilter').value;

        if (!classId) {
            // If no class is selected, show empty state

            renderEmptyState('Please select a class to view attendance');
            return;
        }

        // Show loading state
        const tbody = document.getElementById('attendanceTableBody');
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    <div class="loading-spinner">
                        <div class="spinner"></div>
                        <p>Loading attendance data...</p>
                    </div>
                </td>
            </tr>
        `;

        // Build query parameters
        const params = new URLSearchParams();
        params.append('classId', classId);
        if (date) params.append('date', date);
        if (status) params.append('status', status);

        // Fetch attendance data from the API
        const response = await fetch(`${API_BASE_URL}/api/attendance/class/${classId}?${params.toString()}`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load attendance data');
        }

        const data = await response.json();

        allAttendances = data;
        filteredAttendances = [...allAttendances];

        // Update the UI
        updateAttendanceSummary(data);
        renderAttendanceTable();

    } catch (error) {
        console.error('Error loading attendance data:', error);
        showNotification('Failed to load attendance data. Please try again.', 'error');
        renderEmptyState('Error loading attendance data');
    }
}

// Apply filters to the attendance
async function applyFilters() {
    const classId = document.getElementById('classFilter').value;
    const date = document.getElementById('dateFilter').value;
    const status = document.getElementById('statusFilter').value;

    if (!classId) {
        showNotification('Please select a class', 'warning');
        return;
    }

    // Reset pagination
    currentPage = 1;

    // Load fresh data with the selected filters
    await loadAttendanceData();
}

// Reset all filters
function resetFilters() {
    document.getElementById('dateFilter').value = '';
    document.getElementById('statusFilter').value = '';

    // Reset filtered data
    filteredAttendances = [...allAttendances];
    currentPage = 1;

    // Update the UI
    renderAttendanceTable();
}

// Update the attendance summary cards
function updateAttendanceSummary(attendances) {
    if (!attendances || attendances.length === 0) {
        document.getElementById('presentCount').textContent = '0';
        document.getElementById('absentCount').textContent = '0';
        document.getElementById('lateCount').textContent = '0';
        document.getElementById('excusedCount').textContent = '0';
        return;
    }

    // Count attendance by status
    const counts = {
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        total: attendances.length
    };

    attendances.forEach(attendance => {
        if (counts.hasOwnProperty(attendance.status)) {
            counts[attendance.status]++;
        }
    });

    // Update the UI
    document.getElementById('presentCount').textContent = counts.present;
    document.getElementById('absentCount').textContent = counts.absent;
    document.getElementById('lateCount').textContent = counts.late;
    document.getElementById('excusedCount').textContent = counts.excused;
}

// Render the attendance table
function renderAttendanceTable() {
    const tbody = document.getElementById('attendanceTableBody');

    if (filteredAttendances.length === 0) {
        renderEmptyState('No attendance records found');
        return;
    }

    // Calculate pagination
    const totalPages = Math.ceil(filteredAttendances.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = Math.min(startIndex + itemsPerPage, filteredAttendances.length);
    const paginatedAttendances = filteredAttendances.slice(startIndex, endIndex);

    // Clear the table
    tbody.innerHTML = '';

    // Add rows to the table
    paginatedAttendances.forEach((attendance, index) => {
        const row = document.createElement('tr');
        row.dataset.id = attendance._id;

        // Add selected class if this attendance is selected
        if (selectedAttendances.has(attendance._id)) {
            row.classList.add('selected');
        }

        // Format the date
        const date = new Date(attendance.date);
        const formattedDate = date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            weekday: 'short'
        });

        // Format the time
        const formattedTime = date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });

        // Create status badge
        const statusBadge = document.createElement('span');
        const statusClass = attendance.status ? `status-${attendance.status}` : 'status-null';
        statusBadge.className = `status-badge ${statusClass}`;

        let statusIcon = '';
        let statusText = '';

        switch (attendance.status) {
            case 'present':
                statusIcon = '<i class="fas fa-check-circle"></i>';
                statusText = 'Present';
                break;
            case 'absent':
                statusIcon = '<i class="fas fa-times-circle"></i>';
                statusText = 'Absent';
                break;
            case 'late':
                statusIcon = '<i class="fas fa-clock"></i>';
                statusText = 'Late';
                break;
            case 'excused':
                statusIcon = '<i class="fas fa-umbrella-beach"></i>';
                statusText = 'Excused';
                break;
            case null:
            case undefined:
                statusIcon = '<i class="fas fa-circle-notch"></i>';
                statusText = 'Not Marked';
                break;
            default:
                statusText = attendance.status;
        }

        statusBadge.innerHTML = `${statusIcon} ${statusText}`;

        // Create action buttons
        const actionsCell = document.createElement('td');
        actionsCell.className = 'table-actions-cell';

        const editBtn = document.createElement('button');
        editBtn.className = 'action-btn edit';
        editBtn.title = 'Edit attendance';
        editBtn.innerHTML = '<i class="fas fa-edit"></i>';
        editBtn.addEventListener('click', () => openEditModal(attendance));

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'action-btn delete';
        deleteBtn.title = 'Delete record';
        deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
        deleteBtn.addEventListener('click', () => confirmDeleteAttendance(attendance._id));

        actionsCell.appendChild(editBtn);
        actionsCell.appendChild(deleteBtn);

        // Add cells to the row aligned with headers: Student ID, Name, Status, Marked At, Notes
        const displayName = (attendance.student?.name && attendance.student.name.trim())
            || (attendance.student?.fullName && attendance.student.fullName.trim())
            || `${(attendance.student?.firstName || '').trim()} ${(attendance.student?.lastName || '').trim()}`.trim()
            || 'Unknown Student';
        row.innerHTML = `
            <td>${attendance.student?.studentId || attendance.student?.indexNo || 'N/A'}</td>
            <td>${displayName}</td>
            <td></td>
            <td>${formattedDate} at ${formattedTime}</td>
            <td>${attendance.notes || '-'}</td>
        `;

        // Insert the status badge and actions
        row.cells[2].appendChild(statusBadge);
        row.appendChild(actionsCell);

        tbody.appendChild(row);
    });

    // Update pagination controls
    updatePaginationControls(filteredAttendances.length, totalPages);
}

// Update pagination controls
function updatePaginationControls(totalItems, totalPages) {
    const startIndex = (currentPage - 1) * itemsPerPage + 1;
    const endIndex = Math.min(startIndex + itemsPerPage - 1, totalItems);

    document.getElementById('showingFrom').textContent = startIndex;
    document.getElementById('showingTo').textContent = endIndex;
    document.getElementById('totalRecords').textContent = totalItems;
    document.getElementById('currentPage').textContent = currentPage;
    document.getElementById('totalPages').textContent = totalPages;

    // Update button states
    document.getElementById('prevPageBtn').disabled = currentPage === 1;
    document.getElementById('nextPageBtn').disabled = currentPage >= totalPages;
}

// Go to the previous page
function goToPreviousPage() {
    if (currentPage > 1) {
        currentPage--;
        renderAttendanceTable();
    }
}

// Go to the next page
function goToNextPage() {
    const totalPages = Math.ceil(filteredAttendances.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderAttendanceTable();
    }
}

// Handle bulk selection of attendance records
function handleBulkSelection(event) {
    const checkbox = event?.target;

    if (checkbox && checkbox.classList.contains('attendance-checkbox')) {
        const attendanceId = checkbox.dataset.id;

        if (checkbox.checked) {
            selectedAttendances.add(attendanceId);
            checkbox.closest('tr').classList.add('selected');
        } else {
            selectedAttendances.delete(attendanceId);
            checkbox.closest('tr').classList.remove('selected');
        }
    }

    // Update the bulk actions panel
    updateBulkActionsPanel();
}

// Update the bulk actions panel
function updateBulkActionsPanel() {
    const panel = document.getElementById('bulkActionsPanel');
    const selectedCount = document.getElementById('selectedCount');
    const saveBulkBtn = document.getElementById('saveBulkChangesBtn');

    selectedCount.textContent = selectedAttendances.size;
    saveBulkBtn.disabled = selectedAttendances.size === 0;

    // Show/hide the panel
    if (selectedAttendances.size > 0) {
        panel.classList.add('visible');
    } else {
        panel.classList.remove('visible');
    }
}

// Mark all visible records as present
function markAllAsPresent() {
    const classId = document.getElementById('classFilter').value;
    const dateValue = document.getElementById('dateFilter').value;
    
    if (!classId) {
        showNotification('Please select a class first', 'warning');
        return;
    }
    
    if (filteredAttendances.length === 0) {
        showNotification('No students to mark', 'warning');
        return;
    }

    // Confirm with the user
    if (!confirm(`Mark all ${filteredAttendances.length} students as present?`)) {
        return;
    }

    // Update the status of all filtered attendances locally
    filteredAttendances.forEach(attendance => {
        attendance.status = 'present';
        attendance.markedByTeacher = true;
        attendance.confirmedBy = 'teacher';
    });

    // Update the UI
    updateAttendanceSummary(filteredAttendances);
    renderAttendanceTable();

    // Show success notification
    showNotification(`Marked ${filteredAttendances.length} students as present`, 'success');
    
    // Save to server
    saveMarkAllPresentToServer(classId, dateValue);
}

async function saveMarkAllPresentToServer(classId, dateValue) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`${API_BASE_URL}/api/attendance/mark-all-present`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                classId: classId,
                date: dateValue || new Date().toISOString().split('T')[0]
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to mark all students present');
        }

    } catch (error) {
        console.error('Error marking all students present on server:', error);
        showNotification('Error saving to server: ' + error.message, 'error');
    }
}

// Save attendance changes
async function saveAttendanceChanges() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        // Show loading state
        const saveBtn = document.getElementById('saveAttendanceBtn');
        const originalText = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

        // Get the class ID and date
        const classId = document.getElementById('classFilter').value;
        const dateValue = document.getElementById('dateFilter').value;
        
        if (!classId) {
            throw new Error('No class selected');
        }

        // Prepare the data to send
        const attendances = filteredAttendances.map(attendance => ({
            studentId: attendance.student._id,
            classId: classId,
            status: attendance.status,
            notes: attendance.notes || ''
        }));

        // Send the updates to the server
        const response = await fetch(`${API_BASE_URL}/api/attendance/save-multiple`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                attendances: attendances,
                classId: classId,
                date: dateValue || new Date().toISOString().split('T')[0]
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to save attendance');
        }

        // Update the UI
        showNotification('Attendance saved successfully', 'success');
        saveBtn.disabled = true;

        // Reload the data to ensure consistency
        await loadAttendanceData();

    } catch (error) {
        console.error('Error saving attendance:', error);
        showNotification(error.message || 'Failed to save attendance', 'error');

        // Reset the save button
        const saveBtn = document.getElementById('saveAttendanceBtn');
        saveBtn.disabled = false;
        saveBtn.innerHTML = '<i class="fas fa-save"></i> Save Changes';
    }
}

// Update status for selected attendances in bulk
function updateBulkStatus(status) {
    if (selectedAttendances.size === 0) return;

    // Update the status of selected attendances
    filteredAttendances.forEach(attendance => {
        if (selectedAttendances.has(attendance._id)) {
            attendance.status = status;
            attendance.markedByTeacher = true;
            attendance.confirmedBy = 'teacher';
        }
    });

    // Update the UI
    renderAttendanceTable();

    // Show a confirmation
    showNotification(`Updated status for ${selectedAttendances.size} students`, 'success');
}

// Save bulk changes
async function saveBulkChanges() {
    if (selectedAttendances.size === 0) return;

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        // Get the class ID
        const classId = document.getElementById('classFilter').value;
        if (!classId) {
            throw new Error('No class selected');
        }

        // Prepare the updates
        const attendances = [];
        const dateValue = document.getElementById('dateFilter').value;

        filteredAttendances.forEach(attendance => {
            if (selectedAttendances.has(attendance._id)) {
                attendances.push({
                    studentId: attendance.student._id,
                    classId: classId,
                    status: attendance.status,
                    notes: attendance.notes || ''
                });
            }
        });

        // Show loading state
        const saveBtn = document.getElementById('saveBulkChangesBtn');
        const originalText = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';

        // Send the updates to the server
        const response = await fetch(`${API_BASE_URL}/api/attendance/save-multiple`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ 
                attendances: attendances,
                classId: classId,
                date: dateValue || new Date().toISOString().split('T')[0]
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to save changes');
        }

        // Update the UI
        showNotification(`Updated ${attendances.length} attendance records`, 'success');

        // Clear the selection
        cancelBulkAction();

        // Reload the data to ensure consistency
        await loadAttendanceData();

    } catch (error) {
        console.error('Error saving bulk changes:', error);
        showNotification(error.message || 'Failed to save changes', 'error');

        // Reset the save button
        const saveBtn = document.getElementById('saveBulkChangesBtn');
        saveBtn.disabled = false;
        saveBtn.innerHTML = originalText;
    }
}

// Cancel bulk action and clear selection
function cancelBulkAction() {
    // Clear the selection
    selectedAttendances.clear();

    // Update checkboxes
    document.querySelectorAll('.attendance-checkbox').forEach(checkbox => {
        checkbox.checked = false;
        checkbox.closest('tr')?.classList.remove('selected');
    });

    // Hide the bulk actions panel
    document.getElementById('bulkActionsPanel').classList.remove('visible');
}

// Open the edit modal for an attendance record
function openEditModal(attendance) {
    const modal = new bootstrap.Modal(document.getElementById('statusModal'));
    const form = document.getElementById('attendanceForm');

    // Set the form values
    document.getElementById('attendanceId').value = attendance._id;
    const studentDisplayName = (attendance.student?.name && attendance.student.name.trim())
        || (attendance.student?.fullName && attendance.student.fullName.trim())
        || `${(attendance.student?.firstName || '').trim()} ${(attendance.student?.lastName || '').trim()}`.trim()
        || 'Unknown Student';
    document.getElementById('studentName').value = studentDisplayName;
    document.getElementById('attendanceStatus').value = attendance.status;
    document.getElementById('attendanceNotes').value = attendance.notes || '';

    // Set up the save button
    const saveBtn = document.getElementById('saveStatusBtn');
    saveBtn.onclick = async () => {
        try {
            const status = document.getElementById('attendanceStatus').value;
            const notes = document.getElementById('attendanceNotes').value;

            const classId = document.getElementById('classFilter').value;
            const date = document.getElementById('dateFilter').value;

            // If attendance has an ID, update; otherwise upsert (create)
            if (attendance._id) {
                await updateAttendance(attendance._id, { status, notes });
            } else {
                const studentId = attendance.student?._id;
                if (!studentId || !classId) {
                    throw new Error('Missing student or class information');
                }
                await upsertAttendance({ studentId, classId, date, status, notes });
            }

            // Close the modal
            modal.hide();

            // Show a success message
            showNotification('Attendance updated successfully', 'success');

            // Reload the data
            await loadAttendanceData();

        } catch (error) {
            console.error('Error updating attendance:', error);
            showNotification(error.message || 'Failed to update attendance', 'error');
        }
    };

    // Show the modal
    modal.show();
}

// Update an attendance record
async function updateAttendance(id, data) {
    const token = localStorage.getItem('token');
    if (!token) {
        throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_BASE_URL}/api/attendance/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(data)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update attendance');
    }

    return response.json();
}

// Create or update attendance for a student when no existing record ID is present
async function upsertAttendance({ studentId, classId, date, status, notes }) {
    const token = localStorage.getItem('token');
    if (!token) {
        throw new Error('No authentication token found');
    }

    const payload = { studentId, classId, status, notes };
    if (date) payload.date = date;

    const response = await fetch(`${API_BASE_URL}/api/attendance/upsert`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        let errMsg = 'Failed to upsert attendance';
        try {
            const err = await response.json();
            if (err && err.message) errMsg = err.message;
        } catch (_) {}
        throw new Error(errMsg);
    }

    return response.json();
}

// Confirm before deleting an attendance record
function confirmDeleteAttendance(id) {
    if (confirm('Are you sure you want to delete this attendance record? This action cannot be undone.')) {
        deleteAttendance(id);
    }
}

// Delete an attendance record
async function deleteAttendance(id) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No authentication token found');
        }

        const response = await fetch(`${API_BASE_URL}/api/attendance/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.message || 'Failed to delete attendance');
        }

        // Remove the record from the UI
        document.querySelector(`tr[data-id="${id}"]`)?.remove();

        // Show a success message
        showNotification('Attendance record deleted', 'success');

        // Reload the data
        await loadAttendanceData();

    } catch (error) {
        console.error('Error deleting attendance:', error);
        showNotification(error.message || 'Failed to delete attendance', 'error');
    }
}

// Print the attendance report
function printAttendance() {
    // TODO: Implement print functionality
    alert('Print functionality will be implemented here');
}

// Export attendance data
function exportAttendance() {
    // TODO: Implement export functionality (CSV, Excel, etc.)
    alert('Export functionality will be implemented here');
}

// Render empty state
function renderEmptyState(message) {
    const tbody = document.getElementById('attendanceTableBody');
    tbody.innerHTML = `
        <tr>
            <td colspan="6" class="text-center py-5">
                <div class="empty-state">
                    <i class="fas fa-clipboard-list fa-3x mb-3 text-muted"></i>
                    <p class="text-muted">${message}</p>
                </div>
            </td>
        </tr>
    `;

    // Reset pagination
    document.getElementById('showingFrom').textContent = '0';
    document.getElementById('showingTo').textContent = '0';
    document.getElementById('totalRecords').textContent = '0';
    document.getElementById('currentPage').textContent = '1';
    document.getElementById('totalPages').textContent = '1';
    document.getElementById('prevPageBtn').disabled = true;
    document.getElementById('nextPageBtn').disabled = true;
}

// Show a notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas ${getNotificationIcon(type)}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close">&times;</button>
    `;

    // Add to the page
    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    }, 5000);

    // Close button
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.classList.add('fade-out');
        setTimeout(() => notification.remove(), 300);
    });
}

// Get the appropriate icon for the notification type
function getNotificationIcon(type) {
    switch (type) {
        case 'success': return 'fa-check-circle';
        case 'error': return 'fa-exclamation-circle';
        case 'warning': return 'fa-exclamation-triangle';
        default: return 'fa-info-circle';
    }
}

// Add some styles for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    .notification {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: white;
        border-radius: 8px;
        padding: 12px 20px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        display: flex;
        align-items: center;
        justify-content: space-between;
        max-width: 350px;
        z-index: 9999;
        transform: translateY(100px);
        opacity: 0;
        transition: transform 0.3s ease, opacity 0.3s ease;
    }
    
    .notification.show {
        transform: translateY(0);
        opacity: 1;
    }
    
    .notification.fade-out {
        transform: translateY(100px);
        opacity: 0;
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification i {
        font-size: 1.2em;
    }
    
    .notification.success {
        border-left: 4px solid #10b981;
    }
    
    .notification.success i {
        color: #10b981;
    }
    
    .notification.error {
        border-left: 4px solid #ef4444;
    }
    
    .notification.error i {
        color: #ef4444;
    }
    
    .notification.warning {
        border-left: 4px solid #f59e0b;
    }
    
    .notification.warning i {
        color: #f59e0b;
    }
    
    .notification.info {
        border-left: 4px solid #3b82f6;
    }
    
    .notification.info i {
        color: #3b82f6;
    }
    
    .notification-close {
        background: none;
        border: none;
        font-size: 1.2em;
        cursor: pointer;
        padding: 0 0 0 10px;
        color: #6b7280;
        transition: color 0.2s;
    }
    
    .notification-close:hover {
        color: #1f2937;
    }
`;

document.head.appendChild(notificationStyles);

// Show notifications after they're added to the DOM
setTimeout(() => {
    document.querySelectorAll('.notification').forEach(notification => {
        setTimeout(() => notification.classList.add('show'), 100);
    });
}, 100);
