import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Filter,
  Plus,
  Bot,
  Zap,
  Mail,
  Phone,
  Calendar,
  Star,
  TrendingUp,
  Building,
  MapPin,
  DollarSign,
  Clock,
  MoreVertical,
  CheckCircle,
  Activity,
  Target,
  Loader2,
  Database,
  UserPlus,
  Sparkles,
  X,
  Trash2,
  RefreshCw,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { leadEnrichmentService, EnrichmentResult } from '../services/leadEnrichment';
import { leadService, Lead, CreateLeadData } from '../services/leadService';
import { importLeadsFromCsv } from '../services/csvImportService';
import { SendEmailModal } from './SendEmailModal';
import { CallConfirmationModal } from './CallConfirmationModal';
import { ScheduleMeetingModal } from './ScheduleMeetingModal';

const LeadsManager: React.FC = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showEnrichModal, setShowEnrichModal] = useState(false);
  const [isEnriching, setIsEnriching] = useState(false);
  const [addingLead, setAddingLead] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [newLead, setNewLead] = useState<{
    first_name: string;
    last_name: string;
    email: string;
    company: string;
    phone: string;
    job_title: string;
    industry: string;
    source: string;
  }>({
    first_name: '',
    last_name: '',
    email: '',
    company: '',
    phone: '',
    job_title: '',
    industry: '',
    source: 'manual',
  });
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvImporting, setCsvImporting] = useState(false);
  const [csvProgress, setCsvProgress] = useState<{ done: number; total: number } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const loadLeads = useCallback(async () => {
    setLeadsLoading(true);
    try {
      const data = await leadService.getLeads(
        searchQuery || activeFilter !== 'all'
          ? {
              search: searchQuery || undefined,
              status: activeFilter === 'hot' ? 'hot' : undefined,
              ai_engaged: activeFilter === 'ai-engaged' ? true : undefined,
              enriched: activeFilter === 'enriched' ? true : undefined,
            }
          : undefined
      );
      setLeads(data);
    } catch (err) {
      console.error('Failed to load leads:', err);
      showToast('Failed to load leads', 'error');
    } finally {
      setLeadsLoading(false);
    }
  }, [searchQuery, activeFilter]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const handleAddLead = async () => {
    if (!newLead.first_name || !newLead.email || !newLead.company) return;
    setAddingLead(true);
    try {
      const created = await leadService.createLead({
        first_name: newLead.first_name,
        last_name: newLead.last_name,
        email: newLead.email,
        company: newLead.company,
        phone: newLead.phone,
        job_title: newLead.job_title,
        industry: newLead.industry,
        source: newLead.source,
      } as CreateLeadData);
      if (created) {
        setLeads(prev => [created, ...prev]);
        showToast('Lead added successfully', 'success');
      }
      setShowAddLeadModal(false);
      setNewLead({ first_name: '', last_name: '', email: '', company: '', phone: '', job_title: '', industry: '', source: 'manual' });
    } catch (err: any) {
      showToast(err?.message || 'Failed to add lead', 'error');
    } finally {
      setAddingLead(false);
    }
  };

  const handleDeleteLead = async (leadId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this lead?')) return;
    setDeletingId(leadId);
    try {
      await leadService.deleteLead(leadId);
      setLeads(prev => prev.filter(l => l.id !== leadId));
      if (selectedLead?.id === leadId) setSelectedLead(null);
      showToast('Lead deleted', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete lead', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const applyEnrichment = (lead: Lead, result: EnrichmentResult): Partial<Lead> => {
    const d = result.newData;
    return {
      enriched: true,
      ai_engaged: true,
      industry: lead.industry || d?.industry,
      website: d?.companyInfo?.website || lead.website,
      linkedin_url: d?.socialProfiles?.linkedin || lead.linkedin_url,
      notes: d?.companyInfo?.description
        ? [lead.notes, d.companyInfo.description].filter(Boolean).join(' — ')
        : lead.notes,
    };
  };

  const handleEnrichLead = async (lead: Lead) => {
    setIsEnriching(true);
    try {
      const result = await leadEnrichmentService.enrichLead(lead);
      if (!result.success) {
        showToast(result.error || 'No additional data found for this lead', 'error');
        return;
      }
      const enrichmentData = applyEnrichment(lead, result);
      await leadService.markEnriched(lead.id, enrichmentData);
      setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, ...enrichmentData } : l));
      if (selectedLead?.id === lead.id) setSelectedLead(prev => prev ? { ...prev, ...enrichmentData } : prev);
      showToast('Lead enriched successfully', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Enrichment failed', 'error');
    } finally {
      setIsEnriching(false);
      setShowEnrichModal(false);
    }
  };

  const handleBulkEnrich = async () => {
    setIsEnriching(true);
    try {
      const unenriched = leads.filter(l => !l.enriched).slice(0, 5);
      let enrichedCount = 0;
      for (const lead of unenriched) {
        try {
          const result = await leadEnrichmentService.enrichLead(lead);
          if (!result.success) continue;
          const enrichmentData = applyEnrichment(lead, result);
          await leadService.markEnriched(lead.id, enrichmentData);
          setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, ...enrichmentData } : l));
          enrichedCount++;
        } catch {
          // Continue with other leads
        }
      }
      showToast(`Enriched ${enrichedCount} of ${unenriched.length} leads`, enrichedCount > 0 ? 'success' : 'error');
    } catch (err: any) {
      showToast('Bulk enrichment failed', 'error');
    } finally {
      setIsEnriching(false);
      setShowEnrichModal(false);
    }
  };

  const handleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCsvImporting(true);
    setCsvProgress(null);
    try {
      const result = await importLeadsFromCsv(file, (done, total) =>
        setCsvProgress({ done, total })
      );
      await loadLeads();
      const skipped = result.failed;
      let msg = `Imported ${result.imported} leads`;
      if (skipped > 0) msg += `, ${skipped} rows skipped`;
      showToast(msg, result.imported > 0 ? 'success' : 'error');
      if (result.imported === 0 && result.errors.length > 0) {
        showToast(result.errors[0], 'error');
      }
      setShowCsvModal(false);
    } catch (err: any) {
      showToast(err?.message || 'CSV import failed', 'error');
    } finally {
      setCsvImporting(false);
      setCsvProgress(null);
      e.target.value = '';
    }
  };

  const statusColors = {
    hot: 'from-red-500 to-orange-500',
    warm: 'from-orange-500 to-yellow-500',
    medium: 'from-blue-500 to-indigo-500',
    cold: 'from-gray-500 to-gray-600',
    new: 'from-cyan-500 to-blue-500',
  };

  const statusBadgeColors = {
    hot: 'bg-gradient-to-r from-red-500 to-orange-500 text-white',
    warm: 'bg-gradient-to-r from-orange-500 to-yellow-500 text-white',
    medium: 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white',
    cold: 'bg-gradient-to-r from-gray-500 to-gray-600 text-white',
    new: 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white',
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-emerald-500';
    if (score >= 80) return 'text-green-500';
    if (score >= 70) return 'text-yellow-500';
    if (score >= 60) return 'text-orange-500';
    return 'text-red-500';
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 90) return 'bg-gradient-to-br from-emerald-500 to-green-600';
    if (score >= 80) return 'bg-gradient-to-br from-green-500 to-emerald-600';
    if (score >= 70) return 'bg-gradient-to-br from-yellow-500 to-orange-500';
    if (score >= 60) return 'bg-gradient-to-br from-orange-500 to-red-500';
    return 'bg-gradient-to-br from-red-500 to-red-600';
  };

  const aiEngagedCount = leads.filter(l => l.ai_engaged).length;

  return (
    <div className="space-y-8">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center space-x-3 px-5 py-4 rounded-xl shadow-xl border transition-all duration-300 ${
          toast.type === 'success'
            ? 'bg-emerald-900/90 border-emerald-500/50 text-emerald-200'
            : 'bg-red-900/90 border-red-500/50 text-red-200'
        }`}>
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span className="text-sm font-medium">{toast.message}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 bg-clip-text text-transparent mb-2 sm:mb-3">
            Lead Manager
          </h1>
          <p className="text-gray-400 text-sm sm:text-base lg:text-lg">AI-powered lead management and enrichment</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center space-x-2 px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 rounded-xl">
            <Activity className="w-4 h-4 text-purple-400" />
            <span className="text-purple-300 font-medium text-sm sm:text-base hidden sm:inline">AI processing</span>
            <span className="text-purple-300 font-medium text-sm sm:text-base">{aiEngagedCount} leads</span>
          </div>
          <button
            onClick={() => setShowEnrichModal(true)}
            className="flex items-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-purple-500/25 transform hover:scale-105"
          >
            <Bot className="w-4 sm:w-5 h-4 sm:h-5" />
            <span className="font-medium text-sm sm:text-base">Auto-Enrich</span>
          </button>
          <button
            onClick={() => setShowCsvModal(true)}
            className="flex items-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gray-800 border border-gray-600 hover:border-blue-500 text-white rounded-xl transition-all duration-300"
          >
            <Upload className="w-4 sm:w-5 h-4 sm:h-5" />
            <span className="font-medium text-sm sm:text-base">Import CSV</span>
          </button>
          <button
            onClick={() => setShowAddLeadModal(true)}
            className="flex items-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-blue-500/25 transform hover:scale-105"
          >
            <Plus className="w-4 sm:w-5 h-4 sm:h-5" />
            <span className="font-medium text-sm sm:text-base">Add Lead</span>
          </button>
        </div>
      </div>

      {/* Search and Filter Section */}
      <div className="bg-gradient-to-r from-gray-800/50 to-gray-700/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-6">
            <div className="relative group">
              <Search className="w-5 h-5 absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-blue-400 transition-colors" />
              <input
                type="text"
                placeholder="Search leads by name, company, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-6 py-3 w-80 bg-gray-700/50 border border-gray-600/50 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300"
              />
            </div>
            <div className="flex items-center space-x-3">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value)}
                className="bg-gray-700/50 border border-gray-600/50 rounded-xl text-white px-4 py-3 focus:outline-none focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 transition-all duration-300"
              >
                <option value="all">All Leads</option>
                <option value="hot">Hot Leads</option>
                <option value="ai-engaged">AI Engaged</option>
                <option value="enriched">Enriched</option>
              </select>
            </div>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2 text-gray-400">
              <Users className="w-4 h-4" />
              <span>{leads.length} leads</span>
            </div>
            <div className="flex items-center space-x-2 text-green-400">
              <Zap className="w-4 h-4" />
              <span>{aiEngagedCount} AI engaged</span>
            </div>
            <button
              onClick={loadLeads}
              disabled={leadsLoading}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white"
            >
              <RefreshCw className={`w-4 h-4 ${leadsLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Lead Cards Grid */}
        {leadsLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
          </div>
        ) : leads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Users className="w-16 h-16 text-gray-600 mb-4" />
            <h2 className="text-lg font-semibold text-gray-300 mb-2">No leads yet</h2>
            <p className="text-gray-500 text-sm mb-6">Add your first lead to get started</p>
            <button
              onClick={() => setShowAddLeadModal(true)}
              className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all duration-300"
            >
              <Plus className="w-4 h-4" />
              <span className="font-medium">Add Lead</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {leads.map((lead) => (
              <div
                key={lead.id}
                onClick={() => setSelectedLead(lead)}
                className={`group relative p-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm rounded-2xl border transition-all duration-300 cursor-pointer transform hover:scale-[1.02] hover:shadow-2xl ${
                  selectedLead?.id === lead.id
                    ? 'border-blue-500/50 shadow-blue-500/20 shadow-xl'
                    : 'border-gray-700/50 hover:border-gray-600/50'
                }`}
              >
                {/* Status Indicator */}
                <div className={`absolute top-0 left-6 w-16 h-1 rounded-b-full bg-gradient-to-r ${statusColors[lead.status as keyof typeof statusColors] || statusColors.new}`}></div>

                {/* Delete button */}
                <button
                  onClick={(e) => handleDeleteLead(lead.id, e)}
                  disabled={deletingId === lead.id}
                  className="absolute top-3 right-3 p-1.5 opacity-0 group-hover:opacity-100 hover:bg-red-600/20 rounded-lg transition-all text-gray-500 hover:text-red-400"
                >
                  {deletingId === lead.id
                    ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    : <Trash2 className="w-3.5 h-3.5" />
                  }
                </button>

                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${statusColors[lead.status as keyof typeof statusColors] || statusColors.new} flex items-center justify-center text-white font-bold text-lg shadow-lg`}>
                      {lead.avatar}
                    </div>
                    <div>
                      <h2 className="text-white font-semibold text-lg group-hover:text-blue-300 transition-colors">
                        {lead.name}
                      </h2>
                      <div className="flex items-center space-x-2 text-gray-400 text-sm">
                        <Building className="w-3 h-3" />
                        <span>{lead.company}</span>
                      </div>
                    </div>
                  </div>

                  {/* Score Badge */}
                  <div className={`relative w-16 h-16 rounded-xl ${getScoreBgColor(lead.score)} flex items-center justify-center shadow-lg`}>
                    <span className="text-white font-bold text-lg">{lead.score}</span>
                    <div className="absolute -top-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center">
                      <Star className={`w-3 h-3 ${getScoreColor(lead.score)}`} fill="currentColor" />
                    </div>
                  </div>
                </div>

                {/* Status and Indicators */}
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusBadgeColors[lead.status as keyof typeof statusBadgeColors] || statusBadgeColors.new}`}>
                    {lead.status.toUpperCase()}
                  </span>
                  <div className="flex items-center space-x-2">
                    {lead.ai_engaged && (
                      <div className="p-1.5 bg-purple-600/20 rounded-lg border border-purple-500/30">
                        <Bot className="w-3 h-3 text-purple-400" />
                      </div>
                    )}
                    {lead.enriched && (
                      <div className="p-1.5 bg-green-600/20 rounded-lg border border-green-500/30">
                        <Zap className="w-3 h-3 text-green-400" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="text-center p-3 bg-gray-700/30 rounded-xl">
                    <div className="flex items-center justify-center space-x-1 mb-1">
                      <TrendingUp className="w-3 h-3 text-blue-400" />
                      <span className="text-xs text-gray-400">Engagement</span>
                    </div>
                    <span className="text-blue-400 font-semibold">{lead.engagement}%</span>
                  </div>
                  <div className="text-center p-3 bg-gray-700/30 rounded-xl">
                    <div className="flex items-center justify-center space-x-1 mb-1">
                      <Target className="w-3 h-3 text-green-400" />
                      <span className="text-xs text-gray-400">Deal Prob</span>
                    </div>
                    <span className="text-green-400 font-semibold">{Math.round(lead.deal_probability)}%</span>
                  </div>
                </div>

                {/* Location and job title */}
                <div className="flex items-center justify-between mb-4 text-sm">
                  <div className="flex items-center space-x-2 text-gray-400">
                    <MapPin className="w-3 h-3" />
                    <span>{lead.location || lead.industry || 'N/A'}</span>
                  </div>
                  {lead.job_title && (
                    <div className="flex items-center space-x-2 text-gray-300 text-xs font-medium truncate max-w-[120px]">
                      <span>{lead.job_title}</span>
                    </div>
                  )}
                </div>

                {/* Tags */}
                {lead.tags?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {lead.tags.slice(0, 3).map((tag, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-600/20 text-blue-300 text-xs rounded-lg border border-blue-500/30">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Next Action */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    <span>{lead.last_activity || 'No activity'}</span>
                  </div>
                  {lead.next_action && (
                    <button className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors truncate max-w-[120px]">
                      {lead.next_action}
                    </button>
                  )}
                </div>

                {/* Hover Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-blue-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none"></div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CSV Import Modal */}
      {showCsvModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-lg">
            <div className="border-b border-gray-700 p-4 sm:p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">Import Leads from CSV</h2>
                <p className="text-gray-400 text-sm mt-1">Bulk import contacts — scored automatically on arrival</p>
              </div>
              <button onClick={() => !csvImporting && setShowCsvModal(false)} className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4">
              <div className="p-4 bg-blue-600/10 border border-blue-500/30 rounded-xl text-sm text-blue-300">
                <p className="font-medium mb-1 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4" /> Required columns
                </p>
                <p className="text-blue-200/80">
                  first_name, last_name, email, company. Optional: phone, job_title, industry, source, notes.
                  Column names like "First Name" or "Email Address" also work.
                </p>
              </div>

              {csvImporting ? (
                <div className="text-center py-8">
                  <Loader2 className="w-10 h-10 text-blue-500 animate-spin mx-auto mb-4" />
                  <p className="text-white font-medium">Importing leads...</p>
                  {csvProgress && (
                    <p className="text-gray-400 text-sm mt-1">
                      {csvProgress.done} of {csvProgress.total} imported
                    </p>
                  )}
                  {csvProgress && (
                    <div className="w-full bg-gray-700 rounded-full h-2 mt-4">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-indigo-500 h-full rounded-full transition-all duration-300"
                        style={{ width: `${csvProgress.total ? (csvProgress.done / csvProgress.total) * 100 : 0}%` }}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <input
                  type="file"
                  id="csv-upload"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={handleCsvFile}
                />
              )}
              {!csvImporting && (
                <label
                  htmlFor="csv-upload"
                  className="flex flex-col items-center justify-center gap-3 p-10 border-2 border-dashed border-gray-600 hover:border-blue-500 rounded-xl cursor-pointer transition-colors"
                >
                  <Upload className="w-8 h-8 text-gray-400" />
                  <span className="text-white font-medium">Select a CSV file</span>
                  <span className="text-gray-400 text-sm">Duplicate emails in the file are skipped automatically</span>
                </label>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Lead Modal */}
      {showAddLeadModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gray-800/95 backdrop-blur-sm border-b border-gray-700 p-4 sm:p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">Add New Lead</h2>
                <p className="text-gray-400 text-sm mt-1">Enter lead information to add to your pipeline</p>
              </div>
              <button onClick={() => setShowAddLeadModal(false)} className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">First Name *</label>
                  <input
                    type="text"
                    value={newLead.first_name}
                    onChange={(e) => setNewLead({ ...newLead, first_name: e.target.value })}
                    placeholder="John"
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Last Name</label>
                  <input
                    type="text"
                    value={newLead.last_name}
                    onChange={(e) => setNewLead({ ...newLead, last_name: e.target.value })}
                    placeholder="Doe"
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <div>
                <label className="block text-white text-sm font-medium mb-2">Email *</label>
                <input
                  type="email"
                  value={newLead.email}
                  onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  placeholder="john.doe@company.com"
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div>
                <label className="block text-white text-sm font-medium mb-2">Company *</label>
                <input
                  type="text"
                  value={newLead.company}
                  onChange={(e) => setNewLead({ ...newLead, company: e.target.value })}
                  placeholder="Acme Corp"
                  className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Phone</label>
                  <input
                    type="tel"
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                    placeholder="+1 (555) 123-4567"
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Job Title</label>
                  <input
                    type="text"
                    value={newLead.job_title}
                    onChange={(e) => setNewLead({ ...newLead, job_title: e.target.value })}
                    placeholder="VP of Sales"
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Industry</label>
                  <select
                    value={newLead.industry}
                    onChange={(e) => setNewLead({ ...newLead, industry: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="">Select industry</option>
                    <option value="technology">Technology</option>
                    <option value="saas">SaaS</option>
                    <option value="finance">Finance</option>
                    <option value="healthcare">Healthcare</option>
                    <option value="retail">Retail</option>
                    <option value="manufacturing">Manufacturing</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-white text-sm font-medium mb-2">Source</label>
                  <select
                    value={newLead.source}
                    onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="manual">Manual</option>
                    <option value="linkedin">LinkedIn</option>
                    <option value="website">Website</option>
                    <option value="referral">Referral</option>
                    <option value="conference">Conference</option>
                    <option value="cold_outreach">Cold Outreach</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  onClick={handleAddLead}
                  disabled={!newLead.first_name || !newLead.email || !newLead.company || addingLead}
                  className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition-all duration-300 shadow-lg"
                >
                  {addingLead ? <Loader2 className="w-5 h-5 animate-spin" /> : <UserPlus className="w-5 h-5" />}
                  <span className="font-medium">{addingLead ? 'Adding...' : 'Add Lead'}</span>
                </button>
                <button
                  onClick={() => setShowAddLeadModal(false)}
                  className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto-Enrich Modal */}
      {showEnrichModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-gray-800 to-gray-900 rounded-2xl border border-gray-700 shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gray-800/95 backdrop-blur-sm border-b border-gray-700 p-4 sm:p-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-white">Auto-Enrich All Leads</h2>
                <p className="text-gray-400 text-sm mt-1">AI will enrich all leads with additional data</p>
              </div>
              <button onClick={() => setShowEnrichModal(false)} className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-6">
              {!isEnriching ? (
                <>
                  <div className="p-4 bg-purple-600/20 border border-purple-500/30 rounded-xl">
                    <div className="flex items-start space-x-3">
                      <Sparkles className="w-5 h-5 text-purple-400 mt-0.5" />
                      <div>
                        <h3 className="text-white font-medium mb-2">What will be enriched:</h3>
                        <ul className="text-gray-300 text-sm space-y-1">
                          <li>• Company information & revenue</li>
                          <li>• Contact details & social profiles</li>
                          <li>• Industry & company size</li>
                          <li>• Decision maker identification</li>
                          <li>• Recent company news & events</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                  <div className="p-4 bg-blue-600/20 border border-blue-500/30 rounded-xl">
                    <div className="flex items-center space-x-3">
                      <Database className="w-5 h-5 text-blue-400" />
                      <div>
                        <p className="text-white font-medium">{leads.filter(l => !l.enriched).length} unenriched leads</p>
                        <p className="text-gray-400 text-sm">will be processed with AI enrichment</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={handleBulkEnrich}
                      className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-xl transition-all duration-300 shadow-lg"
                    >
                      <Bot className="w-5 h-5" />
                      <span className="font-medium">Start Enrichment</span>
                    </button>
                    <button
                      onClick={() => setShowEnrichModal(false)}
                      className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-xl transition-all duration-300"
                    >
                      Cancel
                    </button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Loader2 className="w-12 h-12 text-purple-400 animate-spin mx-auto mb-4" />
                  <h3 className="text-white font-medium mb-2">Enriching leads...</h3>
                  <p className="text-gray-400 text-sm">AI is processing and enriching your leads</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Selected Lead Details Sidebar */}
      {selectedLead && (
        <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-gradient-to-b from-gray-800 to-gray-900 border-l border-gray-700 shadow-2xl z-50 overflow-y-auto">
          <div className="p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white">Lead Details</h2>
              <button
                onClick={() => setSelectedLead(null)}
                className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>

            {/* Lead Info */}
            <div className="space-y-6">
              {/* Profile Section */}
              <div className="text-center">
                <div className={`w-20 h-20 mx-auto rounded-2xl bg-gradient-to-br ${statusColors[selectedLead.status as keyof typeof statusColors] || statusColors.new} flex items-center justify-center text-white font-bold text-2xl shadow-lg mb-4`}>
                  {selectedLead.avatar}
                </div>
                <h3 className="text-xl font-bold text-white mb-1">{selectedLead.name}</h3>
                <p className="text-gray-400 mb-1">{selectedLead.company}</p>
                {selectedLead.job_title && (
                  <p className="text-gray-500 text-sm mb-2">{selectedLead.job_title}</p>
                )}
                {selectedLead.location && (
                  <div className="flex items-center justify-center space-x-2 text-gray-400 text-sm">
                    <MapPin className="w-4 h-4" />
                    <span>{selectedLead.location}</span>
                  </div>
                )}
              </div>

              {/* Score and Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-gray-700/50 rounded-xl">
                  <div className={`w-12 h-12 mx-auto rounded-xl ${getScoreBgColor(selectedLead.score)} flex items-center justify-center text-white font-bold mb-2`}>
                    {selectedLead.score}
                  </div>
                  <span className="text-gray-400 text-sm">Lead Score</span>
                </div>
                <div className="text-center p-4 bg-gray-700/50 rounded-xl">
                  <div className="w-12 h-12 mx-auto bg-green-600 rounded-xl flex items-center justify-center text-white font-bold mb-2">
                    {Math.round(selectedLead.deal_probability)}%
                  </div>
                  <span className="text-gray-400 text-sm">Deal Probability</span>
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-3">
                <h4 className="text-white font-semibold mb-3">Contact Information</h4>
                <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-xl">
                  <Mail className="w-5 h-5 text-blue-400" />
                  <div>
                    <p className="text-gray-400 text-xs">Email</p>
                    <p className="text-white text-sm">{selectedLead.email}</p>
                  </div>
                </div>
                {selectedLead.phone && (
                  <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-xl">
                    <Phone className="w-5 h-5 text-green-400" />
                    <div>
                      <p className="text-gray-400 text-xs">Phone</p>
                      <p className="text-white text-sm">{selectedLead.phone}</p>
                    </div>
                  </div>
                )}
                {selectedLead.industry && (
                  <div className="flex items-center space-x-3 p-3 bg-gray-700/30 rounded-xl">
                    <Building className="w-5 h-5 text-purple-400" />
                    <div>
                      <p className="text-gray-400 text-xs">Industry</p>
                      <p className="text-white text-sm capitalize">{selectedLead.industry}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Tags */}
              {selectedLead.tags?.length > 0 && (
                <div>
                  <h4 className="text-white font-semibold mb-3">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedLead.tags.map((tag, index) => (
                      <span key={index} className="px-2 py-1 bg-blue-600/20 text-blue-300 text-xs rounded-lg border border-blue-500/30">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={() => setShowEmailModal(true)}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-blue-500/25"
                >
                  <Mail className="w-5 h-5" />
                  <span className="font-medium">Send Email</span>
                </button>
                <button
                  onClick={() => setShowCallModal(true)}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-green-500/25"
                >
                  <Phone className="w-5 h-5" />
                  <span className="font-medium">Call Now</span>
                </button>
                <button
                  onClick={() => setShowMeetingModal(true)}
                  className="w-full flex items-center justify-center space-x-3 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-xl transition-all duration-300 shadow-lg hover:shadow-purple-500/25"
                >
                  <Calendar className="w-5 h-5" />
                  <span className="font-medium">Schedule Meeting</span>
                </button>
                {!selectedLead.enriched && (
                  <button
                    onClick={() => handleEnrichLead(selectedLead)}
                    disabled={isEnriching}
                    className="w-full flex items-center justify-center space-x-3 px-4 py-3 bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 text-white rounded-xl transition-all duration-300 shadow-lg"
                  >
                    {isEnriching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                    <span className="font-medium">{isEnriching ? 'Enriching...' : 'Enrich Lead'}</span>
                  </button>
                )}
              </div>

              {/* AI Insights */}
              {selectedLead.next_action && (
                <div className="p-4 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/30 rounded-xl">
                  <div className="flex items-center space-x-2 mb-2">
                    <Bot className="w-4 h-4 text-purple-400" />
                    <span className="text-purple-300 font-medium text-sm">AI Recommendation</span>
                  </div>
                  <p className="text-white text-sm">{selectedLead.next_action}</p>
                </div>
              )}

              {/* Status badges */}
              <div className="flex items-center space-x-3">
                {selectedLead.enriched && (
                  <div className="flex items-center space-x-2 px-3 py-1.5 bg-green-600/20 border border-green-500/30 rounded-lg">
                    <CheckCircle className="w-3.5 h-3.5 text-green-400" />
                    <span className="text-green-300 text-xs font-medium">Enriched</span>
                  </div>
                )}
                {selectedLead.ai_engaged && (
                  <div className="flex items-center space-x-2 px-3 py-1.5 bg-purple-600/20 border border-purple-500/30 rounded-lg">
                    <Bot className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-purple-300 text-xs font-medium">AI Engaged</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedLead && (
        <>
          <SendEmailModal
            isOpen={showEmailModal}
            onClose={() => setShowEmailModal(false)}
            recipientEmail={selectedLead.email}
            recipientName={selectedLead.name || ''}
          />
          <CallConfirmationModal
            isOpen={showCallModal}
            onClose={() => setShowCallModal(false)}
            contactName={selectedLead.name || ''}
            phoneNumber={selectedLead.phone || ''}
          />
          <ScheduleMeetingModal
            isOpen={showMeetingModal}
            onClose={() => setShowMeetingModal(false)}
            contactName={selectedLead.name || ''}
            contactEmail={selectedLead.email}
          />
        </>
      )}
    </div>
  );
};

export default LeadsManager;
