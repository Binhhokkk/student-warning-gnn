import os
import sys
import joblib
import pandas as pd
import numpy as np

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
from xgboost import XGBClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split

def load_rich_features(info_path, vle_path, assess_path):
    print("⏳ Đang nạp & trích xuất đặc trưng chuyên sâu (LMS + Điểm số)...")
    df_info = pd.read_csv(info_path)
    df_vle = pd.read_csv(vle_path)
    df_assess = pd.read_csv(assess_path)

    # 1. Trích xuất tương tác LMS
    vle_summary = df_vle.groupby('id_student').agg(
        total_clicks=('sum_click', 'sum'),
        mean_clicks=('sum_click', 'mean'),
        active_days=('date', 'nunique')
    ).reset_index()

    # 2. Trích xuất Điểm số trung bình bài kiểm tra
    assess_summary = df_assess.groupby('id_student').agg(
        avg_score=('score', 'mean'),
        assessments_completed=('score', 'count')
    ).reset_index()

    # Merge toàn bộ dữ liệu
    df = pd.merge(df_info, vle_summary, on='id_student', how='left')
    df = pd.merge(df, assess_summary, on='id_student', how='left').fillna(0)

    # Nhãn Y: 1 (Withdrawn/Fail - Cảnh báo), 0 (Pass/Distinction - An toàn)
    df['target'] = df['final_result'].apply(lambda res: 1 if res in ['Withdrawn', 'Fail'] else 0)

    features = ['total_clicks', 'mean_clicks', 'active_days', 'avg_score', 'assessments_completed']
    X = df[features]
    y = df['target']
    
    return train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

def train_and_compare():
    info_file = "data/raw/studentInfo.csv"
    vle_file = "data/raw/studentVle.csv"
    assess_file = "data/raw/studentAssessment.csv"
    
    X_train, X_test, y_train, y_test = load_rich_features(info_file, vle_file, assess_file)
    os.makedirs("models", exist_ok=True)

    # Cân bằng trọng số lớp (scale_pos_weight) cho XGBoost
    ratio = float(np.sum(y_train == 0)) / np.sum(y_train == 1)

    # 1. XGBoost nâng cấp
    print("\n🚀 [1/2] Huấn luyện XGBoost (Cân bằng trọng số nhãn)...")
    xgb_model = XGBClassifier(
        n_estimators=150,
        learning_rate=0.03,
        max_depth=6,
        scale_pos_weight=ratio, # Xử lý mất cân bằng nhãn
        random_state=42,
        eval_metric='logloss'
    )
    xgb_model.fit(X_train, y_train)

    # 2. Random Forest nâng cấp
    print("🚀 [2/2] Huấn luyện Random Forest (Class Weight Balanced)...")
    rf_model = RandomForestClassifier(
        n_estimators=150,
        max_depth=10,
        class_weight='balanced', # Xử lý mất cân bằng nhãn
        random_state=42
    )
    rf_model.fit(X_train, y_train)

    # Lưu mô hình
    joblib.dump(xgb_model, "models/xgboost_model.pkl")
    joblib.dump(rf_model, "models/rf_model.pkl")
    print("\n✅ Đã nâng cấp và lưu 2 mô hình mới vào models/!")

if __name__ == "__main__":
    train_and_compare()