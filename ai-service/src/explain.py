import numpy as np
import pandas as pd
import xgboost as xgb_lib

FEATURE_NAMES = ['total_clicks', 'mean_clicks', 'active_days', 'avg_score', 'assessments_completed']

FEATURE_LABELS = {
    'total_clicks': 'Tổng lượt click tương tác LMS',
    'mean_clicks': 'Lượt click trung bình/ngày',
    'active_days': 'Số ngày hoạt động trên hệ thống',
    'avg_score': 'Điểm trung bình các bài kiểm tra',
    'assessments_completed': 'Số lượng bài kiểm tra đã hoàn thành'
}

SAFE_THRESHOLDS = {
    'total_clicks': 150.0,
    'mean_clicks': 5.0,
    'active_days': 20.0,
    'avg_score': 60.0,
    'assessments_completed': 4.0
}

def explain_prediction(model, algo_name: str, input_df: pd.DataFrame, risk_score: float):
    """
    Trích xuất giải thích SHAP và các yếu tố ảnh hưởng chính đến nguy cơ học vụ.
    """
    feature_contributions = []

    if algo_name.lower() == "xgboost":
        try:
            booster = model.get_booster()
            dmat = xgb_lib.DMatrix(input_df[FEATURE_NAMES])
            # Native TreeSHAP từ C++ booster
            contribs = booster.predict(dmat, pred_contribs=True)[0]
            # 5 features đầu tiên, phần tử cuối là bias
            shap_vals = contribs[:-1]

            for feat, val, s_val in zip(FEATURE_NAMES, input_df.iloc[0], shap_vals):
                impact = "TĂNG NGUY CƠ" if s_val > 0.05 else ("GIẢM NGUY CƠ (TÍCH CỰC)" if s_val < -0.05 else "TRUNG TÍNH")
                feature_contributions.append({
                    "feature": feat,
                    "label": FEATURE_LABELS[feat],
                    "value": float(val),
                    "shap_value": round(float(s_val), 4),
                    "impact": impact,
                    "description": generate_feature_feedback(feat, float(val), float(s_val))
                })
        except Exception as e:
            feature_contributions = _fallback_explanation(input_df, model)
    else:
        # Random Forest: Sử dụng Global Feature Importance kết hợp độ lệch ngưỡng
        feature_contributions = _fallback_explanation(input_df, model)

    # Sắp xếp các yếu tố rủi ro theo mức độ nguy hại giảm dần
    feature_contributions.sort(key=lambda x: x["shap_value"], reverse=True)

    # Phân loại mức độ nguy cơ 3 cấp độ theo quy trình
    if risk_score >= 0.65:
        risk_level = "Cao"
        risk_level_code = "HIGH"
        status = "NGUY CƠ CAO (CẢNH BÁO ĐỎ)"
        summary = "Sinh viên có nguy cơ trượt môn hoặc bỏ học rất cao. Cần kích hoạt quy trình can thiệp khẩn cấp!"
    elif risk_score >= 0.35:
        risk_level = "Trung bình"
        risk_level_code = "MEDIUM"
        status = "NGUY CƠ TRUNG BÌNH (CẦN LƯU Ý)"
        summary = "Sinh viên có dấu hiệu sa sút về tiến độ hoặc kết quả kiểm tra. Cần đôn đốc nhắc nhở học vụ."
    else:
        risk_level = "Thấp"
        risk_level_code = "LOW"
        status = "AN TOÀN (TIẾN ĐỘ TỐT)"
        summary = "Sinh viên duy trì tương tác tốt và điểm số ổn định. Khuyến khích tiếp tục phát huy."

    return {
        "risk_level": risk_level,
        "risk_level_code": risk_level_code,
        "status": status,
        "summary": summary,
        "factors": feature_contributions
    }

def generate_feature_feedback(feat: str, val: float, shap_val: float) -> str:
    """Tạo lời giải thích trực quan bằng tiếng Việt cho từng đặc trưng"""
    if feat == 'assessments_completed':
        if val <= 1:
            return f"Mới hoàn thành {int(val)} bài kiểm tra (quá ít, có nguy cơ thiếu cột điểm học phần)."
        elif val < 4:
            return f"Đã hoàn thành {int(val)} bài kiểm tra, cần theo dõi tiến độ nộp các bài còn lại."
        else:
            return f"Đã hoàn thành {int(val)} bài kiểm tra đầy đủ."

    elif feat == 'avg_score':
        if val < 40:
            return f"Điểm trung bình hiện tại rất thấp ({val:.1f}/100), nằm trong vùng báo động học lực yếu."
        elif val < 60:
            return f"Điểm trung bình ở mức trung bình yếu ({val:.1f}/100), cần gia cố kiến thức nền."
        else:
            return f"Điểm trung bình đạt mức khá/tốt ({val:.1f}/100), là yếu tố bảo vệ vững chắc."

    elif feat == 'active_days':
        if val <= 5:
            return f"Chỉ hoạt động {int(val)} ngày trên LMS (dấu hiệu bỏ bê việc học trực tuyến)."
        elif val < 15:
            return f"Hoạt động {int(val)} ngày trên LMS (tần suất tương tác còn rời rạc)."
        else:
            return f"Hoạt động thường xuyên với {int(val)} ngày tương tác trên hệ thống."

    elif feat == 'total_clicks':
        if val < 50:
            return f"Tổng lượt click rất thấp ({int(val)} clicks), ít đọc tài liệu và bài giảng."
        else:
            return f"Tương tác tài nguyên LMS tích cực ({int(val)} clicks)."

    elif feat == 'mean_clicks':
        if val < 2.0:
            return f"Tương tác hàng ngày rất ít ({val:.1f} clicks/ngày)."
        else:
            return f"Tương tác trung bình ổn định ({val:.1f} clicks/ngày)."

    return f"Giá trị hiện tại: {val}"

def _fallback_explanation(input_df: pd.DataFrame, model):
    """Phương án dự phòng giải thích dựa trên Feature Importance và độ lệch ngưỡng"""
    importances = getattr(model, 'feature_importances_', [0.2]*5)
    contributions = []
    for feat, val, imp in zip(FEATURE_NAMES, input_df.iloc[0], importances):
        threshold = SAFE_THRESHOLDS[feat]
        gap_ratio = (threshold - val) / threshold
        pseudo_shap = float(gap_ratio * imp * 2.0)
        impact = "TĂNG NGUY CƠ" if pseudo_shap > 0.05 else ("GIẢM NGUY CƠ (TÍCH CỰC)" if pseudo_shap < -0.05 else "TRUNG TÍNH")
        contributions.append({
            "feature": feat,
            "label": FEATURE_LABELS[feat],
            "value": float(val),
            "shap_value": round(pseudo_shap, 4),
            "impact": impact,
            "description": generate_feature_feedback(feat, float(val), pseudo_shap)
        })
    return contributions
