import * as tf from '@tensorflow/tfjs';

export interface PrivacyConfig {
  epsilon: number; // Privacy budget
  delta: number; // Failure probability
  clipNorm: number; // Gradient clipping threshold
  noiseMultiplier: number; // Noise scale
}

export class DifferentialPrivacyManager {
  private config: PrivacyConfig;
  private privacyBudgetUsed = 0;

  constructor(config: PrivacyConfig = {
    epsilon: 1.0,
    delta: 1e-5,
    clipNorm: 1.0,
    noiseMultiplier: 1.1
  }) {
    this.config = config;
  }

  /**
   * Add differential privacy noise to gradients during training
   */
  addNoiseToGradients(gradients: tf.Tensor[]): tf.Tensor[] {
    return gradients.map(gradient => {
      // Clip gradients to bound sensitivity
      const clippedGradient = this.clipGradient(gradient, this.config.clipNorm);
      
      // Add Gaussian noise
      const noise = tf.randomNormal(
        gradient.shape,
        0,
        this.config.noiseMultiplier * this.config.clipNorm
      );
      
      const noisyGradient = clippedGradient.add(noise);
      
      // Clean up intermediate tensors
      clippedGradient.dispose();
      noise.dispose();
      
      return noisyGradient;
    });
  }

  private clipGradient(gradient: tf.Tensor, clipNorm: number): tf.Tensor {
    const gradientNorm = tf.norm(gradient);
    const clipCoeff = tf.minimum(tf.scalar(1.0), tf.div(clipNorm, gradientNorm));
    
    const clippedGradient = gradient.mul(clipCoeff);
    
    gradientNorm.dispose();
    clipCoeff.dispose();
    
    return clippedGradient;
  }

  /**
   * Add noise to model outputs for privacy-preserving inference
   */
  addOutputNoise(predictions: tf.Tensor, sensitivity: number = 1.0): tf.Tensor {
    const noiseScale = sensitivity * this.config.noiseMultiplier / this.config.epsilon;
    const noise = tf.randomNormal(predictions.shape, 0, noiseScale);
    
    const noisyPredictions = predictions.add(noise);
    noise.dispose();
    
    return noisyPredictions;
  }

  /**
   * Aggregate data with differential privacy guarantees
   */
  privateAggregation(data: number[], aggregationType: 'mean' | 'sum' | 'count'): number {
    let result: number;
    let sensitivity: number;

    switch (aggregationType) {
      case 'mean':
        result = data.reduce((sum, val) => sum + val, 0) / data.length;
        sensitivity = 1.0 / data.length; // Assuming bounded data
        break;
      case 'sum':
        result = data.reduce((sum, val) => sum + val, 0);
        sensitivity = 1.0; // Assuming each data point contributes at most 1
        break;
      case 'count':
        result = data.length;
        sensitivity = 1.0; // Adding/removing one record changes count by 1
        break;
      default:
        throw new Error(`Unsupported aggregation type: ${aggregationType}`);
    }

    // Add Laplace noise for differential privacy
    const noiseScale = sensitivity / this.config.epsilon;
    const noise = this.sampleLaplaceNoise(noiseScale);
    
    this.privacyBudgetUsed += this.config.epsilon;
    
    return result + noise;
  }

  private sampleLaplaceNoise(scale: number): number {
    // Sample from Laplace distribution using inverse transform sampling
    const u = Math.random() - 0.5;
    return -scale * Math.sign(u) * Math.log(1 - 2 * Math.abs(u));
  }

  /**
   * Check if privacy budget allows for more operations
   */
  canPerformOperation(requiredEpsilon: number): boolean {
    return this.privacyBudgetUsed + requiredEpsilon <= this.config.epsilon;
  }

  /**
   * Get remaining privacy budget
   */
  getRemainingBudget(): number {
    return Math.max(0, this.config.epsilon - this.privacyBudgetUsed);
  }

  /**
   * Reset privacy budget (use with caution)
   */
  resetBudget(): void {
    this.privacyBudgetUsed = 0;
  }

  /**
   * Create a privacy-preserving training configuration
   */
  createPrivateTrainingConfig(batchSize: number, epochs: number): any {
    return {
      batchSize,
      epochs,
      callbacks: {
        onBatchEnd: (batch: number, logs: any) => {
          // Track privacy budget usage
          const epsilonPerBatch = this.config.epsilon / (epochs * Math.ceil(1000 / batchSize));
          this.privacyBudgetUsed += epsilonPerBatch;
        }
      },
      // Custom optimizer with gradient clipping and noise
      optimizer: this.createPrivateOptimizer()
    };
  }

  private createPrivateOptimizer(): tf.Optimizer {
    // Create a custom optimizer that applies differential privacy
    const baseOptimizer = tf.train.adam(0.001);
    
    // Wrap the optimizer to add privacy mechanisms
    const originalApplyGradients = baseOptimizer.applyGradients.bind(baseOptimizer);
    
    baseOptimizer.applyGradients = (variableGradients: any) => {
      // Apply differential privacy to gradients
      const privateGradients = variableGradients.map((vg: any) => ({
        variable: vg.variable,
        gradient: this.addNoiseToGradients([vg.gradient])[0]
      }));
      
      return originalApplyGradients(privateGradients);
    };
    
    return baseOptimizer;
  }

  /**
   * Anonymize customer data for training
   */
  anonymizeCustomerData(customerData: any[]): any[] {
    return customerData.map(customer => {
      // Remove direct identifiers
      const { name, email, phone, address, ...anonymizedData } = customer;
      
      // Add noise to sensitive numerical fields
      if (anonymizedData.revenue) {
        anonymizedData.revenue = this.addNumericalNoise(anonymizedData.revenue, 0.1);
      }
      
      if (anonymizedData.companySize) {
        anonymizedData.companySize = Math.round(this.addNumericalNoise(anonymizedData.companySize, 0.05));
      }
      
      // Generalize categorical data
      if (anonymizedData.industry) {
        anonymizedData.industry = this.generalizeIndustry(anonymizedData.industry);
      }
      
      return anonymizedData;
    });
  }

  private addNumericalNoise(value: number, relativeNoise: number): number {
    const noiseScale = value * relativeNoise;
    const noise = this.sampleLaplaceNoise(noiseScale);
    return Math.max(0, value + noise);
  }

  private generalizeIndustry(industry: string): string {
    const industryGroups: { [key: string]: string } = {
      'software': 'technology',
      'hardware': 'technology',
      'ai': 'technology',
      'saas': 'technology',
      'fintech': 'finance',
      'banking': 'finance',
      'insurance': 'finance',
      'biotech': 'healthcare',
      'pharma': 'healthcare',
      'medical': 'healthcare'
    };
    
    return industryGroups[industry.toLowerCase()] || 'other';
  }

  getPrivacyReport(): any {
    return {
      totalBudget: this.config.epsilon,
      budgetUsed: this.privacyBudgetUsed,
      budgetRemaining: this.getRemainingBudget(),
      config: this.config,
      privacyLevel: this.getPrivacyLevel()
    };
  }

  private getPrivacyLevel(): string {
    if (this.config.epsilon <= 0.1) return 'Very High';
    if (this.config.epsilon <= 1.0) return 'High';
    if (this.config.epsilon <= 5.0) return 'Medium';
    return 'Low';
  }
}