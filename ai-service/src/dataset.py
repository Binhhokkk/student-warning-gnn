import pandas as pd
import torch
from torch_geometric.data import Data

def load_and_process_lms_data(info_path, vle_path):
    print("⏳ Đang đọc dữ liệu OULAD từ CSV...")
    df_info = pd.read_csv(info_path)
    df_vle = pd.read_csv(vle_path)

    # 1. Tổng hợp lượt click tương tác LMS của từng sinh viên
    vle_summary = df_vle.groupby('id_student').agg(
        total_clicks=('sum_click', 'sum'),
        mean_clicks=('sum_click', 'mean'),
        active_days=('date', 'nunique')
    ).reset_index()

    # Kết hợp bảng sinh viên và tương tác LMS
    df = pd.merge(df_info, vle_summary, on='id_student', how='left').fillna(0)

    # 2. Ma trận Đặc trưng (Node Features X)
    features = ['total_clicks', 'mean_clicks', 'active_days']
    # Chuẩn hóa Z-score cho đặc trưng
    x_tensor = torch.tensor(df[features].values, dtype=torch.float)
    x_tensor = (x_tensor - x_tensor.mean(dim=0)) / (x_tensor.std(dim=0) + 1e-6)

    # 3. Nhãn Y (1: Withdrawn/Fail - Cảnh báo, 0: Pass/Distinction - An toàn)
    df['target'] = df['final_result'].apply(lambda res: 1 if res in ['Withdrawn', 'Fail'] else 0)
    y_tensor = torch.tensor(df['target'].values, dtype=torch.long)

    # 4. Xây dựng Cạnh Đồ thị (Edge Index)
    # Kết nối các sinh viên cùng khóa học (Code Module + Presentation)
    edges = []
    groups = df.groupby(['code_module', 'code_presentation']).indices
    for group_indices in groups.values():
        # Giới hạn mỗi sinh viên liên kết với tối đa 3 sinh viên cùng lớp để tiết kiệm RAM
        for i in range(len(group_indices)):
            for j in range(i + 1, min(i + 4, len(group_indices))):
                edges.append([group_indices[i], group_indices[j]])
                edges.append([group_indices[j], group_indices[i]])

    edge_index = torch.tensor(edges, dtype=torch.long).t().contiguous()

    # 5. Phân chia Train / Test Mask (80% Train, 20% Test)
    num_nodes = len(df)
    perm = torch.randperm(num_nodes)
    train_mask = torch.zeros(num_nodes, dtype=torch.bool)
    test_mask = torch.zeros(num_nodes, dtype=torch.bool)
    
    train_mask[perm[:int(num_nodes * 0.8)]] = True
    test_mask[perm[int(num_nodes * 0.8):]] = True

    data = Data(x=x_tensor, edge_index=edge_index, y=y_tensor, train_mask=train_mask, test_mask=test_mask)
    return data