const mongoose = require('mongoose');

const patentSchema = new mongoose.Schema({
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea',
    required: true
  },
  applicant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  claims: [String],
  status: {
    type: String,
    enum: ['draft', 'novelty_check', 'attorney_review', 'filing', 'filed', 'examination', 'granted', 'rejected', 'abandoned'],
    default: 'draft'
  },
  noveltyReport: {
    score: { type: Number, min: 0, max: 100 },
    priorArt: [{
      title: String,
      description: String,
      source: String,
      url: String,
      relevance: { type: Number, min: 0, max: 100 }
    }],
    recommendations: String,
    generatedAt: Date,
    aiModel: String
  },
  attorney: {
    name: String,
    email: String,
    phone: String,
    firm: String,
    barNumber: String,
    assignedAt: Date
  },
  filingDetails: {
    applicationNumber: String,
    filingDate: Date,
    priorityDate: Date,
    jurisdiction: { type: String, default: 'IN' },
    patentOffice: String,
    fees: {
      filing: Number,
      examination: Number,
      grant: Number,
      total: Number
    },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' }
  },
  examination: {
    examiner: String,
    officeActions: [{
      date: Date,
      type: String,
      description: String,
      response: String,
      dueDate: Date,
      status: { type: String, enum: ['pending', 'responded', 'overdue'], default: 'pending' }
    }],
    finalDecision: {
      date: Date,
      decision: String,
      reason: String
    }
  },
  documents: [{
    type: String, // 'specification', 'claims', 'drawings', 'abstract'
    url: String,
    filename: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  timeline: [{
    event: String,
    description: String,
    date: { type: Date, default: Date.now },
    status: String
  }],
  fees: {
    total: Number,
    paid: Number,
    pending: Number,
    currency: { type: String, default: 'INR' }
  },
  blockchain: {
    transactionHash: String,
    blockNumber: Number,
    timestamp: Date
  },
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
patentSchema.index({ idea: 1 });
patentSchema.index({ applicant: 1 });
patentSchema.index({ status: 1 });
patentSchema.index({ 'filingDetails.applicationNumber': 1 });

// Update timestamp on save
patentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to add timeline event
patentSchema.methods.addTimelineEvent = function(event, description, status = 'completed') {
  this.timeline.push({
    event,
    description,
    status
  });
  return this.save();
};

// Method to update status
patentSchema.methods.updateStatus = function(newStatus, description) {
  this.status = newStatus;
  this.addTimelineEvent('Status Update', description || `Status changed to ${newStatus}`);
  return this.save();
};

// Method to add office action
patentSchema.methods.addOfficeAction = function(type, description, dueDate) {
  this.examination.officeActions.push({
    type,
    description,
    dueDate: new Date(dueDate),
    status: 'pending'
  });
  this.addTimelineEvent('Office Action', `${type}: ${description}`);
  return this.save();
};

// Method to calculate total fees
patentSchema.methods.calculateFees = function() {
  const filingFee = 1600; // INR
  const examinationFee = 4000; // INR
  const grantFee = 8000; // INR
  
  this.fees.filing = filingFee;
  this.fees.examination = examinationFee;
  this.fees.grant = grantFee;
  this.fees.total = filingFee + examinationFee + grantFee;
  
  return this;
};

module.exports = mongoose.model('Patent', patentSchema);
