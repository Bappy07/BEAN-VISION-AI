"""Experiment management service for research projects."""

import os
import json
import hashlib
from datetime import datetime, timezone
from typing import Dict, List, Optional, Any

from app.csv_parser import (
    detect_file_type,
    parse_csv_content,
    parse_training_history,
    parse_classification_report,
    parse_confusion_matrix,
    parse_misclassified_images,
    format_file_size,
)

# Experiment storage directory
EXPERIMENTS_DIR = os.path.join(os.path.dirname(__file__), "..", "experiments")


def _ensure_experiments_dir():
    """Create experiments directory if it doesn't exist."""
    os.makedirs(EXPERIMENTS_DIR, exist_ok=True)


def _get_user_experiments_dir(user_email: str) -> str:
    """Get the directory for a user's experiments."""
    user_dir = os.path.join(EXPERIMENTS_DIR, _hash_email(user_email))
    os.makedirs(user_dir, exist_ok=True)
    return user_dir


def _hash_email(email: str) -> str:
    """Hash email for private experiment storage."""
    return hashlib.sha256(email.lower().encode()).hexdigest()[:16]


class Experiment:
    """Represents a research experiment with associated files and metrics."""
    
    def __init__(
        self,
        name: str,
        user_email: str,
        model_name: str,
        experiment_id: Optional[str] = None,
    ):
        self.experiment_id = experiment_id or hashlib.sha256(
            f"{user_email}_{name}_{datetime.now(timezone.utc).isoformat()}".encode()
        ).hexdigest()[:16]
        self.name = name
        self.user_email = user_email
        self.model_name = model_name
        self.created_at = datetime.now(timezone.utc)
        self.updated_at = datetime.now(timezone.utc)
        
        # Associated files and their analysis
        self.files: List[Dict[str, Any]] = []
        self.metrics: Dict[str, Any] = {}
        self.notes: str = ""
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert experiment to dictionary for storage."""
        return {
            'experiment_id': self.experiment_id,
            'name': self.name,
            'user_email': self.user_email,
            'model_name': self.model_name,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
            'files': self.files,
            'metrics': self.metrics,
            'notes': self.notes,
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Experiment':
        """Create experiment from dictionary."""
        exp = cls(
            name=data['name'],
            user_email=data['user_email'],
            model_name=data['model_name'],
            experiment_id=data.get('experiment_id'),
        )
        exp.files = data.get('files', [])
        exp.metrics = data.get('metrics', {})
        exp.notes = data.get('notes', '')
        # Restore dates
        if 'created_at' in data:
            try:
                exp.created_at = datetime.fromisoformat(data['created_at'])
            except ValueError:
                exp.created_at = datetime.now(timezone.utc)
        if 'updated_at' in data:
            try:
                exp.updated_at = datetime.fromisoformat(data['updated_at'])
            except ValueError:
                exp.updated_at = datetime.now(timezone.utc)
        return exp
    
    def add_file(self, filename: str, file_analysis: Dict[str, Any]):
        """Add a parsed file to the experiment."""
        self.files.append({
            'filename': filename,
            'file_type': file_analysis.get('file_type', 'unknown'),
            'uploaded_at': datetime.now(timezone.utc).isoformat(),
            'analysis': file_analysis,
            'file_size': format_file_size(
                len(open(os.path.join(_get_user_experiments_dir(self.user_email), filename), 'rb').read())
                if os.path.exists(os.path.join(_get_user_experiments_dir(self.user_email), filename))
                else 0
            ),
        })
        self.updated_at = datetime.now(timezone.utc)
    
    def get_metric(self, key: str, default: Any = None) -> Any:
        """Get a metric value."""
        return self.metrics.get(key, default)
    
    def set_metric(self, key: str, value: Any):
        """Set a metric value."""
        self.metrics[key] = value
        self.updated_at = datetime.now(timezone.utc)


def create_experiment(
    name: str,
    user_email: str,
    model_name: str,
    notes: str = "",
) -> Experiment:
    """Create a new experiment."""
    _ensure_experiments_dir()
    user_dir = _get_user_experiments_dir(user_email)
    experiment = Experiment(name, user_email, model_name)
    
    # Save experiment to file
    experiment_path = os.path.join(user_dir, f"{experiment.experiment_id}.json")
    with open(experiment_path, 'w') as f:
        json.dump(exp.to_dict(), f, indent=2)
    
    return experiment


def load_experiment(experiment_id: str, user_email: str) -> Optional[Experiment]:
    """Load an experiment by ID for a specific user."""
    user_dir = _get_user_experiments_dir(user_email)
    experiment_path = os.path.join(user_dir, f"{experiment_id}.json")
    
    if not os.path.exists(experiment_path):
        return None
    
    try:
        with open(experiment_path, 'r') as f:
            data = json.load(f)
        experiment = Experiment.from_dict(data)
        # Verify ownership
        if experiment.user_email != user_email:
            return None
        return experiment
    except (json.JSONDecodeError, KeyError):
        return None


def list_user_experiments(user_email: str) -> List[Dict[str, Any]]:
    """List all experiments for a user."""
    _ensure_experiments_dir()
    user_dir = _get_user_experiments_dir(user_email)
    
    experiments = []
    if not os.path.exists(user_dir):
        return experiments
    
    for filename in os.listdir(user_dir):
        if filename.endswith('.json') and not filename.startswith('.'):
            experiment_path = os.path.join(user_dir, filename)
            try:
                with open(experiment_path, 'r') as f:
                    data = json.load(f)
                experiment = Experiment.from_dict(data)
                # Only include experiment info, not full analysis
                experiments.append({
                    'experiment_id': experiment.experiment_id,
                    'name': experiment.name,
                    'model_name': experiment.model_name,
                    'created_at': experiment.created_at.isoformat(),
                    'updated_at': experiment.updated_at.isoformat(),
                    'notes': experiment.notes,
                    'file_count': len(experiment.files),
                })
            except (json.JSONDecodeError, KeyError):
                continue
    
    # Sort by created_at descending
    experiments.sort(key=lambda x: x.get('created_at', ''), reverse=True)
    return experiments


def delete_experiment(experiment_id: str, user_email: str) -> bool:
    """Delete an experiment for a specific user."""
    user_dir = _get_user_experiments_dir(user_email)
    experiment_path = os.path.join(user_dir, f"{experiment_id}.json")
    
    if not os.path.exists(experiment_path):
        return False
    
    try:
        os.remove(experiment_path)
        return True
    except OSError:
        return False


def save_file_to_experiment(
    experiment_id: str,
    user_email: str,
    filename: str,
    file_content: bytes,
) -> Optional[Dict[str, Any]]:
    """Save an uploaded file to an experiment and parse it.
    
    Returns the file analysis result.
    """
    _ensure_experiments_dir()
    user_dir = _get_user_experiments_dir(user_email)
    experiment_path = os.path.join(user_dir, f"{experiment_id}.json")
    
    # Check experiment exists and user owns it
    experiment = load_experiment(experiment_id, user_email)
    if experiment is None:
        return None
    
    # Save the uploaded file
    file_path = os.path.join(user_dir, filename)
    with open(file_path, 'wb') as f:
        f.write(file_content)
    
    # Detect file type and parse
    file_type = detect_file_type(file_content, filename)
    
    # Parse based on file type
    file_analysis: Dict[str, Any] = {'file_type': file_type, 'error': None}
    
    if file_type == 'csv':
        _, metadata, data_rows = parse_csv_content(file_content)
        metadata['data_rows'] = data_rows
        
        # Try to parse as different CSV types
        if metadata.get('rows', 0) > 0:
            # Try training history
            training = parse_training_history(metadata, data_rows)
            if training.get('epochs'):
                file_analysis = training
            else:
                # Try classification report
                report = parse_classification_report(metadata, data_rows)
                if report.get('per_class'):
                    file_analysis = report
                else:
                    # Try confusion matrix
                    matrix = parse_confusion_matrix(metadata, data_rows)
                    if matrix.get('per_class_accuracy'):
                        file_analysis = matrix
                    else:
                        # Try misclassified images
                        misclassified = parse_misclassified_images(metadata, data_rows)
                        if misclassified.get('entries'):
                            file_analysis = misclassified
                        else:
                            # Generic CSV
                            file_analysis = {
                                'file_type': 'generic_csv',
                                'metadata': metadata,
                                'rows': len(data_rows) if data_rows else 0,
                            }
        else:
            file_analysis = {
                'file_type': 'empty_csv',
                'metadata': metadata,
            }
    
    elif file_type == 'json':
        try:
            import json as json_module
            data = json_module.loads(file_content.decode('utf-8'))
            # Try to detect type
            if 'epochs' in data:
                file_analysis = parse_training_history_generic(data)
            elif 'precision' in data:
                file_analysis = parse_classification_report_generic(data)
            elif 'matrix' in data:
                file_analysis = parse_confusion_matrix_generic(data)
            else:
                file_analysis = {'file_type': 'json', 'data': data}
        except Exception as e:
            file_analysis = {'file_type': 'json_error', 'error': str(e)}
    
    elif file_type == 'classification_report':
        # TXT classification report
        text = file_content.decode('utf-8')
        # Simple parsing - try to extract metrics
        file_analysis = {
            'file_type': 'txt_classification_report',
            'raw_text': text[:500] if len(text) > 500 else text,
            'note': 'Full TXT classification report parsing - see frontend for display',
        }
    
    elif file_type == 'confusion_matrix':
        # TXT confusion matrix
        file_analysis = {
            'file_type': 'txt_confusion_matrix',
            'raw_text': file_content.decode('utf-8')[:500] if len(file_content) > 500 else file_content.decode('utf-8'),
            'note': 'Full TXT confusion matrix parsing - see frontend for display',
        }
    
    else:
        file_analysis = {'file_type': file_type, 'note': 'Unsupported or unknown file type'}
    
    # Add to experiment
    experiment.add_file(filename, file_analysis)
    
    # Save updated experiment
    experiment_path = os.path.join(user_dir, f"{experiment_id}.json")
    with open(experiment_path, 'w') as f:
        json.dump(experiment.to_dict(), f, indent=2)
    
    return file_analysis