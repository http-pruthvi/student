const axios = require('axios');

class OAuthService {
  // Google OAuth2 integration
  static async verifyGoogleToken(accessToken) {
    try {
      const response = await axios.get(
        `https://www.googleapis.com/oauth2/v2/userinfo?access_token=${accessToken}`
      );

      const { id, email, name, picture, verified_email } = response.data;

      if (!verified_email) {
        throw new Error('Google account email is not verified');
      }

      return {
        providerId: id,
        email,
        name,
        picture,
        provider: 'google'
      };
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('Invalid Google access token');
      }
      throw new Error('Failed to verify Google token: ' + error.message);
    }
  }

  // Alternative Google token verification using ID token
  static async verifyGoogleIdToken(idToken) {
    try {
      const response = await axios.get(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`
      );

      const { sub, email, name, picture, email_verified } = response.data;

      if (!email_verified || email_verified !== 'true') {
        throw new Error('Google account email is not verified');
      }

      return {
        providerId: sub,
        email,
        name,
        picture,
        provider: 'google'
      };
    } catch (error) {
      if (error.response?.status === 400) {
        throw new Error('Invalid Google ID token');
      }
      throw new Error('Failed to verify Google ID token: ' + error.message);
    }
  }

  // Facebook OAuth2 integration
  static async verifyFacebookToken(accessToken) {
    try {
      // First, verify the token and get user ID
      const tokenResponse = await axios.get(
        `https://graph.facebook.com/me?access_token=${accessToken}&fields=id,email,name,picture`
      );

      const { id, email, name, picture } = tokenResponse.data;

      if (!email) {
        throw new Error('Facebook account does not have a verified email');
      }

      return {
        providerId: id,
        email,
        name,
        picture: picture?.data?.url,
        provider: 'facebook'
      };
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 400) {
        throw new Error('Invalid Facebook access token');
      }
      throw new Error('Failed to verify Facebook token: ' + error.message);
    }
  }

  // Microsoft OAuth2 integration
  static async verifyMicrosoftToken(accessToken) {
    try {
      const response = await axios.get(
        'https://graph.microsoft.com/v1.0/me',
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`
          }
        }
      );

      const { id, mail, displayName, userPrincipalName } = response.data;
      const email = mail || userPrincipalName;

      if (!email) {
        throw new Error('Microsoft account does not have a verified email');
      }

      return {
        providerId: id,
        email,
        name: displayName,
        provider: 'microsoft'
      };
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('Invalid Microsoft access token');
      }
      throw new Error('Failed to verify Microsoft token: ' + error.message);
    }
  }

  // GitHub OAuth2 integration
  static async verifyGitHubToken(accessToken) {
    try {
      // Get user info
      const userResponse = await axios.get(
        'https://api.github.com/user',
        {
          headers: {
            'Authorization': `token ${accessToken}`,
            'User-Agent': 'Career-Education-Advisor'
          }
        }
      );

      const { id, login, name, avatar_url } = userResponse.data;

      // Get primary email
      const emailResponse = await axios.get(
        'https://api.github.com/user/emails',
        {
          headers: {
            'Authorization': `token ${accessToken}`,
            'User-Agent': 'Career-Education-Advisor'
          }
        }
      );

      const primaryEmail = emailResponse.data.find(email => email.primary && email.verified);
      
      if (!primaryEmail) {
        throw new Error('GitHub account does not have a verified primary email');
      }

      return {
        providerId: id.toString(),
        email: primaryEmail.email,
        name: name || login,
        picture: avatar_url,
        provider: 'github'
      };
    } catch (error) {
      if (error.response?.status === 401) {
        throw new Error('Invalid GitHub access token');
      }
      throw new Error('Failed to verify GitHub token: ' + error.message);
    }
  }

  // Generic OAuth verification dispatcher
  static async verifyOAuthToken(provider, token, tokenType = 'access_token') {
    switch (provider.toLowerCase()) {
      case 'google':
        if (tokenType === 'id_token') {
          return await OAuthService.verifyGoogleIdToken(token);
        }
        return await OAuthService.verifyGoogleToken(token);
      
      case 'facebook':
        return await OAuthService.verifyFacebookToken(token);
      
      case 'microsoft':
        return await OAuthService.verifyMicrosoftToken(token);
      
      case 'github':
        return await OAuthService.verifyGitHubToken(token);
      
      default:
        throw new Error(`Unsupported OAuth provider: ${provider}`);
    }
  }

  // Generate OAuth URLs for frontend
  static generateOAuthUrls() {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const backendUrl = process.env.BACKEND_URL || 'http://localhost:3001';

    return {
      google: {
        authUrl: 'https://accounts.google.com/oauth/authorize',
        params: {
          client_id: process.env.GOOGLE_CLIENT_ID,
          redirect_uri: `${baseUrl}/auth/callback/google`,
          response_type: 'code',
          scope: 'openid email profile',
          access_type: 'offline'
        }
      },
      facebook: {
        authUrl: 'https://www.facebook.com/v18.0/dialog/oauth',
        params: {
          client_id: process.env.FACEBOOK_APP_ID,
          redirect_uri: `${baseUrl}/auth/callback/facebook`,
          response_type: 'code',
          scope: 'email'
        }
      },
      microsoft: {
        authUrl: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
        params: {
          client_id: process.env.MICROSOFT_CLIENT_ID,
          redirect_uri: `${baseUrl}/auth/callback/microsoft`,
          response_type: 'code',
          scope: 'openid email profile',
          response_mode: 'query'
        }
      },
      github: {
        authUrl: 'https://github.com/login/oauth/authorize',
        params: {
          client_id: process.env.GITHUB_CLIENT_ID,
          redirect_uri: `${baseUrl}/auth/callback/github`,
          scope: 'user:email'
        }
      }
    };
  }

  // Exchange authorization code for access token (for server-side flow)
  static async exchangeCodeForToken(provider, code, redirectUri) {
    switch (provider.toLowerCase()) {
      case 'google':
        return await OAuthService.exchangeGoogleCode(code, redirectUri);
      case 'facebook':
        return await OAuthService.exchangeFacebookCode(code, redirectUri);
      case 'microsoft':
        return await OAuthService.exchangeMicrosoftCode(code, redirectUri);
      case 'github':
        return await OAuthService.exchangeGitHubCode(code, redirectUri);
      default:
        throw new Error(`Unsupported OAuth provider: ${provider}`);
    }
  }

  // Google code exchange
  static async exchangeGoogleCode(code, redirectUri) {
    try {
      const response = await axios.post('https://oauth2.googleapis.com/token', {
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to exchange Google authorization code: ' + error.message);
    }
  }

  // Facebook code exchange
  static async exchangeFacebookCode(code, redirectUri) {
    try {
      const response = await axios.get('https://graph.facebook.com/v18.0/oauth/access_token', {
        params: {
          client_id: process.env.FACEBOOK_APP_ID,
          client_secret: process.env.FACEBOOK_APP_SECRET,
          code,
          redirect_uri: redirectUri
        }
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to exchange Facebook authorization code: ' + error.message);
    }
  }

  // Microsoft code exchange
  static async exchangeMicrosoftCode(code, redirectUri) {
    try {
      const response = await axios.post('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        client_id: process.env.MICROSOFT_CLIENT_ID,
        client_secret: process.env.MICROSOFT_CLIENT_SECRET,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to exchange Microsoft authorization code: ' + error.message);
    }
  }

  // GitHub code exchange
  static async exchangeGitHubCode(code, redirectUri) {
    try {
      const response = await axios.post('https://github.com/login/oauth/access_token', {
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code
      }, {
        headers: {
          'Accept': 'application/json'
        }
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to exchange GitHub authorization code: ' + error.message);
    }
  }
}

module.exports = OAuthService;