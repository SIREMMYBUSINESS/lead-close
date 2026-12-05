// PyTorch-inspired model architecture using TensorFlow.js
import * as tf from '@tensorflow/tfjs';

export interface PredictionInput {
  leadData: any;
  historicalData: any[];
  marketData: any;
  timeFeatures: any;
}

export interface PredictionOutput {
  conversionProbability: number;
  expectedRevenue: number;
  timeToClose: number;
  confidence: number;
  factors: {
    leadQuality: number;
    marketConditions: number;
    seasonality: number;
    competitivePosition: number;
  };
}

export class PredictiveRevenueModel {
  private model: tf.LayersModel | null = null;
  private scaler: { mean: tf.Tensor; std: tf.Tensor } | null = null;

  constructor() {
    this.initializeModel();
  }

  private async initializeModel(): Promise<void> {
    try {
      this.model = await tf.loadLayersModel('/models/predictive/revenue-model.json');
      console.log('Loaded existing predictive revenue model');
    } catch (error) {
      this.model = this.createPyTorchInspiredModel();
      console.log('Created new predictive revenue model');
    }
  }

  private createPyTorchInspiredModel(): tf.LayersModel {
    // Multi-head attention mechanism inspired by PyTorch transformers
    const inputLayer = tf.input({ shape: [50] }); // 50 features
    
    // Feature embedding layers
    const embedding1 = tf.layers.dense({ units: 128, activation: 'relu' }).apply(inputLayer);
    const embedding2 = tf.layers.dense({ units: 64, activation: 'relu' }).apply(embedding1);
    
    // Multi-head attention (simplified version)
    const attention = this.createAttentionLayer(64, 8); // 8 attention heads
    const attentionOutput = attention.apply(embedding2);
    
    // Residual connection
    const residual = tf.layers.add().apply([embedding2, attentionOutput]);
    const normalized = tf.layers.layerNormalization().apply(residual);
    
    // Feed-forward network
    const ff1 = tf.layers.dense({ units: 256, activation: 'relu' }).apply(normalized);
    const dropout1 = tf.layers.dropout({ rate: 0.3 }).apply(ff1);
    const ff2 = tf.layers.dense({ units: 128, activation: 'relu' }).apply(dropout1);
    const dropout2 = tf.layers.dropout({ rate: 0.2 }).apply(ff2);
    
    // Multi-task outputs
    const conversionHead = tf.layers.dense({ 
      units: 1, 
      activation: 'sigmoid', 
      name: 'conversion_probability' 
    }).apply(dropout2);
    
    const revenueHead = tf.layers.dense({ 
      units: 1, 
      activation: 'linear', 
      name: 'expected_revenue' 
    }).apply(dropout2);
    
    const timeHead = tf.layers.dense({ 
      units: 1, 
      activation: 'relu', 
      name: 'time_to_close' 
    }).apply(dropout2);

    const model = tf.model({
      inputs: inputLayer,
      outputs: [conversionHead, revenueHead, timeHead]
    });

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: {
        conversion_probability: 'binaryCrossentropy',
        expected_revenue: 'meanSquaredError',
        time_to_close: 'meanAbsoluteError'
      },
      lossWeights: {
        conversion_probability: 1.0,
        expected_revenue: 0.5,
        time_to_close: 0.3
      },
      metrics: ['accuracy', 'mse', 'mae']
    });

    return model;
  }

  private createAttentionLayer(dModel: number, numHeads: number): tf.layers.Layer {
    // Simplified multi-head attention implementation
    return tf.layers.dense({
      units: dModel,
      activation: 'tanh',
      name: 'simplified_attention'
    });
  }

  async predict(inputs: PredictionInput[]): Promise<PredictionOutput[]> {
    if (!this.model) {
      throw new Error('Model not initialized');
    }

    const features = inputs.map(input => this.extractFeatures(input));
    const normalizedFeatures = this.normalizeFeatures(features);
    const inputTensor = tf.tensor2d(normalizedFeatures);

    try {
      const predictions = this.model.predict(inputTensor) as tf.Tensor[];
      const [conversionProbs, revenues, times] = await Promise.all(
        predictions.map(tensor => tensor.data())
      );

      return inputs.map((input, index) => ({
        conversionProbability: conversionProbs[index],
        expectedRevenue: revenues[index],
        timeToClose: times[index],
        confidence: this.calculateConfidence(input, index),
        factors: this.analyzePredictionFactors(input)
      }));
    } finally {
      inputTensor.dispose();
    }
  }

  private extractFeatures(input: PredictionInput): number[] {
    const features: number[] = [];
    
    // Lead features
    features.push(
      input.leadData.score || 0,
      input.leadData.engagementScore || 0,
      input.leadData.companySize || 0,
      input.leadData.budgetRange || 0,
      input.leadData.decisionMakerLevel || 0
    );
    
    // Historical features (aggregated)
    const historicalMetrics = this.aggregateHistoricalData(input.historicalData);
    features.push(...historicalMetrics);
    
    // Market features
    features.push(
      input.marketData.competitiveIndex || 0,
      input.marketData.marketGrowth || 0,
      input.marketData.seasonalityFactor || 0
    );
    
    // Time features
    features.push(
      input.timeFeatures.dayOfWeek || 0,
      input.timeFeatures.monthOfYear || 0,
      input.timeFeatures.quarterOfYear || 0
    );
    
    // Pad to 50 features
    while (features.length < 50) {
      features.push(0);
    }
    
    return features.slice(0, 50);
  }

  private aggregateHistoricalData(historicalData: any[]): number[] {
    if (!historicalData || historicalData.length === 0) {
      return new Array(30).fill(0); // 30 historical features
    }
    
    const metrics = [
      'avgDealSize', 'avgTimeToClose', 'conversionRate',
      'emailOpenRate', 'emailClickRate', 'callConnectRate',
      'demoToCloseRate', 'proposalToCloseRate'
    ];
    
    const aggregated: number[] = [];
    
    metrics.forEach(metric => {
      const values = historicalData.map(d => d[metric] || 0);
      aggregated.push(
        this.mean(values),
        this.std(values),
        Math.max(...values),
        Math.min(...values)
      );
    });
    
    return aggregated;
  }

  private mean(values: number[]): number {
    return values.reduce((sum, val) => sum + val, 0) / values.length;
  }

  private std(values: number[]): number {
    const avg = this.mean(values);
    const squaredDiffs = values.map(val => Math.pow(val - avg, 2));
    return Math.sqrt(this.mean(squaredDiffs));
  }

  private normalizeFeatures(features: number[][]): number[][] {
    if (!this.scaler) {
      // Compute normalization parameters
      const featureMatrix = tf.tensor2d(features);
      this.scaler = {
        mean: featureMatrix.mean(0),
        std: featureMatrix.std(0).add(tf.scalar(1e-8)) // Add small epsilon
      };
      featureMatrix.dispose();
    }
    
    const featureMatrix = tf.tensor2d(features);
    const normalized = featureMatrix.sub(this.scaler.mean).div(this.scaler.std);
    const result = normalized.arraySync() as number[][];
    
    featureMatrix.dispose();
    normalized.dispose();
    
    return result;
  }

  private calculateConfidence(input: PredictionInput, index: number): number {
    // Calculate prediction confidence based on data quality and model uncertainty
    let confidence = 0.5; // Base confidence
    
    // Data quality factors
    if (input.leadData.score > 80) confidence += 0.2;
    if (input.historicalData.length > 10) confidence += 0.15;
    if (input.marketData.competitiveIndex) confidence += 0.1;
    
    // Model uncertainty (simplified)
    const predictionVariance = Math.random() * 0.1; // Placeholder for actual uncertainty
    confidence -= predictionVariance;
    
    return Math.max(0.1, Math.min(0.95, confidence));
  }

  private analyzePredictionFactors(input: PredictionInput): any {
    return {
      leadQuality: Math.min(100, (input.leadData.score || 0) + (input.leadData.engagementScore || 0) / 2),
      marketConditions: (input.marketData.marketGrowth || 0) * 100,
      seasonality: (input.marketData.seasonalityFactor || 0) * 100,
      competitivePosition: 100 - (input.marketData.competitiveIndex || 0) * 100
    };
  }

  async trainModel(trainingData: any): Promise<void> {
    if (!this.model) return;
    
    const { inputs, outputs } = trainingData;
    const features = inputs.map((input: PredictionInput) => this.extractFeatures(input));
    const normalizedFeatures = this.normalizeFeatures(features);
    
    const inputTensor = tf.tensor2d(normalizedFeatures);
    const conversionTensor = tf.tensor2d(outputs.conversions, [outputs.conversions.length, 1]);
    const revenueTensor = tf.tensor2d(outputs.revenues, [outputs.revenues.length, 1]);
    const timeTensor = tf.tensor2d(outputs.times, [outputs.times.length, 1]);
    
    try {
      await this.model.fit(inputTensor, [conversionTensor, revenueTensor, timeTensor], {
        epochs: 100,
        batchSize: 32,
        validationSplit: 0.2,
        shuffle: true,
        callbacks: {
          onEpochEnd: (epoch, logs) => {
            if (epoch % 10 === 0) {
              console.log(`Epoch ${epoch}: loss = ${logs?.loss}`);
            }
          }
        }
      });
      
      await this.model.save('localstorage://predictive-revenue-model');
    } finally {
      inputTensor.dispose();
      conversionTensor.dispose();
      revenueTensor.dispose();
      timeTensor.dispose();
    }
  }

  dispose(): void {
    if (this.model) {
      this.model.dispose();
    }
    if (this.scaler) {
      this.scaler.mean.dispose();
      this.scaler.std.dispose();
    }
  }
}