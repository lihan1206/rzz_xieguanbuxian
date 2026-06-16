import { useState, useMemo } from 'react'
import { Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { getDeviceIcon } from '@/utils/deviceIcons'
import type { DeviceType, Device, Port } from '../../shared/types'

export default function DevicePanel() {
  const { deviceTypes, currentProject, addDevice } = useProjectStore()
  const { showDevicePanel, toggleDevicePanel, zoom, panX, panY } = useEditorStore()
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    if (!search.trim()) return deviceTypes
    const q = search.toLowerCase()
    return deviceTypes.filter(
      (dt) => dt.name.toLowerCase().includes(q) || dt.category.toLowerCase().includes(q)
    )
  }, [deviceTypes, search])

  const grouped = useMemo(() => {
    const map = new Map<string, DeviceType[]>()
    for (const dt of filtered) {
      const cat = dt.category || '其他'
      if (!map.has(cat)) map.set(cat, [])
      map.get(cat)!.push(dt)
    }
    return map
  }, [filtered])

  const handleDragStart = (e: React.DragEvent, dt: DeviceType) => {
    e.dataTransfer.setData('application/device-type', JSON.stringify(dt))
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleDoubleClick = (dt: DeviceType) => {
    if (!currentProject) return
    const canvasEl = document.querySelector('[data-canvas]')
    let cx = 0
    let cy = 0
    if (canvasEl) {
      const rect = canvasEl.getBoundingClientRect()
      cx = (rect.width / 2 - panX) / zoom
      cy = (rect.height / 2 - panY) / zoom
    }
    const newDevice: Device = {
      id: uuidv4(),
      projectId: currentProject.id,
      typeId: dt.id,
      name: `${dt.name}-${currentProject.devices.length + 1}`,
      x: cx,
      y: cy,
      ports: Array.from({ length: dt.defaultPortCount }, (_, i): Port => ({
        id: uuidv4(),
        deviceId: '',
        index: i,
        label: `P${i + 1}`,
        side: i < dt.defaultPortCount / 2 ? 'left' as const : 'right' as const,
      })).map((p) => ({ ...p, deviceId: '' })),
    }
    newDevice.ports.forEach((p) => {
      p.deviceId = newDevice.id
    })
    addDevice(newDevice)
  }

  if (!showDevicePanel) {
    return (
      <button
        onClick={toggleDevicePanel}
        className="flex h-full w-6 items-center justify-center border-r border-panel-border bg-panel-bg text-text-muted hover:text-text-primary hover:bg-panel-hover"
      >
        <ChevronRight size={14} />
      </button>
    )
  }

  return (
    <div className="flex h-full animate-panel-left">
      <div className="flex w-60 flex-col border-r border-panel-border bg-panel-bg">
        <div className="flex items-center gap-2 border-b border-panel-border px-3 py-2">
          <Search size={14} className="text-text-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索设备..."
            className="flex-1 bg-transparent text-xs text-text-primary placeholder:text-text-muted outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-2 py-2">
          {[...grouped.entries()].map(([category, types]) => (
            <div key={category} className="mb-3">
              <div className="mb-1 px-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                {category}
              </div>
              {types.map((dt) => (
                <div
                  key={dt.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, dt)}
                  onDoubleClick={() => handleDoubleClick(dt)}
                  className="flex cursor-grab items-center gap-2 rounded px-2 py-1.5 text-text-secondary hover:bg-panel-hover hover:text-text-primary active:cursor-grabbing"
                >
                  <div className="h-6 w-6 shrink-0">{getDeviceIcon(dt.id)}</div>
                  <span className="truncate text-xs">{dt.name}</span>
                </div>
              ))}
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="px-2 py-4 text-center text-xs text-text-muted">无匹配设备</div>
          )}
        </div>
      </div>

      <button
        onClick={toggleDevicePanel}
        className="flex w-4 items-center justify-center bg-panel-bg text-text-muted hover:text-text-primary hover:bg-panel-hover"
      >
        <ChevronLeft size={12} />
      </button>
    </div>
  )
}
