const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Razorpay = require('razorpay');

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

class PaymentService {
  // Stripe payment methods
  async createStripePaymentIntent(amount, currency = 'inr', metadata = {}) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency: currency.toLowerCase(),
        metadata: metadata,
        automatic_payment_methods: {
          enabled: true,
        },
      });

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        status: paymentIntent.status
      };
    } catch (error) {
      console.error('Stripe payment intent creation error:', error);
      throw new Error(`Payment creation failed: ${error.message}`);
    }
  }

  async confirmStripePayment(paymentIntentId) {
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      return {
        id: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        charges: paymentIntent.charges.data
      };
    } catch (error) {
      console.error('Stripe payment confirmation error:', error);
      throw new Error(`Payment confirmation failed: ${error.message}`);
    }
  }

  async refundStripePayment(paymentIntentId, amount = null) {
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      const charge = paymentIntent.charges.data[0];
      
      const refund = await stripe.refunds.create({
        charge: charge.id,
        amount: amount ? Math.round(amount * 100) : undefined,
        reason: 'requested_by_customer'
      });

      return {
        id: refund.id,
        amount: refund.amount,
        status: refund.status,
        reason: refund.reason
      };
    } catch (error) {
      console.error('Stripe refund error:', error);
      throw new Error(`Refund failed: ${error.message}`);
    }
  }

  // Razorpay payment methods
  async createRazorpayOrder(amount, currency = 'INR', receipt = null, notes = {}) {
    try {
      const options = {
        amount: Math.round(amount * 100), // Convert to paise
        currency: currency,
        receipt: receipt || `receipt_${Date.now()}`,
        notes: notes
      };

      const order = await razorpay.orders.create(options);

      return {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
        status: order.status
      };
    } catch (error) {
      console.error('Razorpay order creation error:', error);
      throw new Error(`Order creation failed: ${error.message}`);
    }
  }

  async verifyRazorpayPayment(orderId, paymentId, signature) {
    try {
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new Error('Invalid payment signature');
      }

      const payment = await razorpay.payments.fetch(paymentId);

      return {
        id: payment.id,
        orderId: payment.order_id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        method: payment.method,
        captured: payment.captured
      };
    } catch (error) {
      console.error('Razorpay payment verification error:', error);
      throw new Error(`Payment verification failed: ${error.message}`);
    }
  }

  async refundRazorpayPayment(paymentId, amount = null) {
    try {
      const refund = await razorpay.payments.refund(paymentId, {
        amount: amount ? Math.round(amount * 100) : undefined,
        notes: {
          reason: 'requested_by_customer'
        }
      });

      return {
        id: refund.id,
        amount: refund.amount,
        status: refund.status,
        notes: refund.notes
      };
    } catch (error) {
      console.error('Razorpay refund error:', error);
      throw new Error(`Refund failed: ${error.message}`);
    }
  }

  // Calculate platform fees
  calculateFees(amount, paymentMethod = 'stripe') {
    const platformFeeRate = 0.05; // 5% platform fee
    const gatewayFeeRate = paymentMethod === 'stripe' ? 0.029 : 0.02; // 2.9% for Stripe, 2% for Razorpay

    const platformFee = amount * platformFeeRate;
    const gatewayFee = amount * gatewayFeeRate;
    const totalFees = platformFee + gatewayFee;

    return {
      platformFee,
      gatewayFee,
      totalFees,
      netAmount: amount - totalFees,
      platformFeeRate: platformFeeRate * 100,
      gatewayFeeRate: gatewayFeeRate * 100
    };
  }

  // Validate payment amount
  validateAmount(amount, currency = 'INR') {
    const minAmount = currency === 'INR' ? 100 : 1; // 100 paise or $1
    const maxAmount = currency === 'INR' ? 10000000 : 100000; // 1 crore INR or $100k

    if (amount < minAmount) {
      throw new Error(`Minimum amount is ${minAmount} ${currency}`);
    }

    if (amount > maxAmount) {
      throw new Error(`Maximum amount is ${maxAmount} ${currency}`);
    }

    return true;
  }

  // Get payment method details
  getPaymentMethodDetails(paymentMethod) {
    const methods = {
      stripe: {
        name: 'Stripe',
        supportedCurrencies: ['inr', 'usd', 'eur', 'gbp'],
        fees: '2.9% + ₹2',
        processingTime: '2-7 business days'
      },
      razorpay: {
        name: 'Razorpay',
        supportedCurrencies: ['INR'],
        fees: '2%',
        processingTime: '1-2 business days'
      },
      wallet: {
        name: 'Wallet',
        supportedCurrencies: ['INR'],
        fees: '0%',
        processingTime: 'Instant'
      }
    };

    return methods[paymentMethod] || null;
  }

  // Health check for payment services
  async healthCheck() {
    const results = {};

    try {
      // Check Stripe
      await stripe.balance.retrieve();
      results.stripe = { status: 'healthy' };
    } catch (error) {
      results.stripe = { status: 'unhealthy', error: error.message };
    }

    try {
      // Check Razorpay
      await razorpay.orders.all({ count: 1 });
      results.razorpay = { status: 'healthy' };
    } catch (error) {
      results.razorpay = { status: 'unhealthy', error: error.message };
    }

    return results;
  }
}

module.exports = new PaymentService();
