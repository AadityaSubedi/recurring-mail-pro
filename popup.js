// Storage keys
const STORAGE_KEYS = {
  SCHEDULES: 'schedules',
  HISTORY: 'history',
  STATS: 'stats',
  API_CONFIG: 'apiConfig'
};

// State management
let schedules = [];
let history = [];
let stats = { active: 0, sent: 0 };
let gmailStatus = { isAuthenticated: false, email: null };

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
  await loadData();
  await checkGmailStatus();
  renderDashboard();
  setupEventListeners();
});

// Load data from storage
async function loadData() {
  try {
    const result = await chrome.storage.local.get([
      STORAGE_KEYS.SCHEDULES,
      STORAGE_KEYS.HISTORY,
      STORAGE_KEYS.STATS
    ]);

    schedules = result[STORAGE_KEYS.SCHEDULES] || [];
    history = result[STORAGE_KEYS.HISTORY] || [];
    stats = result[STORAGE_KEYS.STATS] || { active: 0, sent: 0 };

    // Update active count
    stats.active = schedules.filter(s => s.enabled).length;
  } catch (error) {
    console.error('Error loading data:', error);
  }
}

// Save data to storage
async function saveData() {
  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.SCHEDULES]: schedules,
      [STORAGE_KEYS.HISTORY]: history,
      [STORAGE_KEYS.STATS]: stats
    });
  } catch (error) {
    console.error('Error saving data:', error);
  }
}

// Check Gmail authentication status
async function checkGmailStatus() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getGmailStatus' });
    gmailStatus = response;
    updateGmailStatusUI();
  } catch (error) {
    console.error('Error checking Gmail status:', error);
    gmailStatus = { isAuthenticated: false, email: null };
    updateGmailStatusUI();
  }
}

// Update Gmail status UI
function updateGmailStatusUI() {
  const statusElement = document.getElementById('gmailStatus');
  const statusDot = statusElement.querySelector('.status-dot');
  const statusText = statusElement.querySelector('.status-text');
  const authBanner = document.getElementById('gmailAuthBanner');
  
  if (gmailStatus.isAuthenticated) {
    statusElement.className = 'api-status connected';
    statusText.textContent = 'GMAIL CONNECTED';
    authBanner.style.display = 'none';
  } else {
    statusElement.className = 'api-status disconnected';
    statusText.textContent = 'GMAIL NOT CONNECTED';
    authBanner.style.display = 'flex';
  }
}

// Authenticate with Gmail
async function authenticateGmail() {
  try {
    const statusElement = document.getElementById('gmailStatus');
    statusElement.className = 'api-status checking';
    statusElement.querySelector('.status-text').textContent = 'CONNECTING...';
    
    const response = await chrome.runtime.sendMessage({ action: 'authenticateGmail' });
    
    if (response.success) {
      await checkGmailStatus();
      showNotification('Success', 'Gmail connected successfully!');
    } else {
      throw new Error(response.error);
    }
  } catch (error) {
    console.error('Gmail authentication error:', error);
    showNotification('Error', 'Failed to connect Gmail: ' + error.message, 'error');
    updateGmailStatusUI();
  }
}

// Sign out from Gmail
async function signOutGmail() {
  try {
    const confirmed = confirm('Are you sure you want to sign out from Gmail? Scheduled emails will not be sent until you sign in again.');
    if (!confirmed) return;
    
    const response = await chrome.runtime.sendMessage({ action: 'signOutGmail' });
    
    if (response.success) {
      gmailStatus = { isAuthenticated: false, email: null };
      updateGmailStatusUI();
      updateSettingsGmailUI();
      showNotification('Success', 'Signed out from Gmail');
    }
  } catch (error) {
    console.error('Sign out error:', error);
    showNotification('Error', 'Failed to sign out: ' + error.message, 'error');
  }
}

// Send test email
async function sendTestEmail() {
  try {
    if (!gmailStatus.isAuthenticated) {
      showNotification('Error', 'Please connect Gmail first', 'error');
      return;
    }
    
    showNotification('Sending', 'Sending test email...');
    
    const response = await chrome.runtime.sendMessage({ 
      action: 'sendTestEmail',
      recipientEmail: gmailStatus.email 
    });
    
    if (response.success) {
      showNotification('Success', 'Test email sent! Check your inbox.');
    } else {
      throw new Error(response.error);
    }
  } catch (error) {
    console.error('Test email error:', error);
    showNotification('Error', 'Failed to send test email: ' + error.message, 'error');
  }
}

// Update settings Gmail UI
function updateSettingsGmailUI() {
  const emailElement = document.getElementById('gmailAccountEmail');
  const signInBtn = document.getElementById('signInGmailBtn');
  const signOutBtn = document.getElementById('signOutGmailBtn');
  
  if (gmailStatus.isAuthenticated && gmailStatus.email) {
    emailElement.textContent = gmailStatus.email;
    signInBtn.style.display = 'none';
    signOutBtn.style.display = 'block';
  } else {
    emailElement.textContent = 'Not connected';
    signInBtn.style.display = 'block';
    signOutBtn.style.display = 'none';
  }
}

// Render dashboard
function renderDashboard() {
  // Update stats
  document.getElementById('activeCount').textContent = stats.active;
  document.getElementById('sentCount').textContent = stats.sent;

  // Render schedules
  const schedulesList = document.getElementById('schedulesList');
  
  if (schedules.length === 0) {
    schedulesList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
          <line x1="16" y1="2" x2="16" y2="6"/>
          <line x1="8" y1="2" x2="8" y2="6"/>
          <line x1="3" y1="10" x2="21" y2="10"/>
        </svg>
        <h3>No schedules yet</h3>
        <p>Create your first recurring invoice schedule</p>
      </div>
    `;
    return;
  }

  schedulesList.innerHTML = schedules.map((schedule, index) => `
    <div class="schedule-item" data-index="${index}">
      <div class="schedule-icon">
        ${getScheduleIcon(schedule.type)}
      </div>
      <div class="schedule-info">
        <div class="schedule-name">${schedule.name}</div>
        <div class="schedule-details">
          <span class="schedule-frequency">${schedule.frequency.toUpperCase()}</span>
          <span>${schedule.nextSend || 'Not scheduled'}</span>
        </div>
      </div>
      <div class="schedule-toggle ${schedule.enabled ? 'active' : ''}" data-index="${index}"></div>
    </div>
  `).join('');

  // Add toggle listeners
  document.querySelectorAll('.schedule-toggle').forEach(toggle => {
    toggle.addEventListener('click', handleToggleSchedule);
  });

  // Add edit listeners
  document.querySelectorAll('.schedule-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (!e.target.classList.contains('schedule-toggle')) {
        handleEditSchedule(e);
      }
    });
  });
}

// Get schedule icon based on type
function getScheduleIcon(type) {
  const icons = {
    invoice: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="16" y1="13" x2="8" y2="13"/>
      <line x1="16" y1="17" x2="8" y2="17"/>
      <polyline points="10 9 9 9 8 9"/>
    </svg>`,
    email: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>`,
    report: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/>
      <line x1="12" y1="18" x2="12" y2="12"/>
      <line x1="9" y1="15" x2="15" y2="15"/>
    </svg>`,
    payment: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2"/>
      <line x1="1" y1="10" x2="23" y2="10"/>
    </svg>`
  };
  return icons[type] || icons.invoice;
}

// Setup event listeners
function setupEventListeners() {
  // Add schedule button
  document.getElementById('addScheduleBtn').addEventListener('click', () => {
    openCreateModal();
  });

  // View history button
  document.getElementById('viewHistoryBtn').addEventListener('click', () => {
    openHistoryModal();
  });

  // Create modal - back button
  document.getElementById('backBtn').addEventListener('click', () => {
    closeCreateModal();
  });

  // History modal - back button
  document.getElementById('historyBackBtn').addEventListener('click', () => {
    closeHistoryModal();
  });

  // Save schedule button
  document.getElementById('saveScheduleBtn').addEventListener('click', () => {
    handleSaveSchedule();
  });

  // Frequency tabs
  document.querySelectorAll('.freq-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      document.querySelectorAll('.freq-tab').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      updateScheduleInfo();
    });
  });

  // Time picker
  document.getElementById('sendTime').addEventListener('change', () => {
    updateScheduleInfo();
  });

  // Filter tabs
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', (e) => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      e.target.classList.add('active');
      renderHistory(e.target.dataset.filter);
    });
  });

  // Search history
  document.getElementById('searchHistory').addEventListener('input', (e) => {
    filterHistory(e.target.value);
  });

  // Gmail authentication
  document.getElementById('connectGmailBtn').addEventListener('click', () => {
    authenticateGmail();
  });

  // Settings button
  document.getElementById('settingsBtn').addEventListener('click', () => {
    updateSettingsGmailUI();
    document.getElementById('settingsModal').classList.add('active');
  });

  // Settings modal - back button
  document.getElementById('settingsBackBtn').addEventListener('click', () => {
    document.getElementById('settingsModal').classList.remove('active');
  });

  // Sign in Gmail from settings
  document.getElementById('signInGmailBtn').addEventListener('click', () => {
    authenticateGmail();
  });

  // Sign out Gmail
  document.getElementById('signOutGmailBtn').addEventListener('click', () => {
    signOutGmail();
  });

  // Send test email
  document.getElementById('sendTestEmailBtn').addEventListener('click', () => {
    sendTestEmail();
  });

  // Clear history
  document.getElementById('clearHistoryBtn').addEventListener('click', async () => {
    const confirmed = confirm('Are you sure you want to clear all history? This cannot be undone.');
    if (confirmed) {
      history = [];
      await saveData();
      showNotification('Success', 'History cleared');
      if (document.getElementById('historyModal').classList.contains('active')) {
        renderHistory('all');
      }
    }
  });

  // Export data
  document.getElementById('exportDataBtn').addEventListener('click', () => {
    const data = {
      schedules,
      history,
      stats,
      exportDate: new Date().toISOString()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-scheduler-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('Success', 'Data exported successfully');
  });
}

// Handle toggle schedule
async function handleToggleSchedule(e) {
  e.stopPropagation();
  const index = parseInt(e.target.dataset.index);
  schedules[index].enabled = !schedules[index].enabled;
  
  // Update active count
  stats.active = schedules.filter(s => s.enabled).length;
  
  // Update alarm
  if (schedules[index].enabled) {
    await createAlarm(schedules[index]);
  } else {
    await chrome.alarms.clear(`schedule_${schedules[index].id}`);
  }
  
  await saveData();
  renderDashboard();
  
  // Show notification
  showNotification(
    schedules[index].enabled ? 'Schedule activated' : 'Schedule deactivated',
    schedules[index].name
  );
}

// Handle edit schedule
function handleEditSchedule(e) {
  const index = parseInt(e.currentTarget.dataset.index);
  const schedule = schedules[index];
  
  // Populate form
  document.getElementById('recipientEmail').value = schedule.recipient;
  document.getElementById('subject').value = schedule.subject;
  document.getElementById('messageBody').value = schedule.message;
  document.getElementById('endpointUrl').value = schedule.apiEndpoint;
  document.getElementById('apiPayload').value = JSON.stringify(schedule.apiPayload, null, 2);
  document.getElementById('scheduleName').value = schedule.name;
  document.getElementById('sendTime').value = schedule.sendTime;
  
  if (schedule.apiKey) {
    document.getElementById('apiKey').value = schedule.apiKey;
  }
  
  // Set frequency
  document.querySelectorAll('.freq-tab').forEach(tab => {
    tab.classList.remove('active');
    if (tab.dataset.freq === schedule.frequency) {
      tab.classList.add('active');
    }
  });
  
  // Store editing index
  document.getElementById('saveScheduleBtn').dataset.editIndex = index;
  
  openCreateModal();
}

// Open create modal
function openCreateModal() {
  document.getElementById('createModal').classList.add('active');
}

// Close create modal
function closeCreateModal() {
  document.getElementById('createModal').classList.remove('active');
  resetForm();
}

// Open history modal
function openHistoryModal() {
  document.getElementById('historyModal').classList.add('active');
  renderHistory('all');
}

// Close history modal
function closeHistoryModal() {
  document.getElementById('historyModal').classList.remove('active');
}

// Reset form
function resetForm() {
  document.getElementById('recipientEmail').value = '';
  document.getElementById('subject').value = '';
  document.getElementById('messageBody').value = '';
  document.getElementById('endpointUrl').value = '';
  document.getElementById('apiPayload').value = '';
  document.getElementById('apiKey').value = '';
  document.getElementById('scheduleName').value = '';
  document.getElementById('sendTime').value = '09:00';
  
  document.querySelectorAll('.freq-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  document.querySelector('.freq-tab[data-freq="monthly"]').classList.add('active');
  
  delete document.getElementById('saveScheduleBtn').dataset.editIndex;
  updateScheduleInfo();
}

// Update schedule info text
function updateScheduleInfo() {
  const frequency = document.querySelector('.freq-tab.active').dataset.freq;
  const time = document.getElementById('sendTime').value;
  const infoText = document.getElementById('scheduleInfo');
  
  const timeStr = formatTime(time);
  
  switch (frequency) {
    case 'daily':
      infoText.textContent = `Scheduled for ${timeStr}(local time) everyday`;
      break;
    case 'weekly':
      infoText.textContent = `Scheduled for ${timeStr}(local time) every Monday`;
      break;
    case 'monthly':
      infoText.textContent = `Scheduled for ${timeStr}(local time) on the 27th of each month`;
      break;
    case 'custom':
      infoText.textContent = `Custom schedule - configure in advanced settings`;
      break;
  }
}

// Format time
function formatTime(time) {
  const [hours, minutes] = time.split(':');
  const hour = parseInt(hours);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const displayHour = hour % 12 || 12;
  return `${displayHour}:${minutes} ${ampm}`;
}

// Handle save schedule
async function handleSaveSchedule() {
  const recipient = document.getElementById('recipientEmail').value.trim();
  const subject = document.getElementById('subject').value.trim();
  const message = document.getElementById('messageBody').value.trim();
  const apiEndpoint = document.getElementById('endpointUrl').value.trim();
  const apiPayload = JSON.parse(document.getElementById('apiPayload').value.trim() || '{}');
  const apiKey = document.getElementById('apiKey').value.trim();
  const name = document.getElementById('scheduleName').value.trim();
  const sendTime = document.getElementById('sendTime').value;
  const frequency = document.querySelector('.freq-tab.active').dataset.freq;
  
  // Validation
  if (!recipient || !subject || !message || !apiEndpoint || !name) {
    showNotification('Error', 'Please fill in all required fields', 'error');
    return;
  }
  
  if (!isValidEmail(recipient)) {
    showNotification('Error', 'Please enter a valid email address', 'error');
    return;
  }
  
  if (!isValidUrl(apiEndpoint)) {
    showNotification('Error', 'Please enter a valid API endpoint URL', 'error');
    return;
  }
  
  // Check if editing
  const editIndex = document.getElementById('saveScheduleBtn').dataset.editIndex;
  
  const schedule = {
    id: editIndex !== undefined ? schedules[editIndex].id : generateId(),
    name,
    recipient,
    subject,
    message,
    apiEndpoint,
    apiPayload: apiPayload,
    apiKey,
    sendTime,
    frequency,
    enabled: true,
    type: 'invoice',
    nextSend: calculateNextSend(frequency, sendTime),
    created: editIndex !== undefined ? schedules[editIndex].created : Date.now(),
    updated: Date.now()
  };
  
  if (editIndex !== undefined) {
    schedules[editIndex] = schedule;
    showNotification('Success', 'Schedule updated successfully');
  } else {
    schedules.push(schedule);
    stats.active++;
    showNotification('Success', 'Schedule created successfully');
  }
  
  // Create alarm
  await createAlarm(schedule);
  
  await saveData();
  closeCreateModal();
  renderDashboard();
}

// Create alarm for schedule
async function createAlarm(schedule) {
  const alarmName = `schedule_${schedule.id}`;
  
  // Clear existing alarm
  await chrome.alarms.clear(alarmName);
  
  if (!schedule.enabled) return;
  
  // Calculate when to trigger
  const nextSend = calculateNextSendTimestamp(schedule.frequency, schedule.sendTime);
  
  await chrome.alarms.create(alarmName, {
    when: nextSend,
    periodInMinutes: getAlarmPeriod(schedule.frequency)
  });
}

// Calculate next send time
function calculateNextSend(frequency, sendTime) {
  const now = new Date();
  const [hours, minutes] = sendTime.split(':');
  
  let next = new Date();
  next.setHours(parseInt(hours), parseInt(minutes), 0, 0);
  
  switch (frequency) {
    case 'daily':
      if (next <= now) {
        next.setDate(next.getDate() + 1);
      }
      return `Sends in ${getTimeUntil(next)}`;
    case 'weekly':
      next.setDate(next.getDate() + ((1 + 7 - next.getDay()) % 7 || 7));
      if (next <= now) {
        next.setDate(next.getDate() + 7);
      }
      return `Next: ${formatDate(next)}`;
    case 'monthly':
      next.setDate(27);
      next.setMonth(next.getMonth() + 1);
      if (next <= now) {
        next.setMonth(next.getMonth() + 1);
      }
      return `Next: ${formatDate(next)}`;
    case 'custom':
      return 'Custom schedule';
    default:
      return 'Not scheduled';
  }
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
      next.setDate(next.getDate() + ((1 + 7 - next.getDay()) % 7 || 7));
      if (next.getTime() <= now) {
        next.setDate(next.getDate() + 7);
      }
      return next.getTime();
    case 'monthly':
      next.setDate(27);
      next.setMonth(next.getMonth() + 1);
      if (next.getTime() <= now) {
        next.setMonth(next.getMonth() + 1);
      }
      return next.getTime();
    default:
      return now + 60000; // 1 minute from now for testing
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

// Get time until
function getTimeUntil(date) {
  const now = new Date();
  const diff = date - now;
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  
  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  return `${hours}h ${Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))}m`;
}

// Format date
function formatDate(date) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

// Render history
function renderHistory(filter = 'all') {
  const historyList = document.getElementById('historyList');
  
  let filteredHistory = history;
  if (filter !== 'all') {
    filteredHistory = history.filter(h => h.status === filter);
  }
  
  if (filteredHistory.length === 0) {
    historyList.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        <h3>No history yet</h3>
        <p>Sent invoices will appear here</p>
      </div>
    `;
    return;
  }
  
  // Group by date
  const grouped = groupByDate(filteredHistory);
  
  historyList.innerHTML = Object.entries(grouped).map(([date, items]) => `
    <div class="history-section">
      <div class="history-date">${date}</div>
      ${items.map(item => `
        <div class="history-item">
          <div class="history-status ${item.status}">
            ${item.status === 'success' ? `
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            ` : `
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
            `}
          </div>
          <div class="history-details">
            <div class="history-email">${item.recipient}</div>
            <div class="history-meta">${formatHistoryTime(item.timestamp)} • ${item.description}</div>
            <div class="history-actions">
              <a href="#" class="history-action">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                View Invoice
              </a>
              ${item.status === 'failed' ? `
                <a href="#" class="history-action">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" y1="15" x2="12" y2="3"/>
                  </svg>
                  View Error Log
                </a>
                <a href="#" class="history-action">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="23 4 23 10 17 10"/>
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                  </svg>
                  Retry
                </a>
              ` : ''}
            </div>
          </div>
          <div class="history-badge ${item.status}">${item.status.toUpperCase()}</div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

// Group history by date
function groupByDate(history) {
  const groups = {};
  const today = new Date().setHours(0, 0, 0, 0);
  const yesterday = new Date(today - 86400000).setHours(0, 0, 0, 0);
  
  history.forEach(item => {
    const itemDate = new Date(item.timestamp).setHours(0, 0, 0, 0);
    let label;
    
    if (itemDate === today) {
      label = 'TODAY';
    } else if (itemDate === yesterday) {
      label = 'YESTERDAY';
    } else {
      label = new Date(itemDate).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      }).toUpperCase();
    }
    
    if (!groups[label]) {
      groups[label] = [];
    }
    groups[label].push(item);
  });
  
  return groups;
}

// Format history time
function formatHistoryTime(timestamp) {
  const date = new Date(timestamp);
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  return `${displayHours.toString().padStart(2, '0')}:${minutes} ${ampm}`;
}

// Filter history
function filterHistory(query) {
  const filtered = history.filter(h => 
    h.recipient.toLowerCase().includes(query.toLowerCase())
  );
  
  const activeFilter = document.querySelector('.filter-tab.active').dataset.filter;
  renderHistory(activeFilter);
}

// Validation functions
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Show notification
function showNotification(title, message, type = 'success') {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title,
    message
  });
}

// Listen for messages from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'scheduleExecuted') {
    loadData().then(() => {
      renderDashboard();
      if (document.getElementById('historyModal').classList.contains('active')) {
        renderHistory(document.querySelector('.filter-tab.active').dataset.filter);
      }
    });
  }
});
