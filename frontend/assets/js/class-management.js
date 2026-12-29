// Class Management System with API Integration
let classes = [];
let availableTeachers = [];

// DOM Elements
const totalClassCount = document.getElementById('totalClassCount');
const classesList = document.getElementById('classesList');
const addClassModal = document.getElementById('addClassModal');
const addClassForm = document.getElementById('addClassForm');
const successMessage = document.getElementById('successMessage');
const teacherSelect = document.getElementById('teacherId');

// API Base URL
const API_BASE = '/api';

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadClasses();
});

// Load classes from API
async function loadClasses() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {

            // Load demo classes instead of redirecting
            loadDemoClasses();
            return;
        }

        showLoading();

        const response = await fetch(`${API_BASE}/classes`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
        }

        classes = data.classes || [];
        updateClassCount();
        renderClasses();

    } catch (error) {
        console.error('Error loading classes:', error);
        showError('Failed to load classes: ' + error.message);
        
        if (error.message.includes('Access denied') || error.message.includes('token') || error.message.includes('401') || error.message.includes('403')) {
            localStorage.removeItem('token');
            localStorage.removeItem('userRole');
            alert('Session expired. Please log in again.');
            window.location.href = '../../login.html';
        }
    } finally {
        hideLoading();
    }
}

// Load demo classes for testing without authentication
function loadDemoClasses() {
    classes = [
        {
            _id: 'demo1',
            name: 'Grade 1-A',
            teacher: {
                name: 'Sarah Johnson',
                email: 'sarah.johnson@bubby.com'
            },
            totalStudents: 25,
            capacity: 30,
            status: 'active',
            createdAt: new Date('2024-01-15')
        },
        {
            _id: 'demo2',
            name: 'Grade 2-B',
            teacher: {
                name: 'Michael Brown',
                email: 'michael.brown@bubby.com'
            },
            totalStudents: 22,
            capacity: 25,
            status: 'active',
            createdAt: new Date('2024-01-20')
        },
        {
            _id: 'demo3',
            name: 'Kindergarten-A',
            teacher: {
                name: 'Emily Davis',
                email: 'emily.davis@bubby.com'
            },
            totalStudents: 18,
            capacity: 20,
            status: 'active',
            createdAt: new Date('2024-02-01')
        }
    ];
    updateClassCount();
    renderClasses();
}

// Update total class count
function updateClassCount() {
    const count = classes.length;
    totalClassCount.textContent = count;
    
    // Also update localStorage for potential dashboard sync
    localStorage.setItem('classCount', count.toString());
    
    // Broadcast change to other open tabs/windows
    localStorage.setItem('classCountUpdated', Date.now().toString());
}

// Render classes list
function renderClasses() {
    if (classes.length === 0) {
        classesList.innerHTML = `
            <div class="no-classes">
                <i class="fas fa-school"></i>
                <p>No classes added yet</p>
                <span>Click "Add New Class" to get started</span>
            </div>
        `;
        return;
    }

    classesList.innerHTML = '';
    classes.forEach(classItem => {
        const classCard = createClassCard(classItem);
        classesList.appendChild(classCard);
    });
}

// Create class card element with clean design matching the image
function createClassCard(classItem) {
    const card = document.createElement('div');
    card.className = 'class-card';
    card.innerHTML = `
        <div class="class-actions">
            <button class="edit-btn" onclick="editClass('${classItem._id}')" title="Edit Class">
                <i class="fas fa-edit"></i>
            </button>
            <button class="delete-btn" onclick="deleteClass('${classItem._id}')" title="Delete Class">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        
        <div class="class-header">
            <div class="class-name">${classItem.name}</div>
        </div>
        
        <div class="teacher-info">
            <div class="teacher-name">
                <i class="fas fa-user"></i> ${classItem.teacher}
            </div>
        </div>
        
        <div class="class-stats">
            <div class="class-stat total-students-stat">
                <div class="number">${classItem.totalStudents || 45}</div>
                <div class="label">Total Students</div>
            </div>
        </div>
    `;
    return card;
}

// Get initials from name
function getInitials(name) {
    if (!name) return 'N';
    return name.split(' ')
        .map(word => word.charAt(0))
        .join('')
        .toUpperCase()
        .substring(0, 2);
}

// View class details
function viewClass(classId) {
    const classItem = classes.find(c => c._id === classId);
    if (classItem) {
        alert(`Class Details:\n\nName: ${classItem.name}\nTeacher: ${classItem.teacher}\nEmail: ${classItem.teacherEmail || 'Not provided'}\nStudents: ${classItem.totalStudents || 'Not specified'}`);
    }
}

// Load available teachers from API
async function loadAvailableTeachers() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return;
        }

        const spinner = document.getElementById('teacherLoadingSpinner');
        if (spinner) spinner.style.display = 'block';

        const response = await fetch(`${API_BASE}/classes/teachers/available`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('Error loading teachers:', data.message);
            showError('Failed to load teachers: ' + data.message);
            return;
        }

        availableTeachers = data.teachers || [];
        
        // Update dropdown options using teacher index number
        if (teacherSelect) {
            teacherSelect.innerHTML = '<option value="">-- Select a teacher --</option>';
            
            availableTeachers.forEach(teacher => {
                const option = document.createElement('option');
                option.value = teacher.indexNo;
                option.textContent = `${teacher.name} (${teacher.indexNo})`;
                option.dataset.email = teacher.email || '';
                teacherSelect.appendChild(option);
            });

            if (availableTeachers.length === 0) {
                const option = document.createElement('option');
                option.value = '';
                option.textContent = '-- No available teachers --';
                option.disabled = true;
                teacherSelect.appendChild(option);
            }
        }

    } catch (error) {
        console.error('Error loading teachers:', error);
        showError('Failed to load teachers: ' + error.message);
    } finally {
        const spinner = document.getElementById('teacherLoadingSpinner');
        if (spinner) spinner.style.display = 'none';
    }
}

// Show add class modal
function showAddClassModal() {
    addClassModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
    addClassForm.reset();
    loadAvailableTeachers();
}

// Close add class modal
function closeAddClassModal() {
    addClassModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    addClassForm.reset();
    addClassForm.onsubmit = null; // Reset form submission behavior
    // Reset modal title and button text
    document.querySelector('.modal-header h2').textContent = 'Add New Class';
    document.querySelector('.add-btn').textContent = 'Add Class';
}

// Handle form submission
addClassForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Please log in to add classes');
            return;
        }

        const formData = new FormData(addClassForm);
        const teacherIndexNo = formData.get('teacherId');
        const classId = formData.get('classId').trim();
        
        // Validate Class ID format
        if (!classId.startsWith('CLL')) {
            showError('Class ID must start with "CLL" (e.g., CLL001)');
            return;
        }
        
        // Find selected teacher
        const selectedTeacher = availableTeachers.find(t => t.indexNo === teacherIndexNo);
        if (!selectedTeacher) {
            showError('Please select a valid teacher.');
            return;
        }

        const classData = {
            classId: classId,
            name: formData.get('className').trim(),
            teacher: selectedTeacher.name,
            teacherIndexNo: teacherIndexNo,
            totalStudents: parseInt(formData.get('classCapacity')) || null
        };

        // Validate required fields
        if (!classData.classId || !classData.name || !classData.teacher) {
            showError('Please fill in all required fields.');
            return;
        }

        // Show loading state
        const submitBtn = document.querySelector('.add-btn');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Adding...';

        const response = await fetch(`${API_BASE}/classes`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(classData)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to add class');
        }

        // Success - reload classes and close modal
        await loadClasses();
        closeAddClassModal();
        showSuccessMessage(`Class added successfully! Total classes: ${classes.length}`);

    } catch (error) {
        console.error('Error adding class:', error);
        showError('Failed to add class: ' + error.message);
    } finally {
        // Reset button
        const submitBtn = document.querySelector('.add-btn');
        submitBtn.disabled = false;
        submitBtn.textContent = 'Add Class';
    }
});

// Edit class function
async function editClass(classId) {
    const classItem = classes.find(c => c._id === classId);
    if (!classItem) return;

    // Load teachers first and populate the form
    await loadAvailableTeachersForEdit(classId);
    
    // Pre-fill form with existing data
    document.getElementById('classId').value = classItem.classId || '';
    document.getElementById('className').value = classItem.name;
    document.getElementById('teacherId').value = classItem.teacherIndexNo || '';
    document.getElementById('classCapacity').value = classItem.totalStudents || '';

    // Change form submission behavior for editing
    addClassForm.onsubmit = async function(e) {
        e.preventDefault();
        
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                alert('Please log in to edit classes');
                return;
            }

            const formData = new FormData(addClassForm);
            const teacherIndexNo = formData.get('teacherId');
            const newClassId = formData.get('classId').trim();
            
            // Validate Class ID format
            if (!newClassId.startsWith('CLL')) {
                showError('Class ID must start with "CLL" (e.g., CLL001)');
                return;
            }
            
            // Find selected teacher
            const selectedTeacher = availableTeachers.find(t => t.indexNo === teacherIndexNo) || 
                                   { name: classItem.teacher, indexNo: classItem.teacherIndexNo };
            
            if (!selectedTeacher) {
                showError('Please select a valid teacher.');
                return;
            }

            const updatedData = {
                classId: newClassId,
                name: formData.get('className').trim(),
                teacher: selectedTeacher.name,
                teacherIndexNo: teacherIndexNo,
                totalStudents: parseInt(formData.get('classCapacity')) || null
            };

            // Validate required fields
            if (!updatedData.classId || !updatedData.name || !updatedData.teacher) {
                showError('Please fill in all required fields.');
                return;
            }

            // Show loading state
            const submitBtn = document.querySelector('.add-btn');
            submitBtn.disabled = true;
            submitBtn.textContent = 'Updating...';

            const response = await fetch(`${API_BASE}/classes/${classId}`, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updatedData)
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Failed to update class');
            }

            // Success - reload classes and close modal
            await loadClasses();
            closeAddClassModal();
            showSuccessMessage(`Class updated successfully! Total classes: ${classes.length}`);

        } catch (error) {
            console.error('Error updating class:', error);
            showError('Failed to update class: ' + error.message);
        } finally {
            // Reset button
            const submitBtn = document.querySelector('.add-btn');
            submitBtn.disabled = false;
            submitBtn.textContent = 'Update Class';
        }

        // Reset form submission behavior
        addClassForm.onsubmit = null;
    };

    // Change modal title
    document.querySelector('.modal-header h2').textContent = 'Edit Class';
    document.querySelector('.add-btn').textContent = 'Update Class';

    addClassModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Load available teachers for edit mode (includes currently assigned teacher)
async function loadAvailableTeachersForEdit(classId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            return;
        }

        const response = await fetch(`${API_BASE}/classes/teachers/available`, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('Error loading teachers:', data.message);
            return;
        }

        // For edit mode, we need to add the current teacher back to the list
        const currentClass = classes.find(c => c._id === classId);
        if (currentClass && currentClass.teacherIndexNo) {
            const currentTeacherExists = data.teachers.some(t => t.indexNo === currentClass.teacherIndexNo);
            if (!currentTeacherExists) {
                // Add current teacher back to the list
                data.teachers.push({
                    indexNo: currentClass.teacherIndexNo,
                    name: currentClass.teacher,
                    email: currentClass.teacherEmail,
                    firstName: currentClass.teacher.split(' ')[0],
                    lastName: currentClass.teacher.split(' ').slice(1).join(' ')
                });
            }
        }

        availableTeachers = data.teachers || [];
        
        // Update dropdown options using teacher index number
        if (teacherSelect) {
            teacherSelect.innerHTML = '<option value="">-- Select a teacher --</option>';
            
            availableTeachers.forEach(teacher => {
                const option = document.createElement('option');
                option.value = teacher.indexNo;
                option.textContent = `${teacher.name} (${teacher.indexNo})`;
                option.dataset.email = teacher.email || '';
                teacherSelect.appendChild(option);
            });
        }

    } catch (error) {
        console.error('Error loading teachers:', error);
    }
}

// Delete class function
async function deleteClass(classId) {
    const classItem = classes.find(c => c._id === classId);
    if (!classItem) return;

    if (!confirm(`Are you sure you want to delete "${classItem.name}"? This action cannot be undone.`)) {
        return;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            alert('Please log in to delete classes');
            return;
        }

        const response = await fetch(`${API_BASE}/classes/${classId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Failed to delete class');
        }

        // Success - reload classes
        await loadClasses();
        showSuccessMessage(`Class deleted successfully! Total classes: ${classes.length}`);

    } catch (error) {
        console.error('Error deleting class:', error);
        showError('Failed to delete class: ' + error.message);
    }
}

// Utility functions
function showLoading() {
    classesList.innerHTML = `
        <div class="loading">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading classes...</p>
        </div>
    `;
}

function hideLoading() {
    // Loading will be replaced by renderClasses()
}

function showError(message) {
    // Show error in a styled alert or notification
    alert(message); // Simple alert for now, can be enhanced with styled notifications
}

function showSuccessMessage(message) {
    successMessage.querySelector('span').textContent = message;
    successMessage.classList.add('show');
    
    setTimeout(() => {
        successMessage.classList.remove('show');
    }, 3000);
}

// Go back to admin dashboard
function goBackToAdmin() {
    // Add refresh parameter to ensure dashboard stats are updated
    window.location.href = 'admin-dashboard.html?refresh=true';
}

// Close modal when clicking outside
addClassModal.addEventListener('click', function(e) {
    if (e.target === addClassModal) {
        closeAddClassModal();
    }
});

// Close modal with Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && addClassModal.style.display === 'block') {
        closeAddClassModal();
    }
});

// Reset modal when closing
function resetModal() {
    document.querySelector('.modal-header h2').textContent = 'Add New Class';
    document.querySelector('.add-btn').textContent = 'Add Class';
    addClassForm.onsubmit = null;
}

// Call reset when closing modal
const originalCloseModal = closeAddClassModal;
closeAddClassModal = function() {
    originalCloseModal();
    resetModal();
};