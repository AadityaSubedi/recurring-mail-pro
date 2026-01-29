// Gmail API Module
// Handles sending emails with attachments via Gmail API

class GmailService {
  constructor(authModule) {
    this.auth = authModule;
  }

  /**
   * Send email with attachment via Gmail API
   * @param {Object} options - Email options
   * @param {string} options.to - Recipient email
   * @param {string} options.subject - Email subject
   * @param {string} options.body - Email body (plain text)
   * @param {Object} options.attachment - Attachment object
   * @param {string} options.attachment.filename - Attachment filename
   * @param {string} options.attachment.content - Base64 encoded content
   * @param {string} options.attachment.mimeType - MIME type
   */
  async sendEmail(options) {
    try {
      const { to, subject, body, attachment } = options;

      // Get access token
      const accessToken = await this.auth.getAccessToken();

      // Get sender email
      const from = await this.auth.getEmail();

      // Create MIME message
      const mimeMessage = this.createMimeMessage(from, to, subject, body, attachment);

      // Encode message in base64url format
      const encodedMessage = this.base64UrlEncode(mimeMessage);

      // Send via Gmail API
      const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          raw: encodedMessage
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Gmail API error: ${error.error?.message || response.statusText}`);
      }

      const result = await response.json();
      console.log('Email sent successfully. Message ID:', result.id);

      return {
        success: true,
        messageId: result.id
      };

    } catch (error) {
      console.error('Error sending email:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Create MIME message with attachment
   */
  createMimeMessage(from, to, subject, body, attachment) {
    const boundary = this.generateBoundary();
    
    let message = [
      'MIME-Version: 1.0',
      `From: ${from}`,
      `To: ${to}`,
      `Subject: ${subject}`,
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 7bit',
      '',
      body,
      ''
    ];

    // Add attachment if provided
    if (attachment && attachment.content) {
      message.push(
        `--${boundary}`,
        `Content-Type: ${attachment.mimeType}`,
        'Content-Transfer-Encoding: base64',
        `Content-Disposition: attachment; filename="${attachment.filename}"`,
        '',
        attachment.content,
        ''
      );
    }

    message.push(`--${boundary}--`);

    return message.join('\r\n');
  }

  /**
   * Generate random boundary for MIME message
   */
  generateBoundary() {
    return `boundary_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Encode string to base64url format (RFC 4648)
   */
  base64UrlEncode(str) {
    // Convert string to base64
    const base64 = btoa(unescape(encodeURIComponent(str)));
    
    // Convert base64 to base64url
    return base64
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  /**
   * Send test email to verify configuration
   */
  async sendTestEmail(recipientEmail) {
    const senderEmail = await this.auth.getEmail();
    
    return await this.sendEmail({
      to: recipientEmail || senderEmail,
      subject: 'Test Email from Invoice Scheduler Pro',
      body: `Hello,\n\nThis is a test email from Invoice Scheduler Pro extension.\n\nIf you're seeing this, your Gmail integration is working correctly!\n\nSent from: ${senderEmail}\nTimestamp: ${new Date().toISOString()}\n\nBest regards,\nInvoice Scheduler Pro`,
      attachment: null
    });
  }

  /**
   * Get Gmail sending quota (read-only, for information)
   */
  async getQuotaInfo() {
    // Gmail API quotas (as of 2024):
    // - Free accounts: 500 emails/day
    // - Google Workspace: 2000 emails/day
    return {
      dailyLimit: 500, // Conservative estimate
      note: 'Gmail enforces daily sending limits. Free accounts: 500/day, Workspace: 2000/day'
    };
  }
}

// Export singleton instance
const gmailService = new GmailService(gmailAuth);
