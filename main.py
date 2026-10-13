import os
import sys
import torch
import torch.nn as nn

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
from sklearn.metrics import classification_report, f1_score
from src.model import AcademicEarlyWarningGNN
from src.dataset import load_and_process_lms_data

def main():
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"🚀 Đang khởi chạy mô hình trên thiết bị: {device}")

    # Nạp dữ liệu thực tế từ đường dẫn CSV
    info_file = "data/raw/studentInfo.csv"
    vle_file = "data/raw/studentVle.csv"
    
    try:
        data = load_and_process_lms_data(info_file, vle_file).to(device)
        print(f"✅ Đã nạp thành công Đồ thị gồm {data.num_nodes} Sinh viên và {data.num_edges} Cạnh liên kết!")
    except FileNotFoundError:
        print("⚠️ Chưa tìm thấy file CSV thực tế trong data/raw/. Hãy kiểm tra lại thư mục!")
        return

    # Khởi tạo mô hình
    model = AcademicEarlyWarningGNN(in_features=data.num_node_features, hidden_dim=32, num_classes=2).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=0.01, weight_decay=5e-4)
    criterion = nn.CrossEntropyLoss()

    # Training Loop
    model.train()
    print("\n--- BẮT ĐẦU HUẤN LUYỆN TRÊN DỮ LIỆU THỰC TẾ ---")
    for epoch in range(1, 101):
        optimizer.zero_grad()
        out = model(data.x, data.edge_index)
        loss = criterion(out[data.train_mask], data.y[data.train_mask])
        loss.backward()
        optimizer.step()

        if epoch % 20 == 0:
            print(f"Epoch {epoch:03d} | Loss: {loss.item():.4f}")

    # Đánh giá kết quả trên tập Test
    model.eval()
    with torch.no_grad():
        logits = model(data.x, data.edge_index)
        preds = logits.argmax(dim=-1)
        
        y_true = data.y[data.test_mask].cpu()
        y_pred = preds[data.test_mask].cpu()
        
        test_f1 = f1_score(y_true, y_pred, average='weighted')
        print(f"\n✅ F1-Score trên tập Test: {test_f1:.4f}\n")
        print("Chi tiết đánh giá phân loại:")
        print(classification_report(y_true, y_pred, target_names=['An toàn (0)', 'Cảnh báo (1)']))

    # Lưu trọng số mô hình vào thư mục models/
    os.makedirs("models", exist_ok=True)
    model_save_path = "models/gnn_model.pt"
    torch.save(model.state_dict(), model_save_path)
    print(f"💾 Đã lưu mô hình thành công tại: {model_save_path}")

if __name__ == "__main__":
    main()