import React, { useState } from 'react';
import { 
  Brain, 
  Cpu, 
  Database, 
  Network, 
  Zap, 
  Bot, 
  MessageSquare, 
  TrendingUp, 
  Settings, 
  CheckCircle, 
  AlertCircle, 
  Clock, 
  Target, 
  Layers, 
  GitBranch, 
  Mic, 
  Mail, 
  BarChart3 
} from 'lucide-react';

const AIArchitecture: React.FC = () => {
  const [selectedService, setSelectedService] = useState<string | null>(null);

  const nvidiaServices = [
    {
      id: 'llama-3.3-70b',
      name: 'Llama 3.3 70B',
      type: 'Reasoning Engine',
      status: 'active',
      description: 'Advanced reasoning for complex sales scenarios and strategic decision making',
      metrics: {
        latency: '120ms',
        accuracy: '94.2%',
        throughput: '1.2K req/min'
      },
      capabilities: [
        'Multi-step reasoning',
        'Context understanding',
        'Strategic planning',
        'Decision optimization'
      ]
    },
    {
      id: 'nemo-retriever',
      name: 'NeMo Retriever',
      type: 'CRM Data Engine',
      status: 'active',
      description: 'Intelligent CRM data retrieval and contextual information synthesis',
      metrics: {
        latency: '45ms',
        accuracy: '97.8%',
        throughput: '5.2K req/min'
      },
      capabilities: [
        'Semantic search',
        'Data synthesis',
        'Context retrieval',
        'Real-time indexing'
      ]
    },
    {
      id: 'nvidia-riva',
      name: 'NVIDIA Riva',
      type: 'Voice Synthesis',
      status: 'active',
      description: 'Real-time voice synthesis for negotiation coaching and communication',
      metrics: {
        latency: '80ms',
        quality: '99.1%',
        throughput: '800 req/min'
      },
      capabilities: [
        'Real-time TTS',
        'Voice cloning',
        'Emotion synthesis',
        'Multi-language support'
      ]
    }
  ];

  const langGraphWorkflows = [
    {
      id: 'lead-qualification',
      name: 'Lead Qualification Pipeline',
      steps: 7,
      avgDuration: '3.2 minutes',
      successRate: '89.4%',
      description: 'Multi-step lead scoring and qualification process',
      workflow: [
        'Data enrichment',
        'Sentiment analysis',
        'Behavioral scoring',
        'Intent detection',
        'Fit assessment',
        'Priority ranking',
        'Action recommendation'
      ]
    },
    {
      id: 'outreach-optimization',
      name: 'Outreach Optimization',
      steps: 5,
      avgDuration: '1.8 minutes',
      successRate: '76.2%',
      description: 'Personalized outreach strategy and content generation',
      workflow: [
        'Persona analysis',
        'Channel selection',
        'Content generation',
        'Timing optimization',
        'A/B test setup'
      ]
    },
    {
      id: 'negotiation-strategy',
      name: 'Negotiation Strategy',
      steps: 9,
      avgDuration: '5.7 minutes',
      successRate: '82.1%',
      description: 'Dynamic negotiation planning and real-time coaching',
      workflow: [
        'Stakeholder mapping',
        'BATNA analysis',
        'Concession planning',
        'Objection preparation',
        'Value proposition',
        'Timing strategy',
        'Risk assessment',
        'Counter-offer generation',
        'Closing tactics'
      ]
    }
  ];

  const realTimeFeatures = [
    {
      feature: 'Lead Scoring with Sentiment',
      technology: 'Llama 3.3 70B + NeMo',
      status: 'active',
      performance: '94.2% accuracy',
      description: 'Real-time lead scoring incorporating sentiment analysis from multiple touchpoints'
    },
    {
      feature: 'Autonomous Email A/B Testing',
      technology: 'Twilio API + LangGraph',
      status: 'active',
      performance: '43% open rate improvement',
      description: 'Automated email drafting with continuous A/B testing and optimization'
    },
    {
      feature: 'Voice Coaching Synthesis',
      technology: 'NVIDIA Riva',
      status: 'active',
      performance: '89% coaching effectiveness',
      description: 'Real-time voice synthesis for negotiation coaching and guidance'
    },
    {
      feature: 'Multi-modal Analysis',
      technology: 'NVIDIA NIM Stack',
      status: 'active',
      performance: '91% context accuracy',
      description: 'Combined voice, text, and behavioral analysis for comprehensive insights'
    }
  ];

  const architectureMetrics = {
    totalRequests: '47.2K',
    avgLatency: '85ms',
    uptime: '99.97%',
    accuracy: '93.8%',
    costOptimization: '67%',
    energyEfficiency: '89%'
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">AI Architecture</h1>
          <p className="text-gray-400">NVIDIA NIM microservices with LangGraph orchestration</p>
        </div>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2 px-3 py-2 bg-green-600/20 text-green-400 rounded-lg">
            <CheckCircle className="w-4 h-4" />
            <span>All services operational</span>
          </div>
        </div>
      </div>

      {/* Architecture Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {Object.entries(architectureMetrics).map(([key, value]) => (
          <div key={key} className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-gray-400 text-sm font-medium capitalize">
                {key.replace(/([A-Z])/g, ' $1')}
              </h2>
              <Cpu className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {/* NVIDIA NIM Services */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
          <Brain className="w-5 h-5 mr-2 text-green-500" />
          NVIDIA NIM Microservices
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {nvidiaServices.map((service) => (
            <div 
              key={service.id}
              onClick={() => setSelectedService(service.id)}
              className="p-6 bg-gray-700/50 rounded-lg border border-gray-600 hover:border-green-500 cursor-pointer transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="text-white font-semibold">{service.name}</h4>
                  <p className="text-green-400 text-sm">{service.type}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-green-400 text-sm">{service.status}</span>
                </div>
              </div>
              
              <p className="text-gray-300 text-sm mb-4">{service.description}</p>
              
              <div className="grid grid-cols-2 gap-4 mb-4">
                {Object.entries(service.metrics).map(([key, value]) => (
                  <div key={key}>
                    <p className="text-gray-400 text-xs capitalize">{key}</p>
                    <p className="text-white font-medium text-sm">{value}</p>
                  </div>
                ))}
              </div>
              
              <div className="space-y-2">
                <p className="text-gray-400 text-xs font-medium">Capabilities:</p>
                <div className="flex flex-wrap gap-1">
                  {service.capabilities.map((capability, index) => (
                    <span key={index} className="px-2 py-1 bg-green-600/20 text-green-400 text-xs rounded-full">
                      {capability}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* LangGraph Workflows */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
          <GitBranch className="w-5 h-5 mr-2 text-blue-500" />
          LangGraph Multi-Step Planning
        </h3>
        
        <div className="space-y-6">
          {langGraphWorkflows.map((workflow) => (
            <div key={workflow.id} className="p-6 bg-gray-700/50 rounded-lg border border-gray-600">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="text-white font-semibold mb-2">{workflow.name}</h4>
                  <p className="text-gray-300 text-sm">{workflow.description}</p>
                </div>
                <div className="text-right">
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-400">Steps</p>
                      <p className="text-white font-medium">{workflow.steps}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Duration</p>
                      <p className="text-white font-medium">{workflow.avgDuration}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">Success Rate</p>
                      <p className="text-green-400 font-medium">{workflow.successRate}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-gray-400 text-sm font-medium">Workflow Steps:</p>
                <div className="flex flex-wrap gap-2">
                  {workflow.workflow.map((step, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <span className="px-3 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full">
                        {index + 1}. {step}
                      </span>
                      {index < workflow.workflow.length - 1 && (
                        <span className="text-gray-500">→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Real-Time Features */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
          <Zap className="w-5 h-5 mr-2 text-purple-500" />
          Real-Time AI Features
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {realTimeFeatures.map((feature, index) => (
            <div key={index} className="p-6 bg-gray-700/50 rounded-lg border border-gray-600">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-white font-semibold">{feature.feature}</h4>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-green-400 text-sm">{feature.status}</span>
                </div>
              </div>
              
              <p className="text-gray-300 text-sm mb-3">{feature.description}</p>
              
              <div className="flex items-center justify-between">
                <span className="text-blue-400 text-sm font-medium">{feature.technology}</span>
                <span className="text-green-400 text-sm font-medium">{feature.performance}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* System Integration Map */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-6 flex items-center">
          <Network className="w-5 h-5 mr-2 text-orange-500" />
          System Integration Architecture
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-4">
            <h4 className="text-white font-medium flex items-center">
              <Database className="w-4 h-4 mr-2 text-blue-400" />
              Data Layer
            </h4>
            <div className="space-y-2">
              {['CRM Systems', 'Email Platforms', 'Voice Analytics', 'Behavioral Data'].map((item, index) => (
                <div key={index} className="p-3 bg-blue-600/10 border border-blue-600/20 rounded-lg">
                  <span className="text-blue-300 text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="space-y-4">
            <h4 className="text-white font-medium flex items-center">
              <Brain className="w-4 h-4 mr-2 text-purple-400" />
              AI Processing
            </h4>
            <div className="space-y-2">
              {['Llama 3.3 70B', 'NeMo Retriever', 'NVIDIA Riva', 'LangGraph'].map((item, index) => (
                <div key={index} className="p-3 bg-purple-600/10 border border-purple-600/20 rounded-lg">
                  <span className="text-purple-300 text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="space-y-4">
            <h4 className="text-white font-medium flex items-center">
              <Target className="w-4 h-4 mr-2 text-green-400" />
              Output Layer
            </h4>
            <div className="space-y-2">
              {['Real-time Coaching', 'Automated Outreach', 'Deal Insights', 'Performance Analytics'].map((item, index) => (
                <div key={index} className="p-3 bg-green-600/10 border border-green-600/20 rounded-lg">
                  <span className="text-green-300 text-sm">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIArchitecture;