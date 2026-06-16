import { X, Keyboard } from 'lucide-react'

interface ShortcutsDialogProps {
  open: boolean
  onClose: () => void
}

const shortcuts = [
  { keys: 'Ctrl+Z', label: '撤销' },
  { keys: 'Ctrl+Shift+Z', label: '重做' },
  { keys: 'Ctrl+S', label: '保存' },
  { keys: 'Ctrl+C', label: '复制' },
  { keys: 'Ctrl+V', label: '粘贴' },
  { keys: 'Delete', label: '删除选中' },
  { keys: 'Space+拖拽', label: '平移画布' },
  { keys: '滚轮', label: '缩放' },
  { keys: 'Ctrl+A', label: '全选' },
  { keys: 'Escape', label: '取消选择' },
  { keys: 'G', label: '切换网格吸附' },
  { keys: 'L', label: '切换连线模式' },
]

export default function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  if (!open) return null

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-[420px] rounded-lg border border-panel-border bg-panel-bg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-panel-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Keyboard size={16} className="text-accent-cyan" />
            <span className="text-sm font-semibold text-text-primary">快捷键</span>
          </div>
          <button
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-panel-hover hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-1 px-4 py-3">
          {shortcuts.map((s) => (
            <div key={s.keys} className="flex items-center justify-between py-1.5">
              <span className="text-xs text-text-secondary">{s.label}</span>
              <kbd className="rounded border border-panel-border bg-canvas-bg px-1.5 py-0.5 font-mono text-[10px] text-text-muted">
                {s.keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="border-t border-panel-border px-4 py-2.5">
          <p className="text-center text-[10px] text-text-muted">
            点击外部区域关闭
          </p>
        </div>
      </div>
    </div>
  )
}
