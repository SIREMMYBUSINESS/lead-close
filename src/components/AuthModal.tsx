import React, { useState } from 'react';
import { X, Mail, Lock, User, Building, Users, Shield, AlertCircle } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'signin' | 'signup';
  onSwitchMode: (mode: 'signin' | 'signup') => void;
  onAuth: (data: SignupData) => void;
}

export interface SignupData {
  name?: string;
  email: string;
  company?: string;
  teamSize?: string;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  mode,
  onSwitchMode,
  onAuth,
}) => {
  const [formData, setFormData] = useState<SignupData>({
    name: '',
    email: '',
    company: '',
    teamSize: '',
  });
  const [errors, setErrors] = useState<Partial<SignupData>>({});
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<SignupData> = {};

    if (mode === 'signup') {
      if (!formData.name || formData.name.trim().length < 2) {
        newErrors.name = 'Please enter your full name';
      }

      if (!formData.company || formData.company.trim().length < 2) {
        newErrors.company = 'Please enter your company name';
      }
    }

    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    const personalDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com'];
    const emailDomain = formData.email.split('@')[1]?.toLowerCase();

    if (mode === 'signup' && personalDomains.includes(emailDomain)) {
      if (!confirm('We detected a personal email address. For the best experience, we recommend using your work email. Continue anyway?')) {
        return;
      }
    }

    setIsLoading(true);

    try {
      if (mode === 'signup') {
        sessionStorage.setItem('trialSignup', JSON.stringify({
          ...formData,
          timestamp: new Date().toISOString()
        }));
      }

      await onAuth(formData);
    } catch (error) {
      console.error('Authentication error:', error);
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof SignupData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />

        <div className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 rounded-2xl shadow-2xl max-w-md w-full border border-gray-700">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="p-8">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl mb-4">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-2">
                {mode === 'signup' ? 'Start Your Free Trial' : 'Welcome Back'}
              </h2>
              <p className="text-gray-400">
                {mode === 'signup'
                  ? 'Join 500+ sales teams closing more deals with AI'
                  : 'Sign in to continue to LeadClose AI'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label htmlFor="name" className="block text-sm font-semibold text-white mb-2">
                      Full Name *
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="John Doe"
                        className={`w-full pl-10 pr-4 py-3 rounded-xl bg-gray-800/50 border ${
                          errors.name ? 'border-red-500' : 'border-gray-700'
                        } text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
                      />
                    </div>
                    {errors.name && (
                      <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="company" className="block text-sm font-semibold text-white mb-2">
                      Company Name *
                    </label>
                    <div className="relative">
                      <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        id="company"
                        name="company"
                        value={formData.company}
                        onChange={handleChange}
                        placeholder="Acme Inc."
                        className={`w-full pl-10 pr-4 py-3 rounded-xl bg-gray-800/50 border ${
                          errors.company ? 'border-red-500' : 'border-gray-700'
                        } text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
                      />
                    </div>
                    {errors.company && (
                      <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
                        <AlertCircle className="w-4 h-4" />
                        {errors.company}
                      </p>
                    )}
                  </div>
                </>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-white mb-2">
                  {mode === 'signup' ? 'Work Email *' : 'Email Address *'}
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="you@company.com"
                    className={`w-full pl-10 pr-4 py-3 rounded-xl bg-gray-800/50 border ${
                      errors.email ? 'border-red-500' : 'border-gray-700'
                    } text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all`}
                  />
                </div>
                {errors.email && (
                  <p className="mt-1 text-sm text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.email}
                  </p>
                )}
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="teamSize" className="block text-sm font-semibold text-white mb-2">
                    Sales Team Size
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <select
                      id="teamSize"
                      name="teamSize"
                      value={formData.teamSize}
                      onChange={handleChange}
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-gray-800/50 border border-gray-700 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all appearance-none cursor-pointer"
                    >
                      <option value="">Select team size</option>
                      <option value="1-5">1-5 reps</option>
                      <option value="6-15">6-15 reps</option>
                      <option value="16-50">16-50 reps</option>
                      <option value="50+">50+ reps</option>
                    </select>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-6 rounded-xl transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-[1.02]"
              >
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{mode === 'signup' ? 'Creating Account...' : 'Signing In...'}</span>
                  </div>
                ) : (
                  <span>{mode === 'signup' ? 'Start Free Trial' : 'Sign In with Auth0'}</span>
                )}
              </button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => onSwitchMode(mode === 'signup' ? 'signin' : 'signup')}
                className="text-blue-400 hover:text-blue-300 transition-colors text-sm font-medium"
              >
                {mode === 'signup'
                  ? 'Already have an account? Sign In'
                  : "Don't have an account? Start Free Trial"}
              </button>
            </div>

            {mode === 'signup' && (
              <div className="mt-6 space-y-3">
                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <Shield className="w-4 h-4 text-green-400" />
                  <span>No credit card required</span>
                  <span>•</span>
                  <span>Cancel anytime</span>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-gray-400">
                  <Lock className="w-4 h-4 text-blue-400" />
                  <span>GDPR compliant • Enterprise security</span>
                </div>
              </div>
            )}

            {mode === 'signin' && (
              <div className="mt-6 p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-blue-400 mt-0.5" />
                  <div>
                    <h4 className="text-sm font-medium text-blue-300">Secure Authentication</h4>
                    <p className="text-xs text-blue-400 mt-1">
                      Your data is protected with Auth0's enterprise-grade security and encryption.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
