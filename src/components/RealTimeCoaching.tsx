import React, { useState, useEffect } from 'react';
import { 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Bot, 
  MessageSquare, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Target, 
  Lightbulb, 
  Volume2, 
  VolumeX, 
  Phone, 
  PhoneOff, 
  Users, 
  Brain, 
  Zap, 
  Eye, 
  Ear, 
  Heart,
  Camera,
  Shield
} from 'lucide-react';
import { useMediaPermissions } from '../hooks/useMediaPermissions';
import MediaPermissionDialog from './MediaPermissionDialog';
import VideoCallInterface from './VideoCallInterface';
import { createCallSession, endCallSession, listCompletedSessions, PastCallSession } from '../services/callSessionService';

const RealTimeCoaching: React.FC = () => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isMicOn, setIsMicOn] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [isAudioOn, setIsAudioOn] = useState(true);
  const [coachingMode, setCoachingMode] = useState<'silent' | 'whisper' | 'visual'>('visual');
  const [showPermissionDialog, setShowPermissionDialog] = useState(false);
  const [callDuration, setCallDuration] = useState(0);

  const {
    isRequesting,
    hasPermission,
    permissionDenied,
    error: permissionError,
    stream,
    requestPermissions,
    stopStream,
    resetState
  } = useMediaPermissions();

  const [currentInsights, setCurrentInsights] = useState({
    customerSentiment: 'positive',
    engagementLevel: 78,
    objectionRisk: 'low',
    nextBestAction: 'Ask about budget timeline',
    voiceTone: 'confident',
    speakingPace: 'optimal'
  });

  // Timer effect for call duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isCallActive) {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isCallActive]);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartDemoCall = async () => {
    setShowPermissionDialog(true);
  };

  const handlePermissionDialogClose = () => {
    setShowPermissionDialog(false);
    resetState();
  };

  const handleRequestPermissions = async () => {
    const success = await requestPermissions({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 }
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    if (success) {
      // Permissions granted, proceed with call setup
      setTimeout(() => {
        setShowPermissionDialog(false);
        startCall();
      }, 1000);
    }
  };
  const realTimeCoaching = [
    {
      type: 'suggestion',
      priority: 'high',
      message: 'Customer mentioned "budget concerns" - pivot to ROI discussion',
      timestamp: '2 seconds ago',
      confidence: 94,
      icon: Lightbulb,
      color: 'text-yellow-400'
    },
    {
      type: 'warning',
      priority: 'medium',
      message: 'Speaking pace is 15% faster than optimal - slow down',
      timestamp: '5 seconds ago',
      confidence: 87,
      icon: AlertTriangle,
      color: 'text-orange-400'
    },
    {
      type: 'positive',
      priority: 'low',
      message: 'Great rapport building - customer engagement up 23%',
      timestamp: '12 seconds ago',
      confidence: 91,
      icon: CheckCircle,
      color: 'text-green-400'
    },
    {
      type: 'insight',
      priority: 'medium',
      message: 'Customer voice stress indicators suggest price sensitivity',
      timestamp: '18 seconds ago',
      confidence: 82,
      icon: Brain,
      color: 'text-purple-400'
    }
  ];

  const customerAnalysis = {
    personality: 'Analytical',
    communicationStyle: 'Direct',
    decisionMakingStyle: 'Data-driven',
    currentMood: 'Cautiously optimistic',
    keyMotivators: ['Cost savings', 'Efficiency', 'Risk mitigation'],
    painPoints: ['Budget constraints', 'Implementation timeline', 'Team adoption']
  };

  const suggestedResponses = [
    {
      scenario: 'Price objection',
      response: "I understand budget is a key consideration. Let me show you how our solution typically pays for itself within 6 months through efficiency gains.",
      confidence: 89,
      reasoning: 'Addresses concern while pivoting to value'
    },
    {
      scenario: 'Timeline concern',
      response: "We can implement this in phases, starting with your highest-impact areas first. This reduces initial investment and shows quick wins.",
      confidence: 92,
      reasoning: 'Reduces perceived risk and complexity'
    },
    {
      scenario: 'Feature question',
      response: "That's exactly what our enterprise clients love most. Let me show you a quick demo of how [Company X] uses this feature.",
      confidence: 85,
      reasoning: 'Social proof with relevant example'
    }
  ];

  const voiceAnalytics = {
    customerMetrics: {
      sentiment: 72,
      engagement: 78,
      stressLevel: 34,
      interestLevel: 81,
      objectionLikelihood: 28
    },
    repMetrics: {
      confidence: 85,
      pace: 'optimal',
      clarity: 92,
      enthusiasm: 76,
      rapport: 88
    }
  };

  const [callSessionId, setCallSessionId] = useState<string>('');
  const [pastSessions, setPastSessions] = useState<PastCallSession[]>([]);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  const loadPastSessions = () => {
    listCompletedSessions()
      .then((sessions) => {
        setPastSessions(sessions);
        setSessionsError(null);
      })
      .catch((e) => setSessionsError(e.message || 'Could not load past sessions'));
  };

  useEffect(() => {
    loadPastSessions();
  }, []);

  const startCall = async () => {
    setIsCallActive(true);
    setIsMicOn(true);
    setIsVideoOn(true);
    setCallDuration(0);
    try {
      const session = await createCallSession(coachingMode);
      setCallSessionId(session.id);
    } catch (e) {
      console.error('Session creation error:', e);
    }
  };

  const endCall = () => {
    if (callSessionId) {
      endCallSession(callSessionId, callDuration)
        .then(() => loadPastSessions())
        .catch((e) => console.error('Failed to finalize session:', e));
    }
    setIsCallActive(false);
    setIsMicOn(false);
    setIsVideoOn(false);
    setCallDuration(0);
    stopStream();
    setCallSessionId('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Real-Time AI Coaching</h1>
          <p className="text-gray-400">Hybrid human-AI model for live sales negotiation assistance</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 px-3 py-2 bg-purple-600/20 text-purple-400 rounded-lg">
            <Bot className="w-4 h-4" />
            <span>AI Coach Active</span>
          </div>
          <select 
            value={coachingMode}
            onChange={(e) => setCoachingMode(e.target.value as any)}
            className="bg-gray-700 border border-gray-600 rounded-lg text-white px-3 py-2 focus:outline-none focus:border-blue-500"
          >
            <option value="visual">Visual Only</option>
            <option value="whisper">Audio Whisper</option>
            <option value="silent">Silent Mode</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Call Interface */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Active Call</h2>
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${isCallActive ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
                <span className={`text-sm ${isCallActive ? 'text-green-400' : 'text-gray-400'}`}>
                  {isCallActive ? 'Live' : 'Inactive'}
                </span>
              </div>
            </div>

            {isCallActive ? (
              <div className="space-y-6">
                <VideoCallInterface
                  stream={stream}
                  isVideoEnabled={isVideoOn}
                  isAudioEnabled={isMicOn}
                  onVideoToggle={() => setIsVideoOn(!isVideoOn)}
                  onAudioToggle={() => setIsMicOn(!isMicOn)}
                  participantName="Sarah Johnson"
                  participantCompany="TechCorp Inc."
                />

                {/* Call Info Bar */}
                <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4 text-blue-400" />
                        <span className="text-white font-medium">{formatDuration(callDuration)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Users className="w-4 h-4 text-green-400" />
                        <span className="text-gray-300 text-sm">Discovery Call</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {stream && (
                        <div className="flex items-center space-x-2 text-green-400 text-sm">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                          <span>Live</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center space-x-4">
                  <button 
                    onClick={() => setIsMicOn(!isMicOn)}
                    className={`p-3 rounded-full transition-colors ${
                      isMicOn ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    {isMicOn ? <Mic className="w-5 h-5 text-white" /> : <MicOff className="w-5 h-5 text-white" />}
                  </button>
                  
                  <button 
                    onClick={() => setIsVideoOn(!isVideoOn)}
                    className={`p-3 rounded-full transition-colors ${
                      isVideoOn ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-600 hover:bg-gray-700'
                    }`}
                  >
                    {isVideoOn ? <Video className="w-5 h-5 text-white" /> : <VideoOff className="w-5 h-5 text-white" />}
                  </button>
                  
                  <button 
                    onClick={() => setIsAudioOn(!isAudioOn)}
                    className={`p-3 rounded-full transition-colors ${
                      isAudioOn ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-600 hover:bg-gray-700'
                    }`}
                  >
                    {isAudioOn ? <Volume2 className="w-5 h-5 text-white" /> : <VolumeX className="w-5 h-5 text-white" />}
                  </button>
                  
                  <button 
                    onClick={endCall}
                    className="p-3 bg-red-600 hover:bg-red-700 rounded-full transition-colors"
                  >
                    <PhoneOff className="w-5 h-5 text-white" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Phone className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <h3 className="text-white font-semibold mb-2">No Active Call</h3>
                <p className="text-gray-400 mb-6">Start a call to begin real-time AI coaching</p>
                <button 
                  onClick={handleStartDemoCall}
                  className="flex items-center space-x-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors mx-auto"
                >
                  <Camera className="w-5 h-5" />
                  Start Demo Call
                </button>
                
                {/* Browser Compatibility Notice */}
                <div className="mt-4 p-3 bg-blue-600/10 border border-blue-600/20 rounded-lg">
                  <div className="flex items-start space-x-2">
                    <Shield className="w-4 h-4 text-blue-400 mt-0.5" />
                    <div className="text-left">
                      <p className="text-blue-300 text-sm font-medium">Browser Requirements</p>
                      <p className="text-blue-400 text-xs mt-1">
                        Requires Chrome 53+, Firefox 36+, Safari 11+, or Edge 12+ with HTTPS
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Past Sessions */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-blue-500" />
              Completed Call Sessions
            </h2>
            {sessionsError ? (
              <p className="text-red-400 text-sm">{sessionsError}</p>
            ) : pastSessions.length === 0 ? (
              <p className="text-gray-400 text-sm">
                No completed call sessions yet. Finish a call and it will appear here with its date and duration.
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {pastSessions.map((session) => (
                  <div key={session.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                    <div>
                      <p className="text-white text-sm font-medium">
                        {new Date(session.started_at).toLocaleDateString(undefined, {
                          year: 'numeric', month: 'short', day: 'numeric'
                        })}
                      </p>
                      <p className="text-gray-400 text-xs">
                        {new Date(session.started_at).toLocaleTimeString(undefined, {
                          hour: '2-digit', minute: '2-digit'
                        })} · {session.coaching_mode} mode
                      </p>
                    </div>
                    <span className="text-blue-400 text-sm font-semibold">
                      {formatDuration(session.duration_seconds)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real-time Coaching Feed */}
          {isCallActive && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                <Zap className="w-5 h-5 mr-2 text-blue-500" />
                Live Coaching Feed
              </h2>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {realTimeCoaching.map((coaching, index) => {
                  const Icon = coaching.icon;
                  return (
                    <div key={index} className="p-3 bg-gray-700/50 rounded-lg border-l-4 border-blue-500">
                      <div className="flex items-start space-x-3">
                        <Icon className={`w-4 h-4 mt-0.5 ${coaching.color}`} />
                        <div className="flex-1">
                          <p className="text-white text-sm font-medium">{coaching.message}</p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-gray-400 text-xs">{coaching.timestamp}</span>
                            <span className="text-blue-400 text-xs">{coaching.confidence}% confidence</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Suggested Responses */}
          {isCallActive && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                <MessageSquare className="w-5 h-5 mr-2 text-green-500" />
                AI-Suggested Responses
              </h2>
              <div className="space-y-4">
                {suggestedResponses.map((suggestion, index) => (
                  <div key={index} className="p-4 bg-gray-700/50 rounded-lg border border-gray-600">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-blue-400 text-sm font-medium">{suggestion.scenario}</span>
                      <span className="text-green-400 text-sm">{suggestion.confidence}%</span>
                    </div>
                    <p className="text-white text-sm mb-2">"{suggestion.response}"</p>
                    <p className="text-gray-400 text-xs">{suggestion.reasoning}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>


      {/* Media Permission Dialog */}
      <MediaPermissionDialog
        isOpen={showPermissionDialog}
        isRequesting={isRequesting}
        hasPermission={hasPermission}
        permissionDenied={permissionDenied}
        error={permissionError}
        onClose={handlePermissionDialogClose}
        onRetry={handleRequestPermissions}
        onProceed={startCall}
      />
        {/* Analytics Sidebar */}
        <div className="space-y-6">
          {/* Voice Analytics */}
          {isCallActive && (
            <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
                <Brain className="w-5 h-5 mr-2 text-purple-500" />
                Voice Analytics
              </h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-white font-medium mb-3 flex items-center">
                    <Ear className="w-4 h-4 mr-2 text-blue-400" />
                    Customer Metrics
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(voiceAnalytics.customerMetrics).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-gray-400 text-sm capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-gray-600 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${typeof value === 'number' ? value : 50}%` }}
                            ></div>
                          </div>
                          <span className="text-white text-sm font-medium w-8">
                            {typeof value === 'number' ? value : value}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-white font-medium mb-3 flex items-center">
                    <Eye className="w-4 h-4 mr-2 text-green-400" />
                    Your Performance
                  </h3>
                  <div className="space-y-2">
                    {Object.entries(voiceAnalytics.repMetrics).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-gray-400 text-sm capitalize">{key}</span>
                        <div className="flex items-center space-x-2">
                          <div className="w-16 bg-gray-600 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-purple-500 to-blue-500 h-2 rounded-full transition-all duration-500"
                              style={{ width: `${typeof value === 'number' ? value : 75}%` }}
                            ></div>
                          </div>
                          <span className="text-white text-sm font-medium w-8">
                            {typeof value === 'number' ? value : value}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Customer Analysis */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
              <Target className="w-5 h-5 mr-2 text-orange-500" />
              Customer Analysis
            </h2>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-white font-medium mb-2">Profile</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Personality:</span>
                    <span className="text-white">{customerAnalysis.personality}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Style:</span>
                    <span className="text-white">{customerAnalysis.communicationStyle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Decision Making:</span>
                    <span className="text-white">{customerAnalysis.decisionMakingStyle}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Current Mood:</span>
                    <span className="text-green-400">{customerAnalysis.currentMood}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-white font-medium mb-2">Key Motivators</h3>
                <div className="flex flex-wrap gap-1">
                  {customerAnalysis.keyMotivators.map((motivator, index) => (
                    <span key={index} className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
                      {motivator}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-white font-medium mb-2">Pain Points</h3>
                <div className="flex flex-wrap gap-1">
                  {customerAnalysis.painPoints.map((pain, index) => (
                    <span key={index} className="px-2 py-1 bg-red-600/20 text-red-400 text-xs rounded-full">
                      {pain}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Current Insights */}
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h2 className="text-lg font-semibold text-white mb-4 flex items-center">
              <Heart className="w-5 h-5 mr-2 text-red-500" />
              Live Insights
            </h2>
            
            <div className="space-y-3">
              <div className="p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-400 text-sm">Sentiment</span>
                  <span className="text-green-400 text-sm font-medium capitalize">{currentInsights.customerSentiment}</span>
                </div>
              </div>
              
              <div className="p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-400 text-sm">Engagement</span>
                  <span className="text-blue-400 text-sm font-medium">{currentInsights.engagementLevel}%</span>
                </div>
              </div>
              
              <div className="p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-gray-400 text-sm">Objection Risk</span>
                  <span className="text-orange-400 text-sm font-medium capitalize">{currentInsights.objectionRisk}</span>
                </div>
              </div>
              
              <div className="p-3 bg-blue-600/10 border border-blue-600/20 rounded-lg">
                <p className="text-blue-300 text-sm font-medium mb-1">Next Best Action</p>
                <p className="text-white text-sm">{currentInsights.nextBestAction}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RealTimeCoaching;