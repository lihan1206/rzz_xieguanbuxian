import { useMemo } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { CABLE_TYPE_LABELS, CABLE_TYPE_COLORS } from '../../shared/types'
import type { CableType } from '../../shared/types'

export default function Legend() {
  const { currentProject, deviceTypes } = useProjectStore()
  const { showLegend, toggleLegend } = useEditorStore()

  const usedTypeIds = useMemo(() => {
    if (!currentProject) return new Set<string>()
    return new Set(currentProject.devices.map((d) => d.typeId))
  }, [currentProject])

  const usedCableTypes = useMemo(() => {
    if (!currentProject) return new Set<CableType>()
    return new Set(currentProject.connections.map((c) => c.cableType))
  }, [currentProject])

  const usedDeviceTypes = useMemo(
    () => deviceTypes.filter((dt) => usedTypeIds.has(dt.id)),
    [deviceTypes, usedTypeIds]
  )

  const usedCableList = useMemo(
    () => Array.from(usedCableTypes),
    [usedCableTypes]
  )

  if (!showLegend) {
    return (
      <button
        onClick={toggleLegend}
        className="pointer-events-auto absolute bottom-3 left-3 flex h-7 items-center gap-1 rounded border border-panel-border bg-panel-bg/80 px-2 text-[10px] text-text-muted shadow backdrop-blur-sm transition-colors hover:bg-panel-hover hover:text-text-secondary"
      >
        <EyeOff size={12} />
        图例
      </button>
    )
  }

  const hasContent = usedDeviceTypes.length > 0 || usedCableList.length > 0

  return (
    <div className="pointer-events-auto absolute bottom-3 left-3 w-44 rounded border border-panel-border bg-panel-bg/90 shadow-lg backdrop-blur-sm">
      <div className="flex items-center justify-between border-b border-panel-border px-2.5 py-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">图例</span>
        <button
          onClick={toggleLegend}
          className="flex h-5 w-5 items-center justify-center rounded text-text-muted hover:bg-panel-hover hover:text-text-primary"
        >
          <Eye size={11} />
        </button>
      </div>

      {hasContent ? (
        <div className="space-y-2 px-2.5 py-2">
          {usedDeviceTypes.length > 0 && (
            <div>
              <div className="mb-1 text-[9px] font-medium uppercase tracking-wider text-text-muted">设备</div>
              <div className="space-y-1">
                {usedDeviceTypes.map((dt) => (
                  <div key={dt.id} className="flex items-center gap-1.5">
                    <div className="flex h-4 w-4 items-center justify-center rounded bg-canvas-bg">
                      <svg viewBox="0 0 16 16" className="h-3 w-3">
                        <rect x="2" y="3" width="12" height="10" rx="1" fill="#3a5068" stroke="#6e8498" strokeWidth="0.8" />
                      </svg>
                    </div>
                    <span className="text-[10px] text-text-secondary">{dt.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {usedCableList.length > 0 && (
            <div>
              <div className="mb-1 text-[9px] font-medium uppercase tracking-wider text-text-muted">线缆</div>
              <div className="space-y-1">
                {usedCableList.map((ct) => (
                  <div key={ct} className="flex items-center gap-1.5">
                    <div
                      className="h-0.5 w-4 rounded-full"
                      style={{ backgroundColor: CABLE_TYPE_COLORS[ct] }}
                    />
                    <span className="text-[10px] text-text-secondary">{CABLE_TYPE_LABELS[ct]}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="px-2.5 py-3 text-center text-[10px] text-text-muted">
          暂无内容
        </div>
      )}
    </div>
  )
}
