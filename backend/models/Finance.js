const mongoose = require('mongoose');

const financeSchema = new mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: true
    },
    month: {
        type: String,
        required: true, // Format: 'YYYY-MM' e.g., '2024-01'
        index: true
    },
    year: {
        type: Number,
        required: true,
        index: true
    },
    amount: {
        type: Number,
        required: true,
        default: 0
    },
    paidAmount: {
        type: Number,
        default: 0
    },
    pendingAmount: {
        type: Number,
        required: true,
        default: 0
    },
    paymentStatus: {
        type: String,
        enum: ['paid', 'partial', 'unpaid'],
        default: 'unpaid',
        index: true
    },
    paymentDate: {
        type: Date,
        sparse: true
    },
    paymentMethod: {
        type: String,
        enum: ['cash', 'cheque', 'bank-transfer', 'online', 'other'],
        sparse: true
    },
    transactionId: {
        type: String,
        sparse: true
    },
    notes: {
        type: String,
        trim: true
    },
    markedByAdmin: {
        type: Boolean,
        default: false
    },
    markedAt: {
        type: Date,
        sparse: true
    },
    markedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        sparse: true
    }
}, {
    timestamps: true
});

financeSchema.index({ class: 1, year: 1, month: 1 });
financeSchema.index({ student: 1, year: -1, month: -1 });

// Calculate pending amount before saving
financeSchema.pre('save', function() {
    this.pendingAmount = this.amount - this.paidAmount;
    
    // Update payment status
    if (this.paidAmount === 0) {
        this.paymentStatus = 'unpaid';
    } else if (this.paidAmount >= this.amount) {
        this.paymentStatus = 'paid';
    } else {
        this.paymentStatus = 'partial';
    }
    
});

module.exports = mongoose.model('Finance', financeSchema);
