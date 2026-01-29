// Gmail OAuth Authentication Module
// Handles OAuth token management and Gmail API integration

const GMAIL_STORAGE_KEYS = {
  GMAIL_TOKEN: 'gmailToken',
  GMAIL_REFRESH_TOKEN: 'gmailRefreshToken',
  GMAIL_EMAIL: 'gmailEmail',
  TOKEN_EXPIRY: 'tokenExpiry'
};

class GmailAuth {
  constructor() {
    this.accessToken = null;
    this.refreshToken = null;
    this.userEmail = null;
    this.tokenExpiry = null;
  }

  /**
   * Initialize authentication - called on extension install/startup
   */
  async initialize() {
    // Load stored tokens
    await this.loadTokens();
    
    // Check if we have valid tokens
    if (!this.accessToken) {
      console.log('No stored tokens found. User needs to authenticate.');
      return false;
    }
    
    // Check if token is expired
    if (this.isTokenExpired()) {
      console.log('Token expired. Attempting to refresh...');
      return await this.refreshAccessToken();
    }
    
    console.log('Gmail authentication initialized successfully');
    return true;
  }

  /**
   * Load tokens from storage
   */
  async loadTokens() {
    try {
      const result = await chrome.storage.local.get([
        GMAIL_STORAGE_KEYS.GMAIL_TOKEN,
        GMAIL_STORAGE_KEYS.GMAIL_REFRESH_TOKEN,
        GMAIL_STORAGE_KEYS.GMAIL_EMAIL,
        GMAIL_STORAGE_KEYS.TOKEN_EXPIRY
      ]);

      this.accessToken = result[GMAIL_STORAGE_KEYS.GMAIL_TOKEN];
      this.refreshToken = result[GMAIL_STORAGE_KEYS.GMAIL_REFRESH_TOKEN];
      this.userEmail = result[GMAIL_STORAGE_KEYS.GMAIL_EMAIL];
      this.tokenExpiry = result[GMAIL_STORAGE_KEYS.TOKEN_EXPIRY];
    } catch (error) {
      console.error('Error loading tokens:', error);
    }
  }

  /**
   * Save tokens to storage
   */
  async saveTokens() {
    try {
      await chrome.storage.local.set({
        [GMAIL_STORAGE_KEYS.GMAIL_TOKEN]: this.accessToken,
        [GMAIL_STORAGE_KEYS.GMAIL_REFRESH_TOKEN]: this.refreshToken,
        [GMAIL_STORAGE_KEYS.GMAIL_EMAIL]: this.userEmail,
        [GMAIL_STORAGE_KEYS.TOKEN_EXPIRY]: this.tokenExpiry
      });
      console.log('Tokens saved successfully');
    } catch (error) {
      console.error('Error saving tokens:', error);
    }
  }

  /**
   * Check if token is expired
   */
  isTokenExpired() {
    if (!this.tokenExpiry) return true;
    // Add 5 minute buffer
    return Date.now() >= (this.tokenExpiry - 300000);
  }

  /**
   * Authenticate user with Google OAuth
   */
  async authenticate() {
    try {
      console.log('Starting OAuth authentication...');

      // Get OAuth token using Chrome Identity API
      const token = await chrome.identity.getAuthToken({ interactive: true });
      
      if (!token) {
        throw new Error('Failed to get OAuth token');
      }

      this.accessToken = token.token;
      // Access tokens from chrome.identity typically expire in 1 hour
      this.tokenExpiry = Date.now() + (3600 * 1000);

      // Get user email
      await this.getUserEmail();

      // Save tokens
      await this.saveTokens();

      console.log('Authentication successful. Email:', this.userEmail);
      return true;

    } catch (error) {
      console.error('Authentication error:', error);
      throw error;
    }
  }

  /**
   * Get user's email address from Google
   */
  async getUserEmail() {
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v1/userinfo?alt=json', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to get user info');
      }

      const data = await response.json();
      this.userEmail = data.email;
      
    } catch (error) {
      console.error('Error getting user email:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken() {
    try {
      console.log('Refreshing access token...');

      // Remove cached token
      if (this.accessToken) {
        await chrome.identity.removeCachedAuthToken({ token: this.accessToken });
      }

      // Get new token
      const token = await chrome.identity.getAuthToken({ interactive: false });
      
      if (!token) {
        console.log('Failed to refresh token silently. User needs to re-authenticate.');
        return false;
      }

      this.accessToken = token;
      this.tokenExpiry = Date.now() + (3600 * 1000);

      await this.saveTokens();

      console.log('Token refreshed successfully');
      return true;

    } catch (error) {
      console.error('Error refreshing token:', error);
      return false;
    }
  }

  /**
   * Sign out and clear tokens
   */
  async signOut() {
    try {
      if (this.accessToken) {
        await chrome.identity.removeCachedAuthToken({ token: this.accessToken });
        
        // Revoke token
        await fetch(`https://accounts.google.com/o/oauth2/revoke?token=${this.accessToken}`);
      }

      // Clear stored tokens
      this.accessToken = null;
      this.refreshToken = null;
      this.userEmail = null;
      this.tokenExpiry = null;

      await chrome.storage.local.remove([
        GMAIL_STORAGE_KEYS.GMAIL_TOKEN,
        GMAIL_STORAGE_KEYS.GMAIL_REFRESH_TOKEN,
        GMAIL_STORAGE_KEYS.GMAIL_EMAIL,
        GMAIL_STORAGE_KEYS.TOKEN_EXPIRY
      ]);

      console.log('Signed out successfully');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  }

  /**
   * Get current access token (refresh if needed)
   */
  async getAccessToken() {
    await this.loadTokens();

    if (!this.accessToken) {
      throw new Error('Not authenticated. Please sign in.');
    }

    if (this.isTokenExpired()) {
      const refreshed = await this.refreshAccessToken();
      if (!refreshed) {
        throw new Error('Token expired. Please sign in again.');
      }
    }

    return this.accessToken;
  }

  /**
   * Check authentication status
   */
  async isAuthenticated() {
    await this.loadTokens();
    return !!this.accessToken;
  }

  /**
   * Get authenticated user email
   */
  async getEmail() {
    await this.loadTokens();
    return this.userEmail;
  }
}

// Export singleton instance
const gmailAuth = new GmailAuth();
