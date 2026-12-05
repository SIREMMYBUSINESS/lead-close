import React, { useState } from 'react';
import { X, Bot, Sparkles, Zap } from 'lucide-react';

interface AIGenerateTemplateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (template: GeneratedTemplate) => void;
}

export interface GeneratedTemplate {
  name: string;
  subject: string;
  body: string;
  category: string;
}

interface FormData {
  purpose: string;
  tone: string;
  targetAudience: string;
  keyPoints: string;
  category: string;
}

export const AIGenerateTemplateModal: React.FC<AIGenerateTemplateModalProps> = ({
  isOpen,
  onClose,
  onGenerate
}) => {
  const [formData, setFormData] = useState<FormData>({
    purpose: '',
    tone: 'professional',
    targetAudience: '',
    keyPoints: '',
    category: 'cold'
  });
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);

    await new Promise(resolve => setTimeout(resolve, 2000));

    const generatedTemplate: GeneratedTemplate = {
      name: `${formData.purpose} - ${formData.tone}`,
      subject: `Tailored solution for ${formData.targetAudience}`,
      body: `Hi {{first_name}},\n\nI noticed ${formData.keyPoints}.\n\nI wanted to reach out because we've helped similar ${formData.targetAudience} achieve remarkable results.\n\nWould you be open to a brief conversation about how we can help?\n\nBest regards,\n{{sender_name}}`,
      category: formData.category
    };

    setIsGenerating(false);
    onGenerate(generatedTemplate);
    handleClose();
  };

  const handleClose = () => {
    setFormData({
      purpose: '',
      tone: 'professional',
      targetAudience: '',
      keyPoints: '',
      category: 'cold'
    });
    setIsGenerating(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/70">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex-shrink-0 bg-gray-800 border-b border-gray-700 p-3 sm:p-4 md:p-6 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
            <div className="p-1.5 sm:p-2 bg-purple-600/20 rounded-lg flex-shrink-0">
              <Bot className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 text-purple-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg md:text-xl font-bold text-white truncate">AI Template Generator</h2>
              <p className="text-xs sm:text-sm text-gray-400 hidden sm:block">Create optimized email templates with AI</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors touch-manipulation flex-shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 space-y-3 sm:space-y-4 md:space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Email Purpose
            </label>
            <input
              type="text"
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
              placeholder="e.g., Product introduction, Meeting request, Follow-up"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Tone
              </label>
              <select
                value={formData.tone}
                onChange={(e) => setFormData({ ...formData, tone: e.target.value })}
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
              >
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="friendly">Friendly</option>
                <option value="formal">Formal</option>
                <option value="enthusiastic">Enthusiastic</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
              >
                <option value="cold">Cold Outreach</option>
                <option value="follow-up">Follow-up</option>
                <option value="demo">Demo Request</option>
                <option value="nurture">Lead Nurture</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Target Audience
            </label>
            <input
              type="text"
              value={formData.targetAudience}
              onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
              placeholder="e.g., CTOs at enterprise companies, Marketing managers"
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm sm:text-base"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Key Points to Include
            </label>
            <textarea
              value={formData.keyPoints}
              onChange={(e) => setFormData({ ...formData, keyPoints: e.target.value })}
              placeholder="List the main points you want to cover in the email..."
              rows={4}
              className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none text-sm sm:text-base"
              required
            />
          </div>

          <div className="bg-purple-600/10 border border-purple-600/30 rounded-lg p-3 sm:p-4">
            <div className="flex items-start space-x-2 sm:space-x-3">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-purple-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-purple-300">
                <p className="font-medium mb-1">AI Optimization Tips:</p>
                <ul className="space-y-1 text-purple-400">
                  <li>• Be specific about your target audience</li>
                  <li>• Include personalization variables like name, company</li>
                  <li>• Keep key points focused and actionable</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 pt-3 sm:pt-4 border-t border-gray-700">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto px-4 sm:px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm sm:text-base touch-manipulation min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isGenerating}
              className="flex-1 flex items-center justify-center space-x-2 px-4 sm:px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base touch-manipulation min-h-[44px]"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white"></div>
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Generate Template</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
