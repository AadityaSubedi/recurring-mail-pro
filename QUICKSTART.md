# Quick Start Guide

Get up and running with Invoice Scheduler Pro in 5 minutes!

## Prerequisites

- Google Chrome browser (version 88+)
- Basic understanding of APIs
- Access to an invoice generation API (or use our test endpoint)

## Step 1: Install the Extension (2 minutes)

### Option A: Load Unpacked (Development)

1. Download/clone this repository
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top-right)
4. Click "Load unpacked"
5. Select the `invoice-scheduler-extension` folder
6. Pin the extension icon to your toolbar

### Option B: Create Icons First

If you see icon errors, create placeholder icons:

```bash
cd icons

# On macOS/Linux with ImageMagick:
convert -size 128x128 -background "#3B82F6" \
        -fill white -gravity center \
        -font Arial-Bold -pointsize 60 \
        label:"IS" icon128.png

convert icon128.png -resize 48x48 icon48.png
convert icon128.png -resize 32x32 icon32.png
convert icon128.png -resize 16x16 icon16.png

# Or manually create simple colored PNG files of these sizes
```

## Step 2: Configure Your API (1 minute)

You need an API endpoint that generates invoices. Don't have one? Use our test endpoint!

### Test Endpoint

Use this free test endpoint to try the extension:
```
https://httpbin.org/response-headers?Content-Type=application/pdf
```

Note: This returns a dummy response. For real invoices, you'll need your own API.

### Your Own API

See `API_EXAMPLES.md` for implementation examples in:
- Node.js
- Python
- PHP

Your API must:
- Accept POST requests
- Return file as binary content
- Set correct Content-Type header

## Step 3: Create Your First Schedule (2 minutes)

1. **Click the extension icon**
   - You'll see the dashboard

2. **Click the blue + button**
   - Opens the "Create Schedule" form

3. **Fill in Email Details:**
   ```
   Recipient Email: your-email@example.com
   Subject: Test Invoice - January 2024
   Message: Please find your invoice attached.
   ```

4. **Set Frequency:**
   - Click "Daily" for testing (will send every day)
   - Set send time to 1 minute from now

5. **Configure API Settings:**
   ```
   Endpoint URL: https://your-api.com/v1/invoices
   File Format: PDF Document (.pdf)
   API Key: (leave empty if not needed)
   Schedule Name: Test Schedule
   ```

6. **Click "Save Schedule"**
   - Schedule is now active!
   - Check the dashboard to see it listed

## Step 4: Test the Schedule

### Quick Test (1 minute wait)

1. Create a schedule with send time = current time + 1 minute
2. Wait 1 minute
3. Check Chrome notifications for success/failure
4. View "History" to see the execution log

### View Service Worker Logs

1. Go to `chrome://extensions/`
2. Find "Invoice Scheduler Pro"
3. Click "Details"
4. Click "Inspect views: service worker"
5. Check Console tab for logs

## Common First-Time Issues

### ❌ "Schedule not executing"

**Solution:** 
- Ensure Chrome is running at scheduled time
- Check if schedule toggle is ON (white/blue)
- Verify service worker is running

### ❌ "API endpoint not responding"

**Solution:**
- Test endpoint with curl first:
  ```bash
  curl -X POST https://your-api.com/v1/invoices \
    -H "Content-Type: application/json" \
    -d '{"recipient":"test@example.com","invoiceNumber":"123","date":"2024-01-28T10:00:00.000Z","format":"pdf"}'
  ```
- Check API key is correct
- Ensure HTTPS is used (not HTTP)

### ❌ "Email not sending"

**Solution:**
- Email functionality requires additional setup
- See `README.md` section "Email Service Integration"
- Configure SendGrid, Mailgun, or your own backend

### ❌ "Icons not showing"

**Solution:**
- Create icon files (see Step 1, Option B)
- Or download icons from: [link-to-icons]

## Next Steps

✅ **You're all set!** Here's what to do next:

1. **Create Real Schedules**
   - Set up monthly invoices for clients
   - Configure weekly reports
   - Automate recurring billing

2. **Customize**
   - Edit email templates
   - Adjust frequencies
   - Configure API keys

3. **Monitor**
   - Check "View History" regularly
   - Review success/failure rates
   - Watch stats on dashboard

4. **Integrate Email**
   - Set up SendGrid (recommended)
   - Or use Mailgun
   - Or build custom backend
   - See `README.md` for full guide

## Useful Commands

### Check Alarms
```javascript
// In service worker console
chrome.alarms.getAll().then(console.log)
```

### Check Storage
```javascript
// In service worker console
chrome.storage.local.get(null).then(console.log)
```

### Clear All Data
```javascript
// In service worker console (CAUTION: Deletes everything)
chrome.storage.local.clear()
```

### Test API Call
```javascript
// In service worker console
fetch('https://your-api.com/v1/invoices', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    recipient: 'test@example.com',
    invoiceNumber: '123',
    date: new Date().toISOString(),
    format: 'pdf'
  })
}).then(r => r.blob()).then(console.log)
```

## Sample Schedule Configurations

### Monthly Client Invoice
```
Name: Acme Corp Monthly Invoice
Recipient: accounting@acmecorp.com
Subject: Monthly Services Invoice - [Month] [Year]
Frequency: Monthly
Send Time: 09:00 (9 AM)
API Endpoint: https://your-api.com/v1/invoices
```

### Weekly Report
```
Name: Weekly Sales Report
Recipient: sales@yourcompany.com
Subject: Weekly Sales Summary
Frequency: Weekly
Send Time: 17:00 (5 PM, every Monday)
API Endpoint: https://your-api.com/v1/reports
```

### Daily Backup
```
Name: Daily Database Backup
Recipient: it@yourcompany.com
Subject: Daily Backup Report
Frequency: Daily
Send Time: 02:00 (2 AM)
API Endpoint: https://your-api.com/v1/backups
```

## Tips for Success

💡 **Start with daily frequency** for testing (easier to verify)

💡 **Use your own email** as recipient initially (to test delivery)

💡 **Test API endpoint separately** before adding to extension

💡 **Keep service worker console open** during testing

💡 **Create test schedules** before production ones

💡 **Check history regularly** to catch failures early

💡 **Set reminders** to update API keys before expiration

## Getting Help

- 📖 Read the full [README.md](README.md)
- 🔧 Check [API_EXAMPLES.md](API_EXAMPLES.md) for API setup
- 🤝 See [CONTRIBUTING.md](CONTRIBUTING.md) to contribute
- 🐛 Report bugs on GitHub Issues
- 💬 Join our Discord (link)
- 📧 Email: support@yourcompany.com

## What's Next?

Once you're comfortable with basics:

1. **Advanced Scheduling**
   - Custom recurring patterns
   - Multiple recipients
   - Conditional sending

2. **Email Templates**
   - Dynamic content
   - HTML emails
   - Personalization

3. **Analytics**
   - Track open rates
   - Monitor delivery success
   - Generate reports

4. **Integrations**
   - Connect to accounting software
   - Sync with CRM
   - Webhook notifications

---

**Need help?** Don't hesitate to ask! We're here to help you succeed.

**Ready to build something amazing?** Let's go! 🚀
