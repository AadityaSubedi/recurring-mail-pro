# Invoice Scheduler Pro - Chrome Extension

A powerful Chrome extension for scheduling and automatically sending recurring invoices via email with seamless API integration.

![Extension Dashboard](https://img.shields.io/badge/version-1.0.0-blue)
![Chrome Extension](https://img.shields.io/badge/chrome-extension-green)

## ✨ Features

- **📅 Flexible Scheduling**: Daily, weekly, monthly, or custom recurring schedules
- **🔄 API Integration**: Fetch invoices from your own API endpoints
- **📧 Automated Email**: Automatically send invoices as email attachments
- **📊 Dashboard**: Track active schedules and sent invoices
- **📈 Analytics**: View statistics on sent invoices and success rates
- **🔔 Notifications**: Get instant notifications on invoice delivery
- **📝 History**: Complete log of all sent invoices with status tracking
- **🎨 Modern UI**: Beautiful dark-themed interface matching your design

## 🚀 Installation

### Method 1: Load Unpacked Extension (Development)

1. **Download the Extension**
   ```bash
   git clone https://github.com/yourusername/invoice-scheduler-extension.git
   cd invoice-scheduler-extension
   ```

2. **Open Chrome Extensions Page**
   - Navigate to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the `invoice-scheduler-extension` folder
   - The extension icon should appear in your toolbar

### Method 2: Create Icon Files

Since the extension requires icon files, create them using the provided SVG:

```bash
# Install ImageMagick (if not installed)
# On macOS: brew install imagemagick
# On Ubuntu: sudo apt-get install imagemagick

# Convert SVG to PNG icons
cd icons
convert -background none create_icons.svg -resize 16x16 icon16.png
convert -background none create_icons.svg -resize 32x32 icon32.png
convert -background none create_icons.svg -resize 48x48 icon48.png
convert -background none create_icons.svg -resize 128x128 icon128.png
```

Or use an online SVG to PNG converter for the icons.

## 📖 Usage Guide

### Creating Your First Schedule

1. **Open the Extension**
   - Click the extension icon in your toolbar
   - You'll see the dashboard with stats

2. **Add New Schedule**
   - Click the blue "+" button at the bottom
   - Fill in the email details:
     - Recipient email address
     - Email subject line
     - Message body

3. **Set Frequency**
   - Choose from Daily, Weekly, Monthly, or Custom
   - Set the send time (in UTC)

4. **Configure API Settings**
   - Enter your invoice API endpoint URL
   - Select file format (PDF, Excel, Word)
   - Add API key if required (optional)
   - Give your schedule a name

5. **Save Schedule**
   - Click "Save Schedule"
   - The schedule will be activated automatically

### Managing Schedules

- **Toggle On/Off**: Click the toggle switch on any schedule
- **Edit Schedule**: Click on a schedule item to modify it
- **View History**: Click "View History" to see sent invoices

### Understanding the Dashboard

- **Active**: Number of currently enabled schedules
- **Sent**: Total number of invoices sent
- **Schedule Cards**: Show name, frequency, and next send time

## 🔧 API Configuration

### Invoice API Requirements

Your API endpoint should:

1. **Accept POST requests** with the following JSON body:
   ```json
   {
     "recipient": "client@example.com",
     "invoiceNumber": "2401123",
     "date": "2024-01-28T10:00:00.000Z",
     "format": "pdf"
   }
   ```

2. **Return file content** directly as a binary response
   - Content-Type should match the file format
   - For PDF: `application/pdf`
   - For Excel: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
   - For Word: `application/vnd.openxmlformats-officedocument.wordprocessingml.document`

3. **Support authentication** (if needed)
   - Bearer token in Authorization header
   - API key will be sent as `Authorization: Bearer YOUR_API_KEY`

### Example API Endpoint (Node.js/Express)

```javascript
app.post('/v1/invoices', async (req, res) => {
  const { recipient, invoiceNumber, date, format } = req.body;
  
  // Verify API key if needed
  const apiKey = req.headers.authorization?.replace('Bearer ', '');
  if (apiKey !== process.env.API_KEY) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  // Generate invoice (using your logic)
  const invoiceBuffer = await generateInvoice({
    recipient,
    invoiceNumber,
    date,
    format
  });
  
  // Set appropriate content type
  const contentTypes = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };
  
  res.setHeader('Content-Type', contentTypes[format]);
  res.setHeader('Content-Disposition', `attachment; filename="invoice_${invoiceNumber}.${format}"`);
  res.send(invoiceBuffer);
});
```

## 📧 Email Service Integration

The extension requires an email service to send invoices. You have several options:

### Option 1: Use SendGrid API

```javascript
// In background.js, modify sendEmail function
async function sendEmail(schedule, file) {
  const SENDGRID_API_KEY = 'your_sendgrid_api_key';
  
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SENDGRID_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      personalizations: [{
        to: [{ email: schedule.recipient }]
      }],
      from: { email: 'invoices@yourcompany.com' },
      subject: schedule.subject,
      content: [{
        type: 'text/plain',
        value: schedule.message
      }],
      attachments: [{
        content: file.content,
        filename: file.name,
        type: file.type,
        disposition: 'attachment'
      }]
    })
  });
  
  return { success: response.ok };
}
```

### Option 2: Use Your Own Backend

Create a backend endpoint that handles email sending:

```javascript
async function sendEmail(schedule, file) {
  const response = await fetch('https://api.yourcompany.com/send-invoice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: schedule.recipient,
      subject: schedule.subject,
      body: schedule.message,
      attachment: {
        filename: file.name,
        content: file.content,
        contentType: file.type
      }
    })
  });
  
  return { success: response.ok };
}
```

### Option 3: Use Mailgun API

```javascript
async function sendEmail(schedule, file) {
  const MAILGUN_API_KEY = 'your_mailgun_api_key';
  const MAILGUN_DOMAIN = 'your-domain.com';
  
  const formData = new FormData();
  formData.append('from', 'Invoices <invoices@your-domain.com>');
  formData.append('to', schedule.recipient);
  formData.append('subject', schedule.subject);
  formData.append('text', schedule.message);
  
  // Convert base64 to blob
  const blob = base64ToBlob(file.content, file.type);
  formData.append('attachment', blob, file.name);
  
  const response = await fetch(
    `https://api.mailgun.net/v3/${MAILGUN_DOMAIN}/messages`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa('api:' + MAILGUN_API_KEY)}`
      },
      body: formData
    }
  );
  
  return { success: response.ok };
}
```

## 🛠️ Development

### Project Structure

```
invoice-scheduler-extension/
├── manifest.json           # Extension configuration
├── popup.html             # Main dashboard UI
├── popup.js               # Dashboard logic and UI interactions
├── background.js          # Service worker for alarms and API calls
├── styles.css             # All styling
├── icons/                 # Extension icons
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # This file
```

### Key Technologies

- **Chrome Extensions Manifest V3**: Modern extension architecture
- **Chrome Alarms API**: For reliable recurring schedules
- **Chrome Storage API**: Local data persistence
- **Chrome Notifications API**: User notifications
- **Vanilla JavaScript**: No dependencies, lightweight
- **Modern CSS**: Dark theme with smooth animations

### Testing

1. **Test Schedule Creation**
   - Create a test schedule with a very short interval (1 minute)
   - Verify the alarm is created
   - Check browser console for logs

2. **Test API Integration**
   - Use a test API endpoint that returns a sample PDF
   - Verify the file is fetched correctly
   - Check error handling for API failures

3. **Test Email Sending**
   - Configure your email service
   - Send a test invoice
   - Verify receipt and attachment

### Debugging

1. **View Extension Logs**
   ```
   chrome://extensions/ → Invoice Scheduler Pro → Details → Inspect views: service worker
   ```

2. **Check Alarms**
   ```javascript
   chrome.alarms.getAll().then(console.log)
   ```

3. **View Storage**
   ```javascript
   chrome.storage.local.get(null).then(console.log)
   ```

## 🔐 Security Considerations

1. **API Keys**: Store API keys securely in Chrome storage (encrypted)
2. **HTTPS Only**: All API endpoints must use HTTPS
3. **Permissions**: Extension requests minimal necessary permissions
4. **Data Privacy**: All data stored locally, never transmitted to third parties

## 📝 Permissions Explained

- **storage**: Save schedules and history locally
- **alarms**: Schedule recurring invoice sends
- **notifications**: Show success/failure notifications
- **host_permissions**: Make API requests to invoice endpoints

## 🐛 Troubleshooting

### Schedules Not Executing

1. Check if the schedule is enabled (toggle is on)
2. Verify Chrome is running at the scheduled time
3. Check service worker logs for errors
4. Ensure API endpoint is accessible

### API Errors

1. Verify endpoint URL is correct
2. Check API key is valid
3. Ensure API returns correct content type
4. Test endpoint with curl or Postman first

### Email Not Sending

1. Verify email service is configured
2. Check email service API credentials
3. Ensure attachment size is within limits
4. Review service worker logs for details

## 🚀 Future Enhancements

- [ ] Multiple recipient support
- [ ] Template system for email bodies
- [ ] CSV export for history
- [ ] Custom scheduling rules
- [ ] Retry failed sends automatically
- [ ] Email preview before sending
- [ ] Bulk schedule creation
- [ ] Integration with popular accounting software
- [ ] OAuth for email services
- [ ] Cloud sync across devices

## 📄 License

MIT License - feel free to use and modify for your needs

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For issues or questions:
- Open an issue on GitHub
- Email: support@yourcompany.com

## 🎯 Roadmap

**Version 1.1**
- Multi-language support
- Dark/light theme toggle
- Export/import schedules

**Version 1.2**
- Chrome sync storage
- Multiple file attachments
- Custom email templates

**Version 2.0**
- Team collaboration features
- Advanced analytics
- Webhook support

---

Made with ❤️ by Your Company
