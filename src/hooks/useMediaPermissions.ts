import { useState, useCallback, useRef } from 'react';

export interface MediaPermissionState {
  isRequesting: boolean;
  hasPermission: boolean;
  permissionDenied: boolean;
  error: string | null;
  stream: MediaStream | null;
}

export interface MediaConstraints {
  video: boolean | MediaTrackConstraints;
  audio: boolean | MediaTrackConstraints;
}

export const useMediaPermissions = () => {
  const [state, setState] = useState<MediaPermissionState>({
    isRequesting: false,
    hasPermission: false,
    permissionDenied: false,
    error: null,
    stream: null
  });

  const streamRef = useRef<MediaStream | null>(null);

  const requestPermissions = useCallback(async (constraints: MediaConstraints = { video: true, audio: true }) => {
    // Check if getUserMedia is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setState(prev => ({
        ...prev,
        error: 'Media devices not supported in this browser. Please use a modern browser like Chrome, Firefox, Safari, or Edge.',
        permissionDenied: true
      }));
      return false;
    }

    // Check if we're on HTTPS (required for media access)
    if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
      setState(prev => ({
        ...prev,
        error: 'Camera and microphone access requires HTTPS. Please ensure your application is served over HTTPS.',
        permissionDenied: true
      }));
      return false;
    }

    setState(prev => ({
      ...prev,
      isRequesting: true,
      error: null,
      permissionDenied: false
    }));

    try {
      // Request media permissions
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      // Store stream reference
      streamRef.current = stream;
      
      setState(prev => ({
        ...prev,
        isRequesting: false,
        hasPermission: true,
        permissionDenied: false,
        error: null,
        stream
      }));

      return true;
    } catch (error) {
      console.error('Media permission error:', error);
      
      let errorMessage = 'Failed to access camera and microphone.';
      let permissionDenied = false;

      if (error instanceof Error) {
        switch (error.name) {
          case 'NotAllowedError':
            errorMessage = 'Camera and microphone access was denied. Please click the camera icon in your browser\'s address bar and allow access, then try again.';
            permissionDenied = true;
            break;
          case 'NotFoundError':
            errorMessage = 'No camera or microphone found. Please ensure your devices are connected and try again.';
            break;
          case 'NotReadableError':
            errorMessage = 'Camera or microphone is already in use by another application. Please close other applications and try again.';
            break;
          case 'OverconstrainedError':
            errorMessage = 'Camera or microphone constraints could not be satisfied. Please check your device settings.';
            break;
          case 'SecurityError':
            errorMessage = 'Security error accessing media devices. Please ensure you\'re on a secure connection (HTTPS).';
            break;
          case 'AbortError':
            errorMessage = 'Media access request was aborted. Please try again.';
            break;
          default:
            errorMessage = `Media access error: ${error.message}`;
        }
      }

      setState(prev => ({
        ...prev,
        isRequesting: false,
        hasPermission: false,
        permissionDenied,
        error: errorMessage,
        stream: null
      }));

      return false;
    }
  }, []);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
      });
      streamRef.current = null;
    }

    setState(prev => ({
      ...prev,
      hasPermission: false,
      stream: null
    }));
  }, []);

  const checkPermissionStatus = useCallback(async () => {
    if (!navigator.permissions) {
      return 'unsupported';
    }

    try {
      const cameraPermission = await navigator.permissions.query({ name: 'camera' as PermissionName });
      const microphonePermission = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      
      if (cameraPermission.state === 'granted' && microphonePermission.state === 'granted') {
        return 'granted';
      } else if (cameraPermission.state === 'denied' || microphonePermission.state === 'denied') {
        return 'denied';
      } else {
        return 'prompt';
      }
    } catch (error) {
      console.warn('Permission query not supported:', error);
      return 'unsupported';
    }
  }, []);

  const resetState = useCallback(() => {
    stopStream();
    setState({
      isRequesting: false,
      hasPermission: false,
      permissionDenied: false,
      error: null,
      stream: null
    });
  }, [stopStream]);

  return {
    ...state,
    requestPermissions,
    stopStream,
    checkPermissionStatus,
    resetState
  };
};