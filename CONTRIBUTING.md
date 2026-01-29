# Contributing to Invoice Scheduler Pro

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Code of Conduct

- Be respectful and inclusive
- Welcome newcomers and help them learn
- Focus on what is best for the community
- Show empathy towards other community members

## How to Contribute

### Reporting Bugs

1. **Check existing issues** to avoid duplicates
2. **Use the bug report template** with:
   - Clear, descriptive title
   - Steps to reproduce
   - Expected vs actual behavior
   - Chrome version and OS
   - Screenshots if applicable
   - Console errors/logs

### Suggesting Features

1. **Check existing feature requests** first
2. **Describe the feature** clearly:
   - What problem does it solve?
   - How should it work?
   - Why is it valuable?
   - Any implementation ideas?

### Pull Requests

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes** following our coding standards
4. **Test thoroughly**
5. **Commit with clear messages**: `git commit -m "Add amazing feature"`
6. **Push to your fork**: `git push origin feature/amazing-feature`
7. **Open a Pull Request** with:
   - Clear description of changes
   - Link to related issues
   - Screenshots for UI changes
   - Testing instructions

## Development Setup

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/invoice-scheduler-extension.git
cd invoice-scheduler-extension

# Install dependencies (optional, for linting/formatting)
npm install

# Load extension in Chrome
# 1. Go to chrome://extensions/
# 2. Enable Developer mode
# 3. Click "Load unpacked"
# 4. Select the project folder
```

## Coding Standards

### JavaScript

- Use ES6+ features
- Use `const` for immutable values, `let` for mutable
- Use async/await over promises when possible
- Add JSDoc comments for functions
- Keep functions small and focused
- Use meaningful variable names

**Good:**
```javascript
/**
 * Calculate next send timestamp for a schedule
 * @param {string} frequency - Schedule frequency (daily, weekly, monthly)
 * @param {string} sendTime - Time in HH:mm format
 * @returns {number} Timestamp in milliseconds
 */
function calculateNextSendTimestamp(frequency, sendTime) {
  const [hours, minutes] = sendTime.split(':');
  // ... implementation
}
```

**Bad:**
```javascript
function calc(f, t) {
  var x = t.split(':');
  // ... implementation
}
```

### CSS

- Use BEM naming convention where appropriate
- Keep specificity low
- Use CSS variables for colors/spacing
- Mobile-first approach
- Comment complex selectors

**Good:**
```css
/* Primary action button */
.save-btn {
  background: var(--primary-color);
  border-radius: 12px;
  transition: all 0.2s;
}

.save-btn:hover {
  transform: translateY(-2px);
}
```

### HTML

- Use semantic HTML5 elements
- Include ARIA labels for accessibility
- Keep markup clean and indented
- Use data attributes for JavaScript hooks

**Good:**
```html
<button 
  class="nav-btn" 
  data-page="dashboard" 
  aria-label="Dashboard navigation">
  <svg>...</svg>
  <span>DASH</span>
</button>
```

## Testing Guidelines

### Manual Testing Checklist

- [ ] Extension loads without errors
- [ ] Can create new schedules
- [ ] Can edit existing schedules
- [ ] Can toggle schedules on/off
- [ ] Alarms are created correctly
- [ ] API calls work as expected
- [ ] Email sending works
- [ ] History displays correctly
- [ ] Search/filter works
- [ ] Stats update properly
- [ ] Notifications appear
- [ ] UI is responsive
- [ ] No console errors

### Test Schedule

Create a test schedule with:
- Frequency: Daily
- Send time: 1 minute from now
- Test API endpoint
- Verify execution

## Project Structure

```
invoice-scheduler-extension/
├── manifest.json           # Extension config - edit permissions/version here
├── popup.html             # Main UI - modify dashboard layout
├── popup.js               # UI logic - handle user interactions
├── background.js          # Service worker - handle alarms/API calls
├── styles.css             # All styles - maintain design consistency
├── icons/                 # Extension icons - follow size requirements
└── README.md             # Documentation - keep updated
```

## Key Files Explained

### manifest.json
- Extension metadata and configuration
- Permissions and API usage
- Background service worker registration
- Always bump version on changes

### popup.html
- Main dashboard interface
- Create schedule modal
- History view modal
- Keep semantic and accessible

### popup.js
- UI state management
- Form handling and validation
- Data persistence
- Event listeners
- Communication with background

### background.js
- Service worker (runs in background)
- Alarm management
- API requests to invoice endpoints
- Email sending logic
- Notification handling

### styles.css
- All visual styling
- Dark theme variables
- Responsive design
- Animations and transitions

## Adding New Features

### Example: Add Export Feature

1. **Add UI Button** (popup.html)
```html
<button class="export-btn" id="exportBtn">
  <svg>...</svg>
  Export History
</button>
```

2. **Add Styles** (styles.css)
```css
.export-btn {
  background: #10B981;
  /* ... styles */
}
```

3. **Add Logic** (popup.js)
```javascript
document.getElementById('exportBtn').addEventListener('click', async () => {
  const history = await loadHistory();
  const csv = convertToCSV(history);
  downloadFile(csv, 'invoice-history.csv');
});
```

4. **Test Thoroughly**
   - Click button works
   - CSV format correct
   - Download triggers
   - No errors in console

## Git Workflow

### Branch Naming

- `feature/description` - New features
- `fix/description` - Bug fixes
- `docs/description` - Documentation
- `refactor/description` - Code refactoring
- `test/description` - Adding tests

### Commit Messages

Follow conventional commits:

- `feat: add export history feature`
- `fix: correct alarm scheduling bug`
- `docs: update API examples`
- `style: format code with prettier`
- `refactor: simplify schedule calculation`
- `test: add validation tests`

### Keeping Fork Updated

```bash
# Add upstream remote
git remote add upstream https://github.com/original/invoice-scheduler-extension.git

# Fetch upstream changes
git fetch upstream

# Merge upstream main into your main
git checkout main
git merge upstream/main

# Push to your fork
git push origin main
```

## Release Process

1. Update version in `manifest.json`
2. Update CHANGELOG.md
3. Create git tag: `git tag v1.1.0`
4. Push tag: `git push origin v1.1.0`
5. Create GitHub release with notes
6. Build and test extension
7. Submit to Chrome Web Store (if applicable)

## Need Help?

- Check existing issues and discussions
- Join our Discord/Slack (if available)
- Email: dev@yourcompany.com
- Read the full documentation

## Recognition

Contributors will be:
- Listed in README.md
- Thanked in release notes
- Invited to future planning discussions

Thank you for contributing! 🎉
