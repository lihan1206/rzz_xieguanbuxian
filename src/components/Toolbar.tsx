import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  LayoutGrid,
  Undo2,
  Redo2,
  Trash2,
  ZoomOut,
  ZoomIn,
  Save,
  Download,
  Copy,
  Clipboard,
  AlignStartVertical,
  Grid3x3,
  Route,
  Expand,
  Keyboard,
  List,
} from 'lucide-react'
import { useEditorStore } from '@/store/editorStore'
import { useProjectStore } from '@/store/projectStore'
import { autoLayout } from '@/utils/layout'

interface ToolbarProps {
  onExport: () => void
  onShortcuts: () => void
  onLegendToggle: () => void
  fitToContent: (() => void) | null
}

function getCurrentSnapshot() {
  const project = useProjectStore.getState().currentProject
  if (!project) return ''
  return JSON.stringify({ devices: project.devices, connections: project.connections })
}

function applySnapshot(snapshot: string) {
  const parsed = JSON.parse(snapshot)
  useProjectStore.setState((state) => ({
    currentProject: state.currentProject
      ? { ...state.currentProject, devices: parsed.devices, connections: parsed.connections }
      : state.currentProject,
  }))
}

export default function Toolbar({ onExport, onShortcuts, onLegendToggle, fitToContent }: ToolbarProps) {
  const navigate = useNavigate()
  const { zoom, zoomIn, zoomOut, resetZoom, undo, redo, undoStack, redoStack } = useEditorStore()
  const { currentProject, updateDevice, saveProject, removeDevice, removeConnection } =
    useProjectStore()
  const { selectedDeviceIds, selectedConnectionId, clearSelection, connectionMode, gridSnap, toggleConnectionMode, toggleGridSnap } = useEditorStore()
  const [showAlignMenu, setShowAlignMenu] = useState(false)

  const handleAutoLayout = () => {
    if (!currentProject) return
    const layouted = autoLayout(currentProject.devices, currentProject.connections)
    for (const d of layouted) {
      updateDevice(d.id, { x: d.x, y: d.y })
    }
  }

  const handleUndo = () => {
    const current = getCurrentSnapshot()
    const snapshot = undo(current)
    if (snapshot) applySnapshot(snapshot)
  }

  const handleRedo = () => {
    const current = getCurrentSnapshot()
    const snapshot = redo(current)
    if (snapshot) applySnapshot(snapshot)
  }

  const handleDelete = () => {
    if (selectedDeviceIds.length > 0) {
      for (const id of selectedDeviceIds) {
        removeDevice(id)
      }
      clearSelection()
    } else if (selectedConnectionId) {
      removeConnection(selectedConnectionId)
      clearSelection()
    }
  }

  const handleSave = () => {
    saveProject()
  }

  const handleCopy = () => {
    if (!currentProject || selectedDeviceIds.length === 0) return
    const devices = currentProject.devices.filter((d) => selectedDeviceIds.includes(d.id))
    const portIds = new Set(devices.flatMap((d) => d.ports.map((p) => p.id)))
    const connections = currentProject.connections.filter(
      (c) => portIds.has(c.sourcePortId) && portIds.has(c.targetPortId)
    )
    navigator.clipboard.writeText(JSON.stringify({ devices, connections }))
  }

  const handlePaste = async () => {
    if (!currentProject) return
    try {
      const text = await navigator.clipboard.readText()
      const data = JSON.parse(text)
      if (!data.devices || !Array.isArray(data.devices)) return
      const offset = 40
      for (const d of data.devices) {
        useProjectStore.getState().addDevice({
          ...d,
          id: crypto.randomUUID(),
          x: d.x + offset,
          y: d.y + offset,
          ports: d.ports.map((p: { id: string; label: string; side: string; index: number }) => ({
            ...p,
            id: crypto.randomUUID(),
          })),
        })
      }
    } catch {
      // clipboard read failed or invalid data
    }
  }

  const handleAlign = (direction: 'left' | 'right' | 'top' | 'bottom' | 'hCenter' | 'vCenter') => {
    if (!currentProject || selectedDeviceIds.length < 2) return
    const devices = currentProject.devices.filter((d) => selectedDeviceIds.includes(d.id))
    if (devices.length < 2) return

    switch (direction) {
      case 'left': {
        const minX = Math.min(...devices.map((d) => d.x))
        devices.forEach((d) => updateDevice(d.id, { x: minX }))
        break
      }
      case 'right': {
        const maxRight = Math.max(...devices.map((d) => d.x + 120))
        devices.forEach((d) => updateDevice(d.id, { x: maxRight - 120 }))
        break
      }
      case 'top': {
        const minY = Math.min(...devices.map((d) => d.y))
        devices.forEach((d) => updateDevice(d.id, { y: minY }))
        break
      }
      case 'bottom': {
        const maxBottom = Math.max(...devices.map((d) => d.y + 80))
        devices.forEach((d) => updateDevice(d.id, { y: maxBottom - 80 }))
        break
      }
      case 'hCenter': {
        const avgY = devices.reduce((s, d) => s + d.y, 0) / devices.length
        devices.forEach((d) => updateDevice(d.id, { y: avgY }))
        break
      }
      case 'vCenter': {
        const avgX = devices.reduce((s, d) => s + d.x, 0) / devices.length
        devices.forEach((d) => updateDevice(d.id, { x: avgX }))
        break
      }
    }
    setShowAlignMenu(false)
  }

  const handleZoomToFit = () => {
    if (fitToContent) {
      fitToContent()
    } else {
      resetZoom()
    }
  }

  return (
    <div className="flex h-12 items-center justify-between border-b border-panel-border bg-panel-bg px-3">
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate('/')}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
        >
          <ArrowLeft size={18} />
        </button>
        <span className="ml-1 text-sm font-medium text-text-primary">
          {currentProject?.name ?? '未命名项目'}
        </span>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={handleAutoLayout}
          className="flex h-8 items-center gap-1.5 rounded px-2 text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="自动布局"
        >
          <LayoutGrid size={16} />
          <span className="text-xs">自动布局</span>
        </button>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <button
          onClick={handleCopy}
          disabled={selectedDeviceIds.length === 0}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary disabled:opacity-30 disabled:hover:bg-transparent"
          title="复制 (Ctrl+C)"
        >
          <Copy size={16} />
        </button>
        <button
          onClick={handlePaste}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="粘贴 (Ctrl+V)"
        >
          <Clipboard size={16} />
        </button>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <div className="relative">
          <button
            onClick={() => setShowAlignMenu(!showAlignMenu)}
            disabled={selectedDeviceIds.length < 2}
            className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary disabled:opacity-30 disabled:hover:bg-transparent"
            title="对齐"
          >
            <AlignStartVertical size={16} />
          </button>
          {showAlignMenu && (
            <div className="absolute left-0 top-full z-50 mt-1 w-28 rounded border border-panel-border bg-panel-bg py-1 shadow-xl">
              {[
                { key: 'left', label: '左对齐' },
                { key: 'right', label: '右对齐' },
                { key: 'top', label: '顶部对齐' },
                { key: 'bottom', label: '底部对齐' },
                { key: 'hCenter', label: '水平居中' },
                { key: 'vCenter', label: '垂直居中' },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => handleAlign(key as 'left' | 'right' | 'top' | 'bottom' | 'hCenter' | 'vCenter')}
                  className="w-full px-3 py-1.5 text-left text-xs text-text-secondary hover:bg-panel-hover hover:text-text-primary"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <button
          onClick={handleUndo}
          disabled={undoStack.length === 0}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary disabled:opacity-30 disabled:hover:bg-transparent"
          title="撤销 (Ctrl+Z)"
        >
          <Undo2 size={16} />
        </button>
        <button
          onClick={handleRedo}
          disabled={redoStack.length === 0}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary disabled:opacity-30 disabled:hover:bg-transparent"
          title="重做 (Ctrl+Shift+Z)"
        >
          <Redo2 size={16} />
        </button>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <button
          onClick={handleDelete}
          disabled={selectedDeviceIds.length === 0 && !selectedConnectionId}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-accent-orange disabled:opacity-30 disabled:hover:bg-transparent"
          title="删除选中"
        >
          <Trash2 size={16} />
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={toggleGridSnap}
          className={`flex h-8 w-8 items-center justify-center rounded hover:bg-panel-hover ${gridSnap ? 'text-accent-cyan' : 'text-text-secondary'}`}
          title="网格吸附 (G)"
        >
          <Grid3x3 size={16} />
        </button>
        <button
          onClick={toggleConnectionMode}
          className={`flex h-8 w-8 items-center justify-center rounded hover:bg-panel-hover ${connectionMode === 'orthogonal' ? 'text-accent-cyan' : 'text-text-secondary'}`}
          title={`连线模式: ${connectionMode === 'bezier' ? '贝塞尔' : '正交'} (L)`}
        >
          <Route size={16} />
        </button>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <button
          onClick={zoomOut}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="缩小"
        >
          <ZoomOut size={16} />
        </button>
        <span className="w-12 text-center text-xs text-text-secondary">
          {Math.round(zoom * 100)}%
        </span>
        <button
          onClick={zoomIn}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="放大"
        >
          <ZoomIn size={16} />
        </button>
        <button
          onClick={handleZoomToFit}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="适应内容"
        >
          <Expand size={16} />
        </button>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <button
          onClick={handleSave}
          className="flex h-8 items-center gap-1.5 rounded px-2 text-text-secondary hover:bg-panel-hover hover:text-accent-cyan"
          title="保存 (Ctrl+S)"
        >
          <Save size={16} />
          <span className="text-xs">保存</span>
        </button>
        <button
          onClick={onExport}
          className="flex h-8 items-center gap-1.5 rounded px-2 text-text-secondary hover:bg-panel-hover hover:text-accent-orange"
          title="导出"
        >
          <Download size={16} />
          <span className="text-xs">导出</span>
        </button>

        <div className="mx-1 h-5 w-px bg-panel-border" />

        <button
          onClick={onShortcuts}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="快捷键 (?)"
        >
          <Keyboard size={16} />
        </button>
        <button
          onClick={onLegendToggle}
          className="flex h-8 w-8 items-center justify-center rounded text-text-secondary hover:bg-panel-hover hover:text-text-primary"
          title="图例"
        >
          <List size={16} />
        </button>
      </div>
    </div>
  )
}
