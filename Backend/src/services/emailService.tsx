import nodemailer from 'nodemailer';
import { env } from '../config/env';

// Create transporter
const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

export const emailService = {
  /**
   * Send OTP email for registration
   */
  async sendRegistrationOtp(email: string, otp: string): Promise<void> {
    const mailOptions = {
      from: env.EMAIL_FROM,
      to: email,
      subject: 'Verify your Ayurvedha account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d5016;">Welcome to Ayurvedha!</h2>
          <p>Thank you for registering. Please use the following OTP to verify your email:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2d5016;">${otp}</span>
          </div>
          <p>This OTP is valid for ${env.OTP_EXPIRY_MINUTES} minutes.</p>
          <p style="color: #666; font-size: 12px;">If you didn't request this, please ignore this email.</p>
        </div>
      `,
    };

    // Always log OTP in development as a fallback
    console.log(`📧 [DEV] Registration OTP for ${email}: ${otp}`);

    if (!env.SMTP_USER) return; // No email configured, OTP is in console

    try {
      await transporter.sendMail(mailOptions);
      console.log(`✅ Registration OTP email sent to ${email}`);
    } catch (emailError) {
      console.error('❌ Failed to send registration OTP email (check SMTP settings):', emailError);
      console.log(`📧 [FALLBACK] OTP for ${email}: ${otp}`);
      // Do NOT re-throw — registration still succeeds, user gets OTP from console
    }
  },

  /**
   * Send OTP email for login
   */
  async sendLoginOtp(email: string, otp: string): Promise<void> {
    const mailOptions = {
      from: env.EMAIL_FROM,
      to: email,
      subject: 'Your Ayurvedha login code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d5016;">Login to Ayurvedha</h2>
          <p>Use the following OTP to complete your login:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2d5016;">${otp}</span>
          </div>
          <p>This OTP is valid for ${env.OTP_EXPIRY_MINUTES} minutes.</p>
          <p style="color: #666; font-size: 12px;">If you didn't request this, your account may be at risk.</p>
        </div>
      `,
    };

    console.log(`📧 [DEV] Login OTP for ${email}: ${otp}`);

    if (!env.SMTP_USER) return;

    try {
      await transporter.sendMail(mailOptions);
      console.log(`✅ Login OTP email sent to ${email}`);
    } catch (emailError) {
      console.error('❌ Failed to send login OTP email:', emailError);
      console.log(`📧 [FALLBACK] OTP for ${email}: ${otp}`);
    }
  },

  /**
   * Send OTP email for password reset
   */
  async sendPasswordResetOtp(email: string, otp: string): Promise<void> {
    const mailOptions = {
      from: env.EMAIL_FROM,
      to: email,
      subject: 'Reset your Ayurvedha password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2d5016;">Password Reset Request</h2>
          <p>Use the following OTP to reset your password:</p>
          <div style="background-color: #f4f4f4; padding: 20px; text-align: center; margin: 20px 0;">
            <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #2d5016;">${otp}</span>
          </div>
          <p>This OTP is valid for ${env.OTP_EXPIRY_MINUTES} minutes.</p>
          <p style="color: #666; font-size: 12px;">If you didn't request this, please ignore this email.</p>
        </div>
      `,
    };

    console.log(`📧 [DEV] Password Reset OTP for ${email}: ${otp}`);

    if (!env.SMTP_USER) return;

    try {
      await transporter.sendMail(mailOptions);
      console.log(`✅ Password reset OTP email sent to ${email}`);
    } catch (emailError) {
      console.error('❌ Failed to send password reset OTP email:', emailError);
      console.log(`📧 [FALLBACK] OTP for ${email}: ${otp}`);
    }
  },
  /**
   * Send order confirmation email after successful payment
   */
  async sendOrderConfirmation(options: {
    email: string;
    name: string;
    orderId: string;
    items: Array<{ name: string; quantity: number; price: number; image?: string }>;
    total: number;
    paymentMethod: 'razorpay' | 'cod';
    shippingAddress: { fullName: string; address: string; city: string; postalCode: string; country: string };
  }): Promise<void> {
    if (!env.SMTP_USER) {
      console.log(`📦 [DEV] Order confirmation for ${options.email} — Order #${options.orderId}`);
      return;
    }

    const itemRows = options.items.map(item => `
      <tr style="border-bottom: 1px solid #f0f0f0;">
        <td style="padding: 10px 8px; font-size: 14px;">${item.name}</td>
        <td style="padding: 10px 8px; font-size: 14px; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px 8px; font-size: 14px; text-align: right;">₹${(item.price * item.quantity).toFixed(0)}</td>
      </tr>`).join('');

    const paymentLabel = options.paymentMethod === 'razorpay' ? '✅ Paid Online (Razorpay)' : '🚚 Cash on Delivery';
    const shortOrderId = options.orderId.toString().slice(-8).toUpperCase();

    const html = `
      <div style="font-family: 'Helvetica Neue', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff;">
        <!-- Header -->
        <div style="background: linear-gradient(135deg, #1a5227 0%, #2d7a3a 100%); padding: 32px 40px; text-align: center;">
          <h1 style="color: #ffffff; font-size: 26px; margin: 0; letter-spacing: 1px;">🌿 Ayurvedha</h1>
          <p style="color: #a7f3d0; margin: 8px 0 0; font-size: 14px;">Authentic Ayurvedic Wellness</p>
        </div>

        <!-- Confirmation Banner -->
        <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px 40px; margin: 0;">
          <h2 style="color: #166534; margin: 0 0 4px; font-size: 20px;">Order Confirmed! 🎉</h2>
          <p style="color: #4b5563; margin: 0; font-size: 14px;">Hi ${options.name}, your order has been placed successfully.</p>
          <p style="color: #6b7280; margin: 6px 0 0; font-size: 13px;">Order ID: <strong style="color: #166534;">#${shortOrderId}</strong></p>
        </div>

        <!-- Body -->
        <div style="padding: 32px 40px;">
          <!-- Items Table -->
          <h3 style="color: #111827; font-size: 16px; margin: 0 0 12px;">Your Items</h3>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
            <thead>
              <tr style="background: #f9fafb;">
                <th style="padding: 10px 8px; text-align: left; font-size: 12px; color: #6b7280; text-transform: uppercase;">Product</th>
                <th style="padding: 10px 8px; text-align: center; font-size: 12px; color: #6b7280; text-transform: uppercase;">Qty</th>
                <th style="padding: 10px 8px; text-align: right; font-size: 12px; color: #6b7280; text-transform: uppercase;">Price</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
            <tfoot>
              <tr style="border-top: 2px solid #e5e7eb;">
                <td colspan="2" style="padding: 12px 8px; font-weight: bold; font-size: 15px;">Total</td>
                <td style="padding: 12px 8px; font-weight: bold; font-size: 15px; text-align: right; color: #166534;">₹${options.total.toFixed(0)}</td>
              </tr>
            </tfoot>
          </table>

          <!-- Payment & Delivery -->
          <div style="display: flex; gap: 16px; margin-bottom: 24px;">
            <div style="flex: 1; background: #f9fafb; border-radius: 8px; padding: 16px;">
              <p style="font-size: 12px; color: #6b7280; margin: 0 0 4px; text-transform: uppercase;">Payment</p>
              <p style="font-size: 14px; font-weight: 600; margin: 0; color: #111827;">${paymentLabel}</p>
            </div>
            <div style="flex: 1; background: #f9fafb; border-radius: 8px; padding: 16px;">
              <p style="font-size: 12px; color: #6b7280; margin: 0 0 4px; text-transform: uppercase;">Estimated Delivery</p>
              <p style="font-size: 14px; font-weight: 600; margin: 0; color: #111827;">5–7 Business Days</p>
            </div>
          </div>

          <!-- Shipping Address -->
          <div style="background: #f9fafb; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
            <p style="font-size: 12px; color: #6b7280; margin: 0 0 8px; text-transform: uppercase;">Shipping To</p>
            <p style="font-size: 14px; margin: 0; color: #111827; line-height: 1.6;">
              ${options.shippingAddress.fullName}<br/>
              ${options.shippingAddress.address}<br/>
              ${options.shippingAddress.city}, ${options.shippingAddress.postalCode}<br/>
              ${options.shippingAddress.country}
            </p>
          </div>

          <p style="font-size: 13px; color: #6b7280; text-align: center;">
            Questions? Reply to this email or contact us at <a href="mailto:ayurvedh.cure@gmail.com" style="color: #166534;">ayurvedh.cure@gmail.com</a>
          </p>
        </div>

        <!-- Footer -->
        <div style="background: #f9fafb; padding: 20px 40px; text-align: center; border-top: 1px solid #e5e7eb;">
          <p style="font-size: 12px; color: #9ca3af; margin: 0;">© 2025 Ayurvedha. Authentic Ayurvedic Products.</p>
          <p style="font-size: 12px; color: #9ca3af; margin: 4px 0 0;">🌿 Rooted in nature. Backed by science.</p>
        </div>
      </div>
    `;

    try {
      await transporter.sendMail({
        from: `"Ayurvedha" <${env.EMAIL_FROM}>`,
        to: options.email,
        subject: `✅ Order Confirmed — #${shortOrderId} | Ayurvedha`,
        html,
      });
      console.log(`✅ Order confirmation email sent to ${options.email}`);
    } catch (err) {
      console.error('❌ Failed to send order confirmation email:', err);
      // Non-fatal — order is still placed
    }
  },
};
