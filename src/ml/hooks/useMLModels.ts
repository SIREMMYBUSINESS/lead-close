import { useState, useEffect, useCallback } from 'react';
import { ModelManager } from '../utils/ModelManager';
import { LeadData, LeadScore } from '../models/LeadScoringModel';
import { TextData, SentimentResult } from '../models/SentimentAnalysisModel';
import { PredictionInput, PredictionOutput } from '../pytorch/PredictiveModels';

let modelManagerInstance: ModelManager | null = null;

export const useMLModels = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [privacyReport, setPrivacyReport] = useState<any>(null);

  // Initialize model manager singleton
  const getModelManager = useCallback(async () => {
    if (!modelManagerInstance) {
      modelManagerInstance = new ModelManager({
        epsilon: 1.0,
        delta: 1e-5,
        clipNorm: 1.0,
        noiseMultiplier: 1.1
      });
      
      try {
        await modelManagerInstance.initialize();
        setIsInitialized(true);
        setPrivacyReport(modelManagerInstance.getPrivacyReport());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize models');
      }
    }
    return modelManagerInstance;
  }, []);

  // Initialize on mount
  useEffect(() => {
    getModelManager();
  }, [getModelManager]);

  // Lead scoring
  const scoreLeads = useCallback(async (leads: LeadData[]): Promise<LeadScore[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const manager = await getModelManager();
      const scores = await manager.scoreLeads(leads);
      setPrivacyReport(manager.getPrivacyReport());
      return scores;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to score leads';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [getModelManager]);

  // Sentiment analysis
  const analyzeSentiment = useCallback(async (textData: TextData[]): Promise<SentimentResult[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const manager = await getModelManager();
      const results = await manager.analyzeSentiment(textData);
      return results;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to analyze sentiment';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [getModelManager]);

  // Revenue prediction
  const predictRevenue = useCallback(async (inputs: PredictionInput[]): Promise<PredictionOutput[]> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const manager = await getModelManager();
      const predictions = await manager.predictRevenue(inputs);
      setPrivacyReport(manager.getPrivacyReport());
      return predictions;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to predict revenue';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [getModelManager]);

  // Quick single predictions
  const quickLeadScore = useCallback(async (leadData: LeadData): Promise<LeadScore> => {
    const manager = await getModelManager();
    return manager.quickLeadScore(leadData);
  }, [getModelManager]);

  const quickSentimentAnalysis = useCallback(async (text: string): Promise<SentimentResult> => {
    const manager = await getModelManager();
    return manager.quickSentimentAnalysis(text);
  }, [getModelManager]);

  // Batch processing
  const batchProcess = useCallback(async (data: {
    leads?: LeadData[];
    texts?: string[];
    predictions?: PredictionInput[];
  }) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const manager = await getModelManager();
      const results = await manager.batchProcess(data);
      setPrivacyReport(manager.getPrivacyReport());
      return results;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to process batch';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [getModelManager]);

  // Training functions
  const trainLeadScoringModel = useCallback(async (trainingData: { leads: LeadData[], outcomes: number[] }) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const manager = await getModelManager();
      await manager.trainLeadScoringModel(trainingData);
      setPrivacyReport(manager.getPrivacyReport());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to train lead scoring model';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [getModelManager]);

  const trainSentimentModel = useCallback(async (trainingData: { texts: string[], labels: number[][] }) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const manager = await getModelManager();
      await manager.trainSentimentModel(trainingData);
      setPrivacyReport(manager.getPrivacyReport());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to train sentiment model';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [getModelManager]);

  // Model metrics and privacy
  const getModelMetrics = useCallback(async () => {
    const manager = await getModelManager();
    return manager.getModelMetrics();
  }, [getModelManager]);

  const resetPrivacyBudget = useCallback(async () => {
    const manager = await getModelManager();
    manager.resetPrivacyBudget();
    setPrivacyReport(manager.getPrivacyReport());
  }, [getModelManager]);

  // Cleanup
  const dispose = useCallback(async () => {
    if (modelManagerInstance) {
      modelManagerInstance.dispose();
      modelManagerInstance = null;
      setIsInitialized(false);
    }
  }, []);

  return {
    // State
    isInitialized,
    isLoading,
    error,
    privacyReport,
    
    // Prediction functions
    scoreLeads,
    analyzeSentiment,
    predictRevenue,
    quickLeadScore,
    quickSentimentAnalysis,
    batchProcess,
    
    // Training functions
    trainLeadScoringModel,
    trainSentimentModel,
    
    // Utility functions
    getModelMetrics,
    resetPrivacyBudget,
    dispose
  };
};