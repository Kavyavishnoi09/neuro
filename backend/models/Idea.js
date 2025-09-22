const mongoose = require('mongoose');

const ideaSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    required: true,
    maxlength: 2000
  },
  uploader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  video: {
    url: { type: String, required: true },
    thumbnail: String,
    duration: Number, // in seconds
    size: Number, // in bytes
    format: String // mp4, webm, etc.
  },
  transcript: {
    text: String,
    language: { type: String, default: 'en' },
    confidence: Number, // 0-1
    generatedAt: Date
  },
  aiAnalysis: {
    tags: [String],
    category: String,
    summary: String,
    noveltyScore: Number, // 0-100
    marketPotential: Number, // 0-100
    technicalFeasibility: Number, // 0-100
    generatedAt: Date
  },
  engagement: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    fundingRequests: { type: Number, default: 0 }
  },
  funding: {
    totalRaised: { type: Number, default: 0 },
    targetAmount: Number,
    currency: { type: String, default: 'INR' },
    equityOffered: Number, // percentage
    milestones: [{
      title: String,
      description: String,
      amount: Number,
      status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
      dueDate: Date,
      completedAt: Date
    }],
    escrowEnabled: { type: Boolean, default: true },
    escrowAmount: { type: Number, default: 0 }
  },
  patent: {
    status: { type: String, enum: ['none', 'pending', 'filed', 'granted'], default: 'none' },
    noveltyReport: {
      score: Number,
      priorArt: [String],
      recommendations: String,
      generatedAt: Date
    },
    filingDetails: {
      applicationNumber: String,
      filingDate: Date,
      attorney: String,
      status: String
    }
  },
  promotion: {
    isPromoted: { type: Boolean, default: false },
    promotedUntil: Date,
    promotionType: { type: String, enum: ['featured', 'boosted', 'sponsored'], default: 'boosted' },
    promotionAmount: { type: Number, default: 0 }
  },
  verification: {
    isVerified: { type: Boolean, default: false },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: Date,
    verificationNotes: String
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived', 'removed'],
    default: 'draft'
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'unlisted'],
    default: 'public'
  },
  tags: [String],
  category: String,
  location: {
    country: String,
    state: String,
    city: String
  },
  team: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: String,
    joinedAt: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'active', 'inactive'], default: 'pending' }
  }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: String,
    createdAt: { type: Date, default: Date.now },
    likes: { type: Number, default: 0 },
    replies: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      text: String,
      createdAt: { type: Date, default: Date.now },
      likes: { type: Number, default: 0 }
    }]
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

// Indexes for better query performance
ideaSchema.index({ uploader: 1 });
ideaSchema.index({ status: 1, visibility: 1 });
ideaSchema.index({ 'aiAnalysis.tags': 1 });
ideaSchema.index({ 'promotion.isPromoted': 1, 'promotion.promotedUntil': 1 });
ideaSchema.index({ createdAt: -1 });
ideaSchema.index({ 'engagement.views': -1 });

// Update timestamp on save
ideaSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Virtual for total team members
ideaSchema.virtual('teamCount').get(function() {
  return this.team.filter(member => member.status === 'active').length;
});

// Method to increment views
ideaSchema.methods.incrementViews = function() {
  this.engagement.views += 1;
  return this.save();
};

// Method to add team member
ideaSchema.methods.addTeamMember = function(userId, role) {
  const existingMember = this.team.find(member => 
    member.user.toString() === userId.toString()
  );
  
  if (existingMember) {
    existingMember.status = 'active';
    existingMember.role = role;
  } else {
    this.team.push({ user: userId, role, status: 'pending' });
  }
  
  return this.save();
};

module.exports = mongoose.model('Idea', ideaSchema);
