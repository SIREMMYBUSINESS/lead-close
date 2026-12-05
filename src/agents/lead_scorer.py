"""
Lead Scoring Agent using TensorFlow Privacy and advanced ML models
"""
import numpy as np
import tensorflow as tf
import tensorflow_privacy as tfp
from typing import Dict, List, Optional, Tuple
import logging
from datetime import datetime
import json

from ..utils.config import Config
from ..utils.logger import get_logger

logger = get_logger(__name__)

class LeadScoringAgent:
    """
    Autonomous lead scoring agent with differential privacy protection
    """
    
    def __init__(self, config: Config):
        self.config = config
        self.model = None
        self.privacy_engine = None
        self.feature_scaler = None
        self.is_trained = False
        
        # Privacy parameters
        self.epsilon = config.privacy.epsilon
        self.delta = config.privacy.delta
        self.l2_norm_clip = config.privacy.l2_norm_clip
        self.noise_multiplier = config.privacy.noise_multiplier
        
        self._initialize_model()
        
    def _initialize_model(self):
        """Initialize the lead scoring model with privacy protection"""
        try:
            # Try to load existing model
            self.model = tf.keras.models.load_model(
                self.config.models.lead_scoring_path,
                custom_objects={'DPKerasSGDOptimizer': tfp.DPKerasSGDOptimizer}
            )
            self.is_trained = True
            logger.info("Loaded existing lead scoring model")
        except:
            # Create new model
            self.model = self._create_model()
            logger.info("Created new lead scoring model")
    
    def _create_model(self) -> tf.keras.Model:
        """Create a privacy-preserving neural network for lead scoring"""
        model = tf.keras.Sequential([
            tf.keras.layers.Dense(
                128, 
                activation='relu', 
                input_shape=(self.config.models.input_features,),
                kernel_regularizer=tf.keras.regularizers.l2(0.01)
            ),
            tf.keras.layers.Dropout(0.3),
            tf.keras.layers.Dense(
                64, 
                activation='relu',
                kernel_regularizer=tf.keras.regularizers.l2(0.01)
            ),
            tf.keras.layers.Dropout(0.2),
            tf.keras.layers.Dense(32, activation='relu'),
            tf.keras.layers.Dense(1, activation='sigmoid')  # Lead score 0-1
        ])
        
        # Use differential privacy optimizer
        optimizer = tfp.DPKerasSGDOptimizer(
            l2_norm_clip=self.l2_norm_clip,
            noise_multiplier=self.noise_multiplier,
            num_microbatches=self.config.training.batch_size,
            learning_rate=self.config.training.learning_rate
        )
        
        model.compile(
            optimizer=optimizer,
            loss='binary_crossentropy',
            metrics=['accuracy', 'precision', 'recall']
        )
        
        return model
    
    def extract_features(self, lead_data: Dict) -> np.ndarray:
        """Extract and normalize features from lead data"""
        features = []
        
        # Company features
        features.append(self._normalize_company_size(lead_data.get('company_size', 0)))
        features.append(self._encode_industry(lead_data.get('industry', 'other')))
        features.append(lead_data.get('budget_range', 0) / 1000000)  # Normalize to millions
        
        # Engagement features
        features.append(min(lead_data.get('email_opens', 0) / 10, 1))  # Cap at 10
        features.append(min(lead_data.get('website_visits', 0) / 20, 1))  # Cap at 20
        features.append(lead_data.get('social_engagement', 0) / 100)
        features.append(lead_data.get('content_downloads', 0) / 5)
        
        # Behavioral features
        features.append(lead_data.get('demo_requests', 0))
        features.append(lead_data.get('pricing_page_visits', 0) / 5)
        features.append(1 if lead_data.get('competitor_research', False) else 0)
        
        # Temporal features
        days_since_first_touch = (datetime.now() - 
                                datetime.fromisoformat(lead_data.get('first_touch_date', datetime.now().isoformat()))).days
        features.append(min(days_since_first_touch / 365, 1))  # Normalize to years
        
        # Decision maker features
        features.append(lead_data.get('decision_maker_level', 0) / 10)
        features.append(1 if lead_data.get('has_authority', False) else 0)
        
        # Intent signals
        features.append(lead_data.get('urgency_score', 0) / 100)
        features.append(lead_data.get('fit_score', 0) / 100)
        
        return np.array(features, dtype=np.float32)
    
    def _normalize_company_size(self, size: int) -> float:
        """Normalize company size to 0-1 range"""
        if size <= 10:
            return 0.1
        elif size <= 50:
            return 0.3
        elif size <= 200:
            return 0.5
        elif size <= 1000:
            return 0.7
        else:
            return 1.0
    
    def _encode_industry(self, industry: str) -> float:
        """Encode industry with relevance scoring"""
        industry_scores = {
            'technology': 0.9,
            'software': 0.9,
            'saas': 0.95,
            'finance': 0.8,
            'healthcare': 0.75,
            'manufacturing': 0.6,
            'retail': 0.5,
            'education': 0.4,
            'government': 0.3,
            'nonprofit': 0.2,
            'other': 0.5
        }
        return industry_scores.get(industry.lower(), 0.5)
    
    def score_lead(self, lead_data: Dict) -> Dict:
        """Score a single lead and return detailed analysis"""
        if not self.is_trained:
            logger.warning("Model not trained, using heuristic scoring")
            return self._heuristic_score(lead_data)
        
        try:
            features = self.extract_features(lead_data)
            features = features.reshape(1, -1)
            
            # Get prediction
            score = float(self.model.predict(features, verbose=0)[0][0])
            
            # Generate detailed analysis
            analysis = self._analyze_lead(lead_data, score)
            
            logger.info(f"Scored lead {lead_data.get('id', 'unknown')}: {score:.3f}")
            
            return {
                'lead_id': lead_data.get('id'),
                'score': round(score * 100, 1),  # Convert to 0-100 scale
                'confidence': self._calculate_confidence(features),
                'analysis': analysis,
                'recommendations': self._generate_recommendations(lead_data, score),
                'timestamp': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error scoring lead: {str(e)}")
            return self._heuristic_score(lead_data)
    
    def score_leads_batch(self, leads_data: List[Dict]) -> List[Dict]:
        """Score multiple leads efficiently"""
        if not leads_data:
            return []
        
        try:
            # Extract features for all leads
            features_batch = np.array([self.extract_features(lead) for lead in leads_data])
            
            if self.is_trained:
                # Get batch predictions
                scores = self.model.predict(features_batch, verbose=0).flatten()
            else:
                # Use heuristic scoring
                scores = [self._heuristic_score_value(lead) for lead in leads_data]
            
            # Generate results
            results = []
            for i, (lead_data, score) in enumerate(zip(leads_data, scores)):
                analysis = self._analyze_lead(lead_data, score)
                results.append({
                    'lead_id': lead_data.get('id'),
                    'score': round(float(score) * 100, 1),
                    'confidence': self._calculate_confidence(features_batch[i:i+1]),
                    'analysis': analysis,
                    'recommendations': self._generate_recommendations(lead_data, score),
                    'timestamp': datetime.now().isoformat()
                })
            
            logger.info(f"Scored {len(results)} leads in batch")
            return results
            
        except Exception as e:
            logger.error(f"Error in batch scoring: {str(e)}")
            return [self._heuristic_score(lead) for lead in leads_data]
    
    def _analyze_lead(self, lead_data: Dict, score: float) -> Dict:
        """Analyze lead factors contributing to the score"""
        analysis = {
            'fit_factors': {},
            'engagement_factors': {},
            'intent_signals': {},
            'risk_factors': []
        }
        
        # Fit analysis
        company_size = lead_data.get('company_size', 0)
        budget = lead_data.get('budget_range', 0)
        
        analysis['fit_factors'] = {
            'company_size': 'excellent' if company_size > 1000 else 'good' if company_size > 100 else 'fair',
            'budget_alignment': 'high' if budget > 100000 else 'medium' if budget > 50000 else 'low',
            'industry_fit': 'high' if self._encode_industry(lead_data.get('industry', '')) > 0.7 else 'medium'
        }
        
        # Engagement analysis
        email_opens = lead_data.get('email_opens', 0)
        website_visits = lead_data.get('website_visits', 0)
        
        analysis['engagement_factors'] = {
            'email_engagement': 'high' if email_opens > 5 else 'medium' if email_opens > 2 else 'low',
            'website_activity': 'high' if website_visits > 10 else 'medium' if website_visits > 3 else 'low',
            'content_interaction': 'active' if lead_data.get('content_downloads', 0) > 0 else 'passive'
        }
        
        # Intent signals
        analysis['intent_signals'] = {
            'demo_interest': lead_data.get('demo_requests', 0) > 0,
            'pricing_research': lead_data.get('pricing_page_visits', 0) > 0,
            'competitor_evaluation': lead_data.get('competitor_research', False),
            'urgency_level': lead_data.get('urgency_score', 0)
        }
        
        # Risk factors
        if lead_data.get('competitor_research', False):
            analysis['risk_factors'].append('Evaluating competitors')
        if budget < 50000:
            analysis['risk_factors'].append('Limited budget')
        if lead_data.get('decision_maker_level', 0) < 5:
            analysis['risk_factors'].append('Low decision-making authority')
        
        return analysis
    
    def _generate_recommendations(self, lead_data: Dict, score: float) -> List[str]:
        """Generate actionable recommendations based on lead score and data"""
        recommendations = []
        
        if score > 0.8:
            recommendations.extend([
                "High-priority lead - schedule immediate follow-up",
                "Consider executive-level outreach",
                "Fast-track to demo or proposal stage"
            ])
        elif score > 0.6:
            recommendations.extend([
                "Qualified lead - initiate structured nurture sequence",
                "Schedule discovery call within 48 hours"
            ])
        elif score > 0.4:
            recommendations.extend([
                "Potential lead - continue monitoring and light engagement",
                "Focus on educational content and value demonstration"
            ])
        else:
            recommendations.extend([
                "Low-priority lead - automated nurture sequence",
                "Monitor for engagement improvements"
            ])
        
        # Specific recommendations based on data
        if lead_data.get('demo_requests', 0) > 0:
            recommendations.append("Demo requested - prioritize scheduling")
        
        if lead_data.get('pricing_page_visits', 0) > 2:
            recommendations.append("High pricing interest - prepare cost justification")
        
        if lead_data.get('competitor_research', False):
            recommendations.append("Competitive situation - emphasize unique differentiators")
        
        if lead_data.get('urgency_score', 0) > 70:
            recommendations.append("High urgency detected - accelerate sales process")
        
        return recommendations
    
    def _calculate_confidence(self, features: np.ndarray) -> float:
        """Calculate prediction confidence based on feature quality"""
        # Simple confidence calculation based on feature completeness
        non_zero_features = np.count_nonzero(features)
        total_features = features.shape[1] if len(features.shape) > 1 else len(features)
        
        completeness = non_zero_features / total_features
        base_confidence = 0.6 + (completeness * 0.4)  # 60-100% range
        
        return round(base_confidence, 2)
    
    def _heuristic_score(self, lead_data: Dict) -> Dict:
        """Fallback heuristic scoring when ML model is not available"""
        score = self._heuristic_score_value(lead_data)
        
        return {
            'lead_id': lead_data.get('id'),
            'score': round(score * 100, 1),
            'confidence': 0.7,  # Lower confidence for heuristic
            'analysis': self._analyze_lead(lead_data, score),
            'recommendations': self._generate_recommendations(lead_data, score),
            'timestamp': datetime.now().isoformat(),
            'method': 'heuristic'
        }
    
    def _heuristic_score_value(self, lead_data: Dict) -> float:
        """Calculate heuristic score value"""
        score = 0.0
        
        # Company fit (30%)
        company_size = lead_data.get('company_size', 0)
        if company_size > 1000:
            score += 0.3
        elif company_size > 100:
            score += 0.2
        else:
            score += 0.1
        
        # Budget alignment (25%)
        budget = lead_data.get('budget_range', 0)
        if budget > 100000:
            score += 0.25
        elif budget > 50000:
            score += 0.15
        else:
            score += 0.05
        
        # Engagement (25%)
        engagement_score = (
            min(lead_data.get('email_opens', 0) / 10, 1) * 0.1 +
            min(lead_data.get('website_visits', 0) / 20, 1) * 0.1 +
            (lead_data.get('demo_requests', 0) > 0) * 0.05
        )
        score += engagement_score
        
        # Intent signals (20%)
        intent_score = (
            (lead_data.get('pricing_page_visits', 0) > 0) * 0.05 +
            lead_data.get('urgency_score', 0) / 100 * 0.1 +
            (lead_data.get('decision_maker_level', 0) / 10) * 0.05
        )
        score += intent_score
        
        return min(score, 1.0)
    
    def train_model(self, training_data: List[Dict], labels: List[float]) -> Dict:
        """Train the model with new data using differential privacy"""
        try:
            # Prepare training data
            X = np.array([self.extract_features(lead) for lead in training_data])
            y = np.array(labels)
            
            # Split data
            split_idx = int(0.8 * len(X))
            X_train, X_val = X[:split_idx], X[split_idx:]
            y_train, y_val = y[:split_idx], y[split_idx:]
            
            # Train with differential privacy
            history = self.model.fit(
                X_train, y_train,
                batch_size=self.config.training.batch_size,
                epochs=self.config.training.epochs,
                validation_data=(X_val, y_val),
                verbose=1
            )
            
            # Save model
            self.model.save(self.config.models.lead_scoring_path)
            self.is_trained = True
            
            # Calculate privacy spent
            privacy_spent = tfp.compute_dp_sgd_privacy(
                n=len(X_train),
                batch_size=self.config.training.batch_size,
                noise_multiplier=self.noise_multiplier,
                epochs=self.config.training.epochs,
                delta=self.delta
            )
            
            logger.info(f"Model trained successfully. Privacy spent: ε={privacy_spent[0]:.3f}")
            
            return {
                'success': True,
                'training_samples': len(X_train),
                'validation_accuracy': float(history.history['val_accuracy'][-1]),
                'privacy_spent': privacy_spent[0],
                'epochs_completed': len(history.history['loss'])
            }
            
        except Exception as e:
            logger.error(f"Training failed: {str(e)}")
            return {'success': False, 'error': str(e)}
    
    def get_model_metrics(self) -> Dict:
        """Get current model performance metrics"""
        return {
            'is_trained': self.is_trained,
            'model_type': 'differential_privacy_neural_network',
            'privacy_parameters': {
                'epsilon': self.epsilon,
                'delta': self.delta,
                'l2_norm_clip': self.l2_norm_clip,
                'noise_multiplier': self.noise_multiplier
            },
            'feature_count': self.config.models.input_features,
            'last_updated': datetime.now().isoformat()
        }