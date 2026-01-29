# Gmail OAuth Setup Guide

This guide will walk you through setting up Gmail OAuth authentication for the Invoice Scheduler Pro extension.

## Overview

The extension uses Google's OAuth 2.0 and the Gmail API to send emails on your behalf. This requires:
1. Creating a Google Cloud Project
2. Enabling the Gmail API
3. Creating OAuth 2.0 credentials
4. Configuring the extension with your credentials

## Step 1: Create a Google Cloud Project

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/

2. **Create a New Project**
   - Click "Select a project" at the top
   - Click "New Project"
   - Enter project name: `Invoice Scheduler Extension`
   - Click "Create"

3. **Wait for Project Creation**
   - This usually takes a few seconds
   - You'll see a notification when it's ready

## Step 2: Enable Gmail API

1. **Open API Library**
   - In the left sidebar, go to "APIs & Services" → "Library"
   - Or visit: https://console.cloud.google.com/apis/library

2. **Search for Gmail API**
   - Type "Gmail API" in the search box
   - Click on "Gmail API" from the results

3. **Enable the API**
   - Click the "Enable" button
   - Wait for the API to be enabled

## Step 3: Configure OAuth Consent Screen

1. **Go to OAuth Consent Screen**
   - In the left sidebar: "APIs & Services" → "OAuth consent screen"
   - Or visit: https://console.cloud.google.com/apis/credentials/consent

2. **Choose User Type**
   - Select "External" (for testing with your own account)
   - Click "Create"

3. **Fill in App Information**
   - **App name**: `Invoice Scheduler Pro`
   - **User support email**: Your email address
   - **App logo**: (Optional) Upload an icon
   - **Developer contact**: Your email address

4. **Add Scopes**
   - Click "Add or Remove Scopes"
   - Search and add these scopes:
     - `https://www.googleapis.com/auth/gmail.send`
     - `https://www.googleapis.com/auth/userinfo.email`
   - Click "Update"
   - Click "Save and Continue"

5. **Add Test Users** (For External apps)
   - Click "Add Users"
   - Enter your Gmail address
   - Click "Add"
   - Click "Save and Continue"

6. **Review and Confirm**
   - Review your settings
   - Click "Back to Dashboard"

## Step 4: Create OAuth 2.0 Credentials

1. **Go to Credentials**
   - In the left sidebar: "APIs & Services" → "Credentials"
   - Or visit: https://console.cloud.google.com/apis/credentials

2. **Create OAuth Client ID**
   - Click "+ Create Credentials"
   - Select "OAuth client ID"

3. **Configure Application Type**
   - **Application type**: Select "Chrome Extension"
   - **Name**: `Invoice Scheduler Pro Extension`

4. **Get Extension ID**
   
   **First, you need to generate a stable Extension ID:**
   
   a. Load your unpacked extension in Chrome (`chrome://extensions/`)
   
   b. Copy the Extension ID (looks like: `abcdefghijklmnopqrstuvwxyzabcdef`)
   
   c. To make it permanent, you need to generate a key:
   
   ```bash
   # In your extension directory, run:
   openssl genrsa 2048 | openssl pkcs8 -topk8 -nocrypt -out key.pem
   
   # Then generate the public key:
   openssl rsa -in key.pem -pubout -outform DER | openssl base64 -A
   ```
   
   d. Add the public key to `manifest.json`:
   ```json
   {
     "key": "YOUR_PUBLIC_KEY_HERE"
   }
   ```

5. **Enter Application ID**
   - In the Google Cloud Console
   - **Application ID**: Enter your Extension ID (from step 4b)
   - Click "Create"

6. **Save Your Client ID**
   - Copy the **Client ID** (looks like: `123456789-abc123def456.apps.googleusercontent.com`)
   - You'll need this for the manifest.json

## Step 5: Update Extension Files

### Update manifest.json

1. Open `manifest.json` in your extension folder

2. Replace the placeholder with your actual Client ID:

```json
{
  "oauth2": {
    "client_id": "YOUR_ACTUAL_CLIENT_ID.apps.googleusercontent.com",
    "scopes": [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/userinfo.email"
    ]
  }
}
```

3. If you generated a key (Step 4), add it:

```json
{
  "key": "YOUR_PUBLIC_KEY_FROM_STEP_4"
}
```

### Example Complete manifest.json

```json
{
  "manifest_version": 3,
  "name": "Invoice Scheduler Pro",
  "version": "1.1.0",
  "description": "Automatically schedule and send recurring invoices via email with API integration",
  "permissions": [
    "storage",
    "alarms",
    "notifications",
    "identity"
  ],
  "host_permissions": [
    "https://*/*",
    "http://*/*"
  ],
  "oauth2": {
    "client_id": "123456789-abcdefghijk.apps.googleusercontent.com",
    "scopes": [
      "https://www.googleapis.com/auth/gmail.send",
      "https://www.googleapis.com/auth/userinfo.email"
    ]
  },
  "background": {
    "service_worker": "background.js"
  },
  "action": {
    "default_popup": "popup.html",
    "default_icon": {
      "16": "icons/icon16.png",
      "32": "icons/icon32.png",
      "48": "icons/icon48.png",
      "128": "icons/icon128.png"
    }
  },
  "icons": {
    "16": "icons/icon16.png",
    "32": "icons/icon32.png",
    "48": "icons/icon48.png",
    "128": "icons/icon128.png"
  },
  "key": "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA..."
}
```

## Step 6: Test the Extension

1. **Reload Extension**
   - Go to `chrome://extensions/`
   - Click the reload icon on your extension

2. **Open Extension Popup**
   - Click the extension icon in your toolbar

3. **Authenticate**
   - On first launch, you should see "Connect Gmail to Send Invoices" banner
   - Click "Sign in with Google"
   - Select your Google account
   - Grant permissions to the extension

4. **Verify Connection**
   - After authentication, you should see "GMAIL CONNECTED" in the header
   - The banner should disappear

5. **Send Test Email**
   - Click the settings icon (⚙️)
   - Click "Send Test" button
   - Check your email inbox for the test message

## Troubleshooting

### Error: "redirect_uri_mismatch"

**Problem**: The redirect URI doesn't match the one configured in Google Cloud Console.

**Solution**:
- Make sure your Extension ID is correct in Google Cloud Console
- The Extension ID should be the same as shown in `chrome://extensions/`
- Reload the extension after making changes

### Error: "access_denied"

**Problem**: You clicked "Cancel" or denied permissions.

**Solution**:
- Open the extension settings
- Click "Sign In" again
- Make sure to click "Allow" when prompted

### Error: "invalid_client"

**Problem**: The Client ID in manifest.json doesn't match the one in Google Cloud Console.

**Solution**:
- Double-check the Client ID in `manifest.json`
- Copy it exactly from Google Cloud Console
- Make sure there are no extra spaces or characters

### Gmail API Not Enabled

**Problem**: You forgot to enable the Gmail API.

**Solution**:
- Go to https://console.cloud.google.com/apis/library
- Search for "Gmail API"
- Click "Enable"

### "This app hasn't been verified"

**Problem**: Your app is in testing mode.

**Solution** (for personal use):
- Click "Advanced" on the warning screen
- Click "Go to Invoice Scheduler Pro (unsafe)"
- This is safe because it's your own extension

**Solution** (for public distribution):
- You need to submit your app for verification
- Go to OAuth consent screen in Google Cloud Console
- Click "Publish App"
- Follow the verification process (takes several days)

## Security Best Practices

1. **Never Share Your Key**
   - Keep your `key.pem` file private
   - Don't commit it to public repositories
   - Add `*.pem` to `.gitignore`

2. **Never Share Your Client ID** (if private)
   - For public extensions, the Client ID will be visible
   - This is normal and expected

3. **Limit Test Users**
   - Only add email addresses you trust
   - Remove test users when no longer needed

4. **Revoke Access If Needed**
   - Users can revoke access at: https://myaccount.google.com/permissions
   - Your extension: "Invoice Scheduler Pro"

5. **Monitor API Usage**
   - Check Google Cloud Console for API quota usage
   - Set up alerts for unusual activity

## Gmail API Quotas

Free tier limits (per day):
- **Sending quota**: 100 emails/day for free Gmail
- **Sending quota**: 2000 emails/day for Google Workspace
- **API calls**: 1 billion quota units/day (sending is 100 units per call)

If you need higher limits:
- Upgrade to Google Workspace
- Request quota increase in Google Cloud Console

## Publishing Your Extension

If you want to publish to Chrome Web Store:

1. **Complete OAuth Verification**
   - Submit your app for verification
   - Provide privacy policy
   - Provide terms of service
   - Provide demo video

2. **Chrome Web Store Requirements**
   - Pay one-time $5 developer fee
   - Fill out store listing
   - Upload screenshots
   - Submit for review

3. **Update OAuth Consent**
   - Change from "Testing" to "In Production"
   - Add all required scopes
   - Complete verification process

## Alternative: Using Service Account (Advanced)

For server-side automation, you can use a Service Account instead:

1. Create a Service Account in Google Cloud Console
2. Enable domain-wide delegation
3. Grant Gmail API access
4. Use JWT authentication instead of OAuth

This is more complex but allows for server-to-server communication without user interaction.

## Support

If you encounter issues:

1. Check the browser console for errors:
   - `chrome://extensions/` → Details → Inspect views: service worker

2. Check Google Cloud Console logs:
   - Go to "APIs & Services" → "Dashboard"
   - Look for error messages

3. Verify your configuration:
   - Extension ID matches in Google Cloud Console
   - Client ID is correct in manifest.json
   - Gmail API is enabled
   - OAuth scopes are correct

## Additional Resources

- [Chrome Identity API Documentation](https://developer.chrome.com/docs/extensions/reference/identity/)
- [Gmail API Documentation](https://developers.google.com/gmail/api/guides)
- [OAuth 2.0 for Chrome Extensions](https://developer.chrome.com/docs/extensions/mv3/tut_oauth/)
- [Google Cloud Console](https://console.cloud.google.com/)

---

**Congratulations!** You've successfully set up Gmail OAuth for your Invoice Scheduler Pro extension. You can now send automated invoices via Gmail! 🎉
