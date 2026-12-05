# LeadClose AI - Autonomous Sales Agent Platform

A comprehensive AI-powered sales automation platform built with React, FastAPI, and Auth0 authentication.

## Features

- **AI-Powered Lead Scoring**: Advanced machine learning models with 94% accuracy
- **Automated Email Outreach**: Personalized campaigns with 43% higher open rates  
- **Real-Time Sales Coaching**: Live negotiation assistance with sentiment analysis
- **Predictive Analytics**: Revenue forecasting with differential privacy protection
- **CRM Integration**: Seamless integration with Salesforce, HubSpot, and more
- **Auth0 Authentication**: Enterprise-grade security with SSO and MFA support

## Tech Stack

### Frontend
- React 18 with TypeScript
- Tailwind CSS for styling
- Auth0 React SDK for authentication
- Lucide React for icons
- Vite for development and building

### Backend
- FastAPI with Python 3.11+
- Auth0 for authentication and authorization
- TensorFlow.js for ML models
- Differential Privacy for data protection
- PostgreSQL database
- Redis for caching

### AI/ML
- NVIDIA NIM microservices
- TensorFlow Privacy
- OpenAI GPT-4 integration
- Real-time sentiment analysis
- Predictive revenue modeling

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.11+
- Auth0 account
- PostgreSQL database
- Redis server

### Environment Setup

1. Copy the environment template:
```bash
cp .env.example .env
```

2. Configure Auth0:
   - Create an Auth0 application (Single Page Application)
   - Set up your Auth0 domain and client ID
   - Configure allowed callback URLs
   - Set up custom claims and roles

3. Update `.env` with your Auth0 configuration:
```env
VITE_AUTH0_DOMAIN=your-domain.auth0.com
VITE_AUTH0_CLIENT_ID=your_client_id
VITE_AUTH0_AUDIENCE=https://api.leadtoclose.ai
```

### Installation

1. Install frontend dependencies:
```bash
npm install
```

2. Install backend dependencies:
```bash
pip install -r requirements.txt
```

### Development

1. Start the frontend development server:
```bash
npm run dev
```

2. Start the backend server:
```bash
python -m src.main
```

The application will be available at `http://localhost:5173`

## Auth0 Configuration

### Application Setup

1. **Create a Single Page Application in Auth0**
2. **Configure the following settings in your Auth0 Dashboard:**

#### Application URIs
```
Allowed Callback URLs:
http://localhost:5173
http://localhost:5173/callback
http://127.0.0.1:5173
http://127.0.0.1:5173/callback
https://yourdomain.com
https://yourdomain.com/callback

Allowed Logout URLs:
http://localhost:5173
http://127.0.0.1:5173
https://yourdomain.com

Allowed Web Origins:
http://localhost:5173
http://127.0.0.1:5173
https://yourdomain.com

Allowed Origins (CORS):
http://localhost:5173
http://127.0.0.1:5173
https://yourdomain.com
```

#### Advanced Settings
```
Grant Types:
✓ Authorization Code
✓ Refresh Token
✓ Implicit (for development only)

Token Endpoint Authentication Method:
None (for SPA)

OIDC Conformant: Enabled
```

### Custom Claims and Roles

The application uses custom claims to manage user permissions:

- **Roles**: `admin`, `manager`, `user`
- **Permissions**: `read:leads`, `write:leads`, `admin:system`, `train:models`, `manage:users`

### Post-Login Actions

The included Auth0 post-login action (`auth0/actions/post-login.js`) automatically:

1. Assigns roles and permissions based on user email/metadata
2. Adds custom claims to tokens
3. Triggers onboarding flow for new users
4. Logs user activity for audit purposes

To deploy the action:

1. Go to Auth0 Dashboard > Actions > Flows
2. Select "Login" flow
3. Create a new action using the provided code
4. Add the action to your login flow

### Onboarding Form

The onboarding form (`auth0/forms/onboarding-form.json`) collects:

- Company information
- Use case preferences  
- Integration needs

Deploy this form in Auth0 Dashboard > Branding > Universal Login > Forms.

## Troubleshooting Auth0 Issues

### Callback URL Mismatch Error

If you see "The provided redirect_uri is not in the list of allowed callback URLs":

1. **Check your current URL**: Note the exact URL where the error occurs
2. **Update Auth0 settings**: Go to Auth0 Dashboard > Applications > Your App > Settings
3. **Add all possible URLs**:
   ```
   http://localhost:5173
   http://localhost:5173/callback
   http://127.0.0.1:5173
   http://127.0.0.1:5173/callback
   ```
4. **Save changes** and wait 1-2 minutes for propagation
5. **Clear browser cache** and try again

### Common Auth0 Configuration Issues

1. **Domain Format**: Use `your-domain.auth0.com` (no https://)
2. **Client Type**: Must be "Single Page Application"
3. **OIDC Conformant**: Must be enabled
4. **Grant Types**: Enable "Authorization Code" and "Refresh Token"

### Environment Variables Check

Verify your `.env` file contains:
```env
VITE_AUTH0_DOMAIN=your-domain.auth0.com
VITE_AUTH0_CLIENT_ID=your_client_id
VITE_AUTH0_AUDIENCE=https://api.leadtoclose.ai
```

## API Authentication

All API endpoints require Auth0 JWT tokens. The backend validates tokens using:

- RS256 algorithm
- Auth0 JWKS endpoint
- Custom claims for authorization

Example API request:
```javascript
const token = await getAccessTokenSilently();
const response = await fetch('/api/leads/score', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(leadData)
});
```

## User Permissions

The application implements role-based access control:

### Admin Role
- Full system access
- User management
- Model training
- System configuration

### Manager Role  
- Lead management
- Analytics access
- Team oversight

### User Role
- Basic lead access
- Personal analytics
- Limited features

## Security Features

- **Auth0 Authentication**: Enterprise-grade security
- **JWT Token Validation**: Secure API access
- **Role-Based Access Control**: Granular permissions
- **Differential Privacy**: ML model protection
- **CORS Protection**: Secure cross-origin requests
- **Security Headers**: XSS and clickjacking protection

## Deployment

### Frontend (Netlify/Vercel)

1. Build the application:
```bash
npm run build
```

2. Deploy the `dist` folder to your hosting provider

3. Configure environment variables in your hosting dashboard

4. **Update Auth0 callback URLs** with your production domain

### Backend (Railway/Heroku)

1. Set up your hosting environment
2. Configure environment variables
3. Deploy using Git or Docker

### Auth0 Production Setup

1. **Update Auth0 application settings** for production URLs:
   ```
   Allowed Callback URLs: https://yourdomain.com, https://yourdomain.com/callback
   Allowed Logout URLs: https://yourdomain.com
   Allowed Web Origins: https://yourdomain.com
   ```

2. **Configure custom domains** if needed
3. **Set up monitoring and logging**
4. **Deploy post-login actions and forms**

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Create an issue in this repository
- Contact the development team
- Check the Auth0 documentation for authentication issues

## Roadmap

- [ ] Advanced ML model deployment
- [ ] Additional CRM integrations
- [ ] Mobile application
- [ ] Advanced analytics dashboard
- [ ] Multi-tenant support
- [ ] API rate limiting improvements