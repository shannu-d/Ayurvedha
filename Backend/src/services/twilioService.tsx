import twilio from 'twilio';
import { env } from '../config/env';

// Lazy client — created only when a call is actually made
const getClient = () => {
    if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN) return null;
    return twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN);
};

export const twilioService = {
    /**
     * Make an automated voice call to the customer after order confirmation.
     * Reads a short message using Twilio's text-to-speech (TwiML).
     *
     * ⚠️  Trial account restriction: can only call VERIFIED numbers.
     *     Go to Twilio Console → Verified Caller IDs to add the customer's number.
     */
    async makeOrderConfirmationCall(options: {
        toPhoneNumber: string;  // E.164 format, e.g. "+919876543210"
        customerName: string;
        orderId: string;
        total: number;
        paymentMethod: 'razorpay' | 'cod';
    }): Promise<void> {
        const client = getClient();

        if (!client) {
            console.log(`📞 [DEV] Twilio not configured — skipping call to ${options.toPhoneNumber}`);
            return;
        }

        if (!env.TWILIO_PHONE_NUMBER) {
            console.warn('⚠️  TWILIO_PHONE_NUMBER not set — skipping call');
            return;
        }

        const shortId = options.orderId.toString().slice(-6).toUpperCase();
        const paymentLine = options.paymentMethod === 'razorpay'
            ? 'Your payment has been received.'
            : 'Please keep the amount ready for Cash on Delivery.';

        // Custom Message Logic: Use template from .env or a high-quality default
        let messageTemplate = (env as any).CUSTOM_VOICE_MESSAGE ||
            `Namaste {{name}}! This is Ayurvedha. Your order number {{orderId}} for {{total}} rupees is confirmed. {{paymentStatus}} It will be delivered in 5 to 7 days. Thank you!`;

        const finalMessage = messageTemplate
            .replace('{{name}}', options.customerName)
            .replace('{{orderId}}', shortId.split('').join(' '))
            .replace('{{total}}', options.total.toFixed(0))
            .replace('{{paymentStatus}}', paymentLine);

        const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Aditi" language="en-IN">
    ${finalMessage}
  </Say>
</Response>`;

        try {
            const call = await client.calls.create({
                twiml,
                to: options.toPhoneNumber,
                from: env.TWILIO_PHONE_NUMBER,
            });
            console.log(`📞 Order confirmation call initiated to ${options.toPhoneNumber} — SID: ${call.sid}`);
        } catch (err: any) {
            // Non-fatal: log the error but don't fail the order
            console.error(`❌ Twilio call failed to ${options.toPhoneNumber}:`, err?.message || err);
        }
    },

    /**
     * Send an OTP SMS via Twilio
     */
    async sendSms(to: string, otp: string): Promise<boolean> {
        const client = getClient();
        if (!client) {
            console.log(`✉️ [DEV] Twilio not configured — skipping SMS to ${to}. OTP: ${otp}`);
            return true;
        }

        try {
            await client.messages.create({
                body: `Your Ayurvedh verification code is: ${otp}. Do not share this with anyone.`,
                from: env.TWILIO_PHONE_NUMBER,
                to: to
            });
            console.log(`✅ Twilio SMS sent to ${to}`);
            return true;
        } catch (err: any) {
            console.error(`❌ Twilio SMS failed to ${to}:`, err?.message || err);
            return false;
        }
    }
};
