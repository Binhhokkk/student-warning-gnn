"""
Bước 1 trong Kế hoạch: Đánh giá mô hình AI dự đoán nguy cơ học vụ.
Dùng Stratified K-Fold Cross-Validation trực tiếp trên OULAD dataset thực tế
để tránh data leakage và đảm bảo tính chính xác của số liệu.

Chạy: cd ai-service && python -m src.eval_models
"""
import os
import sys
import json
import joblib
import pandas as pd
import numpy as np

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.metrics import make_scorer

FEATURE_COLS = ['total_clicks', 'mean_clicks', 'active_days', 'avg_score', 'assessments_completed']

def load_oulad_features(info_path, vle_path, assess_path):
    """Trích xuất đặc trưng từ OULAD dataset thực"""
    df_info = pd.read_csv(info_path)
    df_vle = pd.read_csv(vle_path, usecols=['id_student', 'sum_click', 'date'])
    df_assess = pd.read_csv(assess_path, usecols=['id_student', 'score'])

    vle_summary = df_vle.groupby('id_student').agg(
        total_clicks=('sum_click', 'sum'),
        mean_clicks=('sum_click', 'mean'),
        active_days=('date', 'nunique')
    ).reset_index()

    assess_summary = df_assess.groupby('id_student').agg(
        avg_score=('score', 'mean'),
        assessments_completed=('score', 'count')
    ).reset_index()

    df = pd.merge(df_info, vle_summary, on='id_student', how='left')
    df = pd.merge(df, assess_summary, on='id_student', how='left').fillna(0)
    df['target'] = df['final_result'].apply(lambda r: 1 if r in ['Withdrawn', 'Fail'] else 0)
    return df[FEATURE_COLS], df['target']

def evaluate_models():
    print("=" * 60)
    print("KIỂM TRA & ĐÁNH GIÁ MÔ HÌNH AI DỰ ĐOÁN NGUY CƠ HỌC VỤ")
    print("Phương pháp: Stratified 5-Fold Cross-Validation trên OULAD dataset thực tế")
    print("=" * 60)

    xgb_path = "models/xgboost_model.pkl"
    rf_path = "models/rf_model.pkl"

    if not os.path.exists(xgb_path) or not os.path.exists(rf_path):
        print("Lỗi: Không tìm thấy file mô hình trong thư mục models/!")
        return False

    xgb_model = joblib.load(xgb_path)
    rf_model = joblib.load(rf_path)
    print("✓ Đã nạp thành công mô hình XGBoost và Random Forest.")

    # Nạp dữ liệu thực
    info_file = "data/raw/studentInfo.csv"
    vle_file = "data/raw/studentVle.csv"
    assess_file = "data/raw/studentAssessment.csv"

    use_real_data = all(os.path.exists(f) for f in [info_file, vle_file, assess_file])

    if use_real_data:
        print("⏳ Đang nạp OULAD dataset thực tế...")
        X, y = load_oulad_features(info_file, vle_file, assess_file)
        print(f"✓ Dataset: {len(X):,} mẫu | {y.sum():,} nguy cơ ({y.mean()*100:.1f}%) | {(y==0).sum():,} an toàn")
        print(f"✓ Đặc trưng: {FEATURE_COLS}")
    else:
        print("⚠ Không tìm thấy OULAD data. Dùng hold-out từ dữ liệu mô phỏng.")
        # Fallback synthetic (giữ lại cho trường hợp không có OULAD)
        np.random.seed(42)
        n = 2000
        n_risk = 800
        n_safe = 1200
        X = pd.DataFrame({
            'total_clicks': np.concatenate([
                np.random.gamma(2, 15, n_risk),
                np.random.gamma(5, 40, n_safe)
            ]),
            'mean_clicks': np.concatenate([
                np.random.uniform(0.5, 3.5, n_risk),
                np.random.uniform(3.0, 12.0, n_safe)
            ]),
            'active_days': np.concatenate([
                np.random.randint(1, 10, n_risk).astype(float),
                np.random.randint(12, 45, n_safe).astype(float)
            ]),
            'avg_score': np.concatenate([
                np.random.normal(38, 12, n_risk).clip(0, 70),
                np.random.normal(76, 10, n_safe).clip(50, 100)
            ]),
            'assessments_completed': np.concatenate([
                np.random.randint(0, 3, n_risk).astype(float),
                np.random.randint(2, 6, n_safe).astype(float)
            ])
        })
        y = np.array([1] * n_risk + [0] * n_safe)
        print(f"✓ Synthetic dataset: {n} mẫu ({n_risk} nguy cơ, {n_safe} an toàn)")

    # Cross-validation 5-fold
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    scoring = {
        'precision': make_scorer(precision_score, zero_division=0),
        'recall': make_scorer(recall_score, zero_division=0),
        'f1': make_scorer(f1_score, zero_division=0),
        'roc_auc': make_scorer(roc_auc_score, needs_proba=True)
    }

    results = {}
    for name, model in [("XGBoost", xgb_model), ("Random Forest", rf_model)]:
        print(f"\n--- Cross-Validating {name} (5-Fold Stratified) ---")
        cv_res = cross_validate(model, X, y, cv=cv, scoring=scoring, n_jobs=-1)

        p = float(np.mean(cv_res['test_precision']))
        r = float(np.mean(cv_res['test_recall']))
        f1 = float(np.mean(cv_res['test_f1']))
        auc = float(np.mean(cv_res['test_roc_auc']))

        # Confusion matrix từ 1 lần split đại diện
        X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
        preds = model.predict(X_te)
        cm = confusion_matrix(y_te, preds)
        cm_list = cm.tolist()

        results[name] = {
            "precision": round(p, 4),
            "recall": round(r, 4),
            "f1": round(f1, 4),
            "roc_auc": round(auc, 4),
            "precision_std": round(float(np.std(cv_res['test_precision'])), 4),
            "f1_std": round(float(np.std(cv_res['test_f1'])), 4),
            "confusion_matrix": cm_list,
            "data_source": "OULAD real data (5-fold CV)" if use_real_data else "Synthetic data (5-fold CV)"
        }

        print(f"  Precision : {p*100:.2f}% ± {np.std(cv_res['test_precision'])*100:.2f}%")
        print(f"  Recall    : {r*100:.2f}% ± {np.std(cv_res['test_recall'])*100:.2f}%")
        print(f"  F1-Score  : {f1*100:.2f}% ± {np.std(cv_res['test_f1'])*100:.2f}%")
        print(f"  ROC-AUC   : {auc*100:.2f}% ± {np.std(cv_res['test_roc_auc'])*100:.2f}%")
        print(classification_report(y_te, preds, target_names=['An toàn (0)', 'Nguy cơ (1)']))

    # Lưu báo cáo
    eval_path = "models/model_evaluation_report.json"
    with open(eval_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"\n✓ Đã lưu báo cáo kiểm định mô hình tại: {eval_path}")
    print("=" * 60)
    return True

if __name__ == "__main__":
    evaluate_models()
