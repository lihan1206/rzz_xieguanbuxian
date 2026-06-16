import { useMemo } from 'react'
import { ChevronRight, ChevronLeft, MousePointer2, Trash2, AlertTriangle } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { CABLE_TYPE_LABELS } from '../../shared/types'
import type { CableType } from '../../shared/types'

export default function PropertyPanel() {
  const { currentProject, deviceTypes, updateDevice, updateConnection, removeDevice } = useProjectStore()
  const {
    selectedDeviceIds,
    selectedConnectionId,
    showPropertyPanel,
    togglePropertyPanel,
    clearSelection,
  } = useEditorStore()

  const selectedDevice =
    selectedDeviceIds.length === 1
      ? currentProject?.devices.find((d) => d.id === selectedDeviceIds[0])
      : null
  const selectedDeviceType = selectedDevice
    ? deviceTypes.find((dt) => dt.id === selectedDevice.typeId)
    : null

  const selectedConnection = selectedConnectionId
    ? currentProject?.connections.find((c) => c.id === selectedConnectionId)
    : null

  const sourceDevice = selectedConnection
    ? currentProject?.devices.find((d) =>
        d.ports.some((p) => p.id === selectedConnection.sourcePortId)
      )
    : null
  const targetDevice = selectedConnection
    ? currentProject?.devices.find((d) =>
        d.ports.some((p) => p.id === selectedConnection.targetPortId)
      )
    : null
  const sourcePort = selectedConnection && sourceDevice
    ? sourceDevice.ports.find((p) => p.id === selectedConnection.sourcePortId)
    : null
  const targetPort = selectedConnection && targetDevice
    ? targetDevice.ports.find((p) => p.id === selectedConnection.targetPortId)
    : null

  const isSelfLoop = selectedConnection && sourceDevice && targetDevice
    ? sourceDevice.id === targetDevice.id
    : false

  const portWarnings = useMemo(() => {
    if (!currentProject) return []
    const warnings: string[] = []
    const portConnectionCount = new Map<string, number>()
    for (const conn of currentProject.connections) {
      portConnectionCount.set(conn.sourcePortId, (portConnectionCount.get(conn.sourcePortId) ?? 0) + 1)
      portConnectionCount.set(conn.targetPortId, (portConnectionCount.get(conn.targetPortId) ?? 0) + 1)
    }
    for (const [portId, count] of portConnectionCount) {
      if (count > 1) {
        const device = currentProject.devices.find((d) => d.ports.some((p) => p.id === portId))
        const port = device?.ports.find((p) => p.id === portId)
        if (device && port) {
          warnings.push(`${device.name} / ${port.label} 有 ${count} 条连接`)
        }
      }
    }
    return warnings
  }, [currentProject])

  if (!showPropertyPanel) {
    return (
      <button
        onClick={togglePropertyPanel}
        className="flex h-full w-6 items-center justify-center border-l border-panel-border bg-panel-bg text-text-muted hover:text-text-primary hover:bg-panel-hover"
      >
        <ChevronLeft size={14} />
      </button>
    )
  }

  return (
    <div className="flex h-full animate-panel-right">
      <button
        onClick={togglePropertyPanel}
        className="flex w-4 items-center justify-center bg-panel-bg text-text-muted hover:text-text-primary hover:bg-panel-hover"
      >
        <ChevronRight size={12} />
      </button>

      <div className="flex w-[252px] flex-col border-l border-panel-border bg-panel-bg">
        <div className="border-b border-panel-border px-3 py-2">
          <span className="text-xs font-semibold text-text-primary">属性</span>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {selectedDeviceIds.length > 1 && (
            <div className="space-y-3">
              <div className="rounded border border-accent-cyan/30 bg-accent-cyan/5 px-3 py-2">
                <span className="text-xs text-accent-cyan">已选择 {selectedDeviceIds.length} 个设备</span>
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  对齐
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {[
                    { key: 'left', label: '左' },
                    { key: 'right', label: '右' },
                    { key: 'top', label: '上' },
                    { key: 'bottom', label: '下' },
                    { key: 'hCenter', label: '水平' },
                    { key: 'vCenter', label: '垂直' },
                  ].map(({ key, label }) => (
                    <button
                      key={key}
                      onClick={() => {
                        if (!currentProject) return
                        const devices = currentProject.devices.filter((d) => selectedDeviceIds.includes(d.id))
                        if (devices.length < 2) return
                        switch (key) {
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
                      }}
                      className="rounded border border-panel-border bg-canvas-bg px-1 py-1 text-[10px] text-text-secondary hover:bg-panel-hover hover:text-text-primary"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={() => {
                  for (const id of selectedDeviceIds) {
                    removeDevice(id)
                  }
                  clearSelection()
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded border border-accent-orange/30 bg-accent-orange/5 px-3 py-1.5 text-xs text-accent-orange hover:bg-accent-orange/10"
              >
                <Trash2 size={12} />
                批量删除
              </button>
            </div>
          )}

          {selectedDevice && selectedDeviceIds.length === 1 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  名称
                </label>
                <input
                  type="text"
                  value={selectedDevice.name}
                  onChange={(e) => updateDevice(selectedDevice.id, { name: e.target.value })}
                  className="w-full rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-primary outline-none focus:border-accent-cyan"
                />
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  类型
                </label>
                <div className="rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-secondary">
                  {selectedDeviceType?.name ?? '未知'}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    X
                  </label>
                  <input
                    type="number"
                    value={Math.round(selectedDevice.x)}
                    onChange={(e) =>
                      updateDevice(selectedDevice.id, { x: Number(e.target.value) })
                    }
                    className="w-full rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-primary outline-none focus:border-accent-cyan"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Y
                  </label>
                  <input
                    type="number"
                    value={Math.round(selectedDevice.y)}
                    onChange={(e) =>
                      updateDevice(selectedDevice.id, { y: Number(e.target.value) })
                    }
                    className="w-full rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-primary outline-none focus:border-accent-cyan"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  端口
                </label>
                <div className="space-y-1">
                  {selectedDevice.ports.map((port) => (
                    <div
                      key={port.id}
                      className="flex items-center gap-2 rounded border border-panel-border bg-canvas-bg px-2 py-1"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          port.side === 'left' ? 'bg-accent-cyan' : 'bg-accent-orange'
                        }`}
                      />
                      <input
                        type="text"
                        value={port.label}
                        onChange={(e) => {
                          const newPorts = selectedDevice.ports.map((p) =>
                            p.id === port.id ? { ...p, label: e.target.value } : p
                          )
                          updateDevice(selectedDevice.id, { ports: newPorts })
                        }}
                        className="flex-1 bg-transparent text-xs text-text-primary outline-none"
                      />
                      <span className="text-[10px] text-text-muted">{port.side}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedConnection && (
            <div className="space-y-4">
              {isSelfLoop && (
                <div className="flex items-center gap-1.5 rounded border border-accent-orange/30 bg-accent-orange/5 px-2 py-1.5">
                  <AlertTriangle size={12} className="text-accent-orange shrink-0" />
                  <span className="text-[10px] text-accent-orange">源设备与目标设备相同</span>
                </div>
              )}

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  源设备
                </label>
                <div className="rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-secondary">
                  {sourceDevice?.name ?? '未知'}
                  {sourcePort ? ` / ${sourcePort.label}` : ''}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  目标设备
                </label>
                <div className="rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-secondary">
                  {targetDevice?.name ?? '未知'}
                  {targetPort ? ` / ${targetPort.label}` : ''}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  线缆类型
                </label>
                <select
                  value={selectedConnection.cableType}
                  onChange={(e) =>
                    updateConnection(selectedConnection.id, {
                      cableType: e.target.value as CableType,
                    })
                  }
                  className="w-full rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-primary outline-none focus:border-accent-cyan"
                >
                  {(Object.keys(CABLE_TYPE_LABELS) as CableType[]).map((key) => (
                    <option key={key} value={key}>
                      {CABLE_TYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                  标签
                </label>
                <input
                  type="text"
                  value={selectedConnection.label}
                  onChange={(e) =>
                    updateConnection(selectedConnection.id, { label: e.target.value })
                  }
                  className="w-full rounded border border-panel-border bg-canvas-bg px-2 py-1.5 text-xs text-text-primary outline-none focus:border-accent-cyan"
                />
              </div>
            </div>
          )}

          {!selectedDevice && selectedDeviceIds.length <= 1 && !selectedConnection && (
            <div className="flex flex-col items-center justify-center py-12 text-text-muted">
              <MousePointer2 size={24} className="mb-2 opacity-40" />
              <span className="text-xs">选择设备或连接以查看属性</span>
            </div>
          )}

          {portWarnings.length > 0 && (
            <div className="mt-4 space-y-1.5 border-t border-panel-border pt-3">
              <div className="flex items-center gap-1 mb-1">
                <AlertTriangle size={10} className="text-accent-orange" />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-accent-orange">
                  连接警告
                </span>
              </div>
              {portWarnings.map((w, i) => (
                <div key={i} className="rounded border border-accent-orange/20 bg-accent-orange/5 px-2 py-1">
                  <span className="text-[10px] text-accent-orange">{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
