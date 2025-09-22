const Patent = require('../models/Patent');
const Idea = require('../models/Idea');
const User = require('../models/User');
const aiService = require('../utils/aiService');
const paymentService = require('../utils/payment');
const { validationResult } = require('express-validator');

class PatentController {
  // Request patent filing
  async requestPatent(req, res) {
    try {
      const { ideaId, title, description, claims } = req.body;
      const applicantId = req.user._id;

      // Validate idea exists and user owns it
      const idea = await Idea.findById(ideaId);
      if (!idea) {
        return res.status(404).json({
          success: false,
          message: 'Idea not found'
        });
      }

      if (idea.uploader.toString() !== applicantId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to file patent for this idea'
        });
      }

      // Check if patent already exists for this idea
      const existingPatent = await Patent.findOne({ idea: ideaId });
      if (existingPatent) {
        return res.status(400).json({
          success: false,
          message: 'Patent already exists for this idea'
        });
      }

      // Generate novelty report using AI
      const noveltyReport = await aiService.checkNovelty(title, description, claims);

      // Create patent request
      const patent = new Patent({
        idea: ideaId,
        applicant: applicantId,
        title,
        description,
        claims,
        status: 'novelty_check',
        noveltyReport: {
          score: noveltyReport.noveltyScore,
          priorArt: noveltyReport.priorArt,
          recommendations: noveltyReport.recommendations,
          generatedAt: new Date(),
          aiModel: 'BERT-based'
        }
      });

      // Calculate fees
      patent.calculateFees();

      await patent.save();

      // Add timeline event
      await patent.addTimelineEvent(
        'Patent Request Created',
        'Patent filing request submitted and novelty check initiated'
      );

      res.status(201).json({
        success: true,
        message: 'Patent request created successfully',
        data: {
          patent: {
            id: patent._id,
            title: patent.title,
            status: patent.status,
            noveltyScore: patent.noveltyReport.score,
            fees: patent.fees
          }
        }
      });
    } catch (error) {
      console.error('Request patent error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create patent request',
        error: error.message
      });
    }
  }

  // Get patent details
  async getPatent(req, res) {
    try {
      const { id } = req.params;

      const patent = await Patent.findById(id)
        .populate('idea', 'title description video.thumbnail')
        .populate('applicant', 'name email')
        .populate('attorney', 'name email firm');

      if (!patent) {
        return res.status(404).json({
          success: false,
          message: 'Patent not found'
        });
      }

      res.json({
        success: true,
        data: { patent }
      });
    } catch (error) {
      console.error('Get patent error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch patent details',
        error: error.message
      });
    }
  }

  // Get user's patents
  async getUserPatents(req, res) {
    try {
      const userId = req.user._id;
      const { page = 1, limit = 10, status } = req.query;

      const query = { applicant: userId };
      if (status) query.status = status;

      const patents = await Patent.find(query)
        .populate('idea', 'title description video.thumbnail')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Patent.countDocuments(query);

      res.json({
        success: true,
        data: {
          patents,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get user patents error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user patents',
        error: error.message
      });
    }
  }

  // Pay patent fees
  async payPatentFees(req, res) {
    try {
      const { patentId, paymentMethod } = req.body;
      const userId = req.user._id;

      const patent = await Patent.findById(patentId);
      if (!patent) {
        return res.status(404).json({
          success: false,
          message: 'Patent not found'
        });
      }

      if (patent.applicant.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to pay for this patent'
        });
      }

      if (patent.filingDetails.paymentStatus === 'paid') {
        return res.status(400).json({
          success: false,
          message: 'Patent fees already paid'
        });
      }

      // Create payment intent/order
      let paymentData = {};
      if (paymentMethod === 'stripe') {
        paymentData = await paymentService.createStripePaymentIntent(
          patent.fees.total,
          'inr',
          { patentId: patent._id.toString() }
        );
      } else if (paymentMethod === 'razorpay') {
        paymentData = await paymentService.createRazorpayOrder(
          patent.fees.total,
          'INR',
          `patent_${patent._id}`,
          { patentId: patent._id.toString() }
        );
      }

      res.json({
        success: true,
        message: 'Payment initiated successfully',
        data: {
          paymentData,
          amount: patent.fees.total
        }
      });
    } catch (error) {
      console.error('Pay patent fees error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to initiate payment',
        error: error.message
      });
    }
  }

  // Confirm patent payment
  async confirmPatentPayment(req, res) {
    try {
      const { patentId, paymentId, signature } = req.body;
      const userId = req.user._id;

      const patent = await Patent.findById(patentId);
      if (!patent) {
        return res.status(404).json({
          success: false,
          message: 'Patent not found'
        });
      }

      if (patent.applicant.toString() !== userId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to confirm payment for this patent'
        });
      }

      // Verify payment
      let paymentResult = {};
      if (patent.filingDetails.paymentMethod === 'stripe') {
        paymentResult = await paymentService.confirmStripePayment(paymentId);
      } else if (patent.filingDetails.paymentMethod === 'razorpay') {
        paymentResult = await paymentService.verifyRazorpayPayment(
          patent.filingDetails.paymentDetails.razorpayOrderId,
          paymentId,
          signature
        );
      }

      // Update patent status
      patent.filingDetails.paymentStatus = 'paid';
      patent.filingDetails.paymentDetails = {
        transactionId: paymentId,
        gatewayResponse: paymentResult
      };
      patent.status = 'attorney_review';
      await patent.save();

      // Add timeline event
      await patent.addTimelineEvent(
        'Payment Confirmed',
        'Patent filing fees paid successfully'
      );

      res.json({
        success: true,
        message: 'Payment confirmed successfully',
        data: { patent }
      });
    } catch (error) {
      console.error('Confirm patent payment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to confirm payment',
        error: error.message
      });
    }
  }

  // Assign attorney (admin only)
  async assignAttorney(req, res) {
    try {
      const { patentId } = req.params;
      const { attorneyName, attorneyEmail, attorneyPhone, firm, barNumber } = req.body;

      const patent = await Patent.findById(patentId);
      if (!patent) {
        return res.status(404).json({
          success: false,
          message: 'Patent not found'
        });
      }

      patent.attorney = {
        name: attorneyName,
        email: attorneyEmail,
        phone: attorneyPhone,
        firm,
        barNumber,
        assignedAt: new Date()
      };
      patent.status = 'filing';
      await patent.save();

      // Add timeline event
      await patent.addTimelineEvent(
        'Attorney Assigned',
        `Attorney ${attorneyName} assigned to handle patent filing`
      );

      res.json({
        success: true,
        message: 'Attorney assigned successfully',
        data: { patent }
      });
    } catch (error) {
      console.error('Assign attorney error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to assign attorney',
        error: error.message
      });
    }
  }

  // Update patent status (admin/attorney)
  async updatePatentStatus(req, res) {
    try {
      const { patentId } = req.params;
      const { status, description } = req.body;

      const patent = await Patent.findById(patentId);
      if (!patent) {
        return res.status(404).json({
          success: false,
          message: 'Patent not found'
        });
      }

      await patent.updateStatus(status, description);

      res.json({
        success: true,
        message: 'Patent status updated successfully',
        data: { patent }
      });
    } catch (error) {
      console.error('Update patent status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update patent status',
        error: error.message
      });
    }
  }

  // Add office action
  async addOfficeAction(req, res) {
    try {
      const { patentId } = req.params;
      const { type, description, dueDate } = req.body;

      const patent = await Patent.findById(patentId);
      if (!patent) {
        return res.status(404).json({
          success: false,
          message: 'Patent not found'
        });
      }

      await patent.addOfficeAction(type, description, dueDate);

      res.json({
        success: true,
        message: 'Office action added successfully',
        data: { patent }
      });
    } catch (error) {
      console.error('Add office action error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add office action',
        error: error.message
      });
    }
  }

  // Get patent statistics
  async getPatentStats(req, res) {
    try {
      const stats = await Patent.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 }
          }
        }
      ]);

      const totalPatents = await Patent.countDocuments();
      const totalFees = await Patent.aggregate([
        { $group: { _id: null, total: { $sum: '$fees.total' } } }
      ]);

      res.json({
        success: true,
        data: {
          statusBreakdown: stats,
          totalPatents,
          totalFees: totalFees[0]?.total || 0
        }
      });
    } catch (error) {
      console.error('Get patent stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch patent statistics',
        error: error.message
      });
    }
  }
}

module.exports = new PatentController();
