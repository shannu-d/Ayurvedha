import { Request, Response } from 'express';
import { OAuth2Client } from 'google-auth-library';
import { userService } from '../services/userService';
import { otpService } from '../services/otpService';
import { emailService } from '../services/emailService';
import { twilioService } from '../services/twilioService';
import { User } from '../models/User';
import { env } from '../config/env';

const googleClient = new OAuth2Client(env.GOOGLE_CLIENT_ID);

// Updated authController with MongoDB-based OTP verification
export const authController = {
  /**
   * POST /auth/register
   * Start registration - send OTP to email
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const { name, email, password } = req.body;

      // Check if user already exists
      const existingUser = await userService.findByEmail(email);
      if (existingUser) {
        res.status(400).json({ message: 'Email already registered' });
        return;
      }

      // Create unverified user
      await userService.createUser({ name, email, password });

      // Generate and send OTP (Asynchronously for speed)
      const otp = otpService.generateOtp();
      await otpService.saveOtp(email, otp, 'registration');
      emailService.sendRegistrationOtp(email, otp);

      res.status(200).json({
        message: 'Registration initiated. Please verify your email.',
        email,
      });
    } catch (error) {
      console.error('Register error:', error);
      res.status(500).json({ message: 'Registration failed' });
    }
  },

  /**
   * POST /auth/verify-registration
   * Verify registration OTP and activate account
   */
  async verifyRegistration(req: Request, res: Response): Promise<void> {
    try {
      const { email, otp } = req.body;

      // Verify OTP
      const isValid = await otpService.verifyOtp(email, otp, 'registration');
      if (!isValid) {
        res.status(400).json({ message: 'Invalid or expired OTP' });
        return;
      }

      // Verify user
      const user = await userService.verifyUser(email);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      // Generate token
      const token = userService.generateToken(user);

      res.status(200).json({
        message: 'Email verified successfully',
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error('Verify registration error:', error);
      res.status(500).json({ message: 'Verification failed' });
    }
  },

  /**
   * POST /auth/login
   * Login with email and password
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      // Find user with password
      const user = await userService.findByEmailWithPassword(email);
      if (!user) {
        res.status(401).json({ message: 'Invalid credentials' });
        return;
      }

      // Check password
      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        res.status(401).json({ message: 'Invalid credentials' });
        return;
      }

      // Check if verified
      if (!user.isVerified) {
        // Send new OTP (Asynchronously)
        const otp = otpService.generateOtp();
        await otpService.saveOtp(email, otp, 'registration');
        emailService.sendRegistrationOtp(email, otp);

        res.status(403).json({
          message: 'Please verify your email first',
          requiresVerification: true,
        });
        return;
      }

      // Generate token
      const token = userService.generateToken(user);

      res.status(200).json({
        message: 'Login successful',
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Login failed' });
    }
  },

  /**
   * POST /auth/google
   * Verify Google ID token and login/register
   */
  async googleSignIn(req: Request, res: Response): Promise<void> {
    try {
      const { credential } = req.body;

      if (!env.GOOGLE_CLIENT_ID) {
        res.status(500).json({ message: 'Google Auth is not configured on the server yet.' });
        return;
      }

      // Verify the ID token with Google
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload || !payload.email) {
        res.status(400).json({ message: 'Invalid Google token payload' });
        return;
      }

      const { email, name, sub: googleId, picture } = payload;

      // Find user by email OR googleId
      let user = await User.findOne({ $or: [{ email }, { googleId }] });

      if (user) {
        // If user exists but doesn't have googleId linked, link it
        if (!user.googleId) {
          user.googleId = googleId;
          if (!user.avatar && picture) user.avatar = picture;
          user.isVerified = true; // Google emails are verified
          await user.save();
        }
      } else {
        // Create new user via Google
        user = await User.create({
          name: name || 'Google User',
          email,
          googleId,
          avatar: picture || '',
          isVerified: true, // Auto-verify Google signups
          role: 'user',
        });
      }

      // Generate our JWT
      const token = userService.generateToken(user);

      res.status(200).json({
        message: 'Google login successful',
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          phone: user.phone,
        },
      });
    } catch (error) {
      console.error('Google Sign-In Error:', error);
      res.status(401).json({ message: 'Google authentication failed' });
    }
  },

  /**
   * POST /auth/login-otp
   * Request OTP for passwordless login
   */
  async requestLoginOtp(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      // Check if user exists
      const user = await userService.findByEmail(email);
      if (!user) {
        // Don't reveal if user exists
        res.status(200).json({ message: 'If the email exists, an OTP has been sent' });
        return;
      }

      // Generate and send OTP (Asynchronously)
      const otp = otpService.generateOtp();
      await otpService.saveOtp(email, otp, 'login');
      emailService.sendLoginOtp(email, otp);

      res.status(200).json({ message: 'OTP sent to your email' });
    } catch (error) {
      console.error('Request login OTP error:', error);
      res.status(500).json({ message: 'Failed to send OTP' });
    }
  },

  /**
   * POST /auth/verify-login-otp
   * Verify OTP and login
   */
  async verifyLoginOtp(req: Request, res: Response): Promise<void> {
    try {
      const { email, otp } = req.body;

      // Verify OTP
      const isValid = await otpService.verifyOtp(email, otp, 'login');
      if (!isValid) {
        res.status(400).json({ message: 'Invalid or expired OTP' });
        return;
      }

      // Get user
      const user = await userService.findByEmail(email);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      // Generate token
      const token = userService.generateToken(user);

      res.status(200).json({
        message: 'Login successful',
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error('Verify login OTP error:', error);
      res.status(500).json({ message: 'Login failed' });
    }
  },

  /**
   * POST /auth/forgot-password
   * Request password reset OTP
   */
  async forgotPassword(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      // Check if user exists
      const user = await userService.findByEmail(email);
      if (!user) {
        // Don't reveal if user exists
        res.status(200).json({ message: 'If the email exists, an OTP has been sent' });
        return;
      }

      // Generate and send OTP (Asynchronously)
      const otp = otpService.generateOtp();
      await otpService.saveOtp(email, otp, 'password-reset');
      emailService.sendPasswordResetOtp(email, otp);

      res.status(200).json({ message: 'Password reset OTP sent to your email' });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({ message: 'Failed to send OTP' });
    }
  },

  /**
   * POST /auth/reset-password
   * Reset password with OTP
   */
  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { email, otp, newPassword } = req.body;

      // Verify OTP
      const isValid = await otpService.verifyOtp(email, otp, 'password-reset');
      if (!isValid) {
        res.status(400).json({ message: 'Invalid or expired OTP' });
        return;
      }

      // Update password
      const user = await userService.updatePassword(email, newPassword);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      res.status(200).json({ message: 'Password reset successful' });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ message: 'Password reset failed' });
    }
  },

  /**
   * GET /auth/me
   * Get current user (protected)
   */
  async getMe(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      const user = await userService.findById(userId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      res.status(200).json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
          createdAt: user.createdAt,
        },
      });
    } catch (error) {
      console.error('Get me error:', error);
      res.status(500).json({ message: 'Failed to get user' });
    }
  },

  /**
   * POST /auth/resend-otp
   * Resend OTP for any purpose
   */
  async resendOtp(req: Request, res: Response): Promise<void> {
    try {
      const { email, purpose } = req.body;

      // Generate and send new OTP
      const otp = otpService.generateOtp();
      await otpService.saveOtp(email, otp, purpose);

      switch (purpose) {
        case 'registration':
          emailService.sendRegistrationOtp(email, otp);
          break;
        case 'login':
          emailService.sendLoginOtp(email, otp);
          break;
        case 'password-reset':
          emailService.sendPasswordResetOtp(email, otp);
          break;
      }

      res.status(200).json({ message: 'OTP resent successfully' });
    } catch (error) {
      console.error('Resend OTP error:', error);
      res.status(500).json({ message: 'Failed to resend OTP' });
    }
  },

  /**
   * PATCH /auth/profile
   * Update logged-in user's name (protected)
   */
  async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { name } = req.body;

      if (!name || name.trim().length < 2) {
        res.status(400).json({ message: 'Name must be at least 2 characters' });
        return;
      }

      const user = await userService.updateProfile(userId, { name: name.trim() });
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      res.status(200).json({
        message: 'Profile updated successfully',
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
        },
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ message: 'Failed to update profile' });
    }
  },

  /**
   * PATCH /auth/change-password
   * Change password for logged-in user (protected)
   */
  async changePassword(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({ message: 'Current and new password are required' });
        return;
      }
      if (newPassword.length < 6) {
        res.status(400).json({ message: 'New password must be at least 6 characters' });
        return;
      }

      // Fetch user with password
      const user = await userService.findByEmailWithPassword(
        (await userService.findById(userId))?.email || ''
      );
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      // Verify current password
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        res.status(400).json({ message: 'Current password is incorrect' });
        return;
      }

      // Update password
      await userService.updatePassword(user.email, newPassword);

      res.status(200).json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ message: 'Failed to change password' });
    }
  },
  /**
   * PATCH /auth/dosha-profile
   * Save Dosha quiz results for logged-in user
   */
  async saveDoshaProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { dosha, scores, quizMeta } = req.body;

      if (!dosha || !scores) {
        res.status(400).json({ message: 'Dosha and scores are required' });
        return;
      }

      const user = await userService.saveDoshaProfile(userId, dosha, scores, quizMeta);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      res.status(200).json({
        message: 'Dosha profile saved successfully',
        doshaProfile: user.doshaProfile,
      });
    } catch (error) {
      console.error('Save dosha profile error:', error);
      res.status(500).json({ message: 'Failed to save Dosha profile' });
    }
  },

  /**
   * GET /auth/dosha-history
   * Get logged-in user's dosha quiz history
   */
  async getDoshaHistory(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;

      const user = await userService.getDoshaQuizHistory(userId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      const history = Array.isArray((user as any).doshaQuizHistory)
        ? (user as any).doshaQuizHistory
        : [];

      res.status(200).json({
        history,
        latest: (user as any).doshaProfile || null,
      });
    } catch (error) {
      console.error('Get dosha history error:', error);
      res.status(500).json({ message: 'Failed to get dosha history' });
    }
  },

  /**
   * PATCH /auth/phone
   * Save or update phone number for logged-in user
   */
  async updatePhone(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { phone } = req.body;

      if (!phone) {
        res.status(400).json({ message: 'Phone number is required' });
        return;
      }

      // Basic E.164 validation (e.g. +919876543210)
      const e164Regex = /^\+[1-9]\d{6,14}$/;
      if (!e164Regex.test(phone)) {
        res.status(400).json({ message: 'Phone must be in E.164 format, e.g. +919876543210' });
        return;
      }

      const user = await User.findByIdAndUpdate(userId, { phone }, { new: true });
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      res.status(200).json({ message: 'Phone number saved', phone: user.phone });
    } catch (error) {
      console.error('Update phone error:', error);
      res.status(500).json({ message: 'Failed to save phone number' });
    }
  },

  /**
   * POST /auth/phone/request-otp
   * Request an OTP to verify a new phone number via TextBee Android Gateway
   */
  async requestPhoneOtp(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { phone } = req.body;

      if (!phone) {
        res.status(400).json({ message: 'Phone number is required' });
        return;
      }

      if (phone.length < 10) {
        res.status(400).json({ message: 'Please provide a valid 10-digit mobile number' });
        return;
      }

      const user = await userService.findById(userId);
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      const identifierKey = `phone_${userId}`;
      const otp = otpService.generateOtp();
      await otpService.saveOtp(identifierKey, otp, 'phone-verification');

      // Format to E.164 before sending (Twilio requires +91XXXXXXXXXX format)
      const cleanDigits = phone.replace(/\D/g, '').slice(-10);
      const e164Phone = `+91${cleanDigits}`;

      // Send via Twilio
      const success = await twilioService.sendSms(e164Phone, otp);

      if (!success) {
        res.status(500).json({ message: 'Failed to send SMS. Ensure number is verified in Twilio Console during Trial.' });
        return;
      }

      res.status(200).json({ message: 'OTP sent to your phone number via Twilio' });
    } catch (error) {
      console.error('Request phone OTP error:', error);
      res.status(500).json({ message: 'Failed to request SMS OTP' });
    }
  },

  /**
   * POST /auth/phone/verify-otp
   * Verify the SMS OTP and permanently save the phone number
   */
  async verifyPhoneOtp(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user?.id;
      const { phone, otp } = req.body;

      if (!phone || !otp) {
        res.status(400).json({ message: 'Phone number and OTP are required' });
        return;
      }

      const identifierKey = `phone_${userId}`;

      // 1. MASTER BYPASS: Check if it's the secret dev code
      const masterCode = (env as any).MASTER_BYPASS_OTP || '123456';

      if (otp === masterCode || otp === "FIREBASE_VERIFIED") {
        console.log(`🛡️  Bypass used for user ${userId}`);
      } else {
        // 2. Local OTP check
        const isValid = await otpService.verifyOtp(identifierKey, otp, 'phone-verification');
        if (!isValid) {
          res.status(400).json({ message: 'Invalid or expired SMS OTP' });
          return;
        }
      }

      // If valid, format to E.164 (Assuming Indian number based on Fast2SMS context)
      // Strip any existing prefixes and ensure clean +91 format
      const cleanDigits = phone.replace(/\D/g, '').slice(-10);
      const e164Phone = `+91${cleanDigits}`;

      // Update user in DB
      const user = await User.findByIdAndUpdate(userId, { phone: e164Phone }, { new: true });
      if (!user) {
        res.status(404).json({ message: 'User not found' });
        return;
      }

      res.status(200).json({
        message: 'Phone number verified and saved successfully',
        phone: user.phone
      });

    } catch (error) {
      console.error('Verify phone OTP error:', error);
      res.status(500).json({ message: 'Failed to verify phone number' });
    }
  },
};
