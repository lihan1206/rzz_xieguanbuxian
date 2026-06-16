import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, LayoutTemplate } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { TEMPLATES } from '@/utils/templates'

interface NewProjectDialogProps {
  open: boolean
  onClose: () => void
  showTemplates?: boolean
}

export default function NewProjectDialog({ open, onClose, showTemplates = false }: NewProjectDialogProps) {
  const navigate = useNavigate()
  const createProject = useProjectStore((s) => s.createProject)
  const addDevice = useProjectStore((s) => s.addDevice)
  const addConnection = useProjectStore((s) => s.addConnection)
  const openProject = useProjectStore((s) => s.openProject)
  const [name, setName] = useState('')
  const [creating, setCreating] = useState(false)
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)
  const [step, setStep] = useState<'name' | 'template'>(showTemplates ? 'template' : 'name')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (open) {
      setName('')
      setCreating(false)
      setSelectedTemplate(null)
      setStep(showTemplates ? 'template' : 'name')
      setTimeout(() => inputRef.current?.focus(), 100)
    }
  }, [open, showTemplates])

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  const handleCreate = async () => {
    const trimmed = name.trim()
    if (!trimmed) return
    setCreating(true)
    try {
      const id = await createProject(trimmed)
      await openProject(id)

      if (selectedTemplate) {
        const tpl = TEMPLATES.find((t) => t.id === selectedTemplate)
        if (tpl) {
          const data = tpl.generate(id)
          for (const device of data.devices) {
            addDevice(device)
          }
          for (const conn of data.connections) {
            addConnection(conn)
          }
          await useProjectStore.getState().saveProject()
        }
      }

      onClose()
      navigate(`/editor/${id}`)
    } catch {
      setCreating(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleCreate()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in" onClick={onClose}>
      <div
        className="bg-panel-bg border border-panel-border rounded-lg w-[420px] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-panel-border">
          <h2 className="text-text-primary font-medium">新建项目</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-panel-hover transition-colors">
            <X className="w-4 h-4 text-text-secondary" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="block text-sm text-text-secondary mb-2">项目名称</label>
            <input
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="请输入项目名称"
              className="w-full bg-canvas-bg border border-panel-border rounded px-3 py-2 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-accent-cyan transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm text-text-secondary">选择模板</label>
              <button
                onClick={() => setStep(step === 'template' ? 'name' : 'template')}
                className="text-[10px] text-accent-cyan hover:text-accent-cyanDark"
              >
                {step === 'template' ? '收起' : '展开模板'}
              </button>
            </div>
            {step === 'template' && (
              <div className="grid grid-cols-2 gap-2">
                {TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    onClick={() => setSelectedTemplate(selectedTemplate === tpl.id ? null : tpl.id)}
                    className={`flex flex-col items-start gap-1 rounded border p-3 text-left transition-colors ${
                      selectedTemplate === tpl.id
                        ? 'border-accent-cyan bg-accent-cyan/10'
                        : 'border-panel-border bg-canvas-bg hover:border-panel-hover'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <LayoutTemplate size={12} className={selectedTemplate === tpl.id ? 'text-accent-cyan' : 'text-text-muted'} />
                      <span className={`text-xs font-medium ${selectedTemplate === tpl.id ? 'text-accent-cyan' : 'text-text-primary'}`}>
                        {tpl.name}
                      </span>
                    </div>
                    <span className="text-[10px] text-text-muted leading-tight">{tpl.description}</span>
                  </button>
                ))}
              </div>
            )}
            {!selectedTemplate && step === 'template' && (
              <p className="mt-1.5 text-[10px] text-text-muted">不选择模板将创建空白项目</p>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-5 py-4 border-t border-panel-border">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-sm text-text-secondary hover:text-text-primary border border-panel-border rounded hover:bg-panel-hover transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleCreate}
            disabled={!name.trim() || creating}
            className="px-4 py-1.5 text-sm text-white bg-accent-cyan hover:bg-accent-cyanDark rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {creating ? '创建中...' : '确认'}
          </button>
        </div>
      </div>
    </div>
  )
}
