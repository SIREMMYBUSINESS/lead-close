/**
 * Auth0 Post-Login Action
 * This action runs after a user successfully logs in
 */

exports.onExecutePostLogin = async (event, api) => {
  const { user, connection } = event;
  
  // Add custom claims to the token
  const namespace = 'https://leadtoclose.ai/';
  
  // Default user permissions based on email domain or user metadata
  let permissions = ['read:leads'];
  let roles = ['user'];
  
  // Check if user is admin (you can customize this logic)
  if (user.email && (
    user.email.endsWith('@leadtoclose.ai') || 
    user.email === 'admin@company.com' ||
    user.app_metadata?.role === 'admin'
  )) {
    roles = ['admin'];
    permissions = [
      'read:leads',
      'write:leads', 
      'admin:system',
      'train:models',
      'manage:users'
    ];
  } else if (user.app_metadata?.role === 'manager') {
    roles = ['manager'];
    permissions = [
      'read:leads',
      'write:leads',
      'view:analytics'
    ];
  } else {
    // Regular user permissions
    permissions = [
      'read:leads',
      'view:analytics'
    ];
  }
  
  // Add custom claims to the access token
  api.accessToken.setCustomClaim(`${namespace}roles`, roles);
  api.accessToken.setCustomClaim(`${namespace}permissions`, permissions);
  api.accessToken.setCustomClaim(`${namespace}user_id`, user.user_id);
  
  // Add custom claims to the ID token
  api.idToken.setCustomClaim(`${namespace}roles`, roles);
  api.idToken.setCustomClaim(`${namespace}permissions`, permissions);
  api.idToken.setCustomClaim(`${namespace}user_id`, user.user_id);
  
  // Log the login for audit purposes
  console.log(`User ${user.email} logged in with roles: ${roles.join(', ')}`);
  
  // Update user metadata if needed
  if (!user.app_metadata?.last_login) {
    api.user.setAppMetadata('first_login', new Date().toISOString());
  }
  
  api.user.setAppMetadata('last_login', new Date().toISOString());
  api.user.setAppMetadata('login_count', (user.app_metadata?.login_count || 0) + 1);
  
  // Trigger custom form for first-time users
  if (!user.app_metadata?.onboarding_completed) {
    api.prompt.render('onboarding-form');
  }
};

exports.onContinuePostLogin = async (event, api) => {
  // Handle form submission from the onboarding form
  const formData = event.prompt?.form;
  
  if (formData) {
    // Save onboarding data to user metadata
    api.user.setAppMetadata('onboarding_completed', true);
    api.user.setAppMetadata('company_name', formData.company_name);
    api.user.setAppMetadata('company_size', formData.company_size);
    api.user.setAppMetadata('use_case', formData.use_case);
    api.user.setAppMetadata('onboarding_date', new Date().toISOString());
    
    console.log(`Onboarding completed for user ${event.user.email}`);
  }
};