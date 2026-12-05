import React, { useRef, useEffect, useState } from 'react';
import { 
  Camera, 
  CameraOff, 
  Mic, 
  MicOff, 
  Monitor, 
  MonitorOff,
  Settings,
  Maximize,
  Minimize
} from 'lucide-react';

interface VideoCallInterfaceProps {
  stream: MediaStream | null;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
  onVideoToggle: () => void;
  onAudioToggle: () => void;
  participantName?: string;
  participantCompany?: string;
}

const VideoCallInterface: React.FC<VideoCallInterfaceProps> = ({
  stream,
  isVideoEnabled,
  isAudioEnabled,
  onVideoToggle,
  onAudioToggle,
  participantName = "Demo Participant",
  participantCompany = "Demo Company"
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      try {
        videoRef.current.srcObject = stream;
        setVideoError(null);
      } catch (error) {
        console.error('Error setting video stream:', error);
        setVideoError('Failed to display video stream');
      }
    }
  }, [stream]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      videoRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  return (
    <div className="relative bg-gray-900 rounded-lg overflow-hidden">
      {/* Video Display */}
      <div className="relative aspect-video bg-gray-800">
        {stream && isVideoEnabled ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                {isVideoEnabled ? (
                  <CameraOff className="w-10 h-10 text-white" />
                ) : (
                  <Camera className="w-10 h-10 text-white" />
                )}
              </div>
              <h4 className="text-white font-semibold mb-1">{participantName}</h4>
              <p className="text-gray-400 text-sm">{participantCompany}</p>
              {videoError && (
                <p className="text-red-400 text-xs mt-2">{videoError}</p>
              )}
            </div>
          </div>
        )}

        {/* Video Controls Overlay */}
        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2">
          <div className="flex items-center space-x-3 bg-black/50 backdrop-blur-sm rounded-full px-4 py-2">
            <button
              onClick={onAudioToggle}
              className={`p-2 rounded-full transition-colors ${
                isAudioEnabled 
                  ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
              title={isAudioEnabled ? 'Mute microphone' : 'Unmute microphone'}
            >
              {isAudioEnabled ? (
                <Mic className="w-4 h-4" />
              ) : (
                <MicOff className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={onVideoToggle}
              className={`p-2 rounded-full transition-colors ${
                isVideoEnabled 
                  ? 'bg-gray-700 hover:bg-gray-600 text-white' 
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
              title={isVideoEnabled ? 'Turn off camera' : 'Turn on camera'}
            >
              {isVideoEnabled ? (
                <Camera className="w-4 h-4" />
              ) : (
                <CameraOff className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 text-white transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? (
                <Minimize className="w-4 h-4" />
              ) : (
                <Maximize className="w-4 h-4" />
              )}
            </button>

            <button
              className="p-2 rounded-full bg-gray-700 hover:bg-gray-600 text-white transition-colors"
              title="Video settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Connection Status */}
        <div className="absolute top-4 right-4">
          <div className="flex items-center space-x-2 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1">
            <div className={`w-2 h-2 rounded-full ${stream ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
            <span className="text-white text-xs font-medium">
              {stream ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
      </div>

      {/* Audio Visualization */}
      {isAudioEnabled && stream && (
        <div className="p-4 bg-gray-800 border-t border-gray-700">
          <div className="flex items-center space-x-2">
            <Mic className="w-4 h-4 text-green-400" />
            <div className="flex-1 flex items-center space-x-1">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className={`w-1 h-4 rounded-full transition-all duration-150 ${
                    Math.random() > 0.5 ? 'bg-green-500' : 'bg-gray-600'
                  }`}
                  style={{
                    height: `${Math.random() * 16 + 8}px`,
                    animationDelay: `${i * 50}ms`
                  }}
                ></div>
              ))}
            </div>
            <span className="text-gray-400 text-xs">Audio active</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoCallInterface;