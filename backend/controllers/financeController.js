const Finance = require('../models/Finance');
const User = require('../models/User');
const Class = require('../models/Class');

// Get finance records by class and month
const getFinanceByClassAndMonth = async (req, res) => {
    try {
        const { classId, month, year } = req.query;

        if (!classId) {
            return res.status(400).json({
                success: false,
                message: 'classId is required'
            });
        }

        // Build query
        let query = { class: classId };

        if (month) {
            query.month = month; // Format: 'YYYY-MM'
        }

        if (year) {
            query.year = parseInt(year);
        }

        // Fetch finance records and populate student details
        let records = await Finance.find(query)
            .populate('student', 'firstName lastName email profile')
            .populate('class', 'name classId')
            .populate('markedBy', 'firstName lastName')
            .sort({ createdAt: -1 });
        
        // Filter out records with null student (deleted students)
        records = records.filter(r => r.student !== null);

        res.status(200).json({
            success: true,
            data: records
        });
    } catch (error) {
        console.error('Get finance by class and month error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get finance summary by class and month
const getFinanceSummary = async (req, res) => {
    try {
        const { classId, month, year } = req.query;

        if (!classId) {
            return res.status(400).json({
                success: false,
                message: 'classId is required'
            });
        }

        // Build query
        let query = { class: classId };

        if (month) {
            query.month = month;
        }

        if (year) {
            query.year = parseInt(year);
        }

        const selectedYear = year ? parseInt(year) : new Date().getFullYear();
        const annualQuery = { class: classId, year: selectedYear };
        const fetchRecords = filter => Finance.find(filter)
            .select('student amount paidAmount pendingAmount paymentStatus')
            .populate('student', 'firstName lastName email')
            .lean()
            .then(rows => rows.filter(row => row.student));
        const annual = fetchRecords(annualQuery);
        const [annualRecords, records] = await Promise.all([
            annual, year && !month ? annual : fetchRecords(query)
        ]);

        // Calculate summary statistics
        const totalStudents = records.length;
        const totalAmount = records.reduce((sum, r) => sum + r.amount, 0);
        const totalPaid = records.reduce((sum, r) => sum + r.paidAmount, 0);
        const totalPending = totalAmount - totalPaid;
        const paidCount = records.filter(r => r.paymentStatus === 'paid').length;
        const unpaidCount = records.filter(r => r.paymentStatus === 'unpaid').length;
        const partialCount = records.filter(r => r.paymentStatus === 'partial').length;

        const annualRevenue = annualRecords.reduce((sum, r) => sum + r.paidAmount, 0);
        const annualPending = annualRecords.reduce((sum, r) => sum + r.pendingAmount, 0);

        // Get students who haven't paid
        const unpaidStudents = records
            .filter(r => r.paymentStatus === 'unpaid' || r.paymentStatus === 'partial')
            .map(r => ({
                studentId: r.student._id,
                name: `${r.student.firstName} ${r.student.lastName}`,
                email: r.student.email,
                status: r.paymentStatus,
                amount: r.amount,
                paidAmount: r.paidAmount,
                pendingAmount: r.pendingAmount
            }));

        // Calculate annual total amount
        const annualTotalAmount = annualRecords.reduce((sum, r) => sum + r.amount, 0);

        const summary = {
            month: month || 'all',
            year: selectedYear,
            totalStudents,
            paidStudents: paidCount,
            unpaidStudents: unpaidCount,
            partialPaymentStudents: partialCount,
            totalAmount,
            totalPaid,
            totalPending,
            collectionPercentage: totalAmount > 0 ? Math.round((totalPaid / totalAmount) * 100) : 0,
            annualRevenue,
            annualPending,
            annualCollectionPercentage: annualTotalAmount > 0 
                ? Math.round((annualRevenue / annualTotalAmount) * 100) 
                : 0,
            unpaidStudentDetails: unpaidStudents
        };

        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error('Get finance summary error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Mark payment for a student
const markPayment = async (req, res) => {
    try {
        const { financeId, paidAmount, paymentDate, paymentMethod, transactionId, notes } = req.body;
        const adminId = req.user._id;

        if (!financeId || !Number.isFinite(paidAmount) || paidAmount < 0) {
            return res.status(400).json({
                success: false,
                message: 'financeId and paidAmount are required'
            });
        }

        let finance = await Finance.findById(financeId);
        if (!finance) {
            return res.status(404).json({
                success: false,
                message: 'Finance record not found'
            });
        }

        // Update payment details
        if (paidAmount > finance.amount) return res.status(400).json({success:false,message:"Payment exceeds fee"});
        finance.paidAmount = paidAmount;
        finance.pendingAmount = finance.amount - finance.paidAmount;
        finance.paymentDate = paymentDate ? new Date(paymentDate) : new Date();
        finance.paymentMethod = paymentMethod || 'cash';
        finance.transactionId = transactionId || '';
        finance.notes = notes || '';
        finance.markedByAdmin = true;
        finance.markedAt = new Date();
        finance.markedBy = adminId;

        // Update payment status based on paid amount
        if (finance.paidAmount >= finance.amount) {
            finance.paymentStatus = 'paid';
        } else if (finance.paidAmount > 0) {
            finance.paymentStatus = 'partial';
        } else {
            finance.paymentStatus = 'unpaid';
        }

        await finance.save();

        // Populate details before sending response
        finance = await finance.populate('student', 'firstName lastName email');

        res.status(200).json({
            success: true,
            message: 'Payment marked successfully',
            data: finance
        });
    } catch (error) {
        console.error('Mark payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Initialize finance records for a class and month
const initializeMonthlyRecords = async (req, res) => {
    try {
        const { classId, month, year, feePerStudent } = req.body;

        if (!classId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || Number(year) !== Number(month.slice(0,4)) || !Number.isFinite(feePerStudent) || feePerStudent <= 0) {
            return res.status(400).json({
                success: false,
                message: 'classId, month, year, and feePerStudent are required'
            });
        }

        // Get all students in the class
        const classDoc = await Class.findById(classId);
        if (!classDoc) return res.status(404).json({success:false,message:"Class not found"});
        const students = await User.find({
            role: 'student',
            'profile.class': classDoc.name,
            isActive: true
        }).select('_id').lean();

        if (students.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No active students found in this class'
            });
        }

        // Check if records already exist for this month
        const alreadyInitialized = await Finance.exists({
            class: classId,
            month: month,
            year: parseInt(year)
        });

        if (alreadyInitialized) {
            return res.status(400).json({
                success: false,
                message: 'Finance records already exist for this month and year'
            });
        }

        // Create finance records for each student
        const records = students.map(student => ({
            student: student._id,
            class: classId,
            month: month,
            year: parseInt(year),
            amount: feePerStudent,
            paidAmount: 0,
            pendingAmount: feePerStudent,
            paymentStatus: 'unpaid'
        }));

        const created = await Finance.insertMany(records);

        res.status(201).json({
            success: true,
            message: `Finance records created for ${created.length} students`,
            data: created
        });
    } catch (error) {
        console.error('Initialize monthly records error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get paid students
const getPaidStudents = async (req, res) => {
    try {
        const { classId, month, year } = req.query;

        if (!classId) {
            return res.status(400).json({
                success: false,
                message: 'classId is required'
            });
        }

        let query = { 
            class: classId,
            paymentStatus: 'paid'
        };

        if (month) {
            query.month = month;
        }

        if (year) {
            query.year = parseInt(year);
        }

        const records = await Finance.find(query)
            .populate('student', 'firstName lastName email profile')
            .populate('class', 'name')
            .sort({ paymentDate: -1 });

        res.status(200).json({
            success: true,
            data: records,
            count: records.length
        });
    } catch (error) {
        console.error('Get paid students error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get unpaid students
const getUnpaidStudents = async (req, res) => {
    try {
        const { classId, month, year } = req.query;

        if (!classId) {
            return res.status(400).json({
                success: false,
                message: 'classId is required'
            });
        }

        let query = { 
            class: classId,
            paymentStatus: { $in: ['unpaid', 'partial'] }
        };

        if (month) {
            query.month = month;
        }

        if (year) {
            query.year = parseInt(year);
        }

        const records = await Finance.find(query)
            .populate('student', 'firstName lastName email profile')
            .populate('class', 'name')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            data: records,
            count: records.length
        });
    } catch (error) {
        console.error('Get unpaid students error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

// Get all students belonging to a class
const getStudentsByClass = async (req, res) => {
    try {
        const { classId, month, year } = req.query;

        if (!classId) {
            return res.status(400).json({
                success: false,
                message: 'classId is required'
            });
        }

        // Find all students assigned to this class
        const students = await User.find({
            role: 'student',
            'profile.class': (await Class.findById(classId))?.name || '__missing_class__',
            isActive: true
        })
        .select('firstName lastName email profile indexNo')
        .sort({ firstName: 1, lastName: 1 });

        // Get finance records for these students for the month/year (if specified)
        const financeQuery = { 
            class: classId,
            student: { $in: students.map(s => s._id) }
        };

        if (month) {
            financeQuery.month = month;
        }

        if (year) {
            financeQuery.year = parseInt(year);
        }

        const financeRecords = await Finance.find(financeQuery)
            .select('student paymentStatus paidAmount amount');

        // Map finance data for quick lookup
        const financeMap = {};
        financeRecords.forEach(record => {
            financeMap[record.student.toString()] = {
                paymentStatus: record.paymentStatus,
                paidAmount: record.paidAmount,
                amount: record.amount
            };
        });

        // Merge student data with finance data
        const enrichedStudents = students.map(student => {
            const financeData = financeMap[student._id.toString()] || {
                paymentStatus: 'unpaid',
                paidAmount: 0,
                amount: 0
            };

            return {
                _id: student._id,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.email,
                studentId: student.profile?.studentId || student.indexNo || '',
                classId: student.profile?.classId || '',
                paymentStatus: financeData.paymentStatus,
                paidAmount: financeData.paidAmount,
                amount: financeData.amount
            };
        });

        res.status(200).json({
            success: true,
            data: enrichedStudents,
            count: enrichedStudents.length
        });
    } catch (error) {
        console.error('Get students by class error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
};

module.exports = {
    getFinanceByClassAndMonth,
    getFinanceSummary,
    markPayment,
    initializeMonthlyRecords,
    getPaidStudents,
    getUnpaidStudents,
    getStudentsByClass
};
