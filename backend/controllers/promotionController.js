const Promotion = require('../models/Promotion');
const Idea = require('../models/Idea');
const User = require('../models/User');
const paymentService = require('../utils/payment');
const { validationResult } = require('express-validator');

class PromotionController {
  // Create promotion
  async createPromotion(req, res) {
    try {
      const {
        ideaId,
        type,
        amount,
        duration,
        startDate,
        targeting = {},
        creative = {},
        schedule = {}
      } = req.body;
      const promoterId = req.user._id;

      // Validate idea exists
      const idea = await Idea.findById(ideaId);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // Check if user can promote this idea
      if (idea.uploader.toString() !== promoterId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to promote this idea'
        });
      }

      // Calculate budget
      const dailyBudget = amount / duration;
      const totalBudget = amount;

      // Create promotion
      const promotion = new Promotion({
        idea: ideaId,
        promoter: promoterId,
        type,
        amount,
        duration,
        startDate: new Date(startDate),
        targeting,
        creative,
        schedule,
        budget: {
          daily: dailyBudget,
          total: totalBudget,
          remaining: totalBudget
        }
      });

      await promotion.save();

      // Create payment intent/order
      let paymentData = {};
      if (type !== 'free') {
        if (req.body.paymentMethod === 'stripe') {
          paymentData = await paymentService.createStripePaymentIntent(
            amount,
            'inr',
            { promotionId: promotion._id.toString() }
          );
        } else if (req.body.paymentMethod === 'razorpay') {
          paymentData = await paymentService.createRazorpayOrder(
            amount,
            'INR',
            `promotion_${promotion._id}`,
            { promotionId: promotion._id.toString() }
          );
        }
      } else {
        promotion.status = 'active';
        promotion.payment.status = 'paid';
        await promotion.save();
      }

      res.status(201).json({
        success: true,
        message: 'Promotion created successfully',
        data: {
          promotion: {
            id: promotion._id,
            type: promotion.type,
            amount: promotion.amount,
            status: promotion.status,
            paymentData
          }
        }
      });
    } catch (error) {
      console.error('Create promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create promotion',
        error: error.message
      });
    }
  }

  // Confirm promotion payment
  async confirmPayment(req, res) {
    try {
      const { promotionId, paymentId, signature } = req.body;
      const userId = req.user._id;

      const promotion = await Promotion.findById(promotionId)
        .populate('idea', 'title');

      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Promotion not found'
        });
      }

      if (promotion.promoter.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to confirm payment for this promotion'
        });
      }

      // Verify payment
      let paymentResult = {};
      if (promotion.payment.method === 'stripe') {
        paymentResult = await paymentService.confirmStripePayment(paymentId);
      } else if (promotion.payment.method === 'razorpay') {
        paymentResult = await paymentService.verifyRazorpayPayment(
          promotion.payment.transactionId,
          paymentId,
          signature
        );
      }

      // Update promotion status
      promotion.status = 'active';
      promotion.payment.status = 'paid';
      promotion.payment.paidAt = new Date();
      promotion.payment.transactionId = paymentId;
      promotion.payment.gatewayResponse = paymentResult;
      await promotion.save();

      // Update idea promotion status
      await Idea.findByIdAndUpdate(promotion.idea._id, {
        'promotion.isPromoted': true,
        'promotion.promotedUntil': promotion.endDate,
        'promotion.promotionType': promotion.type,
        'promotion.promotionAmount': promotion.amount
      });

      res.json({
        success: true,
        message: 'Payment confirmed successfully',
        data: { promotion }
      });
    } catch (error) {
      console.error('Confirm promotion payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to confirm payment',
        error: error.message
      });
    }
  }

  // Get promotion details
  async getPromotion(req, res) {
    try {
      const { id } = req.params;

      const promotion = await Promotion.findById(id)
        .populate('idea', 'title description video.thumbnail')
        .populate('promoter', 'name profilePicture');

      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Promotion not found'
        });
      }

      res.json({
        success: true,
        data: { promotion }
      });
    } catch (error) {
      console.error('Get promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch promotion details',
        error: error.message
      });
    }
  }

  // Get user's promotions
  async getUserPromotions(req, res) {
    try {
      const userId = req.user._id;
      const { page = 1, limit = 10, status } = req.query;

      const query = { promoter: userId };
      if (status) query.status = status;

      const promotions = await Promotion.find(query)
        .populate('idea', 'title description video.thumbnail')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Promotion.countDocuments(query);

      res.json({
        success: true,
        data: {
          promotions,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get user promotions error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user promotions',
        error: error.message
      });
    }
  }

  // Pause promotion
  async pausePromotion(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const promotion = await Promotion.findById(id);
      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Promotion not found'
        });
      }

      if (promotion.promoter.toString() !== userId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to pause this promotion'
        });
      }

      await promotion.pause();

      res.json({
        success: true,
        message: 'Promotion paused successfully'
      });
    } catch (error) {
      console.error('Pause promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to pause promotion',
        error: error.message
      });
    }
  }

  // Resume promotion
  async resumePromotion(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user._id;

      const promotion = await Promotion.findById(id);
      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Promotion not found'
        });
      }

      if (promotion.promoter.toString() !== userId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to resume this promotion'
        });
      }

      await promotion.resume();

      res.json({
        success: true,
        message: 'Promotion resumed successfully'
      });
    } catch (error) {
      console.error('Resume promotion error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to resume promotion',
        error: error.message
      });
    }
  }

  // Update promotion performance
  async updatePerformance(req, res) {
    try {
      const { id } = req.params;
      const { metrics } = req.body;

      const promotion = await Promotion.findById(id);
      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Promotion not found'
        });
      }

      await promotion.updatePerformance(metrics);

      res.json({
        success: true,
        message: 'Performance updated successfully'
      });
    } catch (error) {
      console.error('Update performance error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update performance',
        error: error.message
      });
    }
  }

  // Get promotion analytics
  async getAnalytics(req, res) {
    try {
      const { id } = req.params;
      const { startDate, endDate } = req.query;

      const promotion = await Promotion.findById(id);
      if (!promotion) {
        return res.status(404).json({
          success: false,
          message: 'Promotion not found'
        });
      }

      let analytics = promotion.analytics;
      
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        analytics = analytics.filter(a => a.date >= start && a.date <= end);
      }

      // Calculate summary metrics
      const summary = {
        totalImpressions: analytics.reduce((sum, a) => sum + a.impressions, 0),
        totalClicks: analytics.reduce((sum, a) => sum + a.clicks, 0),
        totalViews: analytics.reduce((sum, a) => sum + a.views, 0),
        totalEngagement: analytics.reduce((sum, a) => sum + a.engagement, 0),
        totalCost: analytics.reduce((sum, a) => sum + a.cost, 0),
        avgCTR: 0,
        avgCPM: 0,
        avgCPC: 0
      };

      if (summary.totalImpressions > 0) {
        summary.avgCTR = (summary.totalClicks / summary.totalImpressions) * 100;
        summary.avgCPM = (summary.totalCost / summary.totalImpressions) * 1000;
      }

      if (summary.totalClicks > 0) {
        summary.avgCPC = summary.totalCost / summary.totalClicks;
      }

      res.json({
        success: true,
        data: {
          analytics,
          summary,
          performance: promotion.performance
        }
      });
    } catch (error) {
      console.error('Get analytics error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch analytics',
        error: error.message
      });
    }
  }

  // Get active promotions for feed
  async getActivePromotions(req, res) {
    try {
      const { limit = 10 } = req.query;
      const now = new Date();

      const promotions = await Promotion.find({
        status: 'active',
        startDate: { $lte: now },
        endDate: { $gte: now }
      })
        .populate('idea', 'title description video.thumbnail uploader')
        .populate('idea.uploader', 'name profilePicture')
        .sort({ 'promotion.amount': -1 })
        .limit(parseInt(limit));

      res.json({
        success: true,
        data: { promotions }
      });
    } catch (error) {
      console.error('Get active promotions error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch active promotions',
        error: error.message
      });
    }
  }

  // Get promotion statistics
  async getPromotionStats(req, res) {
    try {
      const userId = req.user._id;

      const stats = await Promotion.aggregate([
        { $match: { promoter: userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' }
          }
        }
      ]);

      const totalPromotions = await Promotion.countDocuments({ promoter: userId });
      const totalSpent = await Promotion.aggregate([
        { $match: { promoter: userId, status: 'active' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]);

      res.json({
        success: true,
        data: {
          statusBreakdown: stats,
          totalPromotions,
          totalSpent: totalSpent[0]?.total || 0
        }
      });
    } catch (error) {
      console.error('Get promotion stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch promotion statistics',
        error: error.message
      });
    }
  }
}

module.exports = new PromotionController();
