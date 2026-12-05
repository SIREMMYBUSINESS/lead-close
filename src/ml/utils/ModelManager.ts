import { LeadScoringModel, LeadData, LeadScore } from '../models/LeadScoringModel';
import { SentimentAnalysisModel, TextData, SentimentResult } from '../models/SentimentAnalysisModel';
import { PredictiveRevenueModel, PredictionInput, PredictionOutput } from '../pytorch/PredictiveModels';
import { DifferentialPrivacyManager, PrivacyConfig } from '../privacy/DifferentialPrivacy';

export class ModelManager {
  private leadScoringModel: LeadScoringModel;
  private sentimentModel: SentimentAnalysisModel;
  private predictiveModel: PredictiveRevenueModel;
  private privacyManager: DifferentialPrivacyManager;
  
  private isInitialized = false;

  constructor(privacyConfig?: PrivacyConfig) {
    this.leadScoringModel = new LeadScoringModel();
    this.sentimentModel = new SentimentAnalysisModel();
    this.predictiveModel = new PredictiveRevenueModel();
    this.privacyManager = new DifferentialPrivacyManager(privacyConfig);
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;
    
    try {
      // Initialize all models
      console.log('Initializing ML models...');
      
      // Models initialize themselves in their constructors
      // This method can be used for additional setup if needed
      
      this.isInitialized = true;
      console.log('ML models initialized successfully');
    } catch (error) {
      console.error('Failed to initialize ML models:', error);
      throw error;
    }
  }

  async scoreLeads(leads: LeadData[]): Promise<LeadScore[]> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Apply privacy protection to lead data
    const anonymizedLeads = this.privacyManager.anonymizeCustomerData(leads);
    
    return this.leadScoringModel.scoreLeads(anonymizedLeads);
  }

  async analyzeSentiment(textData: TextData[]): Promise<SentimentResult[]> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    return this.sentimentModel.analyzeSentiment(textData);
  }

  async predictRevenue(inputs: PredictionInput[]): Promise<PredictionOutput[]> {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const predictions = await this.predictiveModel.predict(inputs);
    
    // Apply differential privacy to predictions if needed
    return predictions.map(prediction => ({
      ...prediction,
      conversionProbability: Math.max(0, Math.min(1, 
        prediction.conversionProbability + this.privacyManager.sampleLaplaceNoise(0.01)
      ))
    }));
  }

  async trainLeadScoringModel(trainingData: { leads: LeadData[], outcomes: number[] }): Promise<void> {
    if (!this.privacyManager.canPerformOperation(0.1)) {
      throw new Error('Insufficient privacy budget for training');
    }

    // Apply privacy protection to training data
    const anonymizedLeads = this.privacyManager.anonymizeCustomerData(trainingData.leads);
    
    await this.leadScoringModel.trainModel({
      leads: anonymizedLeads,
      outcomes: trainingData.outcomes
    });
  }

  async trainSentimentModel(trainingData: { texts: string[], labels: number[][] }): Promise<void> {
    if (!this.privacyManager.canPerformOperation(0.1)) {
      throw new Error('Insufficient privacy budget for training');
    }

    await this.sentimentModel.trainModel(trainingData);
  }

  getModelMetrics(): any {
    return {
      leadScoring: this.leadScoringModel.getModelMetrics(),
      privacy: this.privacyManager.getPrivacyReport(),
      initialized: this.isInitialized
    };
  }

  getPrivacyReport(): any {
    return this.privacyManager.getPrivacyReport();
  }

  resetPrivacyBudget(): void {
    this.privacyManager.resetBudget();
  }

  dispose(): void {
    this.leadScoringModel.dispose();
    this.sentimentModel.dispose();
    this.predictiveModel.dispose();
  }

  // Utility methods for real-time predictions
  async quickLeadScore(leadData: LeadData): Promise<LeadScore> {
    const scores = await this.scoreLeads([leadData]);
    return scores[0];
  }

  async quickSentimentAnalysis(text: string): Promise<SentimentResult> {
    const results = await this.analyzeSentiment([{ text }]);
    return results[0];
  }

  async batchProcess(data: {
    leads?: LeadData[];
    texts?: string[];
    predictions?: PredictionInput[];
  }): Promise<{
    leadScores?: LeadScore[];
    sentiments?: SentimentResult[];
    predictions?: PredictionOutput[];
  }> {
    const results: any = {};

    if (data.leads) {
      results.leadScores = await this.scoreLeads(data.leads);
    }

    if (data.texts) {
      const textData = data.texts.map(text => ({ text }));
      results.sentiments = await this.analyzeSentiment(textData);
    }

    if (data.predictions) {
      results.predictions = await this.predictRevenue(data.predictions);
    }

    return results;
  }
}