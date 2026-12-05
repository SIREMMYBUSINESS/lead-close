import React from 'react';
import { X, Mail, Copy, CreditCard as Edit, Check } from 'lucide-react';

interface TemplatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  template: {
    id: number;
    name: string;
    subject: string;
    body?: string;
    openRate: number;
    replyRate: number;
    category: string;
  } | null;
  onUseTemplate: (templateId: number) => void;
}

export const TemplatePreviewModal: React.FC<TemplatePreviewModalProps> = ({
  isOpen,
  onClose,
  template,
  onUseTemplate
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !template) return null;

  const sampleBody = template.body || `Hi {{first_name}},

I hope this email finds you well. I wanted to reach out regarding {{company}}'s recent growth and how we might be able to help you achieve even more.

Our platform has helped companies like yours increase efficiency by up to 40% while reducing operational costs.

Key benefits include:
• Automated workflow optimization
• Real-time analytics and insights
• Seamless integration with existing tools
• 24/7 customer support

Would you be open to a brief 15-minute call next week to discuss how we can help {{company}} reach its goals?

Looking forward to connecting!

Best regards,
{{sender_name}}
{{sender_title}}
{{company_name}}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(`Subject: ${template.subject}\n\n${sampleBody}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUse = () => {
    onUseTemplate(template.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
      <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gray-800 border-b border-gray-700 p-4 sm:p-6">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <div className="p-2 bg-blue-600/20 rounded-lg">
                  <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-blue-400" />
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-white">{template.name}</h2>
                  <p className="text-xs sm:text-sm text-gray-400">Template Preview</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-3">
                <span className="px-2 sm:px-3 py-1 bg-blue-600/20 text-blue-400 text-xs rounded-full">
                  {template.category}
                </span>
                <div className="flex items-center space-x-3 sm:space-x-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-gray-400">Open Rate: </span>
                    <span className="text-green-400 font-medium">{template.openRate}%</span>
                  </div>
                  <div>
                    <span className="text-gray-400">Reply Rate: </span>
                    <span className="text-blue-400 font-medium">{template.replyRate}%</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-700 rounded-lg transition-colors flex-shrink-0 ml-2"
            >
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Subject Line
            </label>
            <div className="px-3 sm:px-4 py-2 sm:py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white text-sm sm:text-base">
              {template.subject}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Email Body
            </label>
            <div className="px-3 sm:px-4 py-3 sm:py-4 bg-gray-700/50 border border-gray-600 rounded-lg">
              <pre className="text-gray-300 whitespace-pre-wrap font-sans text-xs sm:text-sm leading-relaxed">
                {sampleBody}
              </pre>
            </div>
          </div>

          <div className="bg-blue-600/10 border border-blue-600/30 rounded-lg p-3 sm:p-4">
            <p className="text-xs sm:text-sm text-blue-300">
              <span className="font-medium">Personalization Variables:</span> This template uses
              dynamic fields like <code className="px-1 py-0.5 bg-blue-600/30 rounded text-blue-200">
              first_name</code>, <code className="px-1 py-0.5 bg-blue-600/30 rounded text-blue-200">
              company</code>, and <code className="px-1 py-0.5 bg-blue-600/30 rounded text-blue-200">
              sender_name</code> for personalization.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 pt-4 border-t border-gray-700">
            <button
              onClick={handleCopy}
              className="flex items-center justify-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors text-sm sm:text-base"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy</span>
                </>
              )}
            </button>
            <button
              onClick={handleUse}
              className="flex-1 flex items-center justify-center space-x-2 px-4 sm:px-6 py-2 sm:py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm sm:text-base"
            >
              <Edit className="w-4 h-4" />
              <span>Use This Template</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
