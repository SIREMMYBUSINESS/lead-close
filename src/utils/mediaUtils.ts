/**
 * Media utilities for handling browser media permissions and capabilities
 */

export interface BrowserCapabilities {
  hasGetUserMedia: boolean;
  hasMediaDevices: boolean;
  hasPermissionsAPI: boolean;
  isSecureContext: boolean;
  supportedConstraints: MediaTrackSupportedConstraints | null;
}

export interface DeviceInfo {
  cameras: MediaDeviceInfo[];
  microphones: MediaDeviceInfo[];
  speakers: MediaDeviceInfo[];
}

/**
 * Check browser capabilities for media access
 */
export function checkBrowserCapabilities(): BrowserCapabilities {
  return {
    hasGetUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    hasMediaDevices: !!navigator.mediaDevices,
    hasPermissionsAPI: !!navigator.permissions,
    isSecureContext: window.isSecureContext,
    supportedConstraints: navigator.mediaDevices?.getSupportedConstraints() || null
  };
}

/**
 * Get available media devices
 */
export async function getAvailableDevices(): Promise<DeviceInfo> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    return { cameras: [], microphones: [], speakers: [] };
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    
    return {
      cameras: devices.filter(device => device.kind === 'videoinput'),
      microphones: devices.filter(device => device.kind === 'audioinput'),
      speakers: devices.filter(device => device.kind === 'audiooutput')
    };
  } catch (error) {
    console.error('Error enumerating devices:', error);
    return { cameras: [], microphones: [], speakers: [] };
  }
}

/**
 * Check current permission status for media devices
 */
export async function checkMediaPermissions(): Promise<{
  camera: PermissionState | 'unsupported';
  microphone: PermissionState | 'unsupported';
}> {
  if (!navigator.permissions) {
    return { camera: 'unsupported', microphone: 'unsupported' };
  }

  try {
    const [cameraPermission, microphonePermission] = await Promise.all([
      navigator.permissions.query({ name: 'camera' as PermissionName }),
      navigator.permissions.query({ name: 'microphone' as PermissionName })
    ]);

    return {
      camera: cameraPermission.state,
      microphone: microphonePermission.state
    };
  } catch (error) {
    console.warn('Permission query failed:', error);
    return { camera: 'unsupported', microphone: 'unsupported' };
  }
}

/**
 * Get optimal media constraints based on device capabilities
 */
export function getOptimalConstraints(deviceInfo: DeviceInfo): MediaStreamConstraints {
  const hasCamera = deviceInfo.cameras.length > 0;
  const hasMicrophone = deviceInfo.microphones.length > 0;

  return {
    video: hasCamera ? {
      width: { ideal: 1280, max: 1920 },
      height: { ideal: 720, max: 1080 },
      frameRate: { ideal: 30, max: 60 },
      facingMode: 'user'
    } : false,
    audio: hasMicrophone ? {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: { ideal: 48000 }
    } : false
  };
}

/**
 * Test media device functionality
 */
export async function testMediaDevices(): Promise<{
  success: boolean;
  capabilities: BrowserCapabilities;
  devices: DeviceInfo;
  permissions: any;
  errors: string[];
}> {
  const errors: string[] = [];
  
  // Check browser capabilities
  const capabilities = checkBrowserCapabilities();
  
  if (!capabilities.hasGetUserMedia) {
    errors.push('getUserMedia API not supported');
  }
  
  if (!capabilities.isSecureContext) {
    errors.push('Secure context (HTTPS) required for media access');
  }

  // Get device information
  let devices: DeviceInfo = { cameras: [], microphones: [], speakers: [] };
  try {
    devices = await getAvailableDevices();
  } catch (error) {
    errors.push(`Device enumeration failed: ${error}`);
  }

  // Check permissions
  let permissions: any = {};
  try {
    permissions = await checkMediaPermissions();
  } catch (error) {
    errors.push(`Permission check failed: ${error}`);
  }

  return {
    success: errors.length === 0,
    capabilities,
    devices,
    permissions,
    errors
  };
}

/**
 * Generate user-friendly error messages for media access failures
 */
export function getMediaErrorMessage(error: Error): string {
  switch (error.name) {
    case 'NotAllowedError':
      return 'Camera and microphone access was denied. Please allow access in your browser settings and try again.';
    case 'NotFoundError':
      return 'No camera or microphone found. Please ensure your devices are connected and try again.';
    case 'NotReadableError':
      return 'Camera or microphone is already in use. Please close other applications using these devices and try again.';
    case 'OverconstrainedError':
      return 'Camera or microphone settings could not be applied. Please check your device capabilities.';
    case 'SecurityError':
      return 'Security error accessing media devices. Please ensure you\'re on a secure connection (HTTPS).';
    case 'AbortError':
      return 'Media access request was cancelled. Please try again.';
    case 'TypeError':
      return 'Invalid media constraints. Please contact support if this persists.';
    default:
      return `Media access error: ${error.message || 'Unknown error occurred'}`;
  }
}

/**
 * Get browser-specific instructions for enabling media permissions
 */
export function getBrowserInstructions(): { browser: string; instructions: string[] } {
  const userAgent = navigator.userAgent.toLowerCase();
  
  if (userAgent.includes('chrome')) {
    return {
      browser: 'Chrome',
      instructions: [
        'Click the camera icon in the address bar',
        'Select "Always allow" for camera and microphone',
        'Refresh the page and try again'
      ]
    };
  } else if (userAgent.includes('firefox')) {
    return {
      browser: 'Firefox',
      instructions: [
        'Click the shield icon in the address bar',
        'Click "Allow" for camera and microphone permissions',
        'Refresh the page and try again'
      ]
    };
  } else if (userAgent.includes('safari')) {
    return {
      browser: 'Safari',
      instructions: [
        'Go to Safari > Preferences > Websites',
        'Select "Camera" and "Microphone" from the left sidebar',
        'Set this website to "Allow" and refresh the page'
      ]
    };
  } else if (userAgent.includes('edge')) {
    return {
      browser: 'Edge',
      instructions: [
        'Click the camera icon in the address bar',
        'Select "Allow" for camera and microphone',
        'Refresh the page and try again'
      ]
    };
  } else {
    return {
      browser: 'Your browser',
      instructions: [
        'Look for a camera/microphone icon in your browser',
        'Allow access to camera and microphone',
        'Refresh the page and try again'
      ]
    };
  }
}