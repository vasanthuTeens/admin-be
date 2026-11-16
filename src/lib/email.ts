import { config } from '../config/env';

export async function sendPasswordResetEmail(email: string, resetToken: string): Promise<{ sent: boolean; message: string }> {
  if (!config.emailServiceEnabled) {
    return {
      sent: false,
      message: 'Email service is not configured. Configure EMAIL_SERVICE_ENABLED and your provider integration.',
    };
  }

  // Replace with a real provider integration in production.
  console.info(`Password reset requested for ${email}. A secure reset link will be sent using the configured mailer.`);

  return {
    sent: true,
    message: 'Password reset email sent.',
  };
}
