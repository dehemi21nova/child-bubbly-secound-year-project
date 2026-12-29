/**
 * FINANCE MANAGEMENT - ENHANCED JAVASCRIPT
 * Comprehensive admin finance management system
 */

// ============================================
// GLOBAL STATE & VARIABLES
// ============================================

const FinanceApp = {
    // Data
    allFinanceRecords: [],
    filteredRecords: [],
    classes: [],
    selectedStudents: new Set(),
    
    // UI State
    currentPage: 1,
    itemsPerPage: 10,
    sortBy: 'name',
    sortOrder: 'asc',
    selectedFinanceRecord: null,
    
    // API Config
    API_BASE_URL: window.API_BASE_URL || window.location.origin,
    
    // Initialize
    init: function() {
        this.setupEventListeners();
        this.loadInitialData();
    },
    
    // Setup all event listeners
    setupEventListeners: function() {
        // Filter & Search
        document.getElementById('classFilter')?.addEventListener('change', () => this.onClassChange());
        document.getElementById('monthYearFilter')?.addEventListener('change', () => this.onMonthYearChange());
        document.getElementById('statusFilter')?.addEventListener('change', () => this.applyAllFilters());
        document.getElementById('financeSearch')?.addEventListener('keyup', () => this.searchRecords());
        document.getElementById('applyFiltersBtn')?.addEventListener('click', () => this.applyAllFilters());
        document.getElementById('resetFiltersBtn')?.addEventListener('click', () => this.resetFilters());
        
        // Quick Actions
        document.getElementById('initializeMonthlyBtn')?.addEventListener('click', () => this.openInitializeModal());
        document.getElementById('generateReportBtn')?.addEventListener('click', () => this.generateReport());
        document.getElementById('exportCsvBtn')?.addEventListener('click', () => this.exportToCSV());
        
        // Batch Operations
        document.getElementById('selectAllCheckbox')?.addEventListener('change', (e) => this.toggleSelectAll(e));
        document.getElementById('markAllPaidBtn')?.addEventListener('click', () => this.markSelectedPaymentStatus('paid'));
        document.getElementById('markAllPartialBtn')?.addEventListener('click', () => this.markSelectedPaymentStatus('partial'));
        document.getElementById('markAllUnpaidBtn')?.addEventListener('click', () => this.markSelectedPaymentStatus('unpaid'));
        document.getElementById('clearSelectionBtn')?.addEventListener('click', () => this.clearSelection());
        
        // Pagination
        document.getElementById('prevPageBtn')?.addEventListener('click', () => this.previousPage());
        document.getElementById('nextPageBtn')?.addEventListener('click', () => this.nextPage());
        
        // Payment Modal
        document.getElementById('paymentModalClose')?.addEventListener('click', () => this.closePaymentModal());
        document.getElementById('paymentModalCancel')?.addEventListener('click', () => this.closePaymentModal());
        document.getElementById('markPaymentSubmit')?.addEventListener('click', () => this.submitPayment());
        document.getElementById('paidAmount')?.addEventListener('input', () => this.validatePaymentAmount());
        
        // Initialize Modal
        document.getElementById('initializeModalClose')?.addEventListener('click', () => this.closeInitializeModal());
        document.getElementById('initializeModalCancel')?.addEventListener('click', () => this.closeInitializeModal());
        document.getElementById('initializeSubmit')?.addEventListener('click', () => this.submitInitialize());
        
        // Student Details Modal
        document.getElementById('studentDetailsModalClose')?.addEventListener('click', () => this.closeStudentDetailsModal());
        document.getElementById('studentDetailsModalCancel')?.addEventListener('click', () => this.closeStudentDetailsModal());
        document.getElementById('editPaymentFromDetails')?.addEventListener('click', () => this.editPaymentFromDetails());
    },
    
    // ============================================
    // DATA LOADING
    // ============================================
    
    loadInitialData: async function() {
        try {
            const token = localStorage.getItem('token');
            if (!token) {
                throw new Error('No authentication token found');
            }
            
            // Load user info
            await this.loadUserInfo();
            
            // Load classes
            await this.loadClasses();
            
            this.showNotification('Finance Management loaded successfully', 'success');
        } catch (error) {
            console.error('Error initializing:', error);
            this.showNotification('Error loading finance management: ' + error.message, 'error');
        }
    },
    
    loadUserInfo: async function() {
        try {
            const userData = JSON.parse(localStorage.getItem('user'));
            if (userData && userData.name) {
                document.getElementById('financeAdminName').textContent = userData.name;
            }
        } catch (error) {
            console.error('Error loading user info:', error);
        }
    },
    
    loadClasses: async function() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.API_BASE_URL}/api/admin/classes/available`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) throw new Error('Failed to load classes');
            
            const resJson = await response.json();
            this.classes = resJson.data || [];
            
            const classFilter = document.getElementById('classFilter');
            const initClassFilter = document.getElementById('initClassFilter');
            
            classFilter.innerHTML = '<option value="">Select Class</option>';
            initClassFilter.innerHTML = '<option value="">Select Class</option>';
            
            this.classes.forEach(cls => {
                const option1 = document.createElement('option');
                option1.value = cls._id;
                option1.textContent = cls.name;
                classFilter.appendChild(option1);
                
                const option2 = document.createElement('option');
                option2.value = cls._id;
                option2.textContent = cls.name;
                initClassFilter.appendChild(option2);
            });
        } catch (error) {
            console.error('Error loading classes:', error);
            this.showNotification('Failed to load classes', 'error');
        }
    },
    
    // ============================================
    // FILTER & SEARCH
    // ============================================
    
    onClassChange: async function() {
        const classId = document.getElementById('classFilter').value;
        if (!classId) {
            this.showEmptyState();
            document.getElementById('monthYearFilter').value = '';
            return;
        }
        
        // Auto-set to current month if not selected
        let monthYear = document.getElementById('monthYearFilter').value;
        if (!monthYear) {
            // Auto-set to current month
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            monthYear = `${year}-${month}`;
            document.getElementById('monthYearFilter').value = monthYear;
        }
        
        // Load finance data with selected class and month
        await this.loadFinanceData(classId, monthYear);
    },
    
    onMonthYearChange: async function() {
        const classId = document.getElementById('classFilter').value;
        const monthYear = document.getElementById('monthYearFilter').value;
        
        if (!classId) {
            this.showNotification('Please select a class first', 'warning');
            document.getElementById('monthYearFilter').value = '';
            return;
        }
        
        if (!monthYear) {
            this.showEmptyState();
            return;
        }
        
        await this.loadFinanceData(classId, monthYear);
    },
    
    loadFinanceData: async function(classId, monthYear) {
        try {
            const token = localStorage.getItem('token');
            const [year, month] = monthYear.split('-');
            
            const params = new URLSearchParams();
            params.append('classId', classId);
            params.append('month', month);
            params.append('year', year);

            
            // Load records
            const recordsResponse = await fetch(`${this.API_BASE_URL}/api/finance/records?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!recordsResponse.ok) {
                const errorData = await recordsResponse.json();
                throw new Error(errorData.message || 'Failed to load finance records');
            }
            
            const recordsJson = await recordsResponse.json();
            this.allFinanceRecords = recordsJson.data || [];

            
            // Load summary
            await this.loadFinanceSummary(classId, month, year);
            
            // Apply filters and display
            this.currentPage = 1;
            this.applyAllFilters();
            
            if (this.allFinanceRecords.length > 0) {
                this.showNotification(`Loaded ${this.allFinanceRecords.length} records`, 'success');
            } else {
                this.showNotification('No records found for this class and month', 'warning');
            }
        } catch (error) {
            console.error('Error loading finance data:', error);
            this.showNotification('Error loading finance data: ' + error.message, 'error');
            this.showEmptyState();
        }
    },
    
    loadFinanceSummary: async function(classId, month, year) {
        try {
            const token = localStorage.getItem('token');
            const params = new URLSearchParams();
            params.append('classId', classId);
            params.append('month', month);
            params.append('year', year);
            
            const response = await fetch(`${this.API_BASE_URL}/api/finance/summary?${params}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            if (!response.ok) throw new Error('Failed to load summary');
            
            const resJson = await response.json();
            this.updateSummaryCards(resJson.data);
        } catch (error) {
            console.error('Error loading summary:', error);
        }
    },
    
    updateSummaryCards: function(summary) {
        document.getElementById('totalStudentsCount').textContent = summary.totalStudents;
        document.getElementById('totalStudentsMeta').textContent = `in selected period`;
        
        document.getElementById('paidStudentsCount').textContent = summary.paidStudents;
        document.getElementById('paidPercentage').textContent = `${Math.round((summary.paidStudents / (summary.totalStudents || 1)) * 100)}%`;
        
        document.getElementById('partialStudentsCount').textContent = summary.partialPaymentStudents;
        document.getElementById('partialPercentage').textContent = `${Math.round((summary.partialPaymentStudents / (summary.totalStudents || 1)) * 100)}%`;
        
        document.getElementById('unpaidStudentsCount').textContent = summary.unpaidStudents;
        document.getElementById('unpaidPercentage').textContent = `${Math.round((summary.unpaidStudents / (summary.totalStudents || 1)) * 100)}%`;
        
        document.getElementById('totalCollected').textContent = `Rs. ${summary.totalPaid.toLocaleString()}`;
        document.getElementById('collectionRate').textContent = `${summary.collectionPercentage}% collected`;
        
        document.getElementById('totalPending').textContent = `Rs. ${summary.totalPending.toLocaleString()}`;
        document.getElementById('pendingCount').textContent = `${summary.unpaidStudents} students owe`;
    },
    
    applyAllFilters: function() {
        const searchTerm = document.getElementById('financeSearch').value.toLowerCase();
        const statusFilter = document.getElementById('statusFilter').value;
        
        this.filteredRecords = this.allFinanceRecords.filter(record => {
            const studentName = `${record.student?.firstName || ''} ${record.student?.lastName || ''}`.toLowerCase();
            const studentId = record.student?.email?.toLowerCase() || '';
            const matchesSearch = studentName.includes(searchTerm) || studentId.includes(searchTerm);
            const matchesStatus = !statusFilter || record.paymentStatus === statusFilter;
            
            return matchesSearch && matchesStatus;
        });
        
        this.sortRecords();
        this.currentPage = 1;
        this.displayRecords();
    },
    
    resetFilters: function() {
        document.getElementById('classFilter').value = '';
        document.getElementById('monthYearFilter').value = '';
        document.getElementById('statusFilter').value = '';
        document.getElementById('financeSearch').value = '';
        this.clearSelection();
        this.showEmptyState();
    },
    
    searchRecords: function() {
        this.applyAllFilters();
    },
    
    // ============================================
    // SORTING & PAGINATION
    // ============================================
    
    sortRecords: function() {
        this.filteredRecords.sort((a, b) => {
            let aVal, bVal;
            
            switch(this.sortBy) {
                case 'name':
                    aVal = `${a.student?.firstName || ''} ${a.student?.lastName || ''}`;
                    bVal = `${b.student?.firstName || ''} ${b.student?.lastName || ''}`;
                    break;
                case 'studentId':
                    aVal = a.student?._id || '';
                    bVal = b.student?._id || '';
                    break;
                case 'amount':
                    aVal = a.amount;
                    bVal = b.amount;
                    break;
                case 'paidAmount':
                    aVal = a.paidAmount;
                    bVal = b.paidAmount;
                    break;
                case 'pendingAmount':
                    aVal = a.pendingAmount;
                    bVal = b.pendingAmount;
                    break;
                case 'status':
                    aVal = a.paymentStatus;
                    bVal = b.paymentStatus;
                    break;
                default:
                    aVal = a[this.sortBy];
                    bVal = b[this.sortBy];
            }
            
            if (aVal < bVal) return this.sortOrder === 'asc' ? -1 : 1;
            if (aVal > bVal) return this.sortOrder === 'asc' ? 1 : -1;
            return 0;
        });
    },
    
    displayRecords: function() {

        
        if (this.filteredRecords.length === 0) {
            this.showEmptyState();
            return;
        }
        
        const start = (this.currentPage - 1) * this.itemsPerPage;
        const end = start + this.itemsPerPage;
        const pageRecords = this.filteredRecords.slice(start, end);
        
        const tbody = document.getElementById('financeTableBody');
        if (!tbody) {
            console.error('financeTableBody element not found!');
            return;
        }
        
        tbody.innerHTML = pageRecords.map(record => this.createTableRow(record)).join('');
        
        // Update record count
        document.getElementById('recordCount').textContent = `${this.filteredRecords.length} records found`;
        
        // Show/hide elements
        document.getElementById('emptyState').style.display = 'none';
        document.getElementById('tableWrapper').style.display = 'block';
        document.getElementById('batchOpsSection').style.display = 'block';
        
        // Update pagination
        this.updatePagination();
        
        // Add event listeners to checkboxes
        pageRecords.forEach(record => {
            const checkbox = document.querySelector(`input[data-finance-id="${record._id}"]`);
            if (checkbox) {
                checkbox.addEventListener('change', () => this.toggleStudentSelection(record._id, checkbox.checked));
            }
        });
        
        // Add event listeners to action buttons
        tbody.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const financeId = e.target.dataset.financeId;
                const record = this.allFinanceRecords.find(r => r._id === financeId);
                this.openPaymentModal(record);
            });
        });
        
        tbody.querySelectorAll('.details-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const financeId = e.target.dataset.financeId;
                const record = this.allFinanceRecords.find(r => r._id === financeId);
                this.openStudentDetailsModal(record);
            });
        });
    },
    
    createTableRow: function(record) {
        const isSelected = this.selectedStudents.has(record._id);
        const statusBadge = this.getStatusBadge(record.paymentStatus);
        const studentName = `${record.student?.firstName || ''} ${record.student?.lastName || ''}`;
        
        return `
            <tr>
                <td class="checkbox-col">
                    <input type="checkbox" data-finance-id="${record._id}" ${isSelected ? 'checked' : ''}>
                </td>
                <td>${studentName}</td>
                <td>${record.student?._id || '-'}</td>
                <td>${record.student?.email || '-'}</td>
                <td class="amount-col">Rs. ${record.amount.toLocaleString()}</td>
                <td class="amount-col">Rs. ${record.paidAmount.toLocaleString()}</td>
                <td class="amount-col ${record.pendingAmount > 0 ? 'pending' : ''}">Rs. ${record.pendingAmount.toLocaleString()}</td>
                <td class="status-col">${statusBadge}</td>
                <td class="actions-col">
                    <button class="table-action-btn edit-btn" data-finance-id="${record._id}" title="Mark Payment">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="table-action-btn details-btn" data-finance-id="${record._id}" title="View Details">
                        <i class="fas fa-info-circle"></i>
                    </button>
                </td>
            </tr>
        `;
    },
    
    getStatusBadge: function(status) {
        const badges = {
            'paid': '<span class="status-badge paid"><i class="fas fa-check-circle"></i> Paid</span>',
            'partial': '<span class="status-badge partial"><i class="fas fa-hourglass-half"></i> Partial</span>',
            'unpaid': '<span class="status-badge unpaid"><i class="fas fa-times-circle"></i> Unpaid</span>'
        };
        return badges[status] || badges['unpaid'];
    },
    
    updatePagination: function() {
        const totalPages = Math.ceil(this.filteredRecords.length / this.itemsPerPage);
        const totalRecords = this.filteredRecords.length;
        
        document.getElementById('pageInfo').textContent = `Page ${this.currentPage} of ${totalPages}`;
        document.getElementById('totalRecordsInfo').textContent = `${totalRecords} total records`;
        
        document.getElementById('prevPageBtn').disabled = this.currentPage === 1;
        document.getElementById('nextPageBtn').disabled = this.currentPage === totalPages;
        
        // Generate page numbers
        const pageNumbers = document.getElementById('pageNumbers');
        pageNumbers.innerHTML = '';
        
        for (let i = 1; i <= totalPages && i <= 5; i++) {
            const pageBtn = document.createElement('button');
            pageBtn.className = `page-num ${i === this.currentPage ? 'active' : ''}`;
            pageBtn.textContent = i;
            pageBtn.addEventListener('click', () => this.goToPage(i));
            pageNumbers.appendChild(pageBtn);
        }
        
        document.getElementById('paginationContainer').style.display = totalPages > 1 ? 'flex' : 'none';
    },
    
    previousPage: function() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.displayRecords();
        }
    },
    
    nextPage: function() {
        const totalPages = Math.ceil(this.filteredRecords.length / this.itemsPerPage);
        if (this.currentPage < totalPages) {
            this.currentPage++;
            this.displayRecords();
        }
    },
    
    goToPage: function(page) {
        this.currentPage = page;
        this.displayRecords();
    },
    
    showEmptyState: function() {
        document.getElementById('emptyState').style.display = 'block';
        document.getElementById('tableWrapper').style.display = 'none';
        document.getElementById('paginationContainer').style.display = 'none';
        document.getElementById('batchOpsSection').style.display = 'none';
    },
    
    // ============================================
    // SELECTION & BATCH OPERATIONS
    // ============================================
    
    toggleStudentSelection: function(financeId, isChecked) {
        if (isChecked) {
            this.selectedStudents.add(financeId);
        } else {
            this.selectedStudents.delete(financeId);
        }
        this.updateBatchOperationsSection();
    },
    
    toggleSelectAll: function(e) {
        const start = (this.currentPage - 1) * this.itemsPerPage;
        const end = start + this.itemsPerPage;
        const pageRecords = this.filteredRecords.slice(start, end);
        
        pageRecords.forEach(record => {
            if (e.target.checked) {
                this.selectedStudents.add(record._id);
            } else {
                this.selectedStudents.delete(record._id);
            }
        });
        
        this.displayRecords();
        this.updateBatchOperationsSection();
    },
    
    updateBatchOperationsSection: function() {
        const count = this.selectedStudents.size;
        if (count > 0) {
            document.getElementById('batchOpsSection').style.display = 'flex';
            document.getElementById('selectedCount').textContent = `${count} student${count !== 1 ? 's' : ''} selected`;
        } else {
            document.getElementById('batchOpsSection').style.display = 'none';
        }
    },
    
    clearSelection: function() {
        this.selectedStudents.clear();
        document.getElementById('selectAllCheckbox').checked = false;
        document.getElementById('batchOpsSection').style.display = 'none';
        this.displayRecords();
    },
    
    markSelectedPaymentStatus: async function(status) {
        if (this.selectedStudents.size === 0) {
            this.showNotification('No students selected', 'warning');
            return;
        }
        
        if (status === 'partial') { this.showNotification('Enter the actual partial amount individually', 'warning'); return; }
        const confirmed = confirm(`Mark ${this.selectedStudents.size} student(s) as ${status}?`);
        if (!confirmed) return;
        
        try {
            const token = localStorage.getItem('token');
            
            for (const financeId of this.selectedStudents) {
                const record = this.allFinanceRecords.find(r => r._id === financeId);
                if (!record) continue;
                
                const payload = {
                    financeId: financeId,
                    paidAmount: status === 'paid' ? record.amount : (status === 'partial' ? record.amount / 2 : 0),
                    paymentDate: new Date().toISOString().split('T')[0],
                    paymentMethod: 'other',
                    notes: `Batch marked as ${status}`
                };
                
                const result = await fetch(`${this.API_BASE_URL}/api/finance/mark-payment`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify(payload)
                });
                if (!result.ok) throw new Error("Batch stopped; earlier records may have been updated. Reload before retrying.");
            }
            
            this.showNotification(`${this.selectedStudents.size} record(s) updated successfully`, 'success');
            this.clearSelection();
            
            // Reload data
            const classId = document.getElementById('classFilter').value;
            const monthYear = document.getElementById('monthYearFilter').value;
            if (classId && monthYear) {
                await this.loadFinanceData(classId, monthYear);
            }
        } catch (error) {
            console.error('Error marking payments:', error);
            this.showNotification('Error updating records: ' + error.message, 'error');
        }
    },
    
    // ============================================
    // PAYMENT MODAL
    // ============================================
    
    openPaymentModal: function(record) {
        this.selectedFinanceRecord = record;
        
        document.getElementById('paymentModalStudentName').textContent = `${record.student?.firstName || ''} ${record.student?.lastName || ''}`;
        document.getElementById('paymentModalStudentId').textContent = record.student?._id || '-';
        document.getElementById('paymentModalStudentEmail').textContent = record.student?.email || '-';
        document.getElementById('paymentModalFeeAmount').textContent = `Rs. ${record.amount.toLocaleString()}`;
        document.getElementById('paymentModalAlreadyPaid').textContent = `Rs. ${record.paidAmount.toLocaleString()}`;
        document.getElementById('paymentModalStillPending').textContent = `Rs. ${record.pendingAmount.toLocaleString()}`;
        
        document.getElementById('financeId').value = record._id;
        document.getElementById('paidAmount').value = record.pendingAmount;
        document.getElementById('paidAmount').max = record.pendingAmount;
        document.getElementById('paymentDate').valueAsDate = new Date();
        document.getElementById('paymentMethod').value = 'cash';
        document.getElementById('transactionId').value = '';
        document.getElementById('paymentNotes').value = '';
        
        this.openModal('paymentModal');
    },
    
    validatePaymentAmount: function() {
        const paidAmount = parseFloat(document.getElementById('paidAmount').value) || 0;
        const maxAmount = parseFloat(document.getElementById('paidAmount').max);
        const validation = document.getElementById('amountValidation');
        
        if (paidAmount > maxAmount) {
            validation.textContent = `Maximum amount is Rs. ${maxAmount.toLocaleString()}`;
            validation.style.color = '#dc2626';
        } else if (paidAmount > 0) {
            const newPending = maxAmount - paidAmount;
            validation.textContent = `Remaining: Rs. ${newPending.toLocaleString()}`;
            validation.style.color = '#059669';
        } else {
            validation.textContent = '';
        }
    },
    
    submitPayment: async function() {
        try {
            if (!this.selectedFinanceRecord) {
                this.showNotification('No student selected', 'error');
                return;
            }
            
            const financeId = document.getElementById('financeId').value;
            const paidAmount = parseFloat(document.getElementById('paidAmount').value);
            const paymentDate = document.getElementById('paymentDate').value;
            const paymentMethod = document.getElementById('paymentMethod').value;
            const transactionId = document.getElementById('transactionId').value;
            const paymentNotes = document.getElementById('paymentNotes').value;
            
            if (!paidAmount || paidAmount <= 0) {
                this.showNotification('Please enter a valid amount', 'warning');
                return;
            }
            
            if (!paymentDate) {
                this.showNotification('Please select a payment date', 'warning');
                return;
            }
            
            if (!paymentMethod) {
                this.showNotification('Please select a payment method', 'warning');
                return;
            }
            
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.API_BASE_URL}/api/finance/mark-payment`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    financeId,
                    paidAmount,
                    paymentDate,
                    paymentMethod,
                    transactionId,
                    notes: paymentNotes
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to mark payment');
            }
            
            this.showNotification('Payment marked successfully', 'success');
            this.closePaymentModal();
            
            // Reload data
            const classId = document.getElementById('classFilter').value;
            const monthYear = document.getElementById('monthYearFilter').value;
            if (classId && monthYear) {
                await this.loadFinanceData(classId, monthYear);
            }
        } catch (error) {
            console.error('Error submitting payment:', error);
            this.showNotification('Error: ' + error.message, 'error');
        }
    },
    
    closePaymentModal: function() {
        this.closeModal('paymentModal');
    },
    
    // ============================================
    // INITIALIZE MONTHLY RECORDS MODAL
    // ============================================
    
    openInitializeModal: function() {
        const today = new Date();
        const monthValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
        
        document.getElementById('initClassFilter').value = '';
        document.getElementById('initMonthFilter').value = monthValue;
        document.getElementById('initFeePerStudent').value = '2000';
        document.getElementById('initEstimate').textContent = 'Select a class to see estimated record count';
        
        this.openModal('initializeModal');
    },
    
    submitInitialize: async function() {
        try {
            const classId = document.getElementById('initClassFilter').value;
            const monthValue = document.getElementById('initMonthFilter').value;
            const feePerStudent = parseFloat(document.getElementById('initFeePerStudent').value);
            
            if (!classId) {
                this.showNotification('Please select a class', 'warning');
                return;
            }
            
            if (!monthValue) {
                this.showNotification('Please select a month', 'warning');
                return;
            }
            
            if (!feePerStudent || feePerStudent <= 0) {
                this.showNotification('Please enter a valid fee amount', 'warning');
                return;
            }
            
            const [year, month] = monthValue.split('-');
            
            const token = localStorage.getItem('token');
            const response = await fetch(`${this.API_BASE_URL}/api/finance/initialize`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    classId,
                    month: monthValue,
                    year: parseInt(year),
                    feePerStudent
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.message || 'Failed to initialize records');
            }
            
            const resJson = await response.json();
            this.showNotification(resJson.message, 'success');
            this.closeInitializeModal();
            
            // Reload classes and data
            await this.loadClasses();
        } catch (error) {
            console.error('Error initializing records:', error);
            this.showNotification('Error: ' + error.message, 'error');
        }
    },
    
    closeInitializeModal: function() {
        this.closeModal('initializeModal');
    },
    
    // ============================================
    // STUDENT DETAILS MODAL
    // ============================================
    
    openStudentDetailsModal: function(record) {
        this.selectedFinanceRecord = record;
        
        document.getElementById('detailStudentName').textContent = `${record.student?.firstName || ''} ${record.student?.lastName || ''}`;
        document.getElementById('detailStudentId').textContent = record.student?._id || '-';
        document.getElementById('detailStudentEmail').textContent = record.student?.email || '-';
        document.getElementById('detailStudentClass').textContent = record.class?.name || '-';
        
        document.getElementById('detailTotalFee').textContent = `Rs. ${record.amount.toLocaleString()}`;
        document.getElementById('detailAmountPaid').textContent = `Rs. ${record.paidAmount.toLocaleString()}`;
        document.getElementById('detailAmountPending').textContent = `Rs. ${record.pendingAmount.toLocaleString()}`;
        
        const statusBadge = this.getStatusBadge(record.paymentStatus);
        document.getElementById('detailStatus').innerHTML = statusBadge;
        
        // Payment history
        const historyContainer = document.getElementById('paymentHistoryContainer');
        if (record.markedAt) {
            historyContainer.innerHTML = `
                <div style="background: #f9fafb; padding: 1rem; border-radius: 8px; border-left: 4px solid #10b981;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                        <strong>Last Payment: Rs. ${record.paidAmount.toLocaleString()}</strong>
                        <span style="color: #6b7280; font-size: 0.9rem;">${new Date(record.markedAt).toLocaleDateString()}</span>
                    </div>
                    <div style="font-size: 0.9rem; color: #6b7280;">
                        Method: ${record.paymentMethod || 'Not specified'}
                        ${record.transactionId ? `<br>Ref: ${record.transactionId}` : ''}
                        ${record.notes ? `<br>Notes: ${record.notes}` : ''}
                    </div>
                </div>
            `;
        }
        
        this.openModal('studentDetailsModal');
    },
    
    editPaymentFromDetails: function() {
        if (this.selectedFinanceRecord) {
            this.openPaymentModal(this.selectedFinanceRecord);
        }
    },
    
    closeStudentDetailsModal: function() {
        this.closeModal('studentDetailsModal');
    },
    
    // ============================================
    // EXPORT & REPORTS
    // ============================================
    
    exportToCSV: function() {
        if (this.filteredRecords.length === 0) {
            this.showNotification('No records to export', 'warning');
            return;
        }
        
        const headers = ['Student Name', 'Student ID', 'Email', 'Fee Amount', 'Paid', 'Pending', 'Status', 'Payment Date', 'Method'];
        const rows = this.filteredRecords.map(record => [
            `${record.student?.firstName || ''} ${record.student?.lastName || ''}`,
            record.student?._id || '',
            record.student?.email || '',
            record.amount,
            record.paidAmount,
            record.pendingAmount,
            record.paymentStatus,
            record.paymentDate ? new Date(record.paymentDate).toLocaleDateString() : '',
            record.paymentMethod || ''
        ]);
        
        const csv = [headers, ...rows].map(row => 
            row.map(cell => `"${cell}"`).join(',')
        ).join('\n');
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `finance-records-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        this.showNotification('CSV exported successfully', 'success');
    },
    
    generateReport: function() {
        if (this.filteredRecords.length === 0) {
            this.showNotification('No records to generate report', 'warning');
            return;
        }
        
        const classId = document.getElementById('classFilter').value;
        const monthYear = document.getElementById('monthYearFilter').value;
        
        if (!classId || !monthYear) {
            this.showNotification('Please select class and month to generate report', 'warning');
            return;
        }
        
        // Generate PDF or print
        window.print();
    },
    
    // ============================================
    // MODAL UTILS
    // ============================================
    
    openModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            modal.style.display = 'flex';
        }
    },
    
    closeModal: function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            modal.style.display = 'none';
        }
    },
    
    // ============================================
    // NOTIFICATIONS
    // ============================================
    
    showNotification: function(message, type = 'info') {
        const container = document.querySelector('.notification-container') || this.createNotificationContainer();
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    },
    
    createNotificationContainer: function() {
        const container = document.createElement('div');
        container.className = 'notification-container';
        container.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 2000;
            display: flex;
            flex-direction: column;
            gap: 10px;
        `;
        document.body.appendChild(container);
        return container;
    }
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    FinanceApp.init();
});
