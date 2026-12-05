import { useState, useCallback } from 'react';
import { Strategy } from '../components/StrategyModal';

interface UseStrategyModalReturn {
  isOpen: boolean;
  selectedStrategy: Strategy | null;
  isLoading: boolean;
  openModal: (strategy: Strategy) => void;
  closeModal: () => void;
  setLoading: (loading: boolean) => void;
  confirmStrategy: (onConfirm: (strategyId: string) => Promise<void>) => Promise<void>;
}

export const useStrategyModal = (): UseStrategyModalReturn => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<Strategy | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const openModal = useCallback((strategy: Strategy) => {
    setSelectedStrategy(strategy);
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    // Delay clearing strategy to allow animation
    setTimeout(() => setSelectedStrategy(null), 300);
  }, []);

  const confirmStrategy = useCallback(
    async (onConfirm: (strategyId: string) => Promise<void>) => {
      if (!selectedStrategy) return;

      setIsLoading(true);
      try {
        await onConfirm(selectedStrategy.id);
        closeModal();
      } catch (error) {
        console.error('Error confirming strategy:', error);
        throw error;
      } finally {
        setIsLoading(false);
      }
    },
    [selectedStrategy, closeModal]
  );

  return {
    isOpen,
    selectedStrategy,
    isLoading,
    openModal,
    closeModal,
    setLoading: setIsLoading,
    confirmStrategy,
  };
};
