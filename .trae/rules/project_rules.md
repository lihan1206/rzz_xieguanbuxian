# 携观布线图自动生成软件 - 项目规则

## 项目概述
携观布线图自动生成软件，面向网络/弱电工程人员的轻量级Web工具，输入设备和连接关系后自动生成可视化布线图并支持导出。

## 代码规范

### 命名规范
- 组件文件使用PascalCase：DevicePanel.tsx
- 工具函数使用camelCase：calculateLayout.ts
- 常量使用UPPER_SNAKE_CASE
- CSS类名使用Tailwind工具类，自定义类使用kebab-case

### 注释规范
- 仅在核心功能点添加注释
- 注释说明"为什么"而非"做什么"
- 不使用标准化注释模板
- 严禁使用 TODO、FIXME、HACK 等标记
- 严禁出现"模拟"、"测试"、"Mock"等字样

### 代码风格
- 不过度设计，不过度抽象
- 组件控制在200行以内，超出则拆分
- 使用TypeScript严格模式
- 优先使用已有工具函数，避免重复代码

### 数据规范
- 项目中不包含任何模拟数据或测试数据
- 测试代码放在独立的test目录中，不作为交付内容
- 数据库初始数据仅包含设备类型定义等基础配置

### 安全规范
- 不暴露或记录密钥和敏感信息
- 不提交密钥到代码仓库

### UI规范
- 不使用emoji图标，使用lucide-react图标库或自定义SVG
- 界面风格匹配网络/弱电工程行业：工业风、专业感
- 配色以深蓝/深灰为主色调，搭配青色/橙色点缀
- 字体清晰易读，适合技术文档场景

### 版权规范
- 登录页面仅显示软件名称
- 不包含任何第三方版权标识
- 不使用任何开源项目原始代码片段
- 所有代码必须自行编写

## 技术栈
- 前端：React 18 + TypeScript + Tailwind CSS + Vite
- 状态管理：Zustand
- 图形渲染：SVG（自研布局引擎）
- 后端：Express + TypeScript
- 数据库：SQLite（better-sqlite3）
- 图标：lucide-react

## 项目结构
```
src/          - 前端源码
  components/ - UI组件
  pages/      - 页面
  hooks/      - 自定义Hooks
  utils/      - 工具函数
  store/      - Zustand状态管理
api/          - 后端源码
shared/       - 前后端共享类型
migrations/   - 数据库迁移
test/         - 测试代码（不作为交付内容）
```
