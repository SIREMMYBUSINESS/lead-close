import React from 'react';
import { 
  Camera, 
  Mic, 
  AlertTriangle, 
  CheckCircle, 
  X, 
  Settings, 
  RefreshCw,
  Shield,
  Monitor
} from 'lucide-react';
import { getBrowserInstructions } from '../utils/mediaUtils';

interface MediaPermissionDialogProps {
  isOpen: boolean;
  isRequesting: boolean;
  hasPermission: boolean;
  permissionDenied: boolean;
  error: string | null;
  onClose: () => void;
  onRetry: () => void;
  onProceed: () => void;
}

const MediaPermissionDialog: React.FC<MediaPermissionDialogProps> = ({
  isOpen,
  isRequesting,
  hasPermission,
  permissionDenied,
  error,
  onClose,
  onRetry,
  onProceed
}) => {
  if (!isOpen) return null;

  const renderContent = () => {
    if (isRequesting) {
      return (
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-blue-600/20 rounded-full flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Requesting Permissions</h3>
          <p className="text-gray-400 mb-4">
            Please allow camera and microphone access in the browser dialog that appeared.
          </p>
          <div className="flex items-center justify-center space-x-4 text-sm text-gray-400">
            <div className="flex items-center space-x-2">
              <Camera className="w-4 h-4" />
              <span>Camera access</span>
            </div>
            <div className="flex items-center space-x-2">
              <Mic className="w-4 h-4" />
              <span>Microphone access</span>
            </div>
          </div>
        </div>
      );
    }

    if (hasPermission) {
      return (
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-600/20 rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-green-500" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Permissions Granted</h3>
          <p className="text-gray-400 mb-6">
            Camera and microphone access has been granted. You're ready to start your demo call!
          </p>
          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onProceed}
              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
            >
              Start Demo Call
            </button>
          </div>
        </div>
      );
    }

    if (permissionDenied || error) {
      const browserInstructions = getBrowserInstructions();
      
      return (
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-red-600/20 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">Permission Required</h3>
          <p className="text-gray-400 mb-4">
            {error || 'Camera and microphone access is required for the demo call feature.'}
          </p>
          
          <div className="bg-gray-700/50 rounded-lg p-4 mb-6 text-left">
            <h4 className="text-white font-medium mb-3 flex items-center">
              <Settings className="w-4 h-4 mr-2" />
              How to enable permissions in {browserInstructions.browser}:
            </h4>
            <div className="space-y-2 text-sm text-gray-300">
              {browserInstructions.instructions.map((instruction, index) => (
                <div key={index} className="flex items-start space-x-2">
                  <span className="text-blue-400 font-medium">{index + 1}.</span>
                  <span>{instruction}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onRetry}
              className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      );
    }

    // Initial state
    return (
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-4 bg-purple-600/20 rounded-full flex items-center justify-center">
          <Monitor className="w-8 h-8 text-purple-500" />
        </div>
        <h3 className="text-xl font-semibold text-white mb-2">Demo Call Setup</h3>
        <p className="text-gray-400 mb-6">
          To start your demo call with AI coaching, we need access to your camera and microphone.
        </p>
        
        <div className="bg-blue-600/10 border border-blue-600/20 rounded-lg p-4 mb-6">
          <div className="flex items-start space-x-3">
            <Shield className="w-5 h-5 text-blue-400 mt-0.5" />
            <div className="text-left">
              <h4 className="text-sm font-medium text-blue-300">Privacy Notice</h4>
              <p className="text-xs text-blue-400 mt-1">
                Your video and audio will only be used for the demo call. No data is recorded or stored.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onRetry}
            className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
          >
            <Camera className="w-4 h-4" />
            <span>Request Access</span>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 max-w-md w-full">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-white">Media Permissions</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        
        {renderContent()}
      </div>
    </div>
  );
};

export default MediaPermissionDialog;