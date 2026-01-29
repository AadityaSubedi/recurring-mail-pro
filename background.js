// Import Gmail modules
importScripts('gmail-auth.js', 'gmail-service.js');

// Storage keys
const STORAGE_KEYS = {
  SCHEDULES: 'schedules',
  HISTORY: 'history',
  STATS: 'stats'
};

// Listen for alarm events
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log('Alarm triggered:', alarm.name);
  
  if (alarm.name.startsWith('schedule_')) {
    const scheduleId = alarm.name.replace('schedule_', '');
    await executeSchedule(scheduleId);
  }
});

// Execute a schedule
async function executeSchedule(scheduleId) {
  try {
    // Load schedules
    const result = await chrome.storage.local.get([STORAGE_KEYS.SCHEDULES]);
    const schedules = result[STORAGE_KEYS.SCHEDULES] || [];
    
    const schedule = schedules.find(s => s.id === scheduleId);
    
    if (!schedule || !schedule.enabled) {
      console.log('Schedule not found or disabled:', scheduleId);
      return;
    }
    
    console.log('Executing schedule:', schedule.name);
    
    // Step 1: Fetch invoice from API
    const invoiceData = await fetchInvoice(schedule);
    
    if (!invoiceData.success) {
      await logExecution(schedule, 'failed', invoiceData.error);
      showNotification('Invoice Generation Failed', `Failed to generate invoice for ${schedule.name}`, 'error');
      return;
    }
    
    // Step 2: Send email with attachment
    const emailResult = await sendEmail(schedule, invoiceData.file);
    
    if (emailResult.success) {
      await logExecution(schedule, 'success', `Sent to ${schedule.recipient}`);
      await updateStats('sent');
      showNotification('Invoice Sent', `Invoice sent successfully to ${schedule.recipient}`);
    } else {
      await logExecution(schedule, 'failed', emailResult.error);
      showNotification('Email Send Failed', `Failed to send invoice to ${schedule.recipient}`, 'error');
    }
    
    // Notify popup to refresh
    chrome.runtime.sendMessage({ type: 'scheduleExecuted', scheduleId });


    // Re-schedule the next alarm for recurring schedules
    if (schedule.frequency !== 'one-time') {
      //  Update next sends time 
      schedule.nextSend = calculateNextSend(schedule.frequency, schedule.sendTime);
      await createAlarm(schedule);
    }
    
  } catch (error) {
    console.error('Error executing schedule:', error);
    showNotification('Execution Error', error.message, 'error');
  }
}

// Fetch invoice from API
async function fetchInvoice(schedule) {
  try {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (schedule.apiKey) {
      headers['Authorization'] = `Bearer ${schedule.apiKey}`;
    }
    
    // Generate invoice number
    const invoiceNumber = generateInvoiceNumber();
    
    console.log(`payload: ${JSON.stringify({
        ...schedule.apiPayload,
        date: new Date().toDateString(),
      })}`
    );

    console.log({
        ...schedule.apiPayload,
        date: new Date().toDateString(),
      });

    const response = await fetch(schedule.apiEndpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        ...schedule.apiPayload,
        date: new Date().toDateString(),
      })
    });


    
    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }
    
    // Get file content
    const blob = await response.blob();
    
    // Convert to base64
    const base64 = await blobToBase64(blob);
    
    return {
      success: true,
      file: {
        name: `invoice_${invoiceNumber}.pdf`,
        content: base64,
        type: blob.type || getMimeType('pdf')
      }
    };
    
  } catch (error) {
    console.error('Error fetching invoice:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Send email with attachment using Gmail API
async function sendEmail(schedule, file) {
  try {
    console.log('Sending email via Gmail API:', {
      to: schedule.recipient,
      subject: schedule.subject,
      attachmentName: file.name
    });

    // Check if authenticated
    const isAuthenticated = await gmailAuth.isAuthenticated();
    if (!isAuthenticated) {
      throw new Error('Gmail not authenticated. Please sign in from the extension.');
    }

    // Send email using Gmail service
    const result = await gmailService.sendEmail({
      to: schedule.recipient,
      subject: schedule.subject,
      body: schedule.message,
      attachment: {
        filename: file.name,
        content: file.content,
        mimeType: file.type
      }
    });

    if (!result.success) {
      throw new Error(result.error);
    }

    console.log('Email sent successfully via Gmail. Message ID:', result.messageId);
    return { success: true, messageId: result.messageId };

  } catch (error) {
    console.error('Error sending email:', error);
    
    // If auth error, try to re-authenticate
    if (error.message.includes('not authenticated') || error.message.includes('Token expired')) {
      console.log('Attempting to re-authenticate...');
      try {
        await gmailAuth.authenticate();
        // Retry sending
        return await sendEmail(schedule, file);
      } catch (authError) {
        console.error('Re-authentication failed:', authError);
      }
    }
    
    return {
      success: false,
      error: error.message
    };
  }
}

// Log execution to history
async function logExecution(schedule, status, description) {
  try {
    const result = await chrome.storage.local.get([STORAGE_KEYS.HISTORY]);
    const history = result[STORAGE_KEYS.HISTORY] || [];
    
    history.unshift({
      id: generateId(),
      scheduleId: schedule.id,
      recipient: schedule.recipient,
      status,
      description,
      timestamp: Date.now(),
      invoiceNumber: generateInvoiceNumber()
    });
    
    // Keep only last 100 entries
    if (history.length > 100) {
      history.splice(100);
    }
    
    await chrome.storage.local.set({ [STORAGE_KEYS.HISTORY]: history });
    
  } catch (error) {
    console.error('Error logging execution:', error);
  }
}

// Update stats
async function updateStats(field) {
  try {
    const result = await chrome.storage.local.get([STORAGE_KEYS.STATS]);
    const stats = result[STORAGE_KEYS.STATS] || { active: 0, sent: 0 };
    
    stats[field] = (stats[field] || 0) + 1;
    
    await chrome.storage.local.set({ [STORAGE_KEYS.STATS]: stats });
    
  } catch (error) {
    console.error('Error updating stats:', error);
  }
}

// Helper functions
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function getMimeType(format) {
  const mimeTypes = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    csv: 'text/csv'
  };
  return mimeTypes[format] || 'application/octet-stream';
}

function generateInvoiceNumber() {
  const date = new Date();
  const year = date.getFullYear().toString().substr(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${year}${month}${random}`;
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function showNotification(title, message, type = 'success') {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: `icons/icon128.png`,
    title,
    message,
    priority: type === 'error' ? 2 : 1
  });
}

// Initialize extension
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Extension installed:', details.reason);
  
  if (details.reason === 'install') {
    // First time installation
    await chrome.storage.local.set({
      [STORAGE_KEYS.SCHEDULES]: [],
      [STORAGE_KEYS.HISTORY]: [],
      [STORAGE_KEYS.STATS]: { active: 0, sent: 0 }
    });
    
    // Trigger Gmail authentication on first install
    console.log('First install - initiating Gmail authentication...');
    try {
      await gmailAuth.authenticate();
      showNotification(
        'Welcome to Invoice Scheduler Pro!',
        'Gmail connected successfully! Create your first schedule to get started.'
      );
    } catch (error) {
      console.error('Initial authentication failed:', error);
      showNotification(
        'Welcome to Invoice Scheduler Pro!',
        'Please sign in with Gmail from the extension to start sending invoices.',
        'error'
      );
    }
  } else if (details.reason === 'update') {
    // Extension updated
    console.log('Extension updated to version:', chrome.runtime.getManifest().version);
    
    // Initialize Gmail auth if not already done
    await gmailAuth.initialize();
  }
  
  // Restore alarms for active schedules
  await restoreAlarms();
});

// Restore alarms after browser restart
async function restoreAlarms() {
  try {
    const result = await chrome.storage.local.get([STORAGE_KEYS.SCHEDULES]);
    const schedules = result[STORAGE_KEYS.SCHEDULES] || [];
    
    for (const schedule of schedules) {
      if (schedule.enabled) {
        await createAlarm(schedule);
      }
    }
    
    console.log('Alarms restored for', schedules.filter(s => s.enabled).length, 'active schedules');
  } catch (error) {
    console.error('Error restoring alarms:', error);
  }
}

// Create alarm for schedule
async function createAlarm(schedule) {
  const alarmName = `schedule_${schedule.id}`;
  
  // Clear existing alarm
  await chrome.alarms.clear(alarmName);
  
  // Calculate when to trigger
  const nextSend = calculateNextSendTimestamp(schedule.frequency, schedule.sendTime);
  
  await chrome.alarms.create(alarmName, {
    when: nextSend,
    periodInMinutes: getAlarmPeriod(schedule.frequency)
  });
  
  console.log('Alarm created:', alarmName, 'Next send:', new Date(nextSend));
}

// Calculate next send timestamp
function calculateNextSendTimestamp(frequency, sendTime) {
  const [hours, minutes] = sendTime.split(':');
  
  let next = new Date();
  next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  
  const now = Date.now();
  
  switch (frequency) {
    case 'daily':
      if (next.getTime() <= now) {
        next.setDate(next.getDate() + 1);
      }
      return next.getTime();
    case 'weekly':
      // Set to next Monday
      next.setDate(next.getDate() + ((1 + 7 - next.getDay()) % 7 || 7));
      if (next.getTime() <= now) {
        next.setDate(next.getDate() + 7);
      }
      return next.getTime();
    case 'monthly':
      // Set to 27th of next month
      next.setDate(27);
      next.setMonth(next.getMonth() + 1);
      if (next.getTime() <= now) {
        next.setMonth(next.getMonth() + 1);
      }
      return next.getTime();
    default:
      // For testing, trigger in 1 minute
      return now + 60000;
  }
}

// Get alarm period in minutes
function getAlarmPeriod(frequency) {
  switch (frequency) {
    case 'daily':
      return 24 * 60; // 1 day
    case 'weekly':
      return 7 * 24 * 60; // 7 days
    case 'monthly':
      return 30 * 24 * 60; // 30 days (approximate)
    default:
      return null;
  }
}

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes[STORAGE_KEYS.SCHEDULES]) {
    console.log('Schedules changed, updating alarms...');
    restoreAlarms();
  }
});

// Keep service worker alive and initialize Gmail auth
chrome.runtime.onStartup.addListener(async () => {
  console.log('Browser started, initializing...');
  
  // Initialize Gmail authentication
  await gmailAuth.initialize();
  
  // Restore alarms
  await restoreAlarms();
});

// Handle messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'authenticateGmail') {
    gmailAuth.authenticate()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
  
  if (message.action === 'signOutGmail') {
    gmailAuth.signOut()
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (message.action === 'getGmailStatus') {
    Promise.all([
      gmailAuth.isAuthenticated(),
      gmailAuth.getEmail()
    ]).then(([isAuth, email]) => {
      sendResponse({ isAuthenticated: isAuth, email });
    });
    return true;
  }
  
  if (message.action === 'sendTestEmail') {
    gmailService.sendTestEmail(message.recipientEmail)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});
