-- 初始化数据库表结构

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  thumbnail TEXT
);

CREATE TABLE IF NOT EXISTS device_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  default_port_count INTEGER NOT NULL DEFAULT 1,
  icon_path TEXT NOT NULL,
  width INTEGER NOT NULL DEFAULT 120,
  height INTEGER NOT NULL DEFAULT 60
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type_id TEXT NOT NULL REFERENCES device_types(id),
  name TEXT NOT NULL,
  x REAL NOT NULL DEFAULT 0,
  y REAL NOT NULL DEFAULT 0,
  ports TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS connections (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  source_port_id TEXT NOT NULL,
  target_port_id TEXT NOT NULL,
  cable_type TEXT NOT NULL DEFAULT 'cat6',
  label TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_devices_project ON devices(project_id);
CREATE INDEX IF NOT EXISTS idx_connections_project ON connections(project_id);

-- 预置设备类型
INSERT OR IGNORE INTO device_types (id, name, category, default_port_count, icon_path, width, height) VALUES
  ('switch', '交换机', '网络设备', 24, 'switch', 160, 80),
  ('router', '路由器', '网络设备', 4, 'router', 140, 70),
  ('server', '服务器', '计算设备', 2, 'server', 100, 80),
  ('firewall', '防火墙', '安全设备', 4, 'firewall', 140, 70),
  ('patch-panel', '配线架', '布线设备', 48, 'patch-panel', 180, 60),
  ('fiber-converter', '光纤收发器', '布线设备', 2, 'fiber-converter', 100, 50),
  ('terminal', '终端设备', '终端', 1, 'terminal', 90, 70),
  ('ap', '无线AP', '网络设备', 1, 'ap', 80, 80);
