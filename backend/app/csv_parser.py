"""CSV/JSON/TXT parser for research files."""

import csv
import io
import json
from datetime import datetime
from typing import Any, Dict, List, Optional, Tuple


def detect_file_type(file_content: bytes, filename: str) -> str:
    """Detect the type of uploaded research file."""
    lower_name = filename.lower()
    
    if lower_name.endswith('.csv'):
        return 'csv'
    elif lower_name.endswith('.json'):
        return 'json'
    elif lower_name.endswith('.txt'):
        # Try to determine if it's a classification report or generic text
        try:
            text = file_content.decode('utf-8').strip()
            lines = text.split('\n')
            # Check for classification report patterns
            if any('precision' in line.lower() and 'recall' in line.lower() and 'f1-score' in line.lower() for line in lines[:10]):
                return 'classification_report'
            if any('confusion_matrix' in line.lower() for line in lines[:10]):
                return 'confusion_matrix'
            if any('epoch' in line.lower() and 'loss' in line.lower() and 'accuracy' in line.lower() for line in lines[:10]):
                return 'training_history'
            return 'txt'
        except Exception:
            return 'txt'
    elif lower_name.endswith('.xlsx') or lower_name.endswith('.xls'):
        return 'xlsx'
    else:
        return 'unknown'


def parse_csv_content(file_content: bytes) -> Tuple[str, Dict[str, Any], Optional[List[List[str]]]]:
    """Parse CSV content and detect its type.
    
    Returns: (file_type, metadata, rows)
    """
    try:
        text = file_content.decode('utf-8')
        reader = csv.reader(io.StringIO(text))
        rows = list(reader)
        
        if not rows:
            return 'empty', {'rows': 0, 'cols': 0}, None
        
        headers = [h.strip() for h in rows[0]]
        data_rows = rows[1:]
        
        metadata = {
            'rows': len(data_rows),
            'cols': len(headers),
            'headers': headers,
        }
        
        # Detect file type based on headers and content
        file_type = _detect_csv_type(headers, data_rows)
        
        return file_type, metadata, data_rows
    except Exception as e:
        return 'error', {'error': str(e)}, None


def _detect_csv_type(headers: List[str], data_rows: List[List[str]]) -> str:
    """Detect the type of CSV based on headers and content."""
    headers_lower = [h.lower().strip() for h in headers]
    all_values = []
    for row in data_rows:
        all_values.extend([str(v).strip() for v in row if v is not None])
    
    # Check for training history patterns
    training_keywords = {'epoch', 'train_loss', 'train_accuracy', 'val_loss', 'val_accuracy'}
    if any(k in headers_lower for k in training_keywords):
        # Verify enough training-related columns
        training_count = sum(1 for k in training_keywords if k in headers_lower)
        if training_count >= 3:
            return 'training_history'
    
    # Check for classification report patterns
    class_keywords = {'precision', 'recall', 'f1-score', 'support', 'accuracy'}
    if any(k in headers_lower for k in class_keywords):
        class_count = sum(1 for k in class_keywords if k in headers_lower)
        if class_count >= 3:
            return 'classification_report'
    
    # Check for confusion matrix patterns
    if 'actual' in headers_lower or 'predicted' in headers_lower:
        if len(headers) <= 10:  # Confusion matrices are typically narrow
            return 'confusion_matrix'
    
    # Check for misclassified images
    if 'image_path' in headers_lower or 'true_label' in headers_lower:
        return 'misclassified_images'
    
    # Default to generic data
    return 'generic'


def parse_training_history(metadata: Dict, data_rows: List[List[str]]) -> Dict[str, Any]:
    """Parse training history CSV data.
    
    Expected columns: epoch, train_loss, train_accuracy, val_loss, val_accuracy
    """
    headers = metadata.get('headers', [])
    data_rows = metadata.get('data_rows', [])
    
    history = {
        'epochs': [],
        'train_loss': [],
        'train_accuracy': [],
        'val_loss': [],
        'val_accuracy': [],
    }
    
    # Column mapping (support various column names)
    col_mapping = _map_csv_columns(headers, [
        'epoch', 'train_loss', 'train_accuracy', 'val_loss', 'val_accuracy'
    ])
    
    for row in data_rows:
        try:
            epoch = _safe_float(row[col_mapping['epoch']]) if col_mapping['epoch'] is not None else None
            if epoch is None:
                continue
            history['epochs'].append(int(epoch))
            history['train_loss'].append(_safe_float(row[col_mapping['train_loss']]) if col_mapping['train_loss'] is not None else None)
            history['train_accuracy'].append(_safe_float(row[col_mapping['train_accuracy']]) if col_mapping['train_accuracy'] is not None else None)
            history['val_loss'].append(_safe_float(row[col_mapping['val_loss']]) if col_mapping['val_loss'] is not None else None)
            history['val_accuracy'].append(_safe_float(row[col_mapping['val_accuracy']]) if col_mapping['val_accuracy'] is not None else None)
        except (ValueError, IndexError):
            continue
    
    # Sort by epoch
    if history['epochs']:
        sorted_indices = sorted(range(len(history['epochs'])), key=lambda i: history['epochs'][i])
        history = {k: [history[k][i] for i in sorted_indices] for k in history}
    
    return {
        'file_type': 'training_history',
        'epochs': history['epochs'],
        'train_loss': history['train_loss'],
        'train_accuracy': history['train_accuracy'],
        'val_loss': history['val_loss'],
        'val_accuracy': history['val_accuracy'],
        'best_val_accuracy': max(history['val_accuracy']) if history['val_accuracy'] else None,
        'best_val_epoch': history['epochs'][history['val_accuracy'].index(max(history['val_accuracy']))] if history['epochs'] else None,
        'final_train_accuracy': history['train_accuracy'][-1] if history['train_accuracy'] else None,
        'final_val_accuracy': history['val_accuracy'][-1] if history['val_accuracy'] else None,
        'overfitting_indication': _detect_overfitting(history) if history['val_accuracy'] else None,
    }


def _detect_overfitting(history: Dict) -> Optional[str]:
    """Detect overfitting based on training vs validation accuracy."""
    if not history['val_accuracy'] or not history['train_accuracy']:
        return None
    final_train = history['train_accuracy'][-1]
    final_val = history['val_accuracy'][-1]
    gap = final_train - final_val
    if gap > 0.15:  # 15% gap suggests overfitting
        return f"Potential overfitting: train accuracy {final_train:.1f}% vs val accuracy {final_val:.1f}% (gap: {gap:.1f}%)"
    elif gap > 0.05:
        return f"Mild overfitting: train accuracy {final_train:.1f}% vs val accuracy {final_val:.1f}% (gap: {gap:.1f}%)"
    return None


def _safe_float(val: str) -> Optional[float]:
    """Safely convert a string to float."""
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def _map_csv_columns(headers: List[str], target_columns: List[str]) -> Dict[str, Optional[int]]:
    """Map CSV headers to target column indices.
    
    Returns dict mapping column name to index, or None if not found.
    """
    headers_lower = [h.lower().strip() for h in headers]
    mapping = {}
    for target in target_columns:
        found = False
        for i, h in enumerate(headers_lower):
            if target in h or h in target:
                mapping[target] = i
                found = True
                break
        if not found:
            # Try partial match
            for i, h in enumerate(headers_lower):
                if target.replace('_', '') in h.replace('_', ''):
                    mapping[target] = i
                    found = True
                    break
        if not found:
            mapping[target] = None
    return mapping


def parse_classification_report(metadata: Dict, data_rows: List[List[str]]) -> Dict[str, Any]:
    """Parse classification report CSV or TXT data.
    
    Expected formats:
    - CSV: class, precision, recall, f1-score, support
    - TXT: per-line format with metrics
    """
    headers = metadata.get('headers', [])
    data_rows = metadata.get('data_rows', [])
    
    # Column mapping
    col_mapping = _map_csv_columns(headers, ['class', 'precision', 'recall', 'f1-score', 'support'])
    
    result = {
        'file_type': 'classification_report',
        'overall_accuracy': None,
        'macro_avg': {'precision': None, 'recall': None, 'f1-score': None},
        'weighted_avg': {'precision': None, 'recall': None, 'f1-score': None},
        'per_class': [],
    }
    
    # Parse per-class data
    for row in data_rows:
        try:
            class_name = row[col_mapping['class']] if col_mapping['class'] is not None else None
            if not class_name:
                continue
            
            precision = _safe_float(row[col_mapping['precision']]) if col_mapping['precision'] is not None else None
            recall = _safe_float(row[col_mapping['recall']]) if col_mapping['recall'] is not None else None
            f1 = _safe_float(row[col_mapping['f1-score']]) if col_mapping['f1-score'] is not None else None
            support = _safe_int(row[col_mapping['support']]) if col_mapping['support'] is not None else None
            
            result['per_class'].append({
                'class': class_name,
                'precision': precision,
                'recall': recall,
                'f1_score': f1,
                'support': support,
            })
        except (ValueError, IndexError):
            continue
    
    # Calculate macro averages (unweighted mean of per-class metrics)
    if result['per_class']:
        classes_with_metrics = [c for c in result['per_class'] if all(c[k] is not None for k in ['precision', 'recall', 'f1_score'])]
        if classes_with_metrics:
            n = len(classes_with_metrics)
            result['macro_avg'] = {
                'precision': sum(c['precision'] for c in classes_with_metrics) / n,
                'recall': sum(c['recall'] for c in classes_with_metrics) / n,
                'f1_score': sum(c['f1_score'] for c in classes_with_metrics) / n,
            }
            
            # Weighted average (weighted by support)
            total_support = sum(c['support'] for c in classes_with_metrics if c['support'] is not None)
            if total_support and total_support > 0:
                weighted_classes = [c for c in classes_with_metrics if c['support'] is not None]
                result['weighted_avg'] = {
                    'precision': sum(c['precision'] * c['support'] for c in weighted_classes) / total_support,
                    'recall': sum(c['recall'] * c['support'] for c in weighted_classes) / total_support,
                    'f1_score': sum(c['f1_score'] * c['support'] for c in weighted_classes) / total_support,
                }
    
    # Check for overall accuracy in headers or first data row
    if any(k in ' '.join(headers).lower() for k in ['accuracy']):
        result['overall_accuracy'] = _safe_float(data_rows[0][0]) if data_rows else None
    
    return result


def _safe_int(val: str) -> Optional[int]:
    """Safely convert a string to int."""
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return None


def parse_confusion_matrix(metadata: Dict, data_rows: List[List[str]]) -> Dict[str, Any]:
    """Parse confusion matrix CSV data.
    
    Expected format: rows = actual classes, columns = predicted classes, values = counts
    """
    headers = metadata.get('headers', [])
    data_rows = metadata.get('data_rows', [])
    
    # Column mapping
    col_mapping = _map_csv_columns(headers, [str(i) for i in range(10)])  # Support numeric headers
    
    # Get class labels from headers or first column
    class_labels = []
    if headers:
        # Try to get class labels from first column headers
        for h in headers[1:]:  # Skip first header (usually "")
            label = h.strip() if h else None
            if label:
                class_labels.append(label)
    
    # If no labels from headers, try to infer from data
    if not class_labels and data_rows:
        # Use first column of each row as actual class
        class_labels = [str(row[0]).strip() if row and row[0] else f"Class {i}" for i, row in enumerate(data_rows)]
    
    # Build matrix
    matrix = []
    actual_total = 0
    predicted_totals = []
    
    for i, row in enumerate(data_rows):
        row_values = []
        row_total = 0
        for j, val in enumerate(row):
            try:
                v = _safe_int(val) if val is not None else 0
                row_values.append(v)
                row_total += v
            except (ValueError, TypeError):
                row_values.append(0)
        matrix.append(row_values)
        actual_total += row_total
    
    # Calculate predicted totals (column sums)
    n_cols = len(matrix[0]) if matrix else 0
    predicted_totals = [0] * n_cols
    for i in range(n_cols):
        col_sum = sum(matrix[r][i] for r in range(len(matrix)))
        predicted_totals[i] = col_sum
    
    # Calculate per-class accuracy (correct / actual)
    # Correct for class i is matrix[i][i], actual is sum of row i
    per_class_accuracy = []
    for i in range(min(len(matrix), len(class_labels))):
        correct = matrix[i][i] if i < len(matrix[i]) else 0
        actual = sum(matrix[i]) if i < len(matrix) else 0
        acc = (correct / actual * 100) if actual > 0 else None
        per_class_accuracy.append({
            'class': class_labels[i] if i < len(class_labels) else f"Class {i}",
            'accuracy': acc,
            'correct': correct,
            'total': actual,
        })
    
    # Calculate overall metrics
    n_rows = len(matrix) if matrix else 0
    n_cols = len(matrix[0]) if matrix and n_rows > 0 else 0

    # Count correct predictions (diagonal elements) and total samples
    total_correct = 0
    total_samples = 0
    for i in range(min(n_rows, n_cols)):
        if i < n_rows and i < len(matrix[i]) if matrix else False:
            val = matrix[i][i]
            if isinstance(val, (int, float)):
                total_correct += val
        if i < n_rows and i < len(matrix) if matrix else False:
            row_sum = sum(matrix[i]) if matrix and i < len(matrix) else 0
            total_samples += row_sum if isinstance(row_sum, (int, float)) else 0

    overall_accuracy = (total_correct / total_samples * 100) if total_samples > 0 else None
    incorrect_count = total_samples - total_correct if total_samples else None
    overall_accuracy = (total_correct / total_samples * 100) if total_samples > 0 else None
    incorrect_count = total_samples - total_correct if total_samples else None
    
    # Normalized matrix (percentages)
    normalized = []
    for i in range(len(matrix)):
        row_normalized = []
        row_total = sum(matrix[i]) if matrix and i < len(matrix) else 1
        for j in range(len(matrix[i]) if matrix else 0):
            val = matrix[i][j] if matrix and j < len(matrix[i]) else 0
            row_normalized.append((val / row_total * 100) if row_total > 0 else 0)
        normalized.append(row_normalized)
    
    return {
        'file_type': 'confusion_matrix',
        'class_labels': class_labels,
        'matrix': matrix,
        'raw_matrix': matrix,  # Keep raw for reference
        'normalized_matrix': normalized,
        ' per_class_accuracy': per_class_accuracy,
        'overall_accuracy': overall_accuracy,
        'total_samples': total_samples,
        'correct_predictions': total_correct,
        'incorrect_predictions': incorrect_count,
        'row_total': actual_total,  # Sum of all actual
        'col_total': sum(predicted_totals) if predicted_totals else None,
    }


def parse_misclassified_images(metadata: Dict, data_rows: List[List[str]]) -> Dict[str, Any]:
    """Parse misclassified images CSV data.
    
    Expected columns: image_path, true_label, predicted_label, confidence, etc.
    """
    headers = metadata.get('headers', [])
    data_rows = metadata.get('data_rows', [])
    
    # Column mapping
    col_mapping = _map_csv_columns(headers, [
        'image_path', 'true_label', 'predicted_label', 'confidence'
    ])
    
    misclassified = []
    for row in data_rows:
        try:
            image_path = row[col_mapping['image_path']] if col_mapping['image_path'] is not None else None
            true_label = row[col_mapping['true_label']] if col_mapping['true_label'] is not None else None
            predicted_label = row[col_mapping['predicted_label']] if col_mapping['predicted_label'] is not None else None
            confidence = _safe_float(row[col_mapping['confidence']]) if col_mapping['confidence'] is not None else None
            
            if not image_path or not true_label or not predicted_label:
                continue
            
            misclassified.append({
                'image_path': image_path,
                'true_label': true_label,
                'predicted_label': predicted_label,
                'confidence': confidence,
                'correct': true_label.strip().lower() == predicted_label.strip().lower() if true_label and predicted_label else None,
            })
        except (ValueError, IndexError):
            continue
    
    # Analysis
    total = len(misclassified)
    correct_count = sum(1 for m in misclassified if m['correct'])
    incorrect_count = total - correct_count
    
    # Confidence distribution
    confidences = [m['confidence'] for m in misclassified if m['confidence'] is not None]
    avg_confidence = sum(confidences) / len(confidences) if confidences else None
    
    # Per-class error analysis
    class_errors = {}
    for m in misclassified:
        true = m['true_label']
        pred = m['predicted_label']
        key = f"{true} → {pred}"
        class_errors[key] = class_errors.get(key, 0) + 1
    
    # Most confused pairs
    most_confused = sorted(class_errors.items(), key=lambda x: x[1], reverse=True)[:5]
    
    return {
        'file_type': 'misclassified_images',
        'total_misclassified': total,
        'correct_predictions': correct_count,  # Note: these are actually misclassified
        'incorrect_predictions': incorrect_count,
        'entries': misclassified,
        'avg_confidence': avg_confidence,
        'most_confused_pairs': most_confused,
        'class_error_breakdown': class_errors,
    }


def parse_json_research(file_content: bytes) -> Dict[str, Any]:
    """Parse JSON research data."""
    try:
        data = json.loads(file_content.decode('utf-8'))
    except Exception as e:
        return {'file_type': 'json_error', 'error': str(e)}
    
    # Try to detect common research JSON structures
    if 'epochs' in data or 'history' in data:
        return parse_training_history_generic(data)
    elif 'precision' in data or 'recall' in data:
        return parse_classification_report_generic(data)
    elif 'matrix' in data or 'confusion' in data:
        return parse_confusion_matrix_generic(data)
    else:
        return {
            'file_type': 'json',
            'data': data,
            'keys': list(data.keys()) if isinstance(data, dict) else ['array'],
        }


def parse_training_history_generic(data: Dict) -> Dict[str, Any]:
    """Generic training history parser for JSON."""
    return {'file_type': 'training_history_json', 'data': data}


def parse_classification_report_generic(data: Dict) -> Dict[str, Any]:
    """Generic classification report parser for JSON."""
    return {'file_type': 'classification_report_json', 'data': data}


def parse_confusion_matrix_generic(data: Dict) -> Dict[str, Any]:
    """Generic confusion matrix parser for JSON."""
    return {'file_type': 'confusion_matrix_json', 'data': data}


def format_file_size(bytes_size: int) -> str:
    """Format file size in human-readable form."""
    if bytes_size < 1024:
        return f"{bytes_size} B"
    elif bytes_size < 1024 * 1024:
        return f"{bytes_size / 1024:.1f} KB"
    else:
        return f"{bytes_size / (1024 * 1024):.2f} MB"