const Idea = require('../models/Idea');
const User = require('../models/User');
const Funding = require('../models/Funding');
const Patent = require('../models/Patent');
const Promotion = require('../models/Promotion');
const { validationResult } = require('express-validator');

class GovController {
  // Get dashboard overview
  async getDashboard(req, res) {
    try {
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Get basic statistics
      const [
        totalIdeas,
        totalUsers,
        totalFunding,
        totalPatents,
        recentIdeas,
        topCategories,
        fundingStats,
        patentStats
      ] = await Promise.all([
        Idea.countDocuments({ status: 'published' }),
        User.countDocuments({ isActive: true }),
        Funding.aggregate([
          { $match: { status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]),
        Patent.countDocuments(),
        Idea.find({ status: 'published' })
          .populate('uploader', 'name profilePicture')
          .sort({ createdAt: -1 })
          .limit(5),
        Idea.aggregate([
          { $match: { status: 'published' } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 5 }
        ]),
        Funding.aggregate([
          { $match: { status: 'completed' } },
          {
            $group: {
              _id: {
                year: { $year: '$createdAt' },
                month: { $month: '$createdAt' }
              },
              total: { $sum: '$amount' },
              count: { $sum: 1 }
            }
          },
          { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]),
        Patent.aggregate([
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      res.json({
        success: true,
        data: {
          overview: {
            totalIdeas,
            totalUsers,
            totalFunding: totalFunding[0]?.total || 0,
            totalPatents
          },
          recentIdeas,
          topCategories,
          fundingStats,
          patentStats
        }
      });
    } catch (error) {
      console.error('Get dashboard error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard data',
        error: error.message
      });
    }
  }

  // Get vetted ideas
  async getVettedIdeas(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        category,
        region,
        impact,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      const query = {
        status: 'published',
        'verification.isVerified': true
      };

      // Apply filters
      if (category) query.category = category;
      if (region) query.location = { $regex: region, $options: 'i' };
      if (impact) query['aiAnalysis.marketPotential'] = { $gte: parseInt(impact) };

      // Sort options
      const sortOptions = {};
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const ideas = await Idea.find(query)
        .populate('uploader', 'name profilePicture kycStatus')
        .sort(sortOptions)
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Idea.countDocuments(query);

      res.json({
        success: true,
        data: {
          ideas,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get vetted ideas error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch vetted ideas',
        error: error.message
      });
    }
  }

  // Verify idea
  async verifyIdea(req, res) {
    try {
      const { ideaId } = req.params;
      const { verified, notes } = req.body;
      const verifierId = req.user._id;

      const idea = await Idea.findById(ideaId);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      idea.verification = {
        isVerified: verified,
        verifiedBy: verifierId,
        verifiedAt: new Date(),
        verificationNotes: notes
      };

      await idea.save();

      res.json({
        success: true,
        message: `Idea ${verified ? 'verified' : 'rejected'} successfully`,
        data: { idea }
      });
    } catch (error) {
      console.error('Verify idea error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify idea',
        error: error.message
      });
    }
  }

  // Get funding analytics
  async getFundingAnalytics(req, res) {
    try {
      const { startDate, endDate, region, category } = req.query;

      const matchStage = { status: 'completed' };
      
      if (startDate && endDate) {
        matchStage.createdAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      const pipeline = [
        { $match: matchStage },
        {
          $lookup: {
            from: 'ideas',
            localField: 'idea',
            foreignField: '_id',
            as: 'ideaData'
          }
        },
        { $unwind: '$ideaData' }
      ];

      if (region) {
        pipeline.push({
          $match: { 'ideaData.location': { $regex: region, $options: 'i' } }
        });
      }

      if (category) {
        pipeline.push({
          $match: { 'ideaData.category': category }
        });
      }

      const analytics = await Funding.aggregate([
        ...pipeline,
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            totalCount: { $sum: 1 },
            avgAmount: { $avg: '$amount' },
            byCategory: {
              $push: {
                category: '$ideaData.category',
                amount: '$amount'
              }
            },
            byRegion: {
              $push: {
                region: '$ideaData.location',
                amount: '$amount'
              }
            }
          }
        }
      ]);

      res.json({
        success: true,
        data: { analytics: analytics[0] || {} }
      });
    } catch (error) {
      console.error('Get funding analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch funding analytics',
        error: error.message
      });
    }
  }

  // Get patent analytics
  async getPatentAnalytics(req, res) {
    try {
      const { startDate, endDate, status } = req.query;

      const matchStage = {};
      
      if (startDate && endDate) {
        matchStage.createdAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      if (status) {
        matchStage.status = status;
      }

      const analytics = await Patent.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalFees: { $sum: '$fees.total' }
          }
        }
      ]);

      const totalPatents = await Patent.countDocuments(matchStage);
      const totalFees = await Patent.aggregate([
        { $match: matchStage },
        { $group: { _id: null, total: { $sum: '$fees.total' } } }
      ]);

      res.json({
        success: true,
        data: {
          statusBreakdown: analytics,
          totalPatents,
          totalFees: totalFees[0]?.total || 0
        }
      });
    } catch (error) {
      console.error('Get patent analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch patent analytics',
        error: error.message
      });
    }
  }

  // Get user analytics
  async getUserAnalytics(req, res) {
    try {
      const { startDate, endDate, kycStatus } = req.query;

      const matchStage = { isActive: true };
      
      if (startDate && endDate) {
        matchStage.createdAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      if (kycStatus) {
        matchStage.kycStatus = kycStatus;
      }

      const analytics = await User.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$kycStatus',
            count: { $sum: 1 },
            totalIdeas: { $sum: '$stats.ideasUploaded' },
            totalFunding: { $sum: '$stats.totalFundingGiven' }
          }
        }
      ]);

      const totalUsers = await User.countDocuments(matchStage);

      res.json({
        success: true,
        data: {
          kycBreakdown: analytics,
          totalUsers
        }
      });
    } catch (error) {
      console.error('Get user analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user analytics',
        error: error.message
      });
    }
  }

  // Get audit logs
  async getAuditLogs(req, res) {
    try {
      const { page = 1, limit = 10, action, userId, startDate, endDate } = req.query;

      // In a real implementation, you would have a separate AuditLog model
      // For now, we'll return a mock response
      const auditLogs = [
        {
          id: '1',
          action: 'idea_verified',
          userId: 'user123',
          details: 'Idea "AI-Powered Finance App" verified by admin',
          timestamp: new Date(),
          ipAddress: '192.168.1.1'
        },
        {
          id: '2',
          action: 'kyc_approved',
          userId: 'user456',
          details: 'KYC verification approved for user',
          timestamp: new Date(),
          ipAddress: '192.168.1.2'
        }
      ];

      res.json({
        success: true,
        data: {
          auditLogs,
          pagination: {
            currentPage: parseInt(page),
            totalPages: 1,
            totalItems: auditLogs.length
          }
        }
      });
    } catch (error) {
      console.error('Get audit logs error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch audit logs',
        error: error.message
      });
    }
  }

  // Request pilot/grant
  async requestPilot(req, res) {
    try {
      const { ideaId, requestType, amount, description } = req.body;
      const requesterId = req.user._id;

      const idea = await Idea.findById(ideaId);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // In a real implementation, you would create a PilotRequest model
      // and notify the idea uploader about the government interest

      res.json({
        success: true,
        message: 'Pilot request submitted successfully',
        data: {
          requestId: 'pilot_' + Date.now(),
          ideaId,
          requestType,
          amount,
          status: 'pending'
        }
      });
    } catch (error) {
      console.error('Request pilot error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit pilot request',
        error: error.message
      });
    }
  }

  // Get compliance report
  async getComplianceReport(req, res) {
    try {
      const { startDate, endDate } = req.query;

      const matchStage = {};
      if (startDate && endDate) {
        matchStage.createdAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }

      const [
        totalIdeas,
        verifiedIdeas,
        totalFunding,
        kycVerifiedUsers,
        patentApplications
      ] = await Promise.all([
        Idea.countDocuments({ ...matchStage, status: 'published' }),
        Idea.countDocuments({ ...matchStage, 'verification.isVerified': true }),
        Funding.aggregate([
          { $match: { ...matchStage, status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]),
        User.countDocuments({ ...matchStage, kycStatus: 'verified' }),
        Patent.countDocuments(matchStage)
      ]);

      res.json({
        success: true,
        data: {
          compliance: {
            totalIdeas,
            verifiedIdeas,
            verificationRate: totalIdeas > 0 ? (verifiedIdeas / totalIdeas) * 100 : 0,
            totalFunding: totalFunding[0]?.total || 0,
            kycVerifiedUsers,
            patentApplications
          }
        }
      });
    } catch (error) {
      console.error('Get compliance report error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate compliance report',
        error: error.message
      });
    }
  }
}

module.exports = new GovController();
