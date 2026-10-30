import os
import json
import joblib
import pandas as pd
from typing import Dict, Any

MODELS: Dict[str, Any] = {}
BENCHMARK_DATA: Dict[str, Any] = {}

def load_models(base_dir: str = ".") -> None:
    """Nạp trọng số mô hình đã huấn luyện (models/)"""
    global MODELS, BENCHMARK_DATA
    models_path = os.path.join(base_dir, "models")
    xgb_file = os.path.join(models_path, "xgboost_model.pkl")
    rf_file = os.path.join(models_path, "rf_model.pkl")
    bench_file = os.path.join(models_path, "benchmark_metrics.json")

    try:
        if os.path.exists(xgb_file):
            MODELS["xgboost"] = joblib.load(xgb_file)
        if os.path.exists(rf_file):
            MODELS["random_forest"] = joblib.load(rf_file)
        print("✓ Nạp thành công các mô hình AI từ", models_path)
    except Exception as e:
        print(f"Lỗi nạp mô hình: {e}")

    try:
        if os.path.exists(bench_file):
            with open(bench_file, "r", encoding="utf-8") as f:
                BENCHMARK_DATA = json.load(f)
    except Exception as e:
        print(f"Lỗi nạp benchmark: {e}")

def get_available_models() -> list[str]:
    return list(MODELS.keys())

def predict_single(algo: str, features_dict: Dict[str, float]) -> float:
    """Chạy suy luận xác suất nguy cơ từ mô hình học máy"""
    algo_key = algo.lower().replace(" ", "_")
    if algo_key not in MODELS:
        raise ValueError(f"Thuật toán '{algo}' không khả dụng. Chọn: {get_available_models()}")
    
    model = MODELS[algo_key]
    df = pd.DataFrame([features_dict])
    probs = model.predict_proba(df)[0]
    return float(probs[1])
