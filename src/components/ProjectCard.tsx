import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderOpen, Pencil, Trash2, MoreVertical, Image } from 'lucide-react'
import type { Project } from '../../shared/types'
import { useProjectStore } from '@/store/projectStore'

interface ContextMenuState {
  visible: boolean
  x: number
  y: number
}

interface ProjectCardProps {
  project: Project
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const navigate = useNavigate()
  const deleteProject = useProjectStore((s) => s.deleteProject)
  const renameProject = useProjectStore((s) => s.renameProject)

  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0 })
  const [renaming, setRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(project.name)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const renameInputRef = useRef<HTMLInputElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (renaming && renameInputRef.current) {
      renameInputRef.current.focus()
      renameInputRef.current.select()
    }
  }, [renaming])

  useEffect(() => {
    if (!contextMenu.visible) return
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setContextMenu({ visible: false, x: 0, y: 0 })
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [contextMenu.visible])

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setContextMenu({ visible: true, x: e.clientX, y: e.clientY })
  }, [])

  const handleOpen = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0 })
    navigate(`/editor/${project.id}`)
  }, [navigate, project.id])

  const handleRenameStart = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0 })
    setRenameValue(project.name)
    setRenaming(true)
  }, [project.name])

  const handleRenameSubmit = useCallback(async () => {
    const trimmed = renameValue.trim()
    if (trimmed && trimmed !== project.name) {
      await renameProject(project.id, trimmed)
    }
    setRenaming(false)
  }, [renameValue, project.id, project.name, renameProject])

  const handleRenameKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRenameSubmit()
    } else if (e.key === 'Escape') {
      setRenaming(false)
    }
  }, [handleRenameSubmit])

  const handleDeleteStart = useCallback(() => {
    setContextMenu({ visible: false, x: 0, y: 0 })
    setConfirmDelete(true)
  }, [])

  const handleDeleteConfirm = useCallback(async () => {
    await deleteProject(project.id)
    setConfirmDelete(false)
  }, [deleteProject, project.id])

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
  }

  return (
    <>
      <div
        ref={cardRef}
        onClick={() => !renaming && navigate(`/editor/${project.id}`)}
        onContextMenu={handleContextMenu}
        className="group relative bg-panel-bg border border-panel-border rounded-lg overflow-hidden cursor-pointer transition-all duration-200 hover:bg-panel-hover hover:border-accent-cyan/30 hover:shadow-lg hover:shadow-accent-cyan/5"
      >
        <div className="aspect-video bg-canvas-bg flex items-center justify-center relative overflow-hidden">
          {project.thumbnail ? (
            <img
              src={project.thumbnail}
              alt={project.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <Image className="w-10 h-10 text-text-muted/40" />
          )}
          <button
            onClick={(e) => {
              e.stopPropagation()
              setContextMenu({ visible: true, x: e.clientX, y: e.clientY })
            }}
            className="absolute top-2 right-2 p-1.5 rounded-md bg-panel-bg/80 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-panel-active"
          >
            <MoreVertical className="w-4 h-4 text-text-secondary" />
          </button>
        </div>

        <div className="p-3">
          {renaming ? (
            <input
              ref={renameInputRef}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={handleRenameSubmit}
              onKeyDown={handleRenameKeyDown}
              onClick={(e) => e.stopPropagation()}
              className="w-full bg-canvas-bg border border-accent-cyan/50 rounded px-2 py-1 text-sm text-text-primary outline-none focus:border-accent-cyan"
            />
          ) : (
            <h3 className="text-sm font-medium text-text-primary truncate">{project.name}</h3>
          )}
          <p className="text-xs text-text-muted mt-1">{formatDate(project.updatedAt)}</p>
        </div>
      </div>

      {contextMenu.visible && (
        <div
          ref={menuRef}
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed z-50 bg-panel-bg border border-panel-border rounded-lg shadow-xl shadow-black/40 py-1 min-w-[140px] animate-fade-in"
        >
          <button
            onClick={handleOpen}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-primary hover:bg-panel-hover transition-colors"
          >
            <FolderOpen className="w-4 h-4 text-accent-cyan" />
            打开
          </button>
          <button
            onClick={handleRenameStart}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-primary hover:bg-panel-hover transition-colors"
          >
            <Pencil className="w-4 h-4 text-text-secondary" />
            重命名
          </button>
          <div className="my-1 border-t border-panel-border" />
          <button
            onClick={handleDeleteStart}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm text-accent-orange hover:bg-panel-hover transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            删除
          </button>
        </div>
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 animate-fade-in" onClick={() => setConfirmDelete(false)}>
          <div
            className="bg-panel-bg border border-panel-border rounded-lg p-5 w-80 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-text-primary font-medium mb-2">确认删除</h3>
            <p className="text-sm text-text-secondary mb-5">
              确定要删除项目「{project.name}」吗？此操作不可撤销。
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-4 py-1.5 text-sm text-text-secondary hover:text-text-primary border border-panel-border rounded hover:bg-panel-hover transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleDeleteConfirm}
                className="px-4 py-1.5 text-sm text-white bg-accent-orange hover:bg-accent-orangeDark rounded transition-colors"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
