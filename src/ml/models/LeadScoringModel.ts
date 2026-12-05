import * as tf from '@tensorflow/tfjs';

export interface LeadData {
  companySize: number;
  industry: string;
  engagementScore: number;
  emailOpens: number;
  websiteVisits: number;
  socialMediaActivity: number;
  budgetRange: number;
  decisionMakerLevel: number;
  timeToDecision: number;
  competitorEvaluation: boolean;
}

export interface LeadScore {
  score: number;
  confidence: number;
  factors: {
    engagement: number;
    fit: number;
    intent: number;
    timing: number;
  };
  recommendations: string[];
}

export class LeadScoringModel {
  private model: tf.LayersModel | null = null;
  private isTraining = false;
  private trainingHistory: any[] = [];

  constructor() {
    this.initializeModel();
  }

  private async initializeModel(): Promise<void> {
    try {
      // Try to load existing model
      this.model = await tf.loadLayersModel('/models/lead-scoring/model.json');
      console.log('Loaded existing lead scoring model');
    } catch (error) {
      // Create new model if none exists
      this.model = this.createModel();
      console.log('Created new lead scoring model');
    }
  }

  private createModel(): tf.LayersModel {
    const model = tf.sequential({
      layers: [
        tf.layers.dense({
          inputShape: [9], // 9 input features
          units: 64,
          activation: 'relu',
          kernelRegularizer: tf.regularizers.l2({ l2: 0.01 })
        }),
        tf.layers.dropout({ rate: 0.3 }),
        tf.layers.dense({
          units: 32,
          activation: 'relu',
          kernelRegularizer: tf.regularizers.l2({ l2: 0.01 })
        }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dense({
          units: 1,
          activation: 'sigmoid' // Output probability between 0 and 1
        })
      ]
    });

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'binaryCrossentropy',
      metrics: ['accuracy', 'precision', 'recall']
    });

    return model;
  }

  private preprocessLeadData(leadData: LeadData): number[] {
    // Normalize and encode features
    const industryEncoding = this.encodeIndustry(leadData.industry);
    
    return [
      leadData.companySize / 10000, // Normalize company size
      industryEncoding,
      leadData.engagementScore / 100,
      Math.min(leadData.emailOpens / 10, 1), // Cap at 10 opens
      Math.min(leadData.websiteVisits / 20, 1), // Cap at 20 visits
      leadData.socialMediaActivity / 100,
      leadData.budgetRange / 1000000, // Normalize budget to millions
      leadData.decisionMakerLevel / 10,
      Math.max(0, 1 - (leadData.timeToDecision / 365)), // Inverse time preference
      leadData.competitorEvaluation ? 1 : 0
    ];
  }

  private encodeIndustry(industry: string): number {
    const industryMap: { [key: string]: number } = {
      'technology': 0.9,
      'healthcare': 0.8,
      'finance': 0.85,
      'manufacturing': 0.7,
      'retail': 0.6,
      'education': 0.5,
      'government': 0.4,
      'nonprofit': 0.3,
      'other': 0.5
    };
    
    return industryMap[industry.toLowerCase()] || 0.5;
  }

  async scoreLeads(leads: LeadData[]): Promise<LeadScore[]> {
    if (!this.model) {
      throw new Error('Model not initialized');
    }

    const preprocessedData = leads.map(lead => this.preprocessLeadData(lead));
    const inputTensor = tf.tensor2d(preprocessedData);
    
    try {
      const predictions = this.model.predict(inputTensor) as tf.Tensor;
      const scores = await predictions.data();
      
      return leads.map((lead, index) => {
        const score = Math.round(scores[index] * 100);
        return this.generateLeadScore(lead, score);
      });
    } finally {
      inputTensor.dispose();
    }
  }

  private generateLeadScore(leadData: LeadData, score: number): LeadScore {
    const factors = {
      engagement: Math.min(100, leadData.engagementScore + leadData.emailOpens * 5),
      fit: this.calculateFitScore(leadData),
      intent: this.calculateIntentScore(leadData),
      timing: this.calculateTimingScore(leadData)
    };

    const recommendations = this.generateRecommendations(leadData, score, factors);
    
    return {
      score,
      confidence: this.calculateConfidence(factors),
      factors,
      recommendations
    };
  }

  private calculateFitScore(leadData: LeadData): number {
    let fitScore = 0;
    
    // Company size factor
    if (leadData.companySize > 1000) fitScore += 30;
    else if (leadData.companySize > 100) fitScore += 20;
    else fitScore += 10;
    
    // Budget factor
    if (leadData.budgetRange > 100000) fitScore += 40;
    else if (leadData.budgetRange > 50000) fitScore += 25;
    else fitScore += 10;
    
    // Decision maker level
    fitScore += leadData.decisionMakerLevel * 3;
    
    return Math.min(100, fitScore);
  }

  private calculateIntentScore(leadData: LeadData): number {
    let intentScore = 0;
    
    intentScore += leadData.websiteVisits * 5;
    intentScore += leadData.emailOpens * 8;
    intentScore += leadData.socialMediaActivity;
    
    if (leadData.competitorEvaluation) intentScore += 20;
    
    return Math.min(100, intentScore);
  }

  private calculateTimingScore(leadData: LeadData): number {
    // Shorter time to decision = higher timing score
    const maxDays = 365;
    return Math.max(0, Math.round((1 - leadData.timeToDecision / maxDays) * 100));
  }

  private calculateConfidence(factors: any): number {
    const variance = Object.values(factors).reduce((acc: number, val: any) => {
      const diff = val - 50; // Deviation from neutral (50)
      return acc + diff * diff;
    }, 0) / Object.keys(factors).length;
    
    // Higher variance = higher confidence (more decisive factors)
    return Math.min(100, Math.round(Math.sqrt(variance) * 2));
  }

  private generateRecommendations(leadData: LeadData, score: number, factors: any): string[] {
    const recommendations: string[] = [];
    
    if (score >= 80) {
      recommendations.push('High-priority lead - schedule immediate follow-up');
      recommendations.push('Consider executive-level outreach');
    } else if (score >= 60) {
      recommendations.push('Qualified lead - initiate nurture sequence');
      if (factors.intent < 50) {
        recommendations.push('Focus on building interest and engagement');
      }
    } else if (score >= 40) {
      recommendations.push('Potential lead - continue monitoring and light touch');
      if (factors.fit < 50) {
        recommendations.push('Verify budget and decision-making authority');
      }
    } else {
      recommendations.push('Low-priority lead - minimal resources');
      recommendations.push('Consider automated nurture sequence');
    }
    
    if (factors.timing < 30) {
      recommendations.push('Long sales cycle expected - focus on relationship building');
    }
    
    if (leadData.competitorEvaluation) {
      recommendations.push('Competitive situation - emphasize unique value proposition');
    }
    
    return recommendations;
  }

  async trainModel(trainingData: { leads: LeadData[], outcomes: number[] }): Promise<void> {
    if (!this.model || this.isTraining) {
      return;
    }

    this.isTraining = true;
    
    try {
      const preprocessedInputs = trainingData.leads.map(lead => this.preprocessLeadData(lead));
      const inputTensor = tf.tensor2d(preprocessedInputs);
      const outputTensor = tf.tensor2d(trainingData.outcomes, [trainingData.outcomes.length, 1]);
      
      const history = await this.model.fit(inputTensor, outputTensor, {
        epochs: 50,
        batchSize: 32,
        validationSplit: 0.2,
        shuffle: true,
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            console.log(`Epoch ${epoch}: loss = ${logs?.loss}, accuracy = ${logs?.acc}`);
          }
        }
      });
      
      this.trainingHistory.push(history);
      
      // Save model after training
      await this.model.save('localstorage://lead-scoring-model');
      
      inputTensor.dispose();
      outputTensor.dispose();
    } finally {
      this.isTraining = false;
    }
  }

  getModelMetrics(): any {
    return {
      isTraining: this.isTraining,
      trainingHistory: this.trainingHistory,
      modelSummary: this.model?.summary()
    };
  }

  dispose(): void {
    if (this.model) {
      this.model.dispose();
    }
  }
}