const User = require('../models/User');
const axios = require('axios');
const { validationResult } = require('express-validator');

class KYCController {
  // Start KYC process
  async startKYC(req, res) {
    try {
      const { aadhaarNumber, panNumber } = req.body;
      const userId = req.user._id;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Update KYC details
      const updateData = {
        kycStatus: 'pending',
        'kycDetails.aadhaarNumber': aadhaarNumber || user.kycDetails.aadhaarNumber,
        'kycDetails.panNumber': panNumber || user.kycDetails.panNumber
      };

      await User.findByIdAndUpdate(userId, updateData);

      res.json({
        success: true,
        message: 'KYC process started successfully',
        data: {
          kycStatus: 'pending',
          requiredDocuments: {
            aadhaar: !!aadhaarNumber,
            pan: !!panNumber
          }
        }
      });
    } catch (error) {
      console.error('Start KYC error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start KYC process',
        error: error.message
      });
    }
  }

  // Upload KYC documents
  async uploadDocuments(req, res) {
    try {
      const { documentType } = req.body;
      const userId = req.user._id;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Document file is required'
        });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Upload document to cloud storage (implement based on your storage solution)
      const documentUrl = req.file.path; // This would be the uploaded file URL

      // Add document to user's KYC details
      const document = {
        type: documentType,
        url: documentUrl,
        verified: false
      };

      user.kycDetails.documents.push(document);
      await user.save();

      res.json({
        success: true,
        message: 'Document uploaded successfully',
        data: { document }
      });
    } catch (error) {
      console.error('Upload documents error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to upload document',
        error: error.message
      });
    }
  }

  // Verify Aadhaar
  async verifyAadhaar(req, res) {
    try {
      const { aadhaarNumber, otp } = req.body;
      const userId = req.user._id;

      // In a real implementation, you would call Aadhaar verification API
      // For now, we'll simulate the verification
      const isVerified = await this.simulateAadhaarVerification(aadhaarNumber, otp);

      if (!isVerified) {
        return res.status(400).json({
          success: false,
          message: 'Aadhaar verification failed'
        });
      }

      // Update user KYC status
      await User.findByIdAndUpdate(userId, {
        'kycDetails.aadhaarVerified': true,
        'kycDetails.verificationDate': new Date()
      });

      // Check if all required documents are verified
      const user = await User.findById(userId);
      const allVerified = user.kycDetails.aadhaarVerified && user.kycDetails.panVerified;
      
      if (allVerified) {
        user.kycStatus = 'verified';
        await user.save();
      }

      res.json({
        success: true,
        message: 'Aadhaar verified successfully',
        data: {
          aadhaarVerified: true,
          kycStatus: allVerified ? 'verified' : 'pending'
        }
      });
    } catch (error) {
      console.error('Verify Aadhaar error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify Aadhaar',
        error: error.message
      });
    }
  }

  // Verify PAN
  async verifyPAN(req, res) {
    try {
      const { panNumber } = req.body;
      const userId = req.user._id;

      // In a real implementation, you would call PAN verification API
      const isVerified = await this.simulatePANVerification(panNumber);

      if (!isVerified) {
        return res.status(400).json({
          success: false,
          message: 'PAN verification failed'
        });
      }

      // Update user KYC status
      await User.findByIdAndUpdate(userId, {
        'kycDetails.panVerified': true,
        'kycDetails.verificationDate': new Date()
      });

      // Check if all required documents are verified
      const user = await User.findById(userId);
      const allVerified = user.kycDetails.aadhaarVerified && user.kycDetails.panVerified;
      
      if (allVerified) {
        user.kycStatus = 'verified';
        await user.save();
      }

      res.json({
        success: true,
        message: 'PAN verified successfully',
        data: {
          panVerified: true,
          kycStatus: allVerified ? 'verified' : 'pending'
        }
      });
    } catch (error) {
      console.error('Verify PAN error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify PAN',
        error: error.message
      });
    }
  }

  // Get KYC status
  async getKYCStatus(req, res) {
    try {
      const userId = req.user._id;

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: {
          kycStatus: user.kycStatus,
          kycDetails: {
            aadhaarVerified: user.kycDetails.aadhaarVerified,
            panVerified: user.kycDetails.panVerified,
            verificationDate: user.kycDetails.verificationDate,
            documents: user.kycDetails.documents
          }
        }
      });
    } catch (error) {
      console.error('Get KYC status error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get KYC status',
        error: error.message
      });
    }
  }

  // Admin: Verify user KYC
  async adminVerifyKYC(req, res) {
    try {
      const { userId } = req.params;
      const { status, notes } = req.body;
      const adminId = req.user._id;

      if (!['verified', 'rejected'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid status. Must be verified or rejected'
        });
      }

      const user = await User.findById(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      user.kycStatus = status;
      user.kycDetails.verificationNotes = notes;
      user.kycDetails.verifiedBy = adminId;
      user.kycDetails.verificationDate = new Date();

      await user.save();

      res.json({
        success: true,
        message: `KYC ${status} successfully`,
        data: {
          kycStatus: user.kycStatus,
          verificationNotes: user.kycDetails.verificationNotes
        }
      });
    } catch (error) {
      console.error('Admin verify KYC error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify KYC',
        error: error.message
      });
    }
  }

  // Get pending KYC requests (admin only)
  async getPendingKYC(req, res) {
    try {
      const { page = 1, limit = 10 } = req.query;

      const users = await User.find({ kycStatus: 'pending' })
        .select('name email kycDetails createdAt')
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await User.countDocuments({ kycStatus: 'pending' });

      res.json({
        success: true,
        data: {
          users,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(total / limit),
            totalItems: total
          }
        }
      });
    } catch (error) {
      console.error('Get pending KYC error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch pending KYC requests',
        error: error.message
      });
    }
  }

  // Simulate Aadhaar verification (replace with real API)
  async simulateAadhaarVerification(aadhaarNumber, otp) {
    // In real implementation, call Aadhaar verification API
    // For now, simulate success for demo purposes
    return aadhaarNumber && aadhaarNumber.length === 12 && otp === '123456';
  }

  // Simulate PAN verification (replace with real API)
  async simulatePANVerification(panNumber) {
    // In real implementation, call PAN verification API
    // For now, simulate success for demo purposes
    return panNumber && /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panNumber);
  }
}

module.exports = new KYCController();
