/**
 * Environment variables utility with type safety and fallbacks
 */

interface EnvConfig {
  // App Configuration
  APP_NAME: string;
  APP_VERSION: string;
  APP_DESCRIPTION: string;
  
  // Auth0 Configuration
  AUTH0_DOMAIN: string;
  AUTH0_CLIENT_ID: string;
  AUTH0_AUDIENCE: string;
  
  // API Configuration
  API_BASE_URL: string;
  API_TIMEOUT: number;
  
  // Feature Flags
  ENABLE_ANALYTICS: boolean;
  ENABLE_DEBUG_MODE: boolean;
  ENABLE_MOCK_DATA: boolean;
  
  // External Services
  SENTRY_DSN?: string;
  GOOGLE_ANALYTICS_ID?: string;
  
  // Development Settings
  DEV_TOOLS_ENABLED: boolean;
  LOG_LEVEL: 'debug' | 'info' | 'warn' | 'error';
  
  // Runtime Environment
  MODE: string;
  DEV: boolean;
  PROD: boolean;
}

/**
 * Parse boolean environment variable with fallback
 */
function parseBoolean(value: string | undefined, fallback: boolean = false): boolean {
  if (!value) return fallback;
  return value.toLowerCase() === 'true' || value === '1';
}

/**
 * Parse number environment variable with fallback
 */
function parseNumber(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Validate required environment variable with better error handling
 */
function requireEnv(key: string, value: string | undefined): string {
  if (!value) {
    const error = `Missing required environment variable: VITE_${key}`;
    console.error(error);
    
    // In development, provide helpful guidance
    if (import.meta.env.DEV) {
      console.warn(`Please add VITE_${key} to your .env file`);
      // Return a placeholder for development to prevent app crash
      if (key === 'AUTH0_DOMAIN') return 'dev-placeholder.auth0.com';
      if (key === 'AUTH0_CLIENT_ID') return 'placeholder_client_id';
    }
    
    // In production, this is critical
    if (import.meta.env.PROD) {
      throw new Error(error);
    }
    
    return '';
  }
  return value;
}

/**
 * Get environment configuration with type safety and validation
 */
export function getEnvConfig(): EnvConfig {
  const env = import.meta.env;
  
  return {
    // App Configuration
    APP_NAME: env.VITE_APP_NAME || 'LeadClose AI',
    APP_VERSION: env.VITE_APP_VERSION || '1.0.0',
    APP_DESCRIPTION: env.VITE_APP_DESCRIPTION || 'Autonomous Sales Agent Platform',
    
    // Auth0 Configuration (required)
    AUTH0_DOMAIN: requireEnv('AUTH0_DOMAIN', env.VITE_AUTH0_DOMAIN),
    AUTH0_CLIENT_ID: requireEnv('AUTH0_CLIENT_ID', env.VITE_AUTH0_CLIENT_ID),
    AUTH0_AUDIENCE: env.VITE_AUTH0_AUDIENCE || 'https://api.leadtoclose.ai',
    
    // API Configuration
    API_BASE_URL: env.VITE_API_BASE_URL || 'https://lead-to-close-autonomous.up.railway.app:8000',
    API_TIMEOUT: parseNumber(env.VITE_API_TIMEOUT, 30000),
    
    // Feature Flags
    ENABLE_ANALYTICS: parseBoolean(env.VITE_ENABLE_ANALYTICS, true),
    ENABLE_DEBUG_MODE: parseBoolean(env.VITE_ENABLE_DEBUG_MODE, env.DEV),
    ENABLE_MOCK_DATA: parseBoolean(env.VITE_ENABLE_MOCK_DATA, false),
    
    // External Services (optional)
    SENTRY_DSN: env.VITE_SENTRY_DSN,
    GOOGLE_ANALYTICS_ID: env.VITE_GOOGLE_ANALYTICS_ID,
    
    // Development Settings
    DEV_TOOLS_ENABLED: parseBoolean(env.VITE_DEV_TOOLS_ENABLED, env.DEV),
    LOG_LEVEL: (env.VITE_LOG_LEVEL as any) || 'info',
    
    // Runtime Environment
    MODE: env.MODE || 'development',
    DEV: env.DEV || false,
    PROD: env.PROD || false,
  };
}

/**
 * Environment configuration instance
 */
export const envConfig = getEnvConfig();

/**
 * Check if we're in development mode
 */
export const isDevelopment = envConfig.DEV;

/**
 * Check if we're in production mode
 */
export const isProduction = envConfig.PROD;

/**
 * Get API base URL with fallback
 */
export const getApiBaseUrl = () => envConfig.API_BASE_URL;

/**
 * Get Auth0 configuration
 */
export const getAuth0Config = () => ({
  domain: envConfig.AUTH0_DOMAIN,
  clientId: envConfig.AUTH0_CLIENT_ID,
  audience: envConfig.AUTH0_AUDIENCE,
});

/**
 * Debug utility to log environment configuration (development only)
 */
export function logEnvConfig() {
  if (!envConfig.ENABLE_DEBUG_MODE) return;
  
  console.group('🔧 Environment Configuration');
  console.log('Mode:', envConfig.MODE);
  console.log('Development:', envConfig.DEV);
  console.log('Production:', envConfig.PROD);
  console.log('API Base URL:', envConfig.API_BASE_URL);
  console.log('Auth0 Domain:', envConfig.AUTH0_DOMAIN);
  console.log('Debug Mode:', envConfig.ENABLE_DEBUG_MODE);
  console.log('Mock Data:', envConfig.ENABLE_MOCK_DATA);
  console.groupEnd();
}

/**
 * Validate environment configuration on app startup
 */
export function validateEnvConfig() {
  try {
    const config = getEnvConfig();
    
    // Check for critical missing values in production
    if (config.PROD) {
      if (!config.AUTH0_DOMAIN || config.AUTH0_DOMAIN.includes('placeholder')) {
        throw new Error('AUTH0_DOMAIN is required in production');
      }
      if (!config.AUTH0_CLIENT_ID || config.AUTH0_CLIENT_ID.includes('placeholder')) {
        throw new Error('AUTH0_CLIENT_ID is required in production');
      }
    }
    
    if (config.ENABLE_DEBUG_MODE) {
      console.log('✅ Environment configuration validated successfully');
      logEnvConfig();
    }
    
    return true;
  } catch (error) {
    console.error('❌ Environment configuration validation failed:', error);
    return false;
  }
}