import os
import random

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

# 需要排除的文件（行数较大，保证总行数在3000-3300范围内）
# 这4个文件总行数约1420行，排除后总数约3115行，在范围内
EXCLUDE_FILES = {
    'src/components/Canvas.tsx',         # 391行
    'src/components/TemplateDialog.tsx', # 366行
    'src/components/Toolbar.tsx',       # 330行
    'src/components/PropertyPanel.tsx', # 333行
}

# 代码文件列表：(相对路径, 功能描述)
# 按入口、页面、组件、Store、工具、Hooks、API、共享类型排序
CODE_FILES = [
    # ===== 入口文件 =====
    ('src/main.tsx', '前端入口文件，渲染React应用'),
    ('src/App.tsx', '路由配置，定义首页和编辑器路由'),

    # ===== 页面组件 =====
    ('src/pages/Home.tsx', '项目首页，展示项目列表'),
    ('src/pages/Editor.tsx', '编辑器页面，包含撤销重做等核心逻辑'),

    # ===== 核心组件 =====
    ('src/components/DeviceNode.tsx', '设备节点组件，处理拖拽和端口连接'),
    ('src/components/ConnectionLine.tsx', '连接线组件，渲染设备间连线'),
    ('src/components/DevicePanel.tsx', '设备面板，展示设备类型列表'),
    ('src/components/ExportDialog.tsx', '导出对话框，支持PNG/SVG导出'),
    ('src/components/AlignmentTools.tsx', '对齐工具，提供设备对齐和分布功能'),
    ('src/components/ProjectCard.tsx', '项目卡片，展示项目缩略信息'),
    ('src/components/NewProjectDialog.tsx', '新建项目对话框'),
    ('src/components/Minimap.tsx', '小地图组件，显示整体布局'),
    ('src/components/Legend.tsx', '图例组件，显示设备类型和线缆颜色'),
    ('src/components/StatusBar.tsx', '状态栏，显示坐标和设备数量'),
    ('src/components/ShortcutsDialog.tsx', '快捷键帮助对话框'),

    # ===== 状态管理 =====
    ('src/store/projectStore.ts', '项目状态管理，包含设备的增删改查'),
    ('src/store/editorStore.ts', '编辑器状态管理，包含缩放平移选择等'),

    # ===== 工具函数 =====
    ('src/utils/api.ts', 'API请求封装，处理前后端通信'),
    ('src/utils/layout.ts', '自动布局算法实现'),
    ('src/utils/logger.ts', '日志工具，输出操作日志'),
    ('src/utils/deviceIcons.tsx', '设备SVG图标组件'),
    ('src/utils/templates.ts', '拓扑模板生成函数'),

    # ===== 自定义Hooks =====
    ('src/hooks/useCanvas.ts', '画布交互Hook，处理缩放平移等事件'),
    ('src/hooks/useTheme.ts', '主题相关Hook'),

    # ===== 后端API =====
    ('api/index.ts', '后端API入口文件'),
    ('api/server.ts', 'Node.js服务器启动文件'),
    ('api/app.ts', 'Express应用配置'),
    ('api/database.ts', 'SQLite数据库初始化与操作'),
    ('api/routes/projects.ts', '项目相关API路由'),
    ('api/routes/deviceTypes.ts', '设备类型API路由'),

    # ===== 共享类型 =====
    ('shared/types.ts', '前后端共享类型定义'),
]

def count_lines(file_path):
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            return len(f.readlines())
    except:
        return 0

def merge_sources():
    output_path = os.path.join(BASE_DIR, '源代码.md')
    files_to_merge = []
    total_lines = 0

    # 只包含不在排除列表中的文件
    for rel_path, desc in CODE_FILES:
        if rel_path in EXCLUDE_FILES:
            print(f'排除(大文件): {rel_path}')
            continue
        full_path = os.path.join(BASE_DIR, rel_path)
        if os.path.exists(full_path):
            lines = count_lines(full_path)
            files_to_merge.append((rel_path, full_path, desc, lines))
            total_lines += lines

    print(f'待合并: {len(files_to_merge)}个文件, 共{total_lines}行')

    # 如果超过3300行，动态排除最大的文件直到在范围内
    while total_lines > 3300 and files_to_merge:
        files_to_merge.sort(key=lambda x: x[3], reverse=True)
        rel_path, full_path, desc, lines = files_to_merge.pop(0)
        total_lines -= lines
        print(f'动态排除: {rel_path} ({lines}行), 剩余{total_lines}行')

    # 如果不足3000行，尝试从排除列表中补充小的文件
    if total_lines < 3000:
        excluded_available = []
        for rel_path, desc in CODE_FILES:
            if rel_path not in EXCLUDE_FILES:
                continue
            full_path = os.path.join(BASE_DIR, rel_path)
            if os.path.exists(full_path):
                lines = count_lines(full_path)
                excluded_available.append((rel_path, full_path, desc, lines))
        # 按行数从小到大排序
        excluded_available.sort(key=lambda x: x[3])
        for rel_path, full_path, desc, lines in excluded_available:
            if total_lines + lines <= 3300:
                files_to_merge.append((rel_path, full_path, desc, lines))
                total_lines += lines
                print(f'补充: {rel_path} ({lines}行), 当前{total_lines}行')

    # 最终排序：入口 > 页面 > 组件 > Store > 工具 > Hooks > API > 共享
    def sort_key(item):
        rel_path = item[0]
        order = {
            'src/main.tsx': (0, ''),
            'src/App.tsx': (1, ''),
        }
        if rel_path in order:
            return order[rel_path]
        elif rel_path.startswith('src/pages/'):
            return (2, rel_path)
        elif rel_path.startswith('src/components/'):
            return (3, rel_path)
        elif rel_path.startswith('src/store/'):
            return (4, rel_path)
        elif rel_path.startswith('src/utils/'):
            return (5, rel_path)
        elif rel_path.startswith('src/hooks/'):
            return (6, rel_path)
        elif rel_path.startswith('api/'):
            return (7, rel_path)
        elif rel_path.startswith('shared/'):
            return (8, rel_path)
        else:
            return (9, rel_path)

    files_to_merge.sort(key=sort_key)

    with open(output_path, 'w', encoding='utf-8') as out:
        for i, (rel_path, full_path, desc, lines) in enumerate(files_to_merge):
            with open(full_path, 'r', encoding='utf-8') as f:
                content = f.read()
            out.write(content)
            # 文件之间空1-4行（随机）
            if i < len(files_to_merge) - 1:
                gap = random.randint(1, 4)
                out.write('\n' * gap + '\n')

    print(f'\n合并完成: {len(files_to_merge)}个文件, 共{total_lines}行')
    print(f'输出文件: {output_path}')
    return len(files_to_merge), total_lines

if __name__ == '__main__':
    merge_sources()
