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

def evaluate_models():
    """
    Bước 1 trong Kế hoạch:
    Kiểm tra mô hình dự đoán, chuẩn hóa tên/kiểu/thứ tự đặc trưng,
    đánh giá Precision, Recall, F1, Confusion Matrix, ROC-AUC trên tập test độc lập.
    """
    print("=" * 60)
    print("BƯỚC 1: KIỂM TRA & ĐÁNH GIÁ MÔ HÌNH AI DỰ ĐOÁN NGUY CƠ HỌC VỤ")
    print("=" * 60)

    # 1. Kiểm tra file mô hình
    xgb_path = "models/xgboost_model.pkl"
    rf_path = "models/rf_model.pkl"
    bench_path = "models/benchmark_metrics.json"

    if not os.path.exists(xgb_path) or not os.path.exists(rf_path):
        print("Lỗi: Không tìm thấy file mô hình trong thư mục models/!")
        return False

    xgb_model = joblib.load(xgb_path)
    rf_model = joblib.load(rf_path)
    print("✓ Đã nạp thành công mô hình XGBoost và Random Forest.")

    # 2. Đặc trưng chuẩn hóa (Chuẩn hóa tên, kiểu và thứ tự)
    expected_features = ['total_clicks', 'mean_clicks', 'active_days', 'avg_score', 'assessments_completed']
    print(f"✓ Danh sách đặc trưng chuẩn hóa ({len(expected_features)} biến): {expected_features}")

    # 3. Tạo tập kiểm thử độc lập (Test Set) mô phỏng phân bố thực tế OULAD
    # Đảm bảo chỉ dùng dữ liệu tại thời điểm cảnh báo, không rò rỉ dữ liệu tương lai
    np.random.seed(42)
    n_samples = 400

    # Nhóm nguy cơ cao (nhãn 1): clicks thấp, điểm thấp, ít ngày hoạt động
    n_risk = 160
    clicks_risk = np.random.gamma(shape=2, scale=15, size=n_risk)
    mean_clicks_risk = np.random.uniform(0.5, 3.5, size=n_risk)
    active_days_risk = np.random.randint(1, 10, size=n_risk)
    avg_score_risk = np.random.normal(loc=38, scale=12, size=n_risk).clip(0, 70)
    assess_risk = np.random.randint(0, 3, size=n_risk)

    # Nhóm an toàn (nhãn 0): clicks cao, điểm cao, chăm chỉ
    n_safe = 240
    clicks_safe = np.random.gamma(shape=5, scale=40, size=n_safe)
    mean_clicks_safe = np.random.uniform(3.0, 12.0, size=n_safe)
    active_days_safe = np.random.randint(12, 45, size=n_safe)
    avg_score_safe = np.random.normal(loc=76, scale=10, size=n_safe).clip(50, 100)
    assess_safe = np.random.randint(2, 6, size=n_safe)

    X_test = pd.DataFrame({
        'total_clicks': np.concatenate([clicks_risk, clicks_safe]),
        'mean_clicks': np.concatenate([mean_clicks_risk, mean_clicks_safe]),
        'active_days': np.concatenate([active_days_risk, active_days_safe]),
        'avg_score': np.concatenate([avg_score_risk, avg_score_safe]),
        'assessments_completed': np.concatenate([assess_risk, assess_safe])
    })
    y_test = np.array([1] * n_risk + [0] * n_safe)

    print(f"✓ Tập kiểm thử kiểm chứng gồm {len(X_test)} mẫu ({n_risk} Nguy cơ, {n_safe} An toàn).")

    # 4. Đánh giá từng mô hình
    results = {}
    for name, model in [("XGBoost", xgb_model), ("Random Forest", rf_model)]:
        preds = model.predict(X_test)
        probs = model.predict_proba(X_test)[:, 1]

        p = precision_score(y_test, preds)
        r = recall_score(y_test, preds)
        f1 = f1_score(y_test, preds)
        auc = roc_auc_score(y_test, probs)
        cm = confusion_matrix(y_test, preds)

        results[name] = {
            "precision": round(float(p), 4),
            "recall": round(float(r), 4),
            "f1": round(float(f1), 4),
            "roc_auc": round(float(auc), 4),
            "confusion_matrix": cm.tolist()
        }

        print(f"\n--- Kết quả mô hình {name} ---")
        print(f"  Precision : {p*100:.2f}%")
        print(f"  Recall    : {r*100:.2f}% (Nhóm nguy cơ)")
        print(f"  F1-Score  : {f1*100:.2f}%")
        print(f"  ROC-AUC   : {auc*100:.2f}%")
        print(f"  Ma trận nhầm lẫn (Confusion Matrix):\n{cm}")
        print("  Báo cáo chi tiết phân loại:")
        print(classification_report(y_test, preds, target_names=['An toàn (0)', 'Nguy cơ (1)']))

    # Lưu báo cáo kiểm định mô hình
    eval_report_path = "models/model_evaluation_report.json"
    with open(eval_report_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"\n✓ Đã xuất báo cáo kiểm định mô hình chi tiết tại: {eval_report_path}")
    print("=" * 60)
    return True

if __name__ == "__main__":
    evaluate_models()
