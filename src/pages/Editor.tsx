import { useEffect, useState, useCallback, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { log, MODULES } from '@/utils/logger'
import Toolbar from '@/components/Toolbar'
import DevicePanel from '@/components/DevicePanel'
import Canvas, { type CanvasHandle } from '@/components/Canvas'
import PropertyPanel from '@/components/PropertyPanel'
import ExportDialog from '@/components/ExportDialog'
import StatusBar from '@/components/StatusBar'
import ShortcutsDialog from '@/components/ShortcutsDialog'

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

export default function Editor() {
  const { projectId } = useParams<{ projectId: string }>()
  const { openProject, fetchDeviceTypes, currentProject, saveProject, removeDevice, removeConnection, addDevice } =
    useProjectStore()
  const {
    selectedDeviceIds,
    selectedConnectionId,
    clearSelection,
    selectDevice,
    toggleGridSnap,
    toggleConnectionMode,
  } = useEditorStore()
  const [exportOpen, setExportOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const canvasRef = useRef<CanvasHandle>(null)

  useEffect(() => {
    if (projectId) {
      openProject(projectId)
      fetchDeviceTypes()
    }
    return () => {
      useProjectStore.getState().clearCurrentProject()
    }
  }, [projectId, openProject, fetchDeviceTypes])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey
      const isInput = document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'

      if (isCtrl && e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        const current = getCurrentSnapshot()
        const snapshot = useEditorStore.getState().undo(current)
        if (snapshot) {
          applySnapshot(snapshot)
          log.info(MODULES.EDITOR, '撤销', { undoStackRemain: useEditorStore.getState().undoStack.length })
        }
      }

      if (isCtrl && e.key === 'z' && e.shiftKey) {
        e.preventDefault()
        const current = getCurrentSnapshot()
        const snapshot = useEditorStore.getState().redo(current)
        if (snapshot) {
          applySnapshot(snapshot)
          log.info(MODULES.EDITOR, '重做', { redoStackRemain: useEditorStore.getState().redoStack.length })
        }
      }

      if (isCtrl && e.key === 's') {
        e.preventDefault()
        saveProject()
      }

      if (isCtrl && e.key === 'c') {
        if (isInput) return
        e.preventDefault()
        if (!currentProject || selectedDeviceIds.length === 0) return
        const devices = currentProject.devices.filter((d) => selectedDeviceIds.includes(d.id))
        const portIds = new Set(devices.flatMap((d) => d.ports.map((p) => p.id)))
        const connections = currentProject.connections.filter(
          (c) => portIds.has(c.sourcePortId) && portIds.has(c.targetPortId)
        )
        navigator.clipboard.writeText(JSON.stringify({ devices, connections }))
        log.info(MODULES.EDITOR, '复制', { deviceCount: devices.length, connectionCount: connections.length })
      }

      if (isCtrl && e.key === 'v') {
        if (isInput) return
        e.preventDefault()
        if (!currentProject) return
        navigator.clipboard.readText().then((text) => {
          try {
            const data = JSON.parse(text)
            if (!data.devices || !Array.isArray(data.devices)) return
            const offset = 40
            for (const d of data.devices) {
              addDevice({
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
            log.info(MODULES.EDITOR, '粘贴', { deviceCount: data.devices.length })
          } catch {
            log.warn(MODULES.EDITOR, '粘贴失败-剪贴板数据无效')
          }
        }).catch(() => {
          log.warn(MODULES.EDITOR, '粘贴失败-剪贴板读取失败')
        })
      }

      if (isCtrl && e.key === 'a') {
        if (isInput) return
        e.preventDefault()
        if (currentProject) {
          selectDevice(currentProject.devices.map((d) => d.id))
          log.info(MODULES.EDITOR, '全选', { deviceCount: currentProject.devices.length })
        }
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (isInput) return
        if (selectedDeviceIds.length > 0) {
          log.info(MODULES.EDITOR, '删除选中设备', { count: selectedDeviceIds.length })
          for (const devId of selectedDeviceIds) {
            removeDevice(devId)
          }
          clearSelection()
        } else if (selectedConnectionId) {
          log.info(MODULES.EDITOR, '删除选中连线', { connectionId: selectedConnectionId })
          removeConnection(selectedConnectionId)
          clearSelection()
        }
      }

      if (!isCtrl && !isInput) {
        if (e.key === 'g' || e.key === 'G') {
          toggleGridSnap()
        }
        if (e.key === 'l' || e.key === 'L') {
          toggleConnectionMode()
        }
        if (e.key === '?') {
          setShortcutsOpen(true)
        }
      }
    },
    [saveProject, selectedDeviceIds, selectedConnectionId, removeDevice, removeConnection, clearSelection, currentProject, selectDevice, addDevice, toggleGridSnap, toggleConnectionMode]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  useEffect(() => {
    const interval = setInterval(() => {
      if (currentProject) {
        saveProject()
      }
    }, 30000)
    return () => clearInterval(interval)
  }, [currentProject, saveProject])

  return (
    <div className="flex h-screen flex-col bg-canvas-bg">
      <Toolbar
        onExport={() => setExportOpen(true)}
        onShortcuts={() => setShortcutsOpen(true)}
        onLegendToggle={() => useEditorStore.getState().toggleLegend()}
        fitToContent={canvasRef.current?.fitToContent ?? null}
      />
      <div className="flex flex-1 overflow-hidden">
        <DevicePanel />
        <Canvas ref={canvasRef} />
        <PropertyPanel />
      </div>
      <StatusBar />
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} />
      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  )
}
