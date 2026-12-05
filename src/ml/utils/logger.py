"""
Logging utilities for the Lead-to-Close Agent
"""
import logging
import logging.handlers
import sys
import json
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, Optional
import traceback

class JSONFormatter(logging.Formatter):
    """
    Custom JSON formatter for structured logging
    """
    
    def format(self, record: logging.LogRecord) -> str:
        log_entry = {
            'timestamp': datetime.utcnow().isoformat() + 'Z',
            'level': record.levelname,
            'logger': record.name,
            'message': record.getMessage(),
            'module': record.module,
            'function': record.funcName,
            'line': record.lineno
        }
        
        # Add exception information if present
        if record.exc_info:
            log_entry['exception'] = {
                'type': record.exc_info[0].__name__,
                'message': str(record.exc_info[1]),
                'traceback': traceback.format_exception(*record.exc_info)
            }
        
        # Add extra fields
        for key, value in record.__dict__.items():
            if key not in ['name', 'msg', 'args', 'levelname', 'levelno', 'pathname', 
                          'filename', 'module', 'lineno', 'funcName', 'created', 
                          'msecs', 'relativeCreated', 'thread', 'threadName', 
                          'processName', 'process', 'getMessage', 'exc_info', 
                          'exc_text', 'stack_info']:
                log_entry[key] = value
        
        return json.dumps(log_entry)

class AgentLogger:
    """
    Enhanced logger for the Lead-to-Close Agent with structured logging
    """
    
    def __init__(self, name: str, config: Optional[Dict[str, Any]] = None):
        self.name = name
        self.config = config or {}
        self.logger = logging.getLogger(name)
        self._setup_logger()
    
    def _setup_logger(self):
        """Setup logger with appropriate handlers and formatters"""
        # Clear existing handlers
        self.logger.handlers.clear()
        
        # Set log level
        log_level = self.config.get('level', 'INFO')
        self.logger.setLevel(getattr(logging, log_level.upper()))
        
        # Console handler
        console_handler = logging.StreamHandler(sys.stdout)
        console_formatter = logging.Formatter(
            self.config.get('format', '%(asctime)s - %(name)s - %(levelname)s - %(message)s')
        )
        console_handler.setFormatter(console_formatter)
        self.logger.addHandler(console_handler)
        
        # File handler
        log_file = self.config.get('file_path', 'logs/lead_to_close.log')
        log_dir = Path(log_file).parent
        log_dir.mkdir(parents=True, exist_ok=True)
        
        file_handler = logging.handlers.RotatingFileHandler(
            log_file,
            maxBytes=self.config.get('max_file_size', 10485760),  # 10MB
            backupCount=self.config.get('backup_count', 5)
        )
        
        # Use JSON formatter for file logs
        json_formatter = JSONFormatter()
        file_handler.setFormatter(json_formatter)
        self.logger.addHandler(file_handler)
        
        # Prevent propagation to root logger
        self.logger.propagate = False
    
    def debug(self, message: str, **kwargs):
        """Log debug message with optional context"""
        self.logger.debug(message, extra=kwargs)
    
    def info(self, message: str, **kwargs):
        """Log info message with optional context"""
        self.logger.info(message, extra=kwargs)
    
    def warning(self, message: str, **kwargs):
        """Log warning message with optional context"""
        self.logger.warning(message, extra=kwargs)
    
    def error(self, message: str, **kwargs):
        """Log error message with optional context"""
        self.logger.error(message, extra=kwargs)
    
    def critical(self, message: str, **kwargs):
        """Log critical message with optional context"""
        self.logger.critical(message, extra=kwargs)
    
    def exception(self, message: str, **kwargs):
        """Log exception with traceback"""
        self.logger.exception(message, extra=kwargs)
    
    def log_agent_action(self, agent_type: str, action: str, details: Dict[str, Any], 
                        success: bool = True, duration: Optional[float] = None):
        """Log agent action with structured data"""
        log_data = {
            'agent_type': agent_type,
            'action': action,
            'success': success,
            'details': details
        }
        
        if duration is not None:
            log_data['duration_ms'] = duration * 1000
        
        if success:
            self.info(f"Agent action completed: {agent_type}.{action}", **log_data)
        else:
            self.error(f"Agent action failed: {agent_type}.{action}", **log_data)
    
    def log_api_request(self, method: str, endpoint: str, status_code: int, 
                       duration: float, request_id: Optional[str] = None):
        """Log API request with timing and status"""
        log_data = {
            'method': method,
            'endpoint': endpoint,
            'status_code': status_code,
            'duration_ms': duration * 1000,
            'request_id': request_id
        }
        
        if status_code < 400:
            self.info(f"API request: {method} {endpoint}", **log_data)
        else:
            self.error(f"API request failed: {method} {endpoint}", **log_data)
    
    def log_model_training(self, model_name: str, epoch: int, loss: float, 
                          accuracy: float, val_loss: Optional[float] = None, 
                          val_accuracy: Optional[float] = None):
        """Log model training progress"""
        log_data = {
            'model_name': model_name,
            'epoch': epoch,
            'loss': loss,
            'accuracy': accuracy
        }
        
        if val_loss is not None:
            log_data['val_loss'] = val_loss
        if val_accuracy is not None:
            log_data['val_accuracy'] = val_accuracy
        
        self.info(f"Model training progress: {model_name} epoch {epoch}", **log_data)
    
    def log_privacy_event(self, event_type: str, epsilon_used: float, 
                         remaining_budget: float, details: Dict[str, Any]):
        """Log privacy-related events"""
        log_data = {
            'event_type': event_type,
            'epsilon_used': epsilon_used,
            'remaining_budget': remaining_budget,
            'details': details
        }
        
        self.info(f"Privacy event: {event_type}", **log_data)
    
    def log_integration_event(self, integration: str, event_type: str, 
                             success: bool, details: Dict[str, Any]):
        """Log integration events (Salesforce, Twilio, etc.)"""
        log_data = {
            'integration': integration,
            'event_type': event_type,
            'success': success,
            'details': details
        }
        
        if success:
            self.info(f"Integration event: {integration}.{event_type}", **log_data)
        else:
            self.error(f"Integration event failed: {integration}.{event_type}", **log_data)
    
    def log_performance_metric(self, metric_name: str, value: float, 
                              context: Dict[str, Any]):
        """Log performance metrics"""
        log_data = {
            'metric_name': metric_name,
            'value': value,
            'context': context
        }
        
        self.info(f"Performance metric: {metric_name} = {value}", **log_data)

class PerformanceLogger:
    """
    Logger for tracking performance metrics and system health
    """
    
    def __init__(self, logger: AgentLogger):
        self.logger = logger
        self.metrics = {}
    
    def track_execution_time(self, operation_name: str):
        """Decorator to track execution time of operations"""
        def decorator(func):
            def wrapper(*args, **kwargs):
                import time
                start_time = time.time()
                try:
                    result = func(*args, **kwargs)
                    duration = time.time() - start_time
                    self.logger.log_performance_metric(
                        f"{operation_name}_duration",
                        duration,
                        {'function': func.__name__, 'success': True}
                    )
                    return result
                except Exception as e:
                    duration = time.time() - start_time
                    self.logger.log_performance_metric(
                        f"{operation_name}_duration",
                        duration,
                        {'function': func.__name__, 'success': False, 'error': str(e)}
                    )
                    raise
            return wrapper
        return decorator
    
    def log_memory_usage(self, context: str):
        """Log current memory usage"""
        try:
            import psutil
            process = psutil.Process()
            memory_info = process.memory_info()
            
            self.logger.log_performance_metric(
                "memory_usage_mb",
                memory_info.rss / 1024 / 1024,
                {'context': context, 'virtual_memory': memory_info.vms / 1024 / 1024}
            )
        except ImportError:
            self.logger.warning("psutil not available for memory monitoring")
    
    def log_system_health(self):
        """Log overall system health metrics"""
        try:
            import psutil
            
            # CPU usage
            cpu_percent = psutil.cpu_percent(interval=1)
            self.logger.log_performance_metric("cpu_usage_percent", cpu_percent, {})
            
            # Memory usage
            memory = psutil.virtual_memory()
            self.logger.log_performance_metric(
                "system_memory_usage_percent", 
                memory.percent, 
                {'available_gb': memory.available / 1024 / 1024 / 1024}
            )
            
            # Disk usage
            disk = psutil.disk_usage('/')
            self.logger.log_performance_metric(
                "disk_usage_percent",
                (disk.used / disk.total) * 100,
                {'free_gb': disk.free / 1024 / 1024 / 1024}
            )
            
        except ImportError:
            self.logger.warning("psutil not available for system monitoring")

class AuditLogger:
    """
    Logger for audit trails and compliance
    """
    
    def __init__(self, logger: AgentLogger):
        self.logger = logger
    
    def log_data_access(self, user_id: str, data_type: str, action: str, 
                       record_ids: list, success: bool):
        """Log data access for audit purposes"""
        audit_data = {
            'audit_type': 'data_access',
            'user_id': user_id,
            'data_type': data_type,
            'action': action,
            'record_count': len(record_ids),
            'record_ids': record_ids[:10],  # Limit to first 10 for logging
            'success': success,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        self.logger.info(f"Data access audit: {action} {data_type}", **audit_data)
    
    def log_model_prediction(self, model_name: str, input_hash: str, 
                           prediction: Any, confidence: float, user_id: str):
        """Log model predictions for audit trail"""
        audit_data = {
            'audit_type': 'model_prediction',
            'model_name': model_name,
            'input_hash': input_hash,
            'prediction': str(prediction),
            'confidence': confidence,
            'user_id': user_id,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        self.logger.info(f"Model prediction audit: {model_name}", **audit_data)
    
    def log_privacy_operation(self, operation: str, data_subjects: int, 
                             epsilon_consumed: float, user_id: str):
        """Log privacy-preserving operations"""
        audit_data = {
            'audit_type': 'privacy_operation',
            'operation': operation,
            'data_subjects_count': data_subjects,
            'epsilon_consumed': epsilon_consumed,
            'user_id': user_id,
            'timestamp': datetime.utcnow().isoformat()
        }
        
        self.logger.info(f"Privacy operation audit: {operation}", **audit_data)

# Global logger instances
_loggers = {}

def get_logger(name: str, config: Optional[Dict[str, Any]] = None) -> AgentLogger:
    """Get or create a logger instance"""
    if name not in _loggers:
        _loggers[name] = AgentLogger(name, config)
    return _loggers[name]

def setup_logging(config: Dict[str, Any]):
    """Setup global logging configuration"""
    # Create logs directory
    log_dir = Path(config.get('file_path', 'logs/lead_to_close.log')).parent
    log_dir.mkdir(parents=True, exist_ok=True)
    
    # Configure root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(getattr(logging, config.get('level', 'INFO').upper()))
    
    # Clear existing handlers
    root_logger.handlers.clear()
    
    # Add console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_formatter = logging.Formatter(
        config.get('format', '%(asctime)s - %(name)s - %(levelname)s - %(message)s')
    )
    console_handler.setFormatter(console_formatter)
    root_logger.addHandler(console_handler)

def get_performance_logger(name: str) -> PerformanceLogger:
    """Get performance logger instance"""
    base_logger = get_logger(name)
    return PerformanceLogger(base_logger)

def get_audit_logger(name: str) -> AuditLogger:
    """Get audit logger instance"""
    base_logger = get_logger(name)
    return AuditLogger(base_logger)