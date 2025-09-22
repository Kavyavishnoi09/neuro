const mongoose = require('mongoose');

const promotionSchema = new mongoose.Schema({
  idea: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Idea',
    required: true
  },
  promoter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['featured', 'boosted', 'sponsored', 'premium'],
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
  duration: {
    type: Number, // in days
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'active', 'paused', 'completed', 'cancelled', 'refunded'],
    default: 'pending'
  },
  targeting: {
    demographics: {
      ageRange: { min: Number, max: Number },
      gender: [String],
      location: [String],
      interests: [String]
    },
    behavior: {
      engagementLevel: String, // 'high', 'medium', 'low'
      fundingHistory: Boolean,
      patentInterest: Boolean
    }
  },
  performance: {
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
    engagement: { type: Number, default: 0 },
    fundingRequests: { type: Number, default: 0 },
    ctr: { type: Number, default: 0 }, // click-through rate
    cpm: { type: Number, default: 0 }, // cost per mille
    cpc: { type: Number, default: 0 }  // cost per click
  },
  payment: {
    method: String,
    transactionId: String,
    status: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending' },
    paidAt: Date,
    refundedAt: Date
  },
  creative: {
    title: String,
    description: String,
    image: String,
    video: String,
    ctaText: { type: String, default: 'Learn More' }
  },
  schedule: {
    startTime: String, // HH:MM format
    endTime: String,   // HH:MM format
    days: [String],    // ['monday', 'tuesday', ...]
    timezone: { type: String, default: 'Asia/Kolkata' }
  },
  budget: {
    daily: Number,
    total: Number,
    spent: { type: Number, default: 0 },
    remaining: Number
  },
  analytics: [{
    date: Date,
    impressions: Number,
    clicks: Number,
    views: Number,
    engagement: Number,
    cost: Number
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
promotionSchema.index({ idea: 1 });
promotionSchema.index({ promoter: 1 });
promotionSchema.index({ status: 1 });
promotionSchema.index({ startDate: 1, endDate: 1 });
promotionSchema.index({ type: 1 });

// Update timestamp on save
promotionSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate end date based on duration
promotionSchema.pre('save', function(next) {
  if (this.startDate && this.duration && !this.endDate) {
    this.endDate = new Date(this.startDate.getTime() + (this.duration * 24 * 60 * 60 * 1000));
  }
  next();
});

// Method to update performance metrics
promotionSchema.methods.updatePerformance = function(metrics) {
  this.performance.impressions += metrics.impressions || 0;
  this.performance.clicks += metrics.clicks || 0;
  this.performance.views += metrics.views || 0;
  this.performance.engagement += metrics.engagement || 0;
  this.performance.fundingRequests += metrics.fundingRequests || 0;
  
  // Calculate rates
  if (this.performance.impressions > 0) {
    this.performance.ctr = (this.performance.clicks / this.performance.impressions) * 100;
  }
  
  return this.save();
};

// Method to add daily analytics
promotionSchema.methods.addDailyAnalytics = function(date, metrics) {
  const existingAnalytics = this.analytics.find(a => 
    a.date.toDateString() === date.toDateString()
  );
  
  if (existingAnalytics) {
    existingAnalytics.impressions += metrics.impressions || 0;
    existingAnalytics.clicks += metrics.clicks || 0;
    existingAnalytics.views += metrics.views || 0;
    existingAnalytics.engagement += metrics.engagement || 0;
    existingAnalytics.cost += metrics.cost || 0;
  } else {
    this.analytics.push({
      date,
      ...metrics
    });
  }
  
  return this.save();
};

// Method to check if promotion is active
promotionSchema.methods.isActive = function() {
  const now = new Date();
  return this.status === 'active' && 
         this.startDate <= now && 
         this.endDate >= now;
};

// Method to pause promotion
promotionSchema.methods.pause = function() {
  this.status = 'paused';
  return this.save();
};

// Method to resume promotion
promotionSchema.methods.resume = function() {
  if (this.isActive()) {
    this.status = 'active';
    return this.save();
  }
  throw new Error('Cannot resume inactive promotion');
};

module.exports = mongoose.model('Promotion', promotionSchema);
