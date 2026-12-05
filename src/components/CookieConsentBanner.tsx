import React, { useState, useEffect } from 'react';
import { X, Info } from 'lucide-react';

interface CookiePreferences {
  essential: boolean;
  performance: boolean;
  preferences: boolean;
  marketing: boolean;
}

export const CookieConsentBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true,
    performance: false,
    preferences: false,
    marketing: false,
  });

  useEffect(() => {
    const hasConsent = localStorage.getItem('leadclose_cookie_consent');
    if (!hasConsent) {
      setIsVisible(true);
    } else {
      try {
        const storedPreferences = JSON.parse(localStorage.getItem('leadclose_cookie_preferences') || '{}');
        setPreferences(storedPreferences);
      } catch (e) {
        console.error('Error parsing cookie preferences:', e);
      }
    }
  }, []);

  const handleAcceptAll = () => {
    const allAccepted = {
      essential: true,
      performance: true,
      preferences: true,
      marketing: true,
    };
    saveCookiePreferences(allAccepted);
  };

  const handleRejectAll = () => {
    const essentialOnly = {
      essential: true,
      performance: false,
      preferences: false,
      marketing: false,
    };
    saveCookiePreferences(essentialOnly);
  };

  const handleSavePreferences = () => {
    saveCookiePreferences(preferences);
  };

  const saveCookiePreferences = (prefs: CookiePreferences) => {
    localStorage.setItem('leadclose_cookie_consent', JSON.stringify(prefs));
    localStorage.setItem('leadclose_cookie_preferences', JSON.stringify(prefs));

    // Initialize tracking based on preferences
    initializeTracking(prefs);

    setIsVisible(false);
    setIsExpanded(false);
  };

  const initializeTracking = (prefs: CookiePreferences) => {
    if (prefs.performance) {
      initializePerformanceTracking();
    }
    if (prefs.marketing) {
      initializeMarketingTracking();
    }
  };

  const initializePerformanceTracking = () => {
    // Initialize analytics tools
    if (window.gtag) {
      window.gtag('consent', 'update', {
        analytics_storage: 'granted',
      });
    }
  };

  const initializeMarketingTracking = () => {
    // Initialize marketing tracking
    if (window.gtag) {
      window.gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
      });
    }
  };

  if (!isVisible) {
    return (
      <button
        onClick={() => setIsVisible(true)}
        className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors z-40"
        aria-label="Cookie settings"
      >
        Cookie Settings
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30">
      <div className="bg-white rounded-t-2xl shadow-2xl max-w-2xl w-full mx-4 mb-0 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Info className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">Cookie Preferences</h2>
          </div>
          <button
            onClick={() => setIsVisible(false)}
            className="text-gray-500 hover:text-gray-700 transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Introduction */}
          <div>
            <p className="text-gray-700 mb-4">
              We use cookies and similar tracking technologies to enhance your experience, analyze usage, and deliver personalized content. Your privacy is important to us.
            </p>
            <a
              href="/privacy-policy.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 text-sm font-semibold transition-colors"
            >
              Learn more about our privacy practices →
            </a>
          </div>

          {/* Cookie Categories */}
          <div className="space-y-4">
            {/* Essential */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900 flex items-center space-x-2">
                    <span>Essential Cookies</span>
                    <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded font-semibold">Required</span>
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Essential for authentication, security, and core functionality. These cannot be disabled.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={true}
                  disabled
                  className="w-5 h-5 mt-1 cursor-not-allowed"
                  aria-label="Essential cookies"
                />
              </div>
            </div>

            {/* Performance */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Performance Cookies</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Help us understand how you use our Service and improve performance. Includes analytics and error tracking.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.performance}
                  onChange={(e) => setPreferences({ ...preferences, performance: e.target.checked })}
                  className="w-5 h-5 mt-1 cursor-pointer"
                  aria-label="Performance cookies"
                />
              </div>
            </div>

            {/* Preferences */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Preference Cookies</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Remember your preferences and customizations. Enables personalized experience across sessions.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.preferences}
                  onChange={(e) => setPreferences({ ...preferences, preferences: e.target.checked })}
                  className="w-5 h-5 mt-1 cursor-pointer"
                  aria-label="Preference cookies"
                />
              </div>
            </div>

            {/* Marketing */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">Marketing Cookies</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Used for targeted advertising and marketing campaigns. Helps us show you relevant content.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.marketing}
                  onChange={(e) => setPreferences({ ...preferences, marketing: e.target.checked })}
                  className="w-5 h-5 mt-1 cursor-pointer"
                  aria-label="Marketing cookies"
                />
              </div>
            </div>
          </div>

          {/* Details Toggle */}
          {!isExpanded && (
            <button
              onClick={() => setIsExpanded(true)}
              className="text-blue-600 hover:text-blue-800 text-sm font-semibold transition-colors"
            >
              Show cookie details
            </button>
          )}

          {/* Details */}
          {isExpanded && (
            <div className="bg-gray-50 rounded-lg p-4 space-y-3 text-sm">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Security Information</h4>
                <ul className="list-disc pl-5 text-gray-700 space-y-1">
                  <li>Sensitive tokens are stored in httpOnly cookies (not accessible via JavaScript)</li>
                  <li>All cookies use Secure flag (HTTPS only)</li>
                  <li>SameSite=Strict prevents CSRF attacks</li>
                  <li>No third-party cookies without explicit consent</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Your Rights</h4>
                <ul className="list-disc pl-5 text-gray-700 space-y-1">
                  <li>Change preferences anytime via Cookie Settings</li>
                  <li>Disable non-essential cookies in browser settings</li>
                  <li>Delete cookies and clear browsing data</li>
                  <li>Opt out of tracking via Do Not Track signals</li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex gap-3 justify-end">
          <button
            onClick={handleRejectAll}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
          >
            Reject All
          </button>
          {isExpanded && (
            <button
              onClick={handleSavePreferences}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Save Preferences
            </button>
          )}
          <button
            onClick={handleAcceptAll}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
};

// Extend window interface for gtag
declare global {
  interface Window {
    gtag?: (command: string, action: string, config: any) => void;
  }
}
