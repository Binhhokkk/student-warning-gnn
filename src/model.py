import torch
import torch.nn.functional as F
from torch_geometric.nn import GATConv

class AcademicEarlyWarningGNN(torch.nn.Module):
    def __init__(self, in_features, hidden_dim, num_classes=2):
        super(AcademicEarlyWarningGNN, self).__init__()
        # Lớp GAT 1: Học đặc trưng tương tác LMS và chú ý tới mối liên kết nhóm bạn/lớp
        self.conv1 = GATConv(in_features, hidden_dim, heads=2, concat=True)
        # Lớp GAT 2: Phân loại nhị phân (0: An toàn, 1: Nguy cơ cảnh báo học vụ)
        self.conv2 = GATConv(hidden_dim * 2, num_classes, heads=1, concat=False)

    def forward(self, x, edge_index):
        x = self.conv1(x, edge_index)
        x = F.elu(x)
        x = F.dropout(x, p=0.3, training=self.training)
        x = self.conv2(x, edge_index)
        return x