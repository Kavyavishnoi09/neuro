const mongoose = require('mongoose');

const fundingSchema = new mongoose.Schema({
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea',
    required: true
  },
  funder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'INR'
  },
  equityPercentage: {
    type: Number,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['stripe', 'razorpay', 'wallet', 'bank_transfer'],
    required: true
  },
  paymentDetails: {
    transactionId: String,
    paymentIntentId: String, // Stripe
    razorpayOrderId: String, // Razorpay
    razorpayPaymentId: String,
    gatewayResponse: mongoose.Schema.Types.Mixed
  },
  escrow: {
    enabled: { type: Boolean, default: true },
    amount: Number,
    releaseConditions: [{
      milestone: String,
      amount: Number,
      status: { type: String, enum: ['pending', 'released', 'disputed'], default: 'pending' },
      releasedAt: Date,
      disputeReason: String
    }],
    autoRelease: { type: Boolean, default: false },
    releaseDate: Date
  },
  milestones: [{
    title: String,
    description: String,
    amount: Number,
    dueDate: Date,
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    completedAt: Date,
    evidence: [String], // URLs to evidence files
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
  }],
  fees: {
    platformFee: Number, // percentage
    platformFeeAmount: Number,
    paymentGatewayFee: Number,
    totalFees: Number
  },
  refund: {
    amount: Number,
    reason: String,
    processedAt: Date,
    refundId: String
  },
  notifications: [{
    type: String,
    message: String,
    sentAt: { type: Date, default: Date.now },
    read: { type: Boolean, default: false }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes
fundingSchema.index({ idea: 1 });
fundingSchema.index({ funder: 1 });
fundingSchema.index({ status: 1 });
fundingSchema.index({ createdAt: -1 });

// Update timestamp on save
fundingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to calculate fees
fundingSchema.methods.calculateFees = function() {
  const platformFeeRate = 0.05; // 5% platform fee
  const paymentGatewayFeeRate = 0.029; // 2.9% payment gateway fee
  
  this.fees.platformFee = platformFeeRate * 100; // Convert to percentage
  this.fees.platformFeeAmount = this.amount * platformFeeRate;
  this.fees.paymentGatewayFee = this.amount * paymentGatewayFeeRate;
  this.fees.totalFees = this.fees.platformFeeAmount + this.fees.paymentGatewayFee;
  
  return this;
};

// Method to add milestone
fundingSchema.methods.addMilestone = function(milestoneData) {
  this.milestones.push({
    ...milestoneData,
    status: 'pending'
  });
  return this.save();
};

// Method to complete milestone
fundingSchema.methods.completeMilestone = function(milestoneId, evidence, approvedBy) {
  const milestone = this.milestones.id(milestoneId);
  if (milestone) {
    milestone.status = 'completed';
    milestone.completedAt = new Date();
    milestone.evidence = evidence || [];
    milestone.approvedBy = approvedBy;
  }
  return this.save();
};

// Method to add notification
fundingSchema.methods.addNotification = function(type, message) {
  this.notifications.push({ type, message });
  return this.save();
};

module.exports = mongoose.model('Funding', fundingSchema);
