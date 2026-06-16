import { useState, useEffect } from 'react'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { Grid3x3, Spline, Route } from 'lucide-react'

export default function StatusBar() {
  const { currentProject } = useProjectStore()
  const {
    zoom,
    gridSnap,
    connectionMode,
    selectedDeviceIds,
    toggleGridSnap,
    toggleConnectionMode,
  } = useEditorStore()

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      const svgEl = document.querySelector('[data-canvas]') as SVGSVGElement | null
      if (!svgEl) return
      const ctm = svgEl.getScreenCTM()
      if (!ctm) return
      const pt = svgEl.createSVGPoint()
      pt.x = e.clientX
      pt.y = e.clientY
      const svgPt = pt.matrixTransform(ctm.inverse())
      setMousePos({ x: Math.round(svgPt.x), y: Math.round(svgPt.y) })
    }
    window.addEventListener('mousemove', handleMove)
    return () => window.removeEventListener('mousemove', handleMove)
  }, [])

  const devices = currentProject?.devices ?? []
  const connections = currentProject?.connections ?? []
  const selectedCount = selectedDeviceIds.length

  return (
    <div className="flex h-7 items-center border-t border-panel-border bg-panel-bg px-3 text-[11px] text-text-muted select-none">
      <div className="flex items-center gap-4">
        <span>
          X: {mousePos.x} &nbsp; Y: {mousePos.y}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center gap-4">
        <span>{devices.length} 设备</span>
        <span className="text-panel-border">|</span>
        <span>{connections.length} 连线</span>
        {selectedCount > 0 && (
          <>
            <span className="text-panel-border">|</span>
            <span className="text-accent-cyan">{selectedCount} 选中</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={toggleGridSnap}
          className={`flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
            gridSnap
              ? 'text-accent-cyan hover:bg-panel-hover'
              : 'text-text-muted hover:bg-panel-hover hover:text-text-secondary'
          }`}
        >
          <Grid3x3 size={12} />
          <span>吸附 {gridSnap ? '开' : '关'}</span>
        </button>
        <button
          onClick={toggleConnectionMode}
          className={`flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
            connectionMode === 'bezier'
              ? 'text-accent-cyan hover:bg-panel-hover'
              : 'text-accent-orange hover:bg-panel-hover'
          }`}
        >
          {connectionMode === 'bezier' ? <Spline size={12} /> : <Route size={12} />}
          <span>{connectionMode === 'bezier' ? '曲线' : '折线'}</span>
        </button>
        <span className="text-text-secondary">{Math.round(zoom * 100)}%</span>
      </div>
    </div>
  )
}
