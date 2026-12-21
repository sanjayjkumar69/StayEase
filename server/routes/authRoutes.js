const express = require('express');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const dns = require('dns').promises;
const User = require('../models/User');

const router = express.Router();

const generateToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });
};

const hashOtp = (otp) => {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
};

const isValidEmail = async (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return false;

  const domain = email.split('@')[1];
  try {
    const records = await dns.resolveMx(domain);
    return Array.isArray(records) && records.length > 0;
  } catch {
    return false;
  }
};

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !password ||
      !role
    ) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    if (!['Tenant', 'Landlord'].includes(role)) {
      return res.status(400).json({ message: 'Role must be Tenant or Landlord' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailLegit = await isValidEmail(normalizedEmail);
    if (!emailLegit) {
      return res.status(400).json({
        message: 'Please enter a valid email address with a real domain',
      });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'Email is already registered' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Step 1: Send 6-digit OTP to email
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // Generic message so attackers can't check which emails exist
    const genericResponse = {
      message: 'If that email is registered, a 6-digit reset code has been sent.',
    };

    if (!user) {
      return res.json(genericResponse);
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await user.save({ validateBeforeSave: false });

    if (process.env.BREVO_API_KEY) {
      const brevoRes = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': process.env.BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender: {
            name: 'StayEase',
            email: process.env.BREVO_SENDER_EMAIL || 'stayease.dev1@gmail.com',
          },
          to: [{ email: user.email }],
          subject: 'StayEase Password Reset Code',
          textContent: `Your password reset code is: ${otp}\n\nThis code expires in 10 minutes. If you didn't request this, you can ignore this email.`,
        }),
      });

      if (!brevoRes.ok) {
        const errData = await brevoRes.text();
        console.error('Brevo error:', errData);
        return res.status(500).json({ message: 'Failed to send reset code.' });
      }
    } else {
      console.warn('BREVO_API_KEY not configured. OTP not emailed.');
    }

    res.json(genericResponse);
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Failed to process password reset request.' });
  }
});

// Step 2: Verify the 6-digit OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (typeof email !== 'string' || typeof otp !== 'string' || !email.trim() || !otp.trim()) {
      return res.status(400).json({ message: 'Email and code are required' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+resetOtpHash +resetOtpExpiry'
    );

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpiry ||
      user.resetOtpExpiry < new Date() ||
      user.resetOtpHash !== hashOtp(otp.trim())
    ) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }

    res.json({ message: 'Code verified' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify code.' });
  }
});

// Step 3: Reset password and clear OTP
router.post('/reset-password', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (
      typeof email !== 'string' ||
      typeof otp !== 'string' ||
      typeof newPassword !== 'string' ||
      !email.trim() ||
      !otp.trim() ||
      !newPassword
    ) {
      return res.status(400).json({ message: 'All fields are required' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select(
      '+password +resetOtpHash +resetOtpExpiry'
    );

    if (
      !user ||
      !user.resetOtpHash ||
      !user.resetOtpExpiry ||
      user.resetOtpExpiry < new Date() ||
      user.resetOtpHash !== hashOtp(otp.trim())
    ) {
      return res.status(400).json({ message: 'Invalid or expired code' });
    }

    user.password = newPassword; // pre('save') hook hashes this automatically
    user.resetOtpHash = undefined;
    user.resetOtpExpiry = undefined;
    await user.save();

    res.json({ message: 'Password reset successful. You can now log in.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to reset password.' });
  }
});

module.exports = router;