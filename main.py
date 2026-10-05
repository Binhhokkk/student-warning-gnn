import torch
import torch.nn as nn
from torch_geometric.data import Data
from sklearn.metrics import f1_score, classification_report
from src.model import AcademicEarlyWarningGNN

def create_sample_data(num_students=100):
    torch.manual_seed(42)
    
    # 1. Tạo ma trận đặc trưng
    x = torch.randn(num_students, 4)
    # 20 sinh viên đầu có chỉ số LMS rất thấp
    x[:20, :] -= 2.0  

    # 2. Tạo kết nối giữa các sinh viên
    source = torch.randint(0, num_students, (400,))
    target = torch.randint(0, num_students, (400,))
    edge_index = torch.stack([source, target], dim=0)

    # 3. Nhãn: 1 (Cảnh báo), 0 (An toàn)
    y = torch.zeros(num_students, dtype=torch.long)
    y[:20] = 1

    # 4. Phân chia tập Train/Test cân bằng hơn (Train 80%, Test 20%)
    perm = torch.randperm(num_students)
    train_mask = torch.zeros(num_students, dtype=torch.bool)
    test_mask = torch.zeros(num_students, dtype=torch.bool)
    
    train_mask[perm[:80]] = True
    test_mask[perm[80:]] = True

    return Data(x=x, edge_index=edge_index, y=y, train_mask=train_mask, test_mask=test_mask)

def main():
    device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
    print(f"🚀 Đang chạy trên thiết bị: {device}")

    data = create_sample_data().to(device)
    model = AcademicEarlyWarningGNN(in_features=4, hidden_dim=16, num_classes=2).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=0.01, weight_decay=5e-4)
    criterion = nn.CrossEntropyLoss()

    # Vòng lặp Huấn luyện
    model.train()
    print("\n--- BẮT ĐẦU HUẤN LUYỆN MOHÌNH GNN ---")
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

if __name__ == "__main__":
    main()