const User = require('../models/User');

// Check if user has completed KYC
const requireKYC = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.kycStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'KYC verification required',
        kycStatus: user.kycStatus,
        kycDetails: {
          aadhaarVerified: user.kycDetails.aadhaarVerified,
          panVerified: user.kycDetails.panVerified
        }
      });
    }

    next();
  } catch (error) {
    console.error('KYC middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'KYC verification error'
    });
  }
};

// Check if user has specific KYC documents verified
const requireKYCLevel = (level) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required'
        });
      }

      const user = await User.findById(req.user._id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      let hasRequiredLevel = false;

      switch (level) {
        case 'basic':
          hasRequiredLevel = user.kycDetails.aadhaarVerified || user.kycDetails.panVerified;
          break;
        case 'full':
          hasRequiredLevel = user.kycDetails.aadhaarVerified && user.kycDetails.panVerified;
          break;
        case 'aadhaar':
          hasRequiredLevel = user.kycDetails.aadhaarVerified;
          break;
        case 'pan':
          hasRequiredLevel = user.kycDetails.panVerified;
          break;
        default:
          hasRequiredLevel = user.kycStatus === 'verified';
      }

      if (!hasRequiredLevel) {
        return res.status(403).json({
          success: false,
          message: `KYC level '${level}' required`,
          kycStatus: user.kycStatus,
          kycDetails: {
            aadhaarVerified: user.kycDetails.aadhaarVerified,
            panVerified: user.kycDetails.panVerified
          }
        });
      }

      next();
    } catch (error) {
      console.error('KYC level middleware error:', error);
      res.status(500).json({
        success: false,
        message: 'KYC verification error'
      });
    }
  };
};

// Check if user can fund ideas (requires KYC and sufficient balance)
const canFund = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check KYC status
    if (user.kycStatus !== 'verified') {
      return res.status(403).json({
        success: false,
        message: 'KYC verification required for funding',
        kycStatus: user.kycStatus
      });
    }

    // Check if funding amount is provided and user has sufficient balance
    const fundingAmount = req.body.amount || req.query.amount;
    if (fundingAmount && user.wallet.balance < fundingAmount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient wallet balance',
        required: fundingAmount,
        available: user.wallet.balance
      });
    }

    next();
  } catch (error) {
    console.error('Can fund middleware error:', error);
    res.status(500).json({
      success: false,
      message: 'Funding verification error'
    });
  }
};

// Check if user can file patents (requires full KYC)
const canFilePatent = requireKYCLevel('full');

// Check if user can promote ideas (requires basic KYC)
const canPromote = requireKYCLevel('basic');

module.exports = {
  requireKYC,
  requireKYCLevel,
  canFund,
  canFilePatent,
  canPromote
};
