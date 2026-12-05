import React, { useState, useEffect, useCallback } from 'react';
import {
  Stethoscope,
  CheckCircle2,
  XCircle,
  Plus,
  Trash2,
  Clock,
  MessageSquare,
  Users,
  Phone,
  Calendar,
  Zap,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  AlertTriangle,
  Settings2,
  Activity,
} from 'lucide-react';
import { verticalTemplateService } from '../services/verticalTemplateService';
import { verticalIntakeService } from '../services/verticalIntakeService';
import { verticalOutreachService } from '../services/verticalOutreachService';
import {
  VerticalTemplate,
  VerticalConfig,
  IntakeQuestion,
  StaffMember,
  ProviderConfig,
  HealthCheckStatus,
  IntakeSession,
  VerticalOutreachCampaign,
} from '../lib/supabaseClient';

type OnboardingStep = 'select' | 'customize' | 'hours' | 'templates' | 'staff' | 'providers' | 'health' | 'live';

const STEPS: { id: OnboardingStep; label: string; icon: typeof Settings2 }[] = [
  { id: 'select', label: 'Select Vertical', icon: Stethoscope },
  { id: 'customize', label: 'Intake Questions', icon: MessageSquare },
  { id: 'hours', label: 'Business Hours', icon: Clock },
  { id: 'templates', label: 'Message Templates', icon: MessageSquare },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'providers', label: 'Connect Providers', icon: Phone },
  { id: 'health', label: 'Health Check', icon: Activity },
  { id: 'live', label: 'Go Live', icon: Zap },
];

const VerticalOnboarding: React.FC = () => {
  const [step, setStep] = useState<OnboardingStep>('select');
  const [templates, setTemplates] = useState<VerticalTemplate[]>([]);
  const [config, setConfig] = useState<VerticalConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [intakeSessions, setIntakeSessions] = useState<IntakeSession[]>([]);
  const [campaigns, setCampaigns] = useState<VerticalOutreachCampaign[]>([]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const tmpls = await verticalTemplateService.getAllTemplates();
      setTemplates(tmpls);

      const existingConfig = await verticalTemplateService.getUserConfig();
      if (existingConfig) {
        setConfig(existingConfig);
        const sessions = await verticalIntakeService.getSessionsByConfig(existingConfig.id);
        setIntakeSessions(sessions);
        const cmps = await verticalOutreachService.getCampaignsByConfig(existingConfig.id);
        setCampaigns(cmps);
      }
    } catch (err) {
      console.error('Error loading data:', err);
      setError('Failed to load configuration. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSelectTemplate = async (template: VerticalTemplate) => {
    setSaving(true);
    setError(null);
    try {
      const businessName = prompt('Enter your business name:', 'Bright Smile Dental');
      if (!businessName) {
        setSaving(false);
        return;
      }
      const newConfig = await verticalTemplateService.createConfigFromTemplate(
        template.id,
        businessName
      );
      if (newConfig) {
        setConfig(newConfig);
        setStep('customize');
        showToast('Vertical template applied. Customize your settings.');
      }
    } catch (err) {
      console.error('Error creating config:', err);
      setError('Failed to create configuration from template.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveConfig = async (updates: Partial<VerticalConfig>) => {
    if (!config) return;
    setSaving(true);
    try {
      const updated = await verticalTemplateService.updateConfig({
        id: config.id,
        ...updates,
      });
      if (updated) {
        setConfig(updated);
        showToast('Settings saved.');
      }
    } catch (err) {
      console.error('Error saving config:', err);
      setError('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleRunHealthCheck = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const status = await verticalTemplateService.runHealthCheck(config.id);
      const updated = await verticalTemplateService.getConfigById(config.id);
      if (updated) setConfig(updated);
      if (status.all_passed) {
        showToast('All health checks passed.');
      } else {
        const failed = status.checks.filter((c) => !c.passed).map((c) => c.name);
        setError(`Health check failed: ${failed.join(', ')}`);
      }
    } catch (err) {
      console.error('Error running health check:', err);
      setError('Failed to run health check.');
    } finally {
      setSaving(false);
    }
  };

  const handleGoLive = async () => {
    if (!config) return;
    setSaving(true);
    setError(null);
    try {
      const updated = await verticalTemplateService.goLive(config.id);
      if (updated) {
        setConfig(updated);
        showToast('Your intake is now live! Patients can start booking.');
      }
    } catch (err) {
      console.error('Error going live:', err);
      setError(err instanceof Error ? err.message : 'Failed to go live.');
    } finally {
      setSaving(false);
    }
  };

  const handlePause = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const updated = await verticalTemplateService.pauseConfig(config.id);
      if (updated) {
        setConfig(updated);
        showToast('Intake paused.');
      }
    } catch (err) {
      console.error('Error pausing:', err);
      setError('Failed to pause.');
    } finally {
      setSaving(false);
    }
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const nextStep = () => {
    if (stepIndex < STEPS.length - 1) setStep(STEPS[stepIndex + 1].id);
  };
  const prevStep = () => {
    if (stepIndex > 0) setStep(STEPS[stepIndex - 1].id);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 m-8">
        <div className="flex items-center gap-3 mb-2">
          <AlertTriangle className="w-5 h-5 text-red-400" />
          <h2 className="text-red-400 font-semibold">Error</h2>
        </div>
        <p className="text-red-300 text-sm">{error}</p>
        <button
          onClick={() => { setError(null); loadData(); }}
          className="mt-4 px-4 py-2 bg-red-700 hover:bg-red-600 text-white rounded-lg text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Vertical Onboarding</h1>
        <p className="text-gray-400">
          Self-serve onboarding for your industry. Select a template, customize, and go live in minutes.
        </p>
      </div>

      {config && config.status === 'live' && (
        <div className="bg-green-900/20 border border-green-700 rounded-xl p-4 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-400" />
          <span className="text-green-300 font-medium">Your intake is LIVE</span>
          <button
            onClick={handlePause}
            disabled={saving}
            className="ml-auto px-3 py-1.5 bg-yellow-700 hover:bg-yellow-600 text-white rounded-lg text-sm"
          >
            Pause
          </button>
        </div>
      )}

      {config && (
        <StepIndicator steps={STEPS} currentStep={step} />
      )}

      {!config ? (
        <TemplateSelection
          templates={templates}
          onSelect={handleSelectTemplate}
          saving={saving}
        />
      ) : (
        <>
          {step === 'customize' && (
            <IntakeQuestionsEditor
              config={config}
              onSave={handleSaveConfig}
              saving={saving}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {step === 'hours' && (
            <BusinessHoursEditor
              config={config}
              onSave={handleSaveConfig}
              saving={saving}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {step === 'templates' && (
            <MessageTemplatesEditor
              config={config}
              onSave={handleSaveConfig}
              saving={saving}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {step === 'staff' && (
            <StaffEditor
              config={config}
              onSave={handleSaveConfig}
              saving={saving}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {step === 'providers' && (
            <ProvidersEditor
              config={config}
              onSave={handleSaveConfig}
              saving={saving}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {step === 'health' && (
            <HealthCheckPanel
              config={config}
              onRunCheck={handleRunHealthCheck}
              saving={saving}
              onNext={nextStep}
              onPrev={prevStep}
            />
          )}
          {step === 'live' && (
            <GoLivePanel
              config={config}
              intakeSessions={intakeSessions}
              campaigns={campaigns}
              onGoLive={handleGoLive}
              saving={saving}
              onPrev={prevStep}
            />
          )}
        </>
      )}

      {toast && (
        <div className="fixed bottom-6 right-6 bg-blue-600 text-white px-4 py-3 rounded-lg shadow-lg z-50">
          {toast}
        </div>
      )}
    </div>
  );
};

const StepIndicator: React.FC<{
  steps: { id: OnboardingStep; label: string; icon: typeof Settings2 }[];
  currentStep: OnboardingStep;
}> = ({ steps, currentStep }) => {
  const currentIndex = steps.findIndex((s) => s.id === currentStep);
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-2">
      {steps.map((s, i) => {
        const Icon = s.icon;
        const isActive = s.id === currentStep;
        const isPast = i < currentIndex;
        return (
          <React.Fragment key={s.id}>
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : isPast
                  ? 'bg-gray-700 text-gray-300'
                  : 'bg-gray-800 text-gray-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{s.label}</span>
              {isPast && <CheckCircle2 className="w-3 h-3 text-green-400" />}
            </div>
            {i < steps.length - 1 && (
              <ArrowRight className="w-4 h-4 text-gray-600 flex-shrink-0" />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const TemplateSelection: React.FC<{
  templates: VerticalTemplate[];
  onSelect: (t: VerticalTemplate) => void;
  saving: boolean;
}> = ({ templates, onSelect, saving }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
    {templates.map((tmpl) => (
      <div
        key={tmpl.id}
        className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-blue-500 cursor-pointer transition-all duration-200 group"
        onClick={() => !saving && onSelect(tmpl)}
      >
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-blue-600/20 rounded-lg">
            <Stethoscope className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">{tmpl.vertical_name}</h3>
            {tmpl.is_system && (
              <span className="text-xs text-blue-400">System Template</span>
            )}
          </div>
        </div>
        <p className="text-gray-400 text-sm mb-4">{tmpl.description}</p>
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-gray-300">
            <MessageSquare className="w-4 h-4 text-gray-500" />
            <span>{tmpl.intake_questions.length} intake questions</span>
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <Clock className="w-4 h-4 text-gray-500" />
            <span>{Object.keys(tmpl.appointment_durations).length} service types</span>
          </div>
          <div className="flex items-center gap-2 text-gray-300">
            <Users className="w-4 h-4 text-gray-500" />
            <span>{tmpl.escalation_rules.length} escalation rules</span>
          </div>
        </div>
        <button
          disabled={saving}
          className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          <span>Use This Template</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    ))}
    {templates.length === 0 && (
      <div className="col-span-full text-center py-12 text-gray-500">
        <Stethoscope className="w-12 h-12 mx-auto mb-3 text-gray-600" />
        <p>No vertical templates available yet.</p>
      </div>
    )}
  </div>
);

const NavButtons: React.FC<{
  onNext?: () => void;
  onPrev?: () => void;
  onSave?: () => void;
  saving?: boolean;
  nextLabel?: string;
}> = ({ onNext, onPrev, onSave, saving, nextLabel = 'Next' }) => (
  <div className="flex items-center justify-between mt-6">
    {onPrev ? (
      <button
        onClick={onPrev}
        className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>
    ) : (
      <div />
    )}
    <div className="flex items-center gap-3">
      {onSave && (
        <button
          onClick={onSave}
          disabled={saving}
          className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save'}
        </button>
      )}
      {onNext && (
        <button
          onClick={onNext}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
        >
          <span>{nextLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      )}
    </div>
  </div>
);

const IntakeQuestionsEditor: React.FC<{
  config: VerticalConfig;
  onSave: (updates: Partial<VerticalConfig>) => void;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
}> = ({ config, onSave, saving, onNext, onPrev }) => {
  const [questions, setQuestions] = useState<IntakeQuestion[]>(config.intake_questions);

  useEffect(() => setQuestions(config.intake_questions), [config.intake_questions]);

  const updateQuestion = (index: number, updates: Partial<IntakeQuestion>) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, ...updates } : q)));
  };

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      { id: `custom_${Date.now()}`, label: 'New question', type: 'text', required: false },
    ]);
  };

  const removeQuestion = (index: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Intake Questions</h2>
        <button
          onClick={addQuestion}
          className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add Question</span>
        </button>
      </div>
      <p className="text-gray-400 text-sm mb-4">
        These questions will be asked sequentially during patient intake. Drag-free editing.
      </p>
      <div className="space-y-3">
        {questions.map((q, i) => (
          <div key={q.id} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
            <div className="flex items-start gap-3">
              <span className="text-gray-500 text-sm font-mono mt-2.5">{i + 1}.</span>
              <div className="flex-1 space-y-3">
                <input
                  type="text"
                  value={q.label}
                  onChange={(e) => updateQuestion(i, { label: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Question text"
                />
                <div className="flex items-center gap-3">
                  <select
                    value={q.type}
                    onChange={(e) => updateQuestion(i, { type: e.target.value as 'text' | 'choice' })}
                    className="px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                  >
                    <option value="text">Text Answer</option>
                    <option value="choice">Multiple Choice</option>
                  </select>
                  <label className="flex items-center gap-2 text-sm text-gray-300">
                    <input
                      type="checkbox"
                      checked={q.required}
                      onChange={(e) => updateQuestion(i, { required: e.target.checked })}
                      className="w-4 h-4"
                    />
                    Required
                  </label>
                  {q.type === 'choice' && (
                    <input
                      type="text"
                      value={q.options?.join(', ') || ''}
                      onChange={(e) =>
                        updateQuestion(i, {
                          options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                        })
                      }
                      className="flex-1 px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                      placeholder="Option 1, Option 2, Option 3"
                    />
                  )}
                </div>
              </div>
              <button
                onClick={() => removeQuestion(i)}
                className="p-2 text-red-400 hover:bg-red-900/20 rounded-lg"
                aria-label="Remove question"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <NavButtons
        onPrev={onPrev}
        onNext={onNext}
        onSave={() => onSave({ intake_questions: questions })}
        saving={saving}
      />
    </div>
  );
};

const BusinessHoursEditor: React.FC<{
  config: VerticalConfig;
  onSave: (updates: Partial<VerticalConfig>) => void;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
}> = ({ config, onSave, saving, onNext, onPrev }) => {
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const dayLabels: Record<string, string> = {
    mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday',
    fri: 'Friday', sat: 'Saturday', sun: 'Sunday',
  };
  const [hours, setHours] = useState(config.business_hours);

  useEffect(() => setHours(config.business_hours), [config.business_hours]);

  const updateDay = (day: string, field: 'open' | 'close', value: string) => {
    setHours((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value || null },
    }));
  };

  const toggleClosed = (day: string) => {
    setHours((prev) => ({
      ...prev,
      [day]: prev[day]?.open
        ? { open: null, close: null }
        : { open: '09:00', close: '17:00' },
    }));
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-4">Business Hours</h2>
      <p className="text-gray-400 text-sm mb-4">
        Set when your clinic is open. These hours determine available appointment slots.
      </p>
      <div className="space-y-3">
        {days.map((day) => {
          const dayHours = hours[day];
          const isOpen = !!dayHours?.open;
          return (
            <div
              key={day}
              className="flex items-center gap-4 bg-gray-700/50 rounded-lg p-3 border border-gray-600"
            >
              <span className="text-white font-medium w-28">{dayLabels[day]}</span>
              <label className="flex items-center gap-2 text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={isOpen}
                  onChange={() => toggleClosed(day)}
                  className="w-4 h-4"
                />
                Open
              </label>
              {isOpen && (
                <>
                  <input
                    type="time"
                    value={dayHours?.open || ''}
                    onChange={(e) => updateDay(day, 'open', e.target.value)}
                    className="px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                  />
                  <span className="text-gray-500">to</span>
                  <input
                    type="time"
                    value={dayHours?.close || ''}
                    onChange={(e) => updateDay(day, 'close', e.target.value)}
                    className="px-3 py-1.5 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                  />
                </>
              )}
              {!isOpen && <span className="text-gray-500 text-sm">Closed</span>}
            </div>
          );
        })}
      </div>
      <NavButtons
        onPrev={onPrev}
        onNext={onNext}
        onSave={() => onSave({ business_hours: hours })}
        saving={saving}
      />
    </div>
  );
};

const MessageTemplatesEditor: React.FC<{
  config: VerticalConfig;
  onSave: (updates: Partial<VerticalConfig>) => void;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
}> = ({ config, onSave, saving, onNext, onPrev }) => {
  const [templates, setTemplates] = useState(config.message_templates);

  useEffect(() => setTemplates(config.message_templates), [config.message_templates]);

  const templateKeys = [
    { key: 'greeting', label: 'Greeting' },
    { key: 'ask_reason', label: 'Ask Reason for Visit' },
    { key: 'propose_slots', label: 'Propose Slots' },
    { key: 'confirmation', label: 'Confirmation' },
    { key: 'reminder', label: 'Reminder (24h before)' },
    { key: 'follow_up', label: 'Follow-up (after visit)' },
    { key: 'outreach', label: 'Outreach (overdue patients)' },
  ];

  const availableVars = [
    '{{business_name}}', '{{patient_name}}', '{{service_type}}',
    '{{slots}}', '{{confirmed_slot}}', '{{appointment_time}}',
    '{{months_since_visit}}',
  ];

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-4">Message Templates</h2>
      <p className="text-gray-400 text-sm mb-4">
        Customize the messages patients receive at each stage. Variables are replaced automatically.
      </p>
      <div className="flex flex-wrap gap-2 mb-4">
        {availableVars.map((v) => (
          <span
            key={v}
            className="px-2 py-1 bg-blue-600/20 text-blue-300 rounded text-xs font-mono"
          >
            {v}
          </span>
        ))}
      </div>
      <div className="space-y-4">
        {templateKeys.map(({ key, label }) => (
          <div key={key} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
            <label className="block text-white text-sm font-medium mb-2">{label}</label>
            <textarea
              value={templates[key] || ''}
              onChange={(e) =>
                setTemplates((prev) => ({ ...prev, [key]: e.target.value }))
              }
              rows={3}
              className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y"
              placeholder={`Message for ${label.toLowerCase()}`}
            />
          </div>
        ))}
      </div>
      <NavButtons
        onPrev={onPrev}
        onNext={onNext}
        onSave={() => onSave({ message_templates: templates })}
        saving={saving}
      />
    </div>
  );
};

const StaffEditor: React.FC<{
  config: VerticalConfig;
  onSave: (updates: Partial<VerticalConfig>) => void;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
}> = ({ config, onSave, saving, onNext, onPrev }) => {
  const [staff, setStaff] = useState<StaffMember[]>(config.staff_members);

  useEffect(() => setStaff(config.staff_members), [config.staff_members]);

  const addStaff = () => {
    setStaff((prev) => [...prev, { name: '', role: '', phone: '', email: '' }]);
  };

  const updateStaff = (index: number, updates: Partial<StaffMember>) => {
    setStaff((prev) => prev.map((s, i) => (i === index ? { ...s, ...updates } : s)));
  };

  const removeStaff = (index: number) => {
    setStaff((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Staff Members</h2>
        <button
          onClick={addStaff}
          className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Add Staff</span>
        </button>
      </div>
      <p className="text-gray-400 text-sm mb-4">
        Staff are notified when an intake is escalated to a human.
      </p>
      <div className="space-y-3">
        {staff.map((member, i) => (
          <div key={i} className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <input
                type="text"
                value={member.name}
                onChange={(e) => updateStaff(i, { name: e.target.value })}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                placeholder="Full name"
              />
              <input
                type="text"
                value={member.role}
                onChange={(e) => updateStaff(i, { role: e.target.value })}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                placeholder="Role (e.g., Receptionist)"
              />
              <input
                type="tel"
                value={member.phone}
                onChange={(e) => updateStaff(i, { phone: e.target.value })}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                placeholder="Phone number"
              />
              <input
                type="email"
                value={member.email}
                onChange={(e) => updateStaff(i, { email: e.target.value })}
                className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                placeholder="Email"
              />
            </div>
            <button
              onClick={() => removeStaff(i)}
              className="mt-2 flex items-center gap-1 text-red-400 hover:text-red-300 text-sm"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove</span>
            </button>
          </div>
        ))}
        {staff.length === 0 && (
          <p className="text-gray-500 text-sm text-center py-4">
            No staff members added yet. Add at least one for escalation.
          </p>
        )}
      </div>
      <NavButtons
        onPrev={onPrev}
        onNext={onNext}
        onSave={() => onSave({ staff_members: staff })}
        saving={saving}
      />
    </div>
  );
};

const ProvidersEditor: React.FC<{
  config: VerticalConfig;
  onSave: (updates: Partial<VerticalConfig>) => void;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
}> = ({ config, onSave, saving, onNext, onPrev }) => {
  const [providers, setProviders] = useState<ProviderConfig>(config.provider_config);

  useEffect(() => setProviders(config.provider_config), [config.provider_config]);

  const toggleProvider = (name: 'twilio' | 'google_calendar' | 'crm') => {
    setProviders((prev) => ({
      ...prev,
      [name]: { ...prev[name], connected: !prev[name]?.connected },
    }));
  };

  const updateProviderField = (
    name: 'twilio' | 'google_calendar' | 'crm',
    field: string,
    value: string
  ) => {
    setProviders((prev) => ({
      ...prev,
      [name]: { ...prev[name], [field]: value },
    }));
  };

  const providerList = [
    {
      key: 'twilio' as const,
      name: 'Twilio (SMS)',
      icon: Phone,
      fields: [{ key: 'from_number', label: 'From Number', placeholder: '+1234567890' }],
      description: 'Send and receive SMS for intake and outreach',
    },
    {
      key: 'google_calendar' as const,
      name: 'Google Calendar',
      icon: Calendar,
      fields: [{ key: 'calendar_id', label: 'Calendar ID', placeholder: 'primary' }],
      description: 'Check availability and create appointments',
    },
    {
      key: 'crm' as const,
      name: 'CRM',
      icon: Users,
      fields: [{ key: 'provider', label: 'CRM Provider', placeholder: 'Salesforce / HubSpot' }],
      description: 'Sync patient data with your CRM',
    },
  ];

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h2 className="text-lg font-semibold text-white mb-4">Connect Providers</h2>
      <p className="text-gray-400 text-sm mb-4">
        Connect the services that power your intake and outreach. Toggle to mark as connected.
      </p>
      <div className="space-y-4">
        {providerList.map(({ key, name, icon: Icon, fields, description }) => {
          const providerData = providers[key];
          const isConnected = !!providerData?.connected;
          return (
            <div
              key={key}
              className={`bg-gray-700/50 rounded-lg p-4 border ${
                isConnected ? 'border-green-600' : 'border-gray-600'
              }`}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-lg ${isConnected ? 'bg-green-600/20' : 'bg-gray-600/20'}`}>
                  <Icon className={`w-5 h-5 ${isConnected ? 'text-green-400' : 'text-gray-400'}`} />
                </div>
                <div className="flex-1">
                  <h3 className="text-white font-medium">{name}</h3>
                  <p className="text-gray-400 text-xs">{description}</p>
                </div>
                <button
                  onClick={() => toggleProvider(key)}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                    isConnected
                      ? 'bg-green-600 hover:bg-green-500 text-white'
                      : 'bg-gray-600 hover:bg-gray-500 text-white'
                  }`}
                >
                  {isConnected ? 'Connected' : 'Connect'}
                </button>
              </div>
              {isConnected && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                  {fields.map((f) => (
                    <input
                      key={f.key}
                      type="text"
                      value={(providerData as Record<string, any>)?.[f.key] || ''}
                      onChange={(e) => updateProviderField(key, f.key, e.target.value)}
                      className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white text-sm"
                      placeholder={f.placeholder}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <NavButtons
        onPrev={onPrev}
        onNext={onNext}
        onSave={() => onSave({ provider_config: providers })}
        saving={saving}
      />
    </div>
  );
};

const HealthCheckPanel: React.FC<{
  config: VerticalConfig;
  onRunCheck: () => void;
  saving: boolean;
  onNext: () => void;
  onPrev: () => void;
}> = ({ config, onRunCheck, saving, onNext, onPrev }) => {
  const status: HealthCheckStatus = config.health_check_status || {
    checks: [],
    last_run: null,
    all_passed: false,
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Health Check</h2>
        <button
          onClick={onRunCheck}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${saving ? 'animate-spin' : ''}`} />
          <span>{saving ? 'Running...' : 'Run Health Check'}</span>
        </button>
      </div>
      <p className="text-gray-400 text-sm mb-4">
        Validates that all required configuration is in place before going live.
      </p>
      {status.last_run && (
        <p className="text-gray-500 text-xs mb-4">
          Last run: {new Date(status.last_run).toLocaleString()}
        </p>
      )}
      <div className="space-y-2">
        {status.checks.length === 0 ? (
          <p className="text-gray-500 text-sm py-4 text-center">
            No health check has been run yet. Click "Run Health Check" to validate your setup.
          </p>
        ) : (
          status.checks.map((check, i) => (
            <div
              key={i}
              className={`flex items-center gap-3 p-3 rounded-lg border ${
                check.passed
                  ? 'bg-green-900/20 border-green-700'
                  : 'bg-red-900/20 border-red-700'
              }`}
            >
              {check.passed ? (
                <CheckCircle2 className="w-5 h-5 text-green-400 flex-shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
              )}
              <div>
                <p className={`text-sm font-medium ${check.passed ? 'text-green-300' : 'text-red-300'}`}>
                  {check.name}
                </p>
                <p className="text-xs text-gray-400">{check.message}</p>
              </div>
            </div>
          ))
        )}
      </div>
      <NavButtons
        onPrev={onPrev}
        onNext={status.all_passed ? onNext : undefined}
        nextLabel="Continue to Go Live"
        saving={saving}
      />
    </div>
  );
};

const GoLivePanel: React.FC<{
  config: VerticalConfig;
  intakeSessions: IntakeSession[];
  campaigns: VerticalOutreachCampaign[];
  onGoLive: () => void;
  saving: boolean;
  onPrev: () => void;
}> = ({ config, intakeSessions, campaigns, onGoLive, saving, onPrev }) => {
  const confirmedSessions = intakeSessions.filter((s) => s.status === 'confirmed').length;
  const escalatedSessions = intakeSessions.filter((s) => s.status === 'escalated').length;
  const bookingRate = intakeSessions.length > 0
    ? Math.round((confirmedSessions / intakeSessions.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-green-600/20 rounded-lg">
            <Zap className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Ready to Go Live</h2>
            <p className="text-gray-400 text-sm">
              Your configuration has passed all health checks. Click below to start accepting patients.
            </p>
          </div>
        </div>
        {config.status === 'live' ? (
          <div className="bg-green-900/20 border border-green-700 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-400" />
            <span className="text-green-300">Your intake is currently live and accepting patients.</span>
          </div>
        ) : (
          <button
            onClick={onGoLive}
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium disabled:opacity-50"
          >
            <Zap className="w-5 h-5" />
            <span>{saving ? 'Going Live...' : 'Go Live Now'}</span>
          </button>
        )}
      </div>

      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
        <h3 className="text-white font-semibold mb-4">Intake Performance</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricBox label="Total Sessions" value={intakeSessions.length} color="text-blue-400" />
          <MetricBox label="Confirmed" value={confirmedSessions} color="text-green-400" />
          <MetricBox label="Escalated" value={escalatedSessions} color="text-orange-400" />
          <MetricBox label="Booking Rate" value={`${bookingRate}%`} color="text-purple-400" />
        </div>
      </div>

      {campaigns.length > 0 && (
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <h3 className="text-white font-semibold mb-4">Outreach Campaigns</h3>
          <div className="space-y-2">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-center justify-between bg-gray-700/50 rounded-lg p-3 border border-gray-600">
                <div>
                  <p className="text-white text-sm font-medium">{c.campaign_name}</p>
                  <p className="text-gray-400 text-xs">
                    {c.total_imported} imported, {c.total_sent} sent, {c.total_booked} booked
                  </p>
                </div>
                <span className={`px-2 py-1 rounded text-xs ${
                  c.status === 'active' ? 'bg-green-600/20 text-green-400' :
                  c.status === 'completed' ? 'bg-blue-600/20 text-blue-400' :
                  c.status === 'paused' ? 'bg-yellow-600/20 text-yellow-400' :
                  'bg-gray-600/20 text-gray-400'
                }`}>
                  {c.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <NavButtons onPrev={onPrev} />
    </div>
  );
};

const MetricBox: React.FC<{ label: string; value: string | number; color: string }> = ({
  label,
  value,
  color,
}) => (
  <div className="bg-gray-700/50 rounded-lg p-4 border border-gray-600">
    <p className="text-gray-400 text-xs mb-1">{label}</p>
    <p className={`text-2xl font-bold ${color}`}>{value}</p>
  </div>
);

export default VerticalOnboarding;
