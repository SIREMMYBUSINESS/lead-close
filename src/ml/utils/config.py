"""
Configuration management for the Lead-to-Close Agent
"""
import os
from typing import Dict, Any, Optional
from dataclasses import dataclass, field
from pathlib import Path
import json
import logging

logger = logging.getLogger(__name__)

@dataclass
class DatabaseConfig:
    host: str = "localhost"
    port: int = 5432
    database: str = "lead_to_close"
    username: str = "postgres"
    password: str = ""
    ssl_mode: str = "prefer"

@dataclass
class SalesforceConfig:
    client_id: str = ""
    client_secret: str = ""
    username: str = ""
    password: str = ""
    security_token: str = ""
    sandbox: bool = True

@dataclass
class TwilioConfig:
    sendgrid_api_key: str = ""
    webhook_url: str = ""
    webhook_secret: str = ""

@dataclass
class OpenAIConfig:
    api_key: str = ""
    model: str = "gpt-4"
    max_tokens: int = 1000
    temperature: float = 0.7

@dataclass
class EmailConfig:
    from_email: str = "noreply@leadtoclose.ai"
    from_name: str = "Lead-to-Close AI"
    sender_name: str = "AI Sales Agent"
    reply_to: str = ""

@dataclass
class PrivacyConfig:
    epsilon: float = 1.0
    delta: float = 1e-5
    l2_norm_clip: float = 1.0
    noise_multiplier: float = 1.1

@dataclass
class ModelConfig:
    lead_scoring_path: str = "models/lead_scoring.h5"
    sentiment_model_path: str = "models/sentiment_analysis.h5"
    negotiation_model_path: str = "models/negotiation_coach.h5"
    input_features: int = 15
    model_update_frequency: int = 24  # hours

@dataclass
class TrainingConfig:
    batch_size: int = 32
    epochs: int = 50
    learning_rate: float = 0.001
    validation_split: float = 0.2
    early_stopping_patience: int = 10

@dataclass
class LoggingConfig:
    level: str = "INFO"
    format: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    file_path: str = "logs/lead_to_close.log"
    max_file_size: int = 10485760  # 10MB
    backup_count: int = 5

@dataclass
class APIConfig:
    host: str = "0.0.0.0"
    port: int = 8000
    debug: bool = False
    cors_origins: list = field(default_factory=lambda: ["*"])
    rate_limit: str = "100/minute"

@dataclass
class RedisConfig:
    host: str = "localhost"
    port: int = 6379
    database: int = 0
    password: str = ""
    ssl: bool = False

class Config:
    """
    Main configuration class for the Lead-to-Close Agent
    """
    
    def __init__(self, config_file: Optional[str] = None):
        self.config_file = config_file or "config.json"
        
        # Initialize configuration sections
        self.database = DatabaseConfig()
        self.salesforce = SalesforceConfig()
        self.twilio = TwilioConfig()
        self.openai = OpenAIConfig()
        self.email = EmailConfig()
        self.privacy = PrivacyConfig()
        self.models = ModelConfig()
        self.training = TrainingConfig()
        self.logging = LoggingConfig()
        self.api = APIConfig()
        self.redis = RedisConfig()
        
        # Load configuration
        self._load_config()
        self._load_environment_variables()
        self._validate_config()
    
    def _load_config(self):
        """Load configuration from JSON file"""
        try:
            config_path = Path(self.config_file)
            if config_path.exists():
                with open(config_path, 'r') as f:
                    config_data = json.load(f)
                
                # Update configuration sections
                for section_name, section_data in config_data.items():
                    if hasattr(self, section_name):
                        section = getattr(self, section_name)
                        for key, value in section_data.items():
                            if hasattr(section, key):
                                setattr(section, key, value)
                
                logger.info(f"Configuration loaded from {self.config_file}")
            else:
                logger.warning(f"Configuration file {self.config_file} not found, using defaults")
                
        except Exception as e:
            logger.error(f"Error loading configuration: {str(e)}")
    
    def _load_environment_variables(self):
        """Load configuration from environment variables"""
        env_mappings = {
            # Database
            'DB_HOST': ('database', 'host'),
            'DB_PORT': ('database', 'port'),
            'DB_NAME': ('database', 'database'),
            'DB_USER': ('database', 'username'),
            'DB_PASSWORD': ('database', 'password'),
            
            # Salesforce
            'SALESFORCE_CLIENT_ID': ('salesforce', 'client_id'),
            'SALESFORCE_CLIENT_SECRET': ('salesforce', 'client_secret'),
            'SALESFORCE_USERNAME': ('salesforce', 'username'),
            'SALESFORCE_PASSWORD': ('salesforce', 'password'),
            'SALESFORCE_SECURITY_TOKEN': ('salesforce', 'security_token'),
            'SALESFORCE_SANDBOX': ('salesforce', 'sandbox'),
            
            # Twilio
            'SENDGRID_API_KEY': ('twilio', 'sendgrid_api_key'),
            'TWILIO_WEBHOOK_URL': ('twilio', 'webhook_url'),
            'TWILIO_WEBHOOK_SECRET': ('twilio', 'webhook_secret'),
            
            # OpenAI
            'OPENAI_API_KEY': ('openai', 'api_key'),
            'OPENAI_MODEL': ('openai', 'model'),
            
            # Email
            'EMAIL_FROM': ('email', 'from_email'),
            'EMAIL_FROM_NAME': ('email', 'from_name'),
            'EMAIL_SENDER_NAME': ('email', 'sender_name'),
            
            # Privacy
            'PRIVACY_EPSILON': ('privacy', 'epsilon'),
            'PRIVACY_DELTA': ('privacy', 'delta'),
            
            # API
            'API_HOST': ('api', 'host'),
            'API_PORT': ('api', 'port'),
            'API_DEBUG': ('api', 'debug'),
            
            # Redis
            'REDIS_HOST': ('redis', 'host'),
            'REDIS_PORT': ('redis', 'port'),
            'REDIS_PASSWORD': ('redis', 'password'),
        }
        
        for env_var, (section_name, attr_name) in env_mappings.items():
            env_value = os.getenv(env_var)
            if env_value is not None:
                section = getattr(self, section_name)
                
                # Type conversion
                current_value = getattr(section, attr_name)
                if isinstance(current_value, bool):
                    env_value = env_value.lower() in ('true', '1', 'yes', 'on')
                elif isinstance(current_value, int):
                    env_value = int(env_value)
                elif isinstance(current_value, float):
                    env_value = float(env_value)
                
                setattr(section, attr_name, env_value)
        
        logger.info("Environment variables loaded")
    
    def _validate_config(self):
        """Validate configuration values with relaxed requirements for development"""
        errors = []
        
        # Check if we're in development mode
        is_development = os.getenv('ENVIRONMENT', 'development').lower() == 'development'
        
        if not is_development:
            # Strict validation for production
            required_fields = [
                ('salesforce', 'client_id', 'Salesforce Client ID is required'),
                ('salesforce', 'client_secret', 'Salesforce Client Secret is required'),
                ('twilio', 'sendgrid_api_key', 'SendGrid API Key is required'),
                ('openai', 'api_key', 'OpenAI API Key is required'),
            ]
            
            for section_name, field_name, error_msg in required_fields:
                section = getattr(self, section_name)
                field_value = getattr(section, field_name)
                if not field_value or field_value.startswith('demo_') or field_value.startswith('your_'):
                    errors.append(error_msg)
        else:
            # Relaxed validation for development - just warn about demo values
            demo_fields = [
                ('salesforce', 'client_id'),
                ('salesforce', 'client_secret'),
                ('twilio', 'sendgrid_api_key'),
                ('openai', 'api_key'),
            ]
            
            for section_name, field_name in demo_fields:
                section = getattr(self, section_name)
                field_value = getattr(section, field_name)
                if field_value.startswith('demo_') or field_value.startswith('your_'):
                    logger.warning(f"Using demo/placeholder value for {section_name}.{field_name} in development mode")
        
        # Validate numeric ranges
        if self.privacy.epsilon <= 0:
            errors.append("Privacy epsilon must be positive")
        
        if self.privacy.delta <= 0 or self.privacy.delta >= 1:
            errors.append("Privacy delta must be between 0 and 1")
        
        if self.training.batch_size <= 0:
            errors.append("Training batch size must be positive")
        
        if self.training.learning_rate <= 0:
            errors.append("Learning rate must be positive")
        
        # Validate file paths
        model_dir = Path(self.models.lead_scoring_path).parent
        if not model_dir.exists():
            model_dir.mkdir(parents=True, exist_ok=True)
        
        log_dir = Path(self.logging.file_path).parent
        if not log_dir.exists():
            log_dir.mkdir(parents=True, exist_ok=True)
        
        if errors:
            error_msg = "Configuration validation failed:\n" + "\n".join(f"- {error}" for error in errors)
            logger.error(error_msg)
            raise ValueError(error_msg)
        
        logger.info("Configuration validation passed")
    
    def save_config(self, file_path: Optional[str] = None):
        """Save current configuration to file"""
        try:
            save_path = file_path or self.config_file
            
            config_data = {}
            for section_name in ['database', 'salesforce', 'twilio', 'openai', 'email', 
                               'privacy', 'models', 'training', 'logging', 'api', 'redis']:
                section = getattr(self, section_name)
                config_data[section_name] = {
                    key: value for key, value in section.__dict__.items()
                    if not key.startswith('_')
                }
            
            with open(save_path, 'w') as f:
                json.dump(config_data, f, indent=2)
            
            logger.info(f"Configuration saved to {save_path}")
            
        except Exception as e:
            logger.error(f"Error saving configuration: {str(e)}")
            raise
    
    def get_database_url(self) -> str:
        """Get database connection URL"""
        return (f"postgresql://{self.database.username}:{self.database.password}"
                f"@{self.database.host}:{self.database.port}/{self.database.database}")
    
    def get_redis_url(self) -> str:
        """Get Redis connection URL"""
        auth = f":{self.redis.password}@" if self.redis.password else ""
        protocol = "rediss" if self.redis.ssl else "redis"
        return f"{protocol}://{auth}{self.redis.host}:{self.redis.port}/{self.redis.database}"
    
    def is_production(self) -> bool:
        """Check if running in production environment"""
        return os.getenv('ENVIRONMENT', 'development').lower() == 'production'
    
    def get_log_level(self) -> int:
        """Get logging level as integer"""
        level_map = {
            'DEBUG': logging.DEBUG,
            'INFO': logging.INFO,
            'WARNING': logging.WARNING,
            'ERROR': logging.ERROR,
            'CRITICAL': logging.CRITICAL
        }
        return level_map.get(self.logging.level.upper(), logging.INFO)
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert configuration to dictionary"""
        config_dict = {}
        for section_name in ['database', 'salesforce', 'twilio', 'openai', 'email', 
                           'privacy', 'models', 'training', 'logging', 'api', 'redis']:
            section = getattr(self, section_name)
            config_dict[section_name] = {
                key: value for key, value in section.__dict__.items()
                if not key.startswith('_')
            }
        return config_dict
    
    def update_from_dict(self, config_dict: Dict[str, Any]):
        """Update configuration from dictionary"""
        for section_name, section_data in config_dict.items():
            if hasattr(self, section_name):
                section = getattr(self, section_name)
                for key, value in section_data.items():
                    if hasattr(section, key):
                        setattr(section, key, value)
        
        self._validate_config()
    
    def get_model_config(self, model_name: str) -> Dict[str, Any]:
        """Get configuration for a specific model"""
        base_config = {
            'privacy_epsilon': self.privacy.epsilon,
            'privacy_delta': self.privacy.delta,
            'l2_norm_clip': self.privacy.l2_norm_clip,
            'noise_multiplier': self.privacy.noise_multiplier,
            'batch_size': self.training.batch_size,
            'epochs': self.training.epochs,
            'learning_rate': self.training.learning_rate,
            'validation_split': self.training.validation_split
        }
        
        # Model-specific configurations
        model_configs = {
            'lead_scoring': {
                'model_path': self.models.lead_scoring_path,
                'input_features': self.models.input_features,
                'output_classes': 1
            },
            'sentiment_analysis': {
                'model_path': self.models.sentiment_model_path,
                'vocab_size': 10000,
                'max_sequence_length': 100,
                'embedding_dim': 128
            },
            'negotiation_coach': {
                'model_path': self.models.negotiation_model_path,
                'context_features': 20,
                'strategy_classes': 10
            }
        }
        
        if model_name in model_configs:
            base_config.update(model_configs[model_name])
        
        return base_config
    
    def __repr__(self) -> str:
        return f"Config(file={self.config_file}, sections={list(self.to_dict().keys())})"

# Global configuration instance
_config_instance = None

def get_config(config_file: Optional[str] = None) -> Config:
    """Get global configuration instance"""
    global _config_instance
    if _config_instance is None:
        _config_instance = Config(config_file)
    return _config_instance

def reload_config(config_file: Optional[str] = None):
    """Reload global configuration"""
    global _config_instance
    _config_instance = Config(config_file)
    return _config_instance