import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Modal } from './Modal';

export interface Strategy {
  id: string;
  name: string;
  description: string;
  confidence: number;
  actionText: string;
  icon?: React.ReactNode;
}

interface StrategyModalProps {
  isOpen: boolean;
  strategy: Strategy | null;
  onClose: () => void;
  onConfirm: (strategyId: string) => void;
  isLoading?: boolean;
}

export const StrategyModal: React.FC<StrategyModalProps> = ({
  isOpen,
  strategy,
  onClose,
  onConfirm,
  isLoading = false,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [confidenceWidth, setConfidenceWidth] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  // Reset and animate on open
  useEffect(() => {
    if (isOpen) {
      setIsAnimating(true);
      setConfidenceWidth(0);
      document.body.style.overflow = 'hidden';

      const timer = setTimeout(() => {
        if (strategy) {
          setConfidenceWidth(strategy.confidence);
        }
      }, 200);

      return () => clearTimeout(timer);
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, strategy]);

  // Escape key handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Focus trap
  useEffect(() => {
    if (!isOpen || !modalRef.current) return;

    const modal = modalRef.current;
    const focusableElements = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0] as HTMLElement;
    const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

    // Initial focus on close button
    closeButtonRef.current?.focus();

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    modal.addEventListener('keydown', handleTabKey);
    return () => modal.removeEventListener('keydown', handleTabKey);
  }, [isOpen]);

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen || !strategy) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm z-40 transition-opacity duration-500 ${
          isOpen ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={handleBackdropClick}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          ref={modalRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="strategy-title"
          aria-describedby="strategy-description"
          className={`relative w-full max-w-md bg-[#1A1F28] rounded-xl shadow-2xl border border-white/10 p-6 transform transition-all duration-500 ease-out ${
            isOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'
          }`}
        >
          {/* Close Button */}
          <button
            ref={closeButtonRef}
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white transition-colors rounded-lg hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <X size={24} />
          </button>

          {/* Header */}
          <div className="space-y-4">
            <h2 id="strategy-title" className="text-2xl font-bold text-white">
              {strategy.name}
            </h2>
            <p id="strategy-description" className="text-gray-300 text-base leading-relaxed">
              {strategy.description}
            </p>
          </div>

          {/* Confidence Section */}
          <div className="mt-6 space-y-3 bg-white/5 rounded-lg p-5 border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-gray-300">Confidence</span>
              <span className="text-2xl font-bold text-purple-400">
                {confidenceWidth}%
              </span>
            </div>

            <div
              className="w-full h-3 bg-gray-700 rounded-full overflow-hidden"
              role="progressbar"
              aria-valuenow={confidenceWidth}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-purple-400 transition-all duration-1000 ease-out"
                style={{ width: `${confidenceWidth}%` }}
              />
            </div>
          </div>

          {/* Action Button */}
          <div className="mt-8 flex justify-end">
            <button
              onClick={() => onConfirm(strategy.id)}
              disabled={isLoading}
              className="px-8 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold transition-all duration-200 flex items-center gap-2 shadow-lg"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Applying...
                </>
              ) : (
                strategy.actionText
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};