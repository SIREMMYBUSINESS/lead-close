import React, { useState, useEffect, useCallback } from 'react';
import { Mail, Bot, Zap, Target, CreditCard as Edit, Play, Pause, Settings, Plus, RefreshCw, Sparkles, Brain, FileText, BarChart3, ChevronDown, ChevronUp, Send, AlertCircle, CheckCircle2, Star, TrendingUp, Clock, MessageSquare, DollarSign, Activity, Calendar } from 'lucide-react';
import { NewCampaignModal, CampaignData } from './NewCampaignModal';
import { CampaignModal, CampaignModalMode } from './CampaignModal';
import { AIGenerateTemplateModal, GeneratedTemplate } from './AIGenerateTemplateModal';
import { TemplatePreviewModal } from './TemplatePreviewModal';
import { campaignService } from '../services/campaignService';
import { emailTemplateService } from '../services/emailTemplateService';
import { emailAnalyticsService, KPIMetrics, TemplatePerformance, ABTestMetrics } from '../services/emailAnalyticsService';
import { automationRulesService, AutomationRule, CreateRuleData, TriggerType, ActionType } from '../services/automationRulesService';
import { abTestService, ABTest, TestType } from '../services/abTestService';
import { aiEmailService, EmailGenerationRequest, GeneratedEmail, LeadResearch, SubjectVariant, FollowupSequence, QualityReview, GeneratedEmailRecord } from '../services/aiEmailService';
import { optimizationService, ReplyAnalysisResult, ConversionPredictionResult, SendTimeResult, RevenueIntelligence, OptimizationHistoryEntry } from '../services/optimizationService';
import { Campaign } from '../lib/supabaseClient';

const OutreachAutomation: React.FC = () => {
  const [activeTab, setActiveTab] = useState('campaigns');
  const [showNewCampaignModal, setShowNewCampaignModal] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCampaignModal, setShowCampaignModal] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [campaignModalMode, setCampaignModalMode] = useState<CampaignModalMode>('view');

  const [showAIGenerateModal, setShowAIGenerateModal] = useState(false);
  const [showTemplatePreview, setShowTemplatePreview] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Sprint 1 data states
  const [kpiMetrics, setKpiMetrics] = useState<KPIMetrics | null>(null);
  const [templatePerformance, setTemplatePerformance] = useState<TemplatePerformance[]>([]);
  const [abTests, setAbTests] = useState<ABTestMetrics[]>([]);
  const [automationRules, setAutomationRules] = useState<AutomationRule[]>([]);
  const [kpiLoading, setKpiLoading] = useState(true);

  // Sprint 2 AI states
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiGeneratedEmail, setAiGeneratedEmail] = useState<GeneratedEmail | null>(null);
  const [aiLeadResearch, setAiLeadResearch] = useState<LeadResearch | null>(null);
  const [aiSequence, setAiSequence] = useState<FollowupSequence | null>(null);
  const [aiGeneratedEmails, setAiGeneratedEmails] = useState<GeneratedEmailRecord[]>([]);
  const [aiSubjectVariants, setAiSubjectVariants] = useState<SubjectVariant[]>([]);
  const [showLeadForm, setShowLeadForm] = useState(true);

  // AI form state
  const [leadForm, setLeadForm] = useState<EmailGenerationRequest>({
    lead_name: '',
    company: '',
    industry: '',
    job_title: '',
    company_size: '',
    website: '',
    lead_score: 50,
    pain_points: [],
    recent_activity: '',
    personalization_level: 2,
    tone: 'professional',
    email_type: 'introduction',
  });

  const [painPointInput, setPainPointInput] = useState('');

  // Sprint 3 Optimization states
  const [replyText, setReplyText] = useState('');
  const [replyAnalysis, setReplyAnalysis] = useState<ReplyAnalysisResult | null>(null);
  const [conversionPrediction, setConversionPrediction] = useState<ConversionPredictionResult | null>(null);
  const [sendTimeResult, setSendTimeResult] = useState<SendTimeResult | null>(null);
  const [revenueIntel, setRevenueIntel] = useState<RevenueIntelligence | null>(null);
  const [optimizationHistory, setOptimizationHistory] = useState<OptimizationHistoryEntry[]>([]);
  const [optimizing, setOptimizing] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    setLoading(true);
    setKpiLoading(true);
    await Promise.all([
      loadCampaigns(),
      loadKPIs(),
      loadTemplatePerformance(),
      loadABTests(),
      loadAutomationRules(),
      loadAIGeneratedEmails(),
      loadRevenueIntelligence(),
    ]);
    setLoading(false);
    setKpiLoading(false);
  };

  const loadCampaigns = async () => {
    try {
      const data = await campaignService.getAllCampaigns();
      setCampaigns(data);
    } catch (error) {
      console.error('Error loading campaigns:', error);
    }
  };

  const loadKPIs = async () => {
    try {
      const metrics = await emailAnalyticsService.getKPIMetrics();
      setKpiMetrics(metrics);
    } catch (error) {
      console.error('Error loading KPIs:', error);
    }
  };

  const loadTemplatePerformance = async () => {
    try {
      const perf = await emailAnalyticsService.getTemplatePerformance();
      setTemplatePerformance(perf);
    } catch (error) {
      console.error('Error loading template performance:', error);
    }
  };

  const loadABTests = async () => {
    try {
      const tests = await abTestService.getAllTests();
      setAbTests(tests.map(t => ({
        id: t.id,
        name: t.name,
        testType: t.test_type,
        status: t.status,
        variantA: {
          sends: t.variant_a_sends,
          opens: t.variant_a_opens,
          clicks: t.variant_a_clicks,
          replies: t.variant_a_replies,
          unsubscribes: t.variant_a_unsubscribes,
          openRate: t.variant_a_sends > 0 ? ((t.variant_a_opens || 0) / t.variant_a_sends) * 100 : 0,
          clickRate: t.variant_a_sends > 0 ? ((t.variant_a_clicks || 0) / t.variant_a_sends) * 100 : 0,
        },
        variantB: {
          sends: t.variant_b_sends,
          opens: t.variant_b_opens,
          clicks: t.variant_b_clicks,
          replies: t.variant_b_replies,
          unsubscribes: t.variant_b_unsubscribes,
          openRate: t.variant_b_sends > 0 ? ((t.variant_b_opens || 0) / t.variant_b_sends) * 100 : 0,
          clickRate: t.variant_b_sends > 0 ? ((t.variant_b_clicks || 0) / t.variant_b_sends) * 100 : 0,
        },
        confidenceLevel: t.confidence_level || 0,
        winner: t.winner || '',
      })));
    } catch (error) {
      console.error('Error loading A/B tests:', error);
    }
  };

  const loadAutomationRules = async () => {
    try {
      const rules = await automationRulesService.getAllRules();
      setAutomationRules(rules);
    } catch (error) {
      console.error('Error loading automation rules:', error);
    }
  };

  const loadAIGeneratedEmails = async () => {
    try {
      const emails = await aiEmailService.getGeneratedEmails(10);
      setAiGeneratedEmails(emails);
    } catch (error) {
      console.error('Error loading AI emails:', error);
    }
  };

  const loadRevenueIntelligence = async () => {
    try {
      const intel = await optimizationService.getRevenueIntelligence();
      setRevenueIntel(intel);
    } catch (error) {
      console.error('Error loading revenue intelligence:', error);
    }
  };

  // Sprint 3 handlers
  const handleAnalyzeReply = async () => {
    if (!replyText.trim()) return;
    setOptimizing(true);
    try {
      const result = await optimizationService.analyzeReply({
        reply_text: replyText,
        lead_name: leadForm.lead_name,
        company: leadForm.company,
      });
      setReplyAnalysis(result);
    } catch (error) {
      console.error('Reply analysis error:', error);
      showErrorMessage('Reply analysis failed. Check API configuration.');
    } finally {
      setOptimizing(false);
    }
  };

  const handlePredictConversion = async () => {
    setOptimizing(true);
    try {
      const result = await optimizationService.predictConversion({
        lead_score: leadForm.lead_score,
        industry: leadForm.industry,
        company_size: leadForm.company_size,
      });
      setConversionPrediction(result);
    } catch (error) {
      console.error('Conversion prediction error:', error);
      showErrorMessage('Conversion prediction failed. Check API configuration.');
    } finally {
      setOptimizing(false);
    }
  };

  const handlePredictSendTime = async () => {
    setOptimizing(true);
    try {
      const result = await optimizationService.predictSendTime({
        industry: leadForm.industry,
        company_size: leadForm.company_size,
        timezone: 'UTC',
      });
      setSendTimeResult(result);
    } catch (error) {
      console.error('Send-time prediction error:', error);
      showErrorMessage('Send-time prediction failed. Check API configuration.');
    } finally {
      setOptimizing(false);
    }
  };

  const handleCreateCampaign = async (campaignData: CampaignData) => {
    try {
      await campaignService.createCampaign({
        campaign_name: campaignData.campaignName,
        channel: campaignData.channel,
        audience_size: campaignData.audienceSize,
        start_date: campaignData.startDate,
        notes: campaignData.notes,
        status: 'active'
      });
      await loadCampaigns();
    } catch (error) {
      console.error('Error creating campaign:', error);
      throw error;
    }
  };

  const openCampaignModal = (campaign: Campaign, mode: CampaignModalMode) => {
    setSelectedCampaign(campaign);
    setCampaignModalMode(mode);
    setShowCampaignModal(true);
  };

  const closeCampaignModal = () => {
    setShowCampaignModal(false);
    setSelectedCampaign(null);
  };

  const handleSaveCampaign = async (campaign: Campaign) => {
    try {
      await campaignService.updateCampaign({
        id: campaign.id,
        campaign_name: campaign.campaign_name,
        channel: campaign.channel,
        audience_size: campaign.audience_size,
        start_date: campaign.start_date,
        notes: campaign.notes
      });
      await loadCampaigns();
    } catch (error) {
      console.error('Error updating campaign:', error);
      throw error;
    }
  };

  const handleDeleteCampaign = async (campaignId: string) => {
    try {
      await campaignService.deleteCampaign(campaignId);
      await loadCampaigns();
    } catch (error) {
      console.error('Error deleting campaign:', error);
    }
  };

  const handleStatusChange = async (campaignId: string, status: string) => {
    try {
      await campaignService.updateCampaign({ id: campaignId, status });
      await loadCampaigns();
    } catch (error) {
      console.error('Error changing campaign status:', error);
    }
  };

  const handleGenerateTemplate = async (template: GeneratedTemplate) => {
    try {
      await emailTemplateService.createTemplate({
        name: template.name,
        subject: template.subject,
        body: template.body,
        category: template.category,
        ai_optimized: true,
      });
      await loadTemplatePerformance();
      showSuccessMessage('Template generated and saved successfully!');
    } catch (error) {
      console.error('Error saving generated template:', error);
    }
  };

  const handlePreviewTemplate = (template: any) => {
    setSelectedTemplate(template);
    setShowTemplatePreview(true);
  };

  const handleUseTemplate = (templateId: string) => {
    showSuccessMessage('Template applied! Ready to use in your campaigns.');
  };

  const handleToggleAutomationRule = async (ruleId: string, isActive: boolean) => {
    await automationRulesService.toggleRule(ruleId, !isActive);
    await loadAutomationRules();
  };

  const handleDeleteAutomationRule = async (ruleId: string) => {
    await automationRulesService.deleteRule(ruleId);
    await loadAutomationRules();
    showSuccessMessage('Automation rule deleted.');
  };

  // Sprint 2: AI Email Generation
  const handleAIGenerateEmail = async () => {
    setAiGenerating(true);
    setAiGeneratedEmail(null);
    setAiLeadResearch(null);
    try {
      const result = await aiEmailService.generateEmail(leadForm);
      setAiGeneratedEmail(result);
      setAiLeadResearch(result.lead_research);
      setAiSubjectVariants(result.subject_variants);
      setShowLeadForm(false);
      await loadAIGeneratedEmails();
    } catch (error) {
      console.error('AI generation error:', error);
      showErrorMessage('AI generation failed. Check API configuration.');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAIResearchLead = async () => {
    setAiGenerating(true);
    try {
      const research = await aiEmailService.researchLead(leadForm);
      setAiLeadResearch(research);
    } catch (error) {
      console.error('Lead research error:', error);
    } finally {
      setAiGenerating(false);
    }
  };

  const handleAISequence = async () => {
    setAiGenerating(true);
    try {
      const seq = await aiEmailService.generateSequence({
        ...leadForm,
        tone: leadForm.tone,
        total_steps: 4,
      });
      setAiSequence(seq);
    } catch (error) {
      console.error('Sequence generation error:', error);
    } finally {
      setAiGenerating(false);
    }
  };

  const addPainPoint = () => {
    if (painPointInput.trim() && !leadForm.pain_points.includes(painPointInput.trim())) {
      setLeadForm({ ...leadForm, pain_points: [...leadForm.pain_points, painPointInput.trim()] });
      setPainPointInput('');
    }
  };

  const removePainPoint = (point: string) => {
    setLeadForm({ ...leadForm, pain_points: leadForm.pain_points.filter(p => p !== point) });
  };

  const showSuccessMessage = (message: string) => {
    setSuccessMessage(message);
    setErrorMessage('');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const showErrorMessage = (message: string) => {
    setErrorMessage(message);
    setSuccessMessage('');
    setTimeout(() => setErrorMessage(''), 4000);
  };

  const renderKPICards = () => {
    const kpi = kpiMetrics || {
      totalSent: 0, deliveryRate: 0, openRate: 0, clickRate: 0,
      replyRate: 0, unsubscribeRate: 0,
    };

    const cards = [
      { label: 'Total Sent', value: kpi.totalSent.toLocaleString(), color: 'text-blue-400' },
      { label: 'Delivery Rate', value: `${kpi.deliveryRate.toFixed(1)}%`, color: 'text-green-400' },
      { label: 'Open Rate', value: `${kpi.openRate.toFixed(1)}%`, color: 'text-yellow-400' },
      { label: 'Click Rate', value: `${kpi.clickRate.toFixed(1)}%`, color: 'text-cyan-400' },
      { label: 'Reply Rate', value: `${kpi.replyRate.toFixed(1)}%`, color: 'text-purple-400' },
      { label: 'Unsubscribe Rate', value: `${kpi.unsubscribeRate.toFixed(1)}%`, color: 'text-red-400' },
    ];

    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {cards.map(card => (
          <div key={card.label} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
            <p className="text-gray-400 text-xs mb-1">{card.label}</p>
            <p className={`text-xl font-bold ${card.color}`}>
              {kpiLoading ? '—' : card.value}
            </p>
          </div>
        ))}
      </div>
    );
  };

  const renderCampaigns = () => (
    <div className="space-y-6">
      {renderKPICards()}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">Active Campaigns</h2>
          <p className="text-gray-400">Manage your automated outreach campaigns</p>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={loadAllData}
            className="flex items-center space-x-2 px-3 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${kpiLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowNewCampaignModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Campaign</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400">No campaigns yet. Create your first campaign to get started!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {campaigns.map((campaign) => (
            <div key={campaign.id} className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-semibold">{campaign.campaign_name}</h3>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    campaign.status === 'active'
                      ? 'bg-green-600/20 text-green-400'
                      : 'bg-orange-600/20 text-orange-400'
                  }`}>
                    {campaign.status}
                  </span>
                  <button onClick={() => openCampaignModal(campaign, 'settings')} className="p-1 hover:bg-gray-600 rounded">
                    <Settings className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Audience</span>
                  <span className="text-white font-medium">{campaign.audience_size}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Sent</span>
                  <span className="text-white font-medium">{campaign.sent}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Open Rate</span>
                  <span className="text-green-400 font-medium">{campaign.open_rate}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Reply Rate</span>
                  <span className="text-blue-400 font-medium">{campaign.reply_rate}%</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400 text-sm">Channel</span>
                  <span className="text-purple-400 font-medium">{campaign.channel}</span>
                </div>
              </div>
              <div className="flex items-center space-x-2 mt-4 pt-4 border-t border-gray-600">
                <button onClick={() => openCampaignModal(campaign, 'view')} className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
                  <Play className="w-4 h-4" /><span>View</span>
                </button>
                <button onClick={() => openCampaignModal(campaign, 'edit')} className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors">
                  <Edit className="w-4 h-4" /><span>Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderTemplates = () => (
    <div className="space-y-6">
      {renderKPICards()}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white mb-2">Email Templates</h2>
          <p className="text-gray-400">AI-optimized templates with real performance metrics</p>
        </div>
        <button onClick={() => setShowAIGenerateModal(true)} className="flex items-center space-x-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors">
          <Bot className="w-4 h-4" /><span>AI Generate</span>
        </button>
      </div>
      {templatePerformance.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400">No templates with performance data yet. Send emails to start tracking metrics.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {templatePerformance.map((template) => (
            <div key={template.templateId} className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <div className="flex items-center space-x-2 mb-2">
                    <h3 className="text-white font-semibold">{template.templateName}</h3>
                    {template.aiOptimized && (
                      <span className="px-2 py-1 bg-purple-600/20 text-purple-400 text-xs rounded-full flex items-center">
                        <Bot className="w-3 h-3 mr-1" />AI Optimized
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-4 text-sm">
                  <div className="text-center"><p className="text-green-400 font-medium">{template.openRate.toFixed(1)}%</p><p className="text-gray-400">Open Rate</p></div>
                  <div className="text-center"><p className="text-blue-400 font-medium">{template.replyRate.toFixed(1)}%</p><p className="text-gray-400">Reply Rate</p></div>
                  <div className="text-center"><p className="text-cyan-400 font-medium">{template.clickRate.toFixed(1)}%</p><p className="text-gray-400">Click Rate</p></div>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <span className="px-2 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full">{template.category}</span>
                  <span className="text-gray-400 text-xs">{template.totalSent} sent</span>
                </div>
                <div className="flex items-center space-x-2">
                  <button onClick={() => handlePreviewTemplate(template)} className="px-3 py-1 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded transition-colors">Preview</button>
                  <button onClick={() => handleUseTemplate(template.templateId)} className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors">Use Template</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderSequences = () => (
    <div className="space-y-6">
      {renderKPICards()}

      {/* A/B Tests */}
      <div className="flex items-center justify-between">
        <div><h2 className="text-xl font-semibold text-white mb-2">Active A/B Tests</h2><p className="text-gray-400">Optimize your outreach with data-driven experiments</p></div>
      </div>
      {abTests.length === 0 ? (
        <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600"><div className="text-center"><BarChart3 className="w-8 h-8 text-gray-500 mx-auto mb-2" /><p className="text-gray-400">No A/B tests running.</p></div></div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {abTests.map((test) => (
            <div key={test.id} className="bg-gray-700/50 rounded-lg p-6 border border-gray-600">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-semibold text-sm">{test.name}</h3>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${test.status === 'running' ? 'bg-green-600/20 text-green-400' : test.status === 'completed' ? 'bg-blue-600/20 text-blue-400' : 'bg-gray-600/20 text-gray-400'}`}>{test.status}</span>
              </div>
              <p className="text-gray-400 text-xs mb-3 capitalize">{test.testType.replace('_', ' ')}</p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-600/30 rounded p-2"><p className="text-gray-400 text-xs mb-1">Variant A</p><p className="text-white">Open: {test.variantA.openRate.toFixed(1)}%</p><p className="text-white">Click: {test.variantA.clickRate.toFixed(1)}%</p></div>
                <div className="bg-gray-600/30 rounded p-2"><p className="text-gray-400 text-xs mb-1">Variant B</p><p className="text-white">Open: {test.variantB.openRate.toFixed(1)}%</p><p className="text-white">Click: {test.variantB.clickRate.toFixed(1)}%</p></div>
              </div>
              {test.confidenceLevel > 0 && (
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs"><span className="text-gray-400">Confidence</span><span className={test.confidenceLevel >= 95 ? 'text-green-400' : 'text-yellow-400'}>{test.confidenceLevel.toFixed(0)}%</span></div>
                  <div className="w-full bg-gray-600 rounded-full h-1.5 mt-1"><div className={`h-1.5 rounded-full ${test.confidenceLevel >= 95 ? 'bg-green-500' : 'bg-yellow-500'}`} style={{ width: `${Math.min(test.confidenceLevel, 100)}%` }} /></div>
                </div>
              )}
              {test.winner && <p className="mt-2 text-green-400 text-xs font-medium">Winner: Variant {test.winner}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Automation Rules */}
      <div className="flex items-center justify-between mt-6">
        <div><h2 className="text-xl font-semibold text-white mb-2">Automation Rules</h2><p className="text-gray-400">Trigger-action rules for automated workflows</p></div>
      </div>
      {automationRules.length === 0 ? (
        <div className="bg-gray-700/50 rounded-lg p-6 border border-gray-600"><div className="text-center"><Zap className="w-8 h-8 text-gray-500 mx-auto mb-2" /><p className="text-gray-400">No automation rules configured.</p></div></div>
      ) : (
        <div className="space-y-3">
          {automationRules.map((rule) => (
            <div key={rule.id} className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg border border-gray-600">
              <div className="flex items-center space-x-3">
                <div className={`w-4 h-4 rounded-full ${rule.is_active ? 'bg-green-500' : 'bg-gray-500'}`} />
                <div>
                  <h3 className="text-white font-medium">{rule.name}</h3>
                  <p className="text-gray-400 text-sm">When <span className="text-blue-400 capitalize">{rule.trigger_type.replace('_', ' ')}</span> → <span className="text-green-400 capitalize">{rule.action_type.replace('_', ' ')}</span></p>
                  {rule.description && <p className="text-gray-500 text-xs mt-1">{rule.description}</p>}
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <span className="text-gray-400 text-xs">{rule.execution_count} runs</span>
                <button onClick={() => handleToggleAutomationRule(rule.id, rule.is_active)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${rule.is_active ? 'bg-blue-600' : 'bg-gray-600'}`}>
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${rule.is_active ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
                <button onClick={() => handleDeleteAutomationRule(rule.id)} className="p-1 hover:bg-red-600/20 rounded text-gray-400 hover:text-red-400 transition-colors">
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // Sprint 2: AI Studio Tab
  const renderAIStudio = () => (
    <div className="space-y-6">
      {renderKPICards()}

      {/* AI Email Generator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Lead Input Form */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-5 h-5 text-yellow-400" />
              <h2 className="text-xl font-semibold text-white">AI Email Generator</h2>
            </div>
            <button
              onClick={() => setShowLeadForm(!showLeadForm)}
              className="text-gray-400 hover:text-white"
            >
              {showLeadForm ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

          {showLeadForm && (
            <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Lead Name *</label>
                  <input value={leadForm.lead_name} onChange={e => setLeadForm({...leadForm, lead_name: e.target.value})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" placeholder="John Smith" />
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Company *</label>
                  <input value={leadForm.company} onChange={e => setLeadForm({...leadForm, company: e.target.value})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" placeholder="Acme Corp" />
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Industry</label>
                  <input value={leadForm.industry} onChange={e => setLeadForm({...leadForm, industry: e.target.value})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" placeholder="SaaS" />
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Job Title</label>
                  <input value={leadForm.job_title} onChange={e => setLeadForm({...leadForm, job_title: e.target.value})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" placeholder="VP Sales" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Company Size</label>
                  <select value={leadForm.company_size} onChange={e => setLeadForm({...leadForm, company_size: e.target.value})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500">
                    <option value="">Select</option>
                    <option value="1-10">1-10</option>
                    <option value="11-50">11-50</option>
                    <option value="51-200">51-200</option>
                    <option value="201-1000">201-1000</option>
                    <option value="1000+">1000+</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Lead Score</label>
                  <input type="number" min="0" max="100" value={leadForm.lead_score} onChange={e => setLeadForm({...leadForm, lead_score: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" />
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Personalization</label>
                  <select value={leadForm.personalization_level} onChange={e => setLeadForm({...leadForm, personalization_level: parseInt(e.target.value) as 1|2|3})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500">
                    <option value={1}>L1: Basic</option>
                    <option value={2}>L2: Advanced</option>
                    <option value={3}>L3: Hyper</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Tone</label>
                  <select value={leadForm.tone} onChange={e => setLeadForm({...leadForm, tone: e.target.value as any})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500">
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="friendly">Friendly</option>
                    <option value="formal">Formal</option>
                    <option value="enthusiastic">Enthusiastic</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-400 text-xs mb-1">Email Type</label>
                  <select value={leadForm.email_type} onChange={e => setLeadForm({...leadForm, email_type: e.target.value as any})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500">
                    <option value="introduction">Introduction</option>
                    <option value="follow_up">Follow-Up</option>
                    <option value="case_study">Case Study</option>
                    <option value="re_engagement">Re-Engagement</option>
                    <option value="demo_request">Demo Request</option>
                    <option value="value_reinforcement">Value Reinforcement</option>
                    <option value="final_follow_up">Final Follow-Up</option>
                  </select>
                </div>
              </div>

              {/* Pain Points */}
              <div>
                <label className="block text-gray-400 text-xs mb-1">Pain Points</label>
                <div className="flex items-center space-x-2 mb-2">
                  <input value={painPointInput} onChange={e => setPainPointInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addPainPoint())} className="flex-1 px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" placeholder="Add pain point..." />
                  <button onClick={addPainPoint} className="px-3 py-2 bg-gray-500 hover:bg-gray-400 text-white rounded text-sm">Add</button>
                </div>
                {leadForm.pain_points.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {leadForm.pain_points.map(p => (
                      <span key={p} className="px-2 py-1 bg-red-600/20 text-red-400 text-xs rounded-full flex items-center space-x-1">
                        <span>{p}</span>
                        <button onClick={() => removePainPoint(p)} className="hover:text-white">x</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-gray-400 text-xs mb-1">Recent Activity</label>
                <input value={leadForm.recent_activity} onChange={e => setLeadForm({...leadForm, recent_activity: e.target.value})} className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500" placeholder="e.g., Expanded into Europe" />
              </div>

              {/* Action buttons */}
              <div className="flex items-center space-x-3 pt-2">
                <button
                  onClick={handleAIGenerateEmail}
                  disabled={aiGenerating || !leadForm.lead_name || !leadForm.company}
                  className="flex-1 flex items-center justify-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-all"
                >
                  {aiGenerating ? (
                    <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /><span>Generating...</span></>
                  ) : (
                    <><Sparkles className="w-4 h-4" /><span>Generate Email</span></>
                  )}
                </button>
                <button onClick={handleAIResearchLead} disabled={aiGenerating} className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center space-x-2">
                  <Brain className="w-4 h-4" /><span>Research</span>
                </button>
                <button onClick={handleAISequence} disabled={aiGenerating} className="px-4 py-2.5 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white rounded-lg transition-colors flex items-center space-x-2">
                  <FileText className="w-4 h-4" /><span>Sequence</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: AI Output */}
        <div className="space-y-4">
          {/* Generated Email Preview */}
          {aiGeneratedEmail ? (
            <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-yellow-400" />
                  <h3 className="text-white font-semibold">AI Generated Email</h3>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${aiGeneratedEmail.spam_risk === 'low' ? 'bg-green-600/20 text-green-400' : aiGeneratedEmail.spam_risk === 'medium' ? 'bg-yellow-600/20 text-yellow-400' : 'bg-red-600/20 text-red-400'}`}>
                    Spam: {aiGeneratedEmail.spam_risk}
                  </span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${aiGeneratedEmail.is_recommended ? 'bg-green-600/20 text-green-400' : 'bg-red-600/20 text-red-400'}`}>
                    {aiGeneratedEmail.is_recommended ? 'Recommended' : 'Review Needed'}
                  </span>
                </div>
              </div>

              {/* Confidence + Quality Scores */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-gray-600/30 rounded p-3">
                  <p className="text-gray-400 text-xs mb-1">Confidence Score</p>
                  <div className="flex items-center space-x-2">
                    <p className="text-lg font-bold text-blue-400">{aiGeneratedEmail.confidence_score}%</p>
                    <div className="flex-1 bg-gray-600 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full" style={{ width: `${aiGeneratedEmail.confidence_score}%` }} /></div>
                  </div>
                </div>
                <div className="bg-gray-600/30 rounded p-3">
                  <p className="text-gray-400 text-xs mb-1">Quality Score</p>
                  <div className="flex items-center space-x-2">
                    <p className="text-lg font-bold text-green-400">{aiGeneratedEmail.quality_score}%</p>
                    <div className="flex-1 bg-gray-600 rounded-full h-2"><div className="bg-green-500 h-2 rounded-full" style={{ width: `${aiGeneratedEmail.quality_score}%` }} /></div>
                  </div>
                </div>
              </div>

              {/* Subject */}
              <div>
                <p className="text-gray-400 text-xs mb-1">Subject Line</p>
                <p className="text-white font-medium bg-gray-600/30 rounded p-2">{aiGeneratedEmail.subject}</p>
              </div>

              {/* Email Body */}
              <div>
                <p className="text-gray-400 text-xs mb-1">Email Body</p>
                <div className="text-gray-200 text-sm bg-gray-600/30 rounded p-3 whitespace-pre-wrap max-h-48 overflow-y-auto">{aiGeneratedEmail.email_body}</div>
              </div>

              {/* CTA */}
              <div>
                <p className="text-gray-400 text-xs mb-1">Call-to-Action</p>
                <p className="text-cyan-400 font-medium bg-cyan-600/10 rounded p-2">{aiGeneratedEmail.cta}</p>
              </div>

              {/* Subject Variants */}
              {aiSubjectVariants.length > 0 && (
                <div>
                  <p className="text-gray-400 text-xs mb-2">Subject Variants</p>
                  <div className="space-y-1.5">
                    {aiSubjectVariants.map((v, i) => (
                      <div key={i} className="flex items-center justify-between text-xs bg-gray-600/20 rounded px-2 py-1.5">
                        <div className="flex items-center space-x-2">
                          <span className={`px-1.5 py-0.5 rounded text-xs ${v.variant_type === 'curiosity' ? 'bg-yellow-600/20 text-yellow-400' : v.variant_type === 'benefit' ? 'bg-green-600/20 text-green-400' : v.variant_type === 'question' ? 'bg-blue-600/20 text-blue-400' : v.variant_type === 'problem_solution' ? 'bg-orange-600/20 text-orange-400' : 'bg-cyan-600/20 text-cyan-400'}`}>
                            {v.variant_type}
                          </span>
                          <span className="text-gray-200">{v.variant_text}</span>
                        </div>
                        <span className="text-gray-400">{v.predicted_open_rate}% open</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {aiGeneratedEmail.improvement_suggestions?.length > 0 && (
                <div>
                  <p className="text-gray-400 text-xs mb-1">Improvement Suggestions</p>
                  <ul className="space-y-1">
                    {aiGeneratedEmail.improvement_suggestions.map((s, i) => (
                      <li key={i} className="text-yellow-400 text-xs flex items-start space-x-1"><AlertCircle className="w-3 h-3 mt-0.5 shrink-0" /><span>{s}</span></li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : !aiGenerating ? (
            <div className="bg-gray-700/50 rounded-lg p-8 border border-gray-600 text-center">
              <Sparkles className="w-10 h-10 text-gray-500 mx-auto mb-3" />
              <p className="text-gray-400 mb-1">Enter lead details and click Generate Email</p>
              <p className="text-gray-500 text-xs">AI will research the lead, write a personalized email, generate subject variants, and review quality</p>
            </div>
          ) : (
            <div className="bg-gray-700/50 rounded-lg p-8 border border-gray-600 text-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3" />
              <p className="text-gray-400">AI is generating your personalized email...</p>
              <p className="text-gray-500 text-xs">Researching lead → Writing email → Generating subjects → Quality review</p>
            </div>
          )}

          {/* Lead Research Summary */}
          {aiLeadResearch && (
            <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-3">
              <div className="flex items-center space-x-2">
                <Brain className="w-4 h-4 text-purple-400" />
                <h3 className="text-white font-semibold">Lead Intelligence</h3>
              </div>
              <div>
                <p className="text-gray-400 text-xs mb-1">Opportunity Summary</p>
                <p className="text-gray-200 text-sm">{aiLeadResearch.opportunity_summary}</p>
              </div>
              {aiLeadResearch.pain_points?.length > 0 && (
                <div>
                  <p className="text-gray-400 text-xs mb-1">Detected Pain Points</p>
                  <div className="flex flex-wrap gap-1.5">
                    {aiLeadResearch.pain_points.map((p, i) => (
                      <span key={i} className="px-2 py-1 bg-red-600/10 text-red-400 text-xs rounded-full">{p}</span>
                    ))}
                  </div>
                </div>
              )}
              {aiLeadResearch.recommended_pitch && (
                <div>
                  <p className="text-gray-400 text-xs mb-1">Recommended Pitch</p>
                  <p className="text-green-400 text-sm">{aiLeadResearch.recommended_pitch}</p>
                </div>
              )}
              {aiLeadResearch.outreach_angle && (
                <div>
                  <p className="text-gray-400 text-xs mb-1">Outreach Angle</p>
                  <p className="text-blue-400 text-sm">{aiLeadResearch.outreach_angle}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Follow-Up Sequence Preview */}
      {aiSequence && (
        <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-4">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-green-400" />
            <h3 className="text-white font-semibold">{aiSequence.sequence_name}</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {aiSequence.steps.map((step) => (
              <div key={step.step_number} className="bg-gray-600/30 rounded-lg p-4 border border-gray-500">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-gray-400 text-xs">Step {step.step_number}</span>
                  <span className="px-2 py-0.5 bg-blue-600/20 text-blue-400 text-xs rounded-full capitalize">{step.email_type?.replace('_', ' ')}</span>
                </div>
                <p className="text-white text-sm font-medium mb-2">{step.subject}</p>
                <p className="text-gray-300 text-xs mb-2 line-clamp-4">{step.email_body}</p>
                <div className="flex items-center justify-between">
                  <span className="text-cyan-400 text-xs">{step.cta}</span>
                  <span className="text-gray-500 text-xs">+{step.delay_days}d</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent AI Generated Emails */}
      {aiGeneratedEmails.length > 0 && (
        <div>
          <h3 className="text-white font-semibold mb-3">Recent AI Generations</h3>
          <div className="space-y-2">
            {aiGeneratedEmails.slice(0, 5).map((email) => (
              <div key={email.id} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg border border-gray-600">
                <div className="flex items-center space-x-3">
                  <Star className={`w-4 h-4 ${email.quality_score >= 80 ? 'text-green-400' : email.quality_score >= 50 ? 'text-yellow-400' : 'text-red-400'}`} />
                  <div>
                    <p className="text-white text-sm font-medium">{email.subject}</p>
                    <p className="text-gray-400 text-xs">{email.lead_name} at {email.company}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 text-xs">
                  <span className="text-gray-400">L{email.personalization_level}</span>
                  <span className="text-blue-400">{email.confidence_score}% conf</span>
                  <span className="text-green-400">{email.quality_score}% qual</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Sprint 3: Optimization Tab
  const renderOptimization = () => (
    <div className="space-y-6">
      {/* Revenue Intelligence Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3">
        {[
          { label: 'Pipeline Generated', value: revenueIntel ? `$${(revenueIntel.pipeline_generated / 1000).toFixed(0)}k` : '—', color: 'text-blue-400', icon: DollarSign },
          { label: 'Meetings Booked', value: revenueIntel?.meetings_booked ?? '—', color: 'text-green-400', icon: Calendar },
          { label: 'Revenue Influenced', value: revenueIntel ? `$${(revenueIntel.revenue_influenced / 1000).toFixed(0)}k` : '—', color: 'text-emerald-400', icon: TrendingUp },
          { label: 'AI Conv. Score', value: revenueIntel ? `${revenueIntel.ai_conversion_score}%` : '—', color: 'text-cyan-400', icon: Brain },
          { label: 'Avg Response', value: revenueIntel ? `${revenueIntel.avg_response_time_hours}h` : '—', color: 'text-yellow-400', icon: Clock },
          { label: 'Efficiency', value: revenueIntel ? `${revenueIntel.outreach_efficiency_score}%` : '—', color: 'text-purple-400', icon: Activity },
          { label: 'Reply Prob.', value: revenueIntel ? `${revenueIntel.avg_reply_probability}%` : '—', color: 'text-pink-400', icon: MessageSquare },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-gray-700/50 rounded-lg p-3 border border-gray-600">
              <div className="flex items-center space-x-1 mb-1">
                <Icon className="w-3 h-3 text-gray-400" />
                <p className="text-gray-400 text-xs">{card.label}</p>
              </div>
              <p className={`text-lg font-bold ${card.color}`}>{card.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reply Intelligence */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <MessageSquare className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-semibold text-white">Reply Intelligence</h2>
          </div>
          <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-3">
            <div>
              <label className="block text-gray-400 text-xs mb-1">Paste Reply Email</label>
              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 bg-gray-600/50 border border-gray-500 rounded text-white text-sm focus:outline-none focus:border-blue-500"
                placeholder="Hi, thanks for reaching out. I'm interested in learning more about your platform..."
              />
            </div>
            <button
              onClick={handleAnalyzeReply}
              disabled={optimizing || !replyText.trim()}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white rounded-lg transition-all"
            >
              {optimizing ? (
                <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /><span>Analyzing...</span></>
              ) : (
                <><Brain className="w-4 h-4" /><span>Analyze Reply Intent</span></>
              )}
            </button>

            {replyAnalysis && (
              <div className="space-y-3 pt-3 border-t border-gray-600">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      replyAnalysis.intent === 'interested' || replyAnalysis.intent === 'book_demo' ? 'bg-green-600/20 text-green-400' :
                      replyAnalysis.intent === 'not_interested' ? 'bg-red-600/20 text-red-400' :
                      replyAnalysis.intent === 'objection' ? 'bg-orange-600/20 text-orange-400' :
                      'bg-blue-600/20 text-blue-400'
                    }`}>
                      {replyAnalysis.intent.replace('_', ' ')}
                    </span>
                    <span className={`text-xs ${replyAnalysis.sentiment === 'positive' ? 'text-green-400' : replyAnalysis.sentiment === 'negative' ? 'text-red-400' : 'text-gray-400'}`}>
                      {replyAnalysis.sentiment}
                    </span>
                  </div>
                  <span className="text-gray-400 text-xs">{replyAnalysis.confidence}% confident</span>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Recommended Action</p>
                  <p className="text-white text-sm">{replyAnalysis.recommended_action}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs mb-1">Opportunity Score</p>
                  <div className="flex items-center space-x-2">
                    <p className="text-lg font-bold text-cyan-400">{replyAnalysis.opportunity_score}%</p>
                    <div className="flex-1 bg-gray-600 rounded-full h-2"><div className="bg-cyan-500 h-2 rounded-full" style={{ width: `${replyAnalysis.opportunity_score}%` }} /></div>
                  </div>
                </div>
                {replyAnalysis.key_phrases?.length > 0 && (
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Key Phrases</p>
                    <div className="flex flex-wrap gap-1.5">
                      {replyAnalysis.key_phrases.map((p, i) => (
                        <span key={i} className="px-2 py-1 bg-blue-600/10 text-blue-400 text-xs rounded-full">{p}</span>
                      ))}
                    </div>
                  </div>
                )}
                {replyAnalysis.follow_up_template && (
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Suggested Follow-Up</p>
                    <p className="text-gray-200 text-xs bg-gray-600/30 rounded p-2">{replyAnalysis.follow_up_template}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Conversion Prediction & Send-Time */}
        <div className="space-y-4">
          {/* Conversion Prediction */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Target className="w-5 h-5 text-green-400" />
              <h2 className="text-xl font-semibold text-white">Conversion Prediction</h2>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-3">
              <button
                onClick={handlePredictConversion}
                disabled={optimizing}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 text-white rounded-lg transition-all"
              >
                {optimizing ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /><span>Predicting...</span></>
                ) : (
                  <><TrendingUp className="w-4 h-4" /><span>Predict Conversion</span></>
                )}
              </button>

              {conversionPrediction && (
                <div className="space-y-3 pt-3 border-t border-gray-600">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-gray-600/30 rounded p-3 text-center">
                      <p className="text-gray-400 text-xs mb-1">Reply</p>
                      <p className="text-xl font-bold text-blue-400">{conversionPrediction.reply_probability}%</p>
                    </div>
                    <div className="bg-gray-600/30 rounded p-3 text-center">
                      <p className="text-gray-400 text-xs mb-1">Meeting</p>
                      <p className="text-xl font-bold text-green-400">{conversionPrediction.meeting_probability}%</p>
                    </div>
                    <div className="bg-gray-600/30 rounded p-3 text-center">
                      <p className="text-gray-400 text-xs mb-1">Close</p>
                      <p className="text-xl font-bold text-yellow-400">{conversionPrediction.close_probability}%</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${conversionPrediction.priority === 'high' ? 'bg-green-600/20 text-green-400' : conversionPrediction.priority === 'medium' ? 'bg-yellow-600/20 text-yellow-400' : 'bg-gray-600/20 text-gray-400'}`}>
                      Priority: {conversionPrediction.priority}
                    </span>
                    <span className="text-gray-400 text-xs">Confidence: {conversionPrediction.prediction_confidence}%</span>
                  </div>
                  {conversionPrediction.reasoning?.length > 0 && (
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Reasoning</p>
                      <ul className="space-y-1">
                        {conversionPrediction.reasoning.map((r, i) => (
                          <li key={i} className="text-gray-200 text-xs flex items-start space-x-1"><CheckCircle2 className="w-3 h-3 text-green-400 mt-0.5 shrink-0" /><span>{r}</span></li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {conversionPrediction.top_drivers?.length > 0 && (
                    <div>
                      <p className="text-gray-400 text-xs mb-1">Top Drivers</p>
                      <div className="space-y-1">
                        {conversionPrediction.top_drivers.map((d, i) => (
                          <div key={i} className="flex items-center justify-between text-xs">
                            <span className="text-gray-300">{d.feature.replace(/_/g, ' ')}</span>
                            <span className={d.impact === 'high' ? 'text-green-400' : d.impact === 'medium' ? 'text-yellow-400' : 'text-gray-400'}>
                              {d.contribution} ({d.impact})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Send-Time Optimization */}
          <div>
            <div className="flex items-center space-x-2 mb-3">
              <Clock className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-semibold text-white">Send-Time Optimization</h2>
            </div>
            <div className="bg-gray-700/50 rounded-lg p-5 border border-gray-600 space-y-3">
              <button
                onClick={handlePredictSendTime}
                disabled={optimizing}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 disabled:opacity-50 text-white rounded-lg transition-all"
              >
                {optimizing ? (
                  <><div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /><span>Predicting...</span></>
                ) : (
                  <><Clock className="w-4 h-4" /><span>Predict Best Send Time</span></>
                )}
              </button>

              {sendTimeResult && (
                <div className="space-y-3 pt-3 border-t border-gray-600">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-gray-600/30 rounded p-3 text-center">
                      <p className="text-gray-400 text-xs mb-1">Best Time</p>
                      <p className="text-lg font-bold text-cyan-400">{sendTimeResult.best_send_time}</p>
                    </div>
                    <div className="bg-gray-600/30 rounded p-3 text-center">
                      <p className="text-gray-400 text-xs mb-1">Best Day</p>
                      <p className="text-lg font-bold text-blue-400 capitalize">{sendTimeResult.best_send_day}</p>
                    </div>
                    <div className="bg-gray-600/30 rounded p-3 text-center">
                      <p className="text-gray-400 text-xs mb-1">Confidence</p>
                      <p className="text-lg font-bold text-green-400">{sendTimeResult.confidence}%</p>
                    </div>
                  </div>
                  {/* Hourly distribution mini chart */}
                  <div>
                    <p className="text-gray-400 text-xs mb-1">Engagement by Hour</p>
                    <div className="flex items-end space-x-0.5 h-12">
                      {Array.from({ length: 24 }, (_, h) => {
                        const val = sendTimeResult.hourly_distribution?.[String(h)] || 0;
                        return (
                          <div
                            key={h}
                            className={`flex-1 rounded-t ${h === parseInt(sendTimeResult.best_send_time) ? 'bg-cyan-500' : 'bg-gray-500'}`}
                            style={{ height: `${Math.max(val * 80, 4)}%` }}
                            title={`${h}:00 - ${(val * 100).toFixed(0)}%`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Optimization History */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Activity className="w-5 h-5 text-purple-400" />
            <h2 className="text-xl font-semibold text-white">Optimization History</h2>
          </div>
          <button
            onClick={async () => {
              try {
                const hist = await optimizationService.getOptimizationHistory(10);
                setOptimizationHistory(hist);
              } catch (e) { console.error(e); }
            }}
            className="px-3 py-1.5 bg-gray-600 hover:bg-gray-500 text-white text-sm rounded-lg transition-colors"
          >
            Load History
          </button>
        </div>
        {optimizationHistory.length === 0 ? (
          <div className="bg-gray-700/30 rounded-lg p-6 border border-gray-600 text-center">
            <Activity className="w-8 h-8 text-gray-500 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">No optimization history yet. Actions will appear here as the AI makes autonomous decisions.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {optimizationHistory.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between p-3 bg-gray-700/30 rounded-lg border border-gray-600">
                <div className="flex items-center space-x-3">
                  <div className={`w-2 h-2 rounded-full ${entry.applied_automatically ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  <div>
                    <p className="text-white text-sm font-medium">{entry.optimization_type.replace(/_/g, ' ')}</p>
                    <p className="text-gray-400 text-xs">{entry.reasoning}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 text-xs">
                  <span className="text-gray-400">{entry.entity_type}</span>
                  {entry.improvement_pct > 0 && (
                    <span className="text-green-400">+{entry.improvement_pct.toFixed(1)}%</span>
                  )}
                  <span className="text-blue-400">{entry.confidence}% conf</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {successMessage && (
        <div className="fixed top-4 right-4 z-50 bg-green-600 text-white px-6 py-3 rounded-lg shadow-lg">
          {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="fixed top-4 right-4 z-50 bg-red-600 text-white px-6 py-3 rounded-lg shadow-lg">
          {errorMessage}
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Outreach Automation</h1>
          <p className="text-gray-400">AI-powered personalized outreach at scale</p>
        </div>
        <div className="flex items-center space-x-2 text-sm">
          <div className="flex items-center space-x-2 px-3 py-2 bg-green-600/20 text-green-400 rounded-lg">
            <Zap className="w-4 h-4" />
            <span>{campaigns.filter(c => c.status === 'active').length} campaigns active</span>
          </div>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700">
        <div className="flex items-center space-x-1 p-1 bg-gray-700/50 rounded-t-xl overflow-x-auto">
          {[
            { id: 'campaigns', label: 'Campaigns', icon: Target },
            { id: 'templates', label: 'Templates', icon: Mail },
            { id: 'sequences', label: 'Sequences & Rules', icon: Zap },
            { id: 'ai-studio', label: 'AI Studio', icon: Sparkles },
            { id: 'optimization', label: 'Optimization', icon: TrendingUp },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-gray-300 hover:bg-gray-600 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'campaigns' && renderCampaigns()}
          {activeTab === 'templates' && renderTemplates()}
          {activeTab === 'sequences' && renderSequences()}
          {activeTab === 'ai-studio' && renderAIStudio()}
          {activeTab === 'optimization' && renderOptimization()}
        </div>
      </div>

      <NewCampaignModal isOpen={showNewCampaignModal} onClose={() => setShowNewCampaignModal(false)} onSubmit={handleCreateCampaign} />
      <CampaignModal isOpen={showCampaignModal} onClose={closeCampaignModal} mode={campaignModalMode} campaign={selectedCampaign} onSave={handleSaveCampaign} onDelete={handleDeleteCampaign} onStatusChange={handleStatusChange} />
      <AIGenerateTemplateModal isOpen={showAIGenerateModal} onClose={() => setShowAIGenerateModal(false)} onGenerate={handleGenerateTemplate} />
      <TemplatePreviewModal isOpen={showTemplatePreview} onClose={() => setShowTemplatePreview(false)} template={selectedTemplate} onUseTemplate={handleUseTemplate} />
    </div>
  );
};

export default OutreachAutomation;
