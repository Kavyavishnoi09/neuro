const Funding = require('../models/Funding');
const Idea = require('../models/Idea');
const User = require('../models/User');
const paymentService = require('../utils/payment');
const { validationResult } = require('express-validator');

class FundingController {
  // Create funding request
  async createFunding(req, res) {
    try {
      const { ideaId, amount, equityPercentage, paymentMethod, milestones } = req.body;
      const funderId = req.user._id;

      // Validate idea exists
      const idea = await Idea.findById(ideaId);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      // Check if user is trying to fund their own idea
      if (idea.uploader.toString() === funderId.toString()) {
        return res.status(400).json({
          success: false,
          message: 'Cannot fund your own idea'
        });
      }

      // Validate funding amount
      paymentService.validateAmount(amount, 'INR');

      // Calculate fees
      const fees = paymentService.calculateFees(amount, paymentMethod);

      // Create funding record
      const funding = new Funding({
        idea: ideaId,
        funder: funderId,
        amount,
        equityPercentage: equityPercentage || 0,
        paymentMethod,
        escrow: {
          enabled: true,
          amount: amount,
          releaseConditions: milestones || []
        },
        fees
      });

      await funding.save();

      // Create payment intent/order based on method
      let paymentData = {};
      if (paymentMethod === 'stripe') {
        paymentData = await paymentService.createStripePaymentIntent(
          amount,
          'inr',
          { fundingId: funding._id.toString() }
        );
      } else if (paymentMethod === 'razorpay') {
        paymentData = await paymentService.createRazorpayOrder(
          amount,
          'INR',
          `funding_${funding._id}`,
          { fundingId: funding._id.toString() }
        );
      }

      // Update funding with payment details
      funding.paymentDetails = {
        transactionId: paymentData.id || paymentData.paymentIntentId,
        paymentIntentId: paymentData.paymentIntentId,
        razorpayOrderId: paymentData.id
      };
      funding.status = 'processing';
      await funding.save();

      res.status(201).json({
        success: true,
        message: 'Funding request created successfully',
        data: {
          funding: {
            id: funding._id,
            amount: funding.amount,
            status: funding.status,
            paymentData
          }
        }
      });
    } catch (error) {
      console.error('Create funding error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create funding request',
        error: error.message
      });
    }
  }

  // Confirm payment
  async confirmPayment(req, res) {
    try {
      const { fundingId, paymentId, signature } = req.body;
      const userId = req.user._id;

      const funding = await Funding.findById(fundingId)
        .populate('idea', 'title uploader funding')
        .populate('funder', 'name email');

      if (!funding) {
        return res.status(404).json({
          success: false,
          message: 'Funding request not found'
        });
      }

      if (funding.funder._id.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to confirm this payment'
        });
      }

      let paymentResult = {};
      
      // Verify payment based on method
      if (funding.paymentMethod === 'stripe') {
        paymentResult = await paymentService.confirmStripePayment(paymentId);
      } else if (funding.paymentMethod === 'razorpay') {
        paymentResult = await paymentService.verifyRazorpayPayment(
          funding.paymentDetails.razorpayOrderId,
          paymentId,
          signature
        );
      }

      // Update funding status
      funding.status = 'completed';
      funding.paymentDetails.paymentId = paymentId;
      funding.paymentDetails.gatewayResponse = paymentResult;
      await funding.save();

      // Update idea funding
      const idea = await Idea.findById(funding.idea._id);
      idea.funding.totalRaised += funding.amount;
      idea.engagement.fundingRequests += 1;
      await idea.save();

      // Update funder stats
      await User.findByIdAndUpdate(userId, {
        $inc: { 
          'stats.ideasFunded': 1,
          'stats.totalFundingGiven': funding.amount
        }
      });

      // Update idea uploader stats
      await User.findByIdAndUpdate(idea.uploader, {
        $inc: { 
          'stats.totalFundingReceived': funding.amount
        }
      });

      // Add notification
      await funding.addNotification(
        'payment_completed',
        `Payment of ₹${funding.amount} completed successfully`
      );

      res.json({
        success: true,
        message: 'Payment confirmed successfully',
        data: { funding }
      });
    } catch (error) {
      console.error('Confirm payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to confirm payment',
        error: error.message
      });
    }
  }

  // Get funding history for user
  async getFundingHistory(req, res) {
    try {
      const userId = req.user._id;
      const { page = 1, limit = 10, status } = req.query;

      const query = { funder: userId };
      if (status) query.status = status;

      const fundings = await Funding.find(query)
        .populate('idea', 'title description video.thumbnail uploader')
        .populate('idea.uploader', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Funding.countDocuments(query);

      res.json({
        success: true,
        data: {
          fundings,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get funding history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch funding history',
        error: error.message
      });
    }
  }

  // Get funding details for idea
  async getIdeaFundings(req, res) {
    try {
      const { ideaId } = req.params;
      const { page = 1, limit = 10 } = req.query;

      const fundings = await Funding.find({ idea: ideaId })
        .populate('funder', 'name profilePicture')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Funding.countDocuments({ idea: ideaId });

      res.json({
        success: true,
        data: {
          fundings,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get idea fundings error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch idea fundings',
        error: error.message
      });
    }
  }

  // Release milestone funds
  async releaseMilestone(req, res) {
    try {
      const { fundingId, milestoneId } = req.params;
      const { evidence } = req.body;
      const userId = req.user._id;

      const funding = await Funding.findById(fundingId)
        .populate('idea', 'uploader');

      if (!funding) {
        return res.status(404).json({
          success: false,
          message: 'Funding not found'
        });
      }

      // Check if user is the idea uploader or admin
      if (funding.idea.uploader.toString() !== userId.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to release milestone funds'
        });
      }

      // Complete milestone
      await funding.completeMilestone(milestoneId, evidence, userId);

      // Add notification
      await funding.addNotification(
        'milestone_completed',
        `Milestone completed and funds released`
      );

      res.json({
        success: true,
        message: 'Milestone completed and funds released'
      });
    } catch (error) {
      console.error('Release milestone error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to release milestone',
        error: error.message
      });
    }
  }

  // Request refund
  async requestRefund(req, res) {
    try {
      const { fundingId } = req.params;
      const { reason } = req.body;
      const userId = req.user._id;

      const funding = await Funding.findById(fundingId);

      if (!funding) {
        return res.status(404).json({
          success: false,
          message: 'Funding not found'
        });
      }

      if (funding.funder.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to request refund'
        });
      }

      if (funding.status !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Cannot refund incomplete payment'
        });
      }

      // Process refund based on payment method
      let refundResult = {};
      if (funding.paymentMethod === 'stripe') {
        refundResult = await paymentService.refundStripePayment(
          funding.paymentDetails.paymentIntentId,
          funding.amount
        );
      } else if (funding.paymentMethod === 'razorpay') {
        refundResult = await paymentService.refundRazorpayPayment(
          funding.paymentDetails.razorpayPaymentId,
          funding.amount
        );
      }

      // Update funding status
      funding.status = 'refunded';
      funding.refund = {
        amount: funding.amount,
        reason,
        processedAt: new Date(),
        refundId: refundResult.id
      };
      await funding.save();

      res.json({
        success: true,
        message: 'Refund processed successfully',
        data: { refund: refundResult }
      });
    } catch (error) {
      console.error('Request refund error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process refund',
        error: error.message
      });
    }
  }

  // Get funding statistics
  async getFundingStats(req, res) {
    try {
      const userId = req.user._id;

      const stats = await Funding.aggregate([
        { $match: { funder: userId } },
        {
          $group: {
            _id: null,
            totalFunded: { $sum: '$amount' },
            totalFundings: { $sum: 1 },
            completedFundings: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
            },
            pendingFundings: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
            }
          }
        }
      ]);

      res.json({
        success: true,
        data: {
          stats: stats[0] || {
            totalFunded: 0,
            totalFundings: 0,
            completedFundings: 0,
            pendingFundings: 0
          }
        }
      });
    } catch (error) {
      console.error('Get funding stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch funding statistics',
        error: error.message
      });
    }
  }
}

module.exports = new FundingController();
