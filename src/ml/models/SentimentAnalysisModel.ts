import * as tf from '@tensorflow/tfjs';

export interface TextData {
  text: string;
  metadata?: {
    source: 'email' | 'call' | 'chat' | 'social';
    timestamp: Date;
    context?: string;
  };
}

export interface SentimentResult {
  sentiment: 'positive' | 'negative' | 'neutral';
  confidence: number;
  score: number; // -1 to 1, where -1 is very negative, 1 is very positive
  emotions: {
    joy: number;
    anger: number;
    fear: number;
    sadness: number;
    surprise: number;
    trust: number;
  };
  keyPhrases: string[];
  riskFactors: string[];
}

export class SentimentAnalysisModel {
  private model: tf.LayersModel | null = null;
  private tokenizer: Map<string, number> = new Map();
  private maxSequenceLength = 100;
  private vocabSize = 10000;

  constructor() {
    this.initializeModel();
    this.loadTokenizer();
  }

  private async initializeModel(): Promise<void> {
    try {
      this.model = await tf.loadLayersModel('/models/sentiment/model.json');
      console.log('Loaded existing sentiment analysis model');
    } catch (error) {
      this.model = this.createModel();
      console.log('Created new sentiment analysis model');
    }
  }

  private createModel(): tf.LayersModel {
    const model = tf.sequential({
      layers: [
        tf.layers.embedding({
          inputDim: this.vocabSize,
          outputDim: 128,
          inputLength: this.maxSequenceLength
        }),
        tf.layers.lstm({
          units: 64,
          returnSequences: true,
          dropout: 0.3,
          recurrentDropout: 0.3
        }),
        tf.layers.lstm({
          units: 32,
          dropout: 0.3,
          recurrentDropout: 0.3
        }),
        tf.layers.dense({
          units: 16,
          activation: 'relu'
        }),
        tf.layers.dropout({ rate: 0.5 }),
        tf.layers.dense({
          units: 8,
          activation: 'softmax' // Multi-class output for emotions + sentiment
        })
      ]
    });

    model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    return model;
  }

  private loadTokenizer(): void {
    // Initialize with common sales/business vocabulary
    const commonWords = [
      'price', 'cost', 'budget', 'expensive', 'cheap', 'value', 'roi', 'return',
      'interested', 'excited', 'concerned', 'worried', 'happy', 'satisfied',
      'disappointed', 'frustrated', 'impressed', 'skeptical', 'confident',
      'meeting', 'demo', 'proposal', 'contract', 'deal', 'negotiation',
      'timeline', 'deadline', 'urgent', 'priority', 'important', 'critical',
      'team', 'decision', 'approval', 'budget', 'authority', 'stakeholder',
      'competitor', 'alternative', 'comparison', 'evaluation', 'assessment',
      'feature', 'benefit', 'advantage', 'solution', 'problem', 'challenge'
    ];

    commonWords.forEach((word, index) => {
      this.tokenizer.set(word.toLowerCase(), index + 1);
    });
  }

  private tokenizeText(text: string): number[] {
    const words = text.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 0);

    const tokens = words.map(word => this.tokenizer.get(word) || 0);
    
    // Pad or truncate to maxSequenceLength
    if (tokens.length > this.maxSequenceLength) {
      return tokens.slice(0, this.maxSequenceLength);
    } else {
      return [...tokens, ...new Array(this.maxSequenceLength - tokens.length).fill(0)];
    }
  }

  async analyzeSentiment(textData: TextData[]): Promise<SentimentResult[]> {
    if (!this.model) {
      throw new Error('Model not initialized');
    }

    const tokenizedTexts = textData.map(data => this.tokenizeText(data.text));
    const inputTensor = tf.tensor2d(tokenizedTexts);

    try {
      const predictions = this.model.predict(inputTensor) as tf.Tensor;
      const results = await predictions.data();
      
      return textData.map((data, index) => {
        const startIdx = index * 8;
        const emotionScores = Array.from(results.slice(startIdx, startIdx + 8));
        
        return this.interpretPrediction(data, emotionScores);
      });
    } finally {
      inputTensor.dispose();
    }
  }

  private interpretPrediction(textData: TextData, scores: number[]): SentimentResult {
    // Map model outputs to emotions and sentiment
    const emotions = {
      joy: scores[0],
      anger: scores[1],
      fear: scores[2],
      sadness: scores[3],
      surprise: scores[4],
      trust: scores[5]
    };

    const positiveScore = emotions.joy + emotions.trust + emotions.surprise * 0.5;
    const negativeScore = emotions.anger + emotions.fear + emotions.sadness;
    
    const sentimentScore = (positiveScore - negativeScore) * 2 - 1; // Scale to -1 to 1
    
    let sentiment: 'positive' | 'negative' | 'neutral';
    if (sentimentScore > 0.1) sentiment = 'positive';
    else if (sentimentScore < -0.1) sentiment = 'negative';
    else sentiment = 'neutral';

    const confidence = Math.abs(sentimentScore);
    
    return {
      sentiment,
      confidence: Math.min(1, confidence),
      score: sentimentScore,
      emotions,
      keyPhrases: this.extractKeyPhrases(textData.text),
      riskFactors: this.identifyRiskFactors(textData.text, emotions)
    };
  }

  private extractKeyPhrases(text: string): string[] {
    const salesKeywords = [
      'price', 'cost', 'budget', 'expensive', 'roi', 'value',
      'competitor', 'alternative', 'timeline', 'deadline',
      'decision', 'approval', 'stakeholder', 'meeting', 'demo'
    ];

    const words = text.toLowerCase().split(/\s+/);
    const foundKeywords = salesKeywords.filter(keyword => 
      words.some(word => word.includes(keyword))
    );

    return foundKeywords;
  }

  private identifyRiskFactors(text: string, emotions: any): string[] {
    const riskFactors: string[] = [];
    const lowerText = text.toLowerCase();

    // Price sensitivity indicators
    if (lowerText.includes('expensive') || lowerText.includes('cost') || lowerText.includes('budget')) {
      if (emotions.anger > 0.3 || emotions.fear > 0.3) {
        riskFactors.push('Price sensitivity detected');
      }
    }

    // Competitor evaluation
    if (lowerText.includes('competitor') || lowerText.includes('alternative') || lowerText.includes('comparison')) {
      riskFactors.push('Evaluating competitors');
    }

    // Timeline concerns
    if (lowerText.includes('timeline') || lowerText.includes('deadline') || lowerText.includes('urgent')) {
      if (emotions.fear > 0.4) {
        riskFactors.push('Timeline pressure detected');
      }
    }

    // Decision-making delays
    if (lowerText.includes('think about') || lowerText.includes('consider') || lowerText.includes('discuss')) {
      riskFactors.push('Decision delay indicators');
    }

    // Negative sentiment patterns
    if (emotions.anger > 0.4) {
      riskFactors.push('High anger/frustration detected');
    }
    
    if (emotions.fear > 0.4) {
      riskFactors.push('High anxiety/concern detected');
    }

    return riskFactors;
  }

  async trainModel(trainingData: { texts: string[], labels: number[][] }): Promise<void> {
    if (!this.model) {
      return;
    }

    const tokenizedTexts = trainingData.texts.map(text => this.tokenizeText(text));
    const inputTensor = tf.tensor2d(tokenizedTexts);
    const outputTensor = tf.tensor2d(trainingData.labels);

    try {
      await this.model.fit(inputTensor, outputTensor, {
        epochs: 30,
        batchSize: 16,
        validationSplit: 0.2,
        shuffle: true
      });

      await this.model.save('localstorage://sentiment-model');
    } finally {
      inputTensor.dispose();
      outputTensor.dispose();
    }
  }

  dispose(): void {
    if (this.model) {
      this.model.dispose();
    }
  }
}