## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        "React应用" --> "Zustand状态管理"
        "Zustand状态管理" --> "SVG渲染引擎"
        "Zustand状态管理" --> "自动布局引擎"
    end
    subgraph "后端层"
        "Express API" --> "项目服务"
        "Express API" --> "设备类型服务"
    end
    subgraph "数据层"
        "项目服务" --> "SQLite数据库"
        "设备类型服务" --> "SQLite数据库"
    end
    "React应用" -->|"HTTP/REST"| "Express API"
```

## 2. 技术说明
- 前端：React@18 + TypeScript + Tailwind CSS + Vite
- 初始化工具：vite-init（react-express-ts模板）
- 状态管理：Zustand
- 图形渲染：原生SVG + 自研布局算法（力导向+层次混合布局）
- 后端：Express@4 + TypeScript（ESM格式）
- 数据库：SQLite（better-sqlite3）
- 图标：lucide-react
- 导出：html-to-image（PNG导出）

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 项目首页，展示项目列表 |
| /editor/:projectId | 布线编辑器，编辑指定项目 |

## 4. API定义

### 4.1 项目相关
```
GET    /api/projects          获取项目列表
POST   /api/projects          创建项目
GET    /api/projects/:id      获取项目详情（含设备和连接数据）
PUT    /api/projects/:id      更新项目（保存设备和连接）
DELETE /api/projects/:id      删除项目
PATCH  /api/projects/:id      重命名项目
```

### 4.2 设备类型
```
GET    /api/device-types      获取所有设备类型定义
```

### 4.3 数据类型定义

```typescript
interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  thumbnail: string | null
}

interface DeviceType {
  id: string
  name: string
  category: string
  defaultPortCount: number
  iconPath: string
  width: number
  height: number
}

interface Device {
  id: string
  projectId: string
  typeId: string
  name: string
  x: number
  y: number
  ports: Port[]
}

interface Port {
  id: string
  deviceId: string
  index: number
  label: string
  side: 'left' | 'right' | 'top' | 'bottom'
}

interface Connection {
  id: string
  projectId: string
  sourcePortId: string
  targetPortId: string
  cableType: 'cat5e' | 'cat6' | 'fiber' | 'coaxial'
  label: string
}

interface ProjectDetail extends Project {
  devices: Device[]
  connections: Connection[]
}
```

## 5. 服务端架构

```mermaid
graph LR
    "Router" --> "Controller"
    "Controller" --> "Service"
    "Service" --> "Repository"
    "Repository" --> "SQLite"
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Project" {
        string id PK
        string name
        string createdAt
        string updatedAt
        string thumbnail
    }
    "DeviceType" {
        string id PK
        string name
        string category
        number defaultPortCount
        string iconPath
        number width
        number height
    }
    "Device" {
        string id PK
        string projectId FK
        string typeId FK
        string name
        number x
        number y
        string ports
    }
    "Connection" {
        string id PK
        string projectId FK
        string sourcePortId
        string targetPortId
        string cableType
        string label
    }
    "Project" ||--o{ "Device" : "contains"
    "Project" ||--o{ "Connection" : "contains"
    "DeviceType" ||--o{ "Device" : "defines"
```

### 6.2 数据定义语言

```sql
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  thumbnail TEXT
);

CREATE TABLE device_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  default_port_count INTEGER NOT NULL DEFAULT 1,
  icon_path TEXT NOT NULL,
  width INTEGER NOT NULL DEFAULT 120,
  height INTEGER NOT NULL DEFAULT 60
);

CREATE TABLE devices (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type_id TEXT NOT NULL REFERENCES device_types(id),
  name TEXT NOT NULL,
  x REAL NOT NULL DEFAULT 0,
  y REAL NOT NULL DEFAULT 0,
  ports TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE connections (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  source_port_id TEXT NOT NULL,
  target_port_id TEXT NOT NULL,
  cable_type TEXT NOT NULL DEFAULT 'cat6',
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_devices_project ON devices(project_id);
CREATE INDEX idx_connections_project ON connections(project_id);
```

## 7. 自动布局算法

采用分层布局策略：
1. 根据连接关系构建设备邻接图
2. 使用拓扑排序确定设备层级
3. 同层设备均匀分布
4. 力导向微调减少连线交叉
5. 端口自动分配到设备最近侧

## 8. 前端核心模块

### 8.1 SVG画布
- 支持缩放（滚轮）和平移（拖拽空白区域）
- 设备节点可拖拽移动
- 端口可点击拖拽建立连接
- 框选多个设备
- 网格背景辅助对齐

### 8.2 状态管理（Zustand Store）
- projectStore：当前项目数据、设备列表、连接列表
- editorStore：画布状态（缩放、平移、选中项）、撤销/重做栈
- uiStore：面板显隐、弹窗状态

### 8.3 导出模块
- 将SVG画布转换为PNG
- 支持选择导出分辨率（1x/2x/3x）
- 支持导出当前视图或全部内容
