import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'

export default function Minimap() {
  const currentProject = useProjectStore((s) => s.currentProject)
  const { zoom, panX, panY, setPan } = useEditorStore()

  if (!currentProject || currentProject.devices.length === 0) return null

  const devices = currentProject.devices
  const padding = 20

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const d of devices) {
    minX = Math.min(minX, d.x)
    minY = Math.min(minY, d.y)
    maxX = Math.max(maxX, d.x + 120)
    maxY = Math.max(maxY, d.y + 80)
  }

  const contentW = maxX - minX + padding * 2
  const contentH = maxY - minY + padding * 2

  const minimapW = 160
  const minimapH = 100
  const scale = Math.min(minimapW / contentW, minimapH / contentH)

  const offsetX = (minimapW - contentW * scale) / 2
  const offsetY = (minimapH - contentH * scale) / 2

  const svgEl = document.querySelector('[data-canvas]') as SVGSVGElement | null
  let viewportRect: { x: number; y: number; w: number; h: number } | null = null
  if (svgEl) {
    const rect = svgEl.getBoundingClientRect()
    viewportRect = {
      x: (-panX / zoom - minX + padding) * scale + offsetX,
      y: (-panY / zoom - minY + padding) * scale + offsetY,
      w: (rect.width / zoom) * scale,
      h: (rect.height / zoom) * scale,
    }
  }

  const handleMinimapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clickX = e.clientX - rect.left
    const clickY = e.clientY - rect.top

    const contentX = (clickX - offsetX) / scale + minX - padding
    const contentY = (clickY - offsetY) / scale + minY - padding

    if (svgEl) {
      const svgRect = svgEl.getBoundingClientRect()
      const newPanX = -(contentX * zoom - svgRect.width / 2)
      const newPanY = -(contentY * zoom - svgRect.height / 2)
      setPan(newPanX, newPanY)
    }
  }

  return (
    <div className="absolute bottom-3 right-3 rounded border border-panel-border bg-panel-bg/90 p-1.5 shadow-lg backdrop-blur-sm">
      <svg
        width={minimapW}
        height={minimapH}
        className="cursor-pointer"
        onClick={handleMinimapClick}
      >
        {devices.map((d) => (
          <rect
            key={d.id}
            x={(d.x - minX + padding) * scale + offsetX}
            y={(d.y - minY + padding) * scale + offsetY}
            width={120 * scale}
            height={80 * scale}
            fill="#37536e"
            stroke="#4a6a8a"
            strokeWidth={0.5}
            rx={1}
          />
        ))}
        {viewportRect && (
          <rect
            x={viewportRect.x}
            y={viewportRect.y}
            width={viewportRect.w}
            height={viewportRect.h}
            fill="none"
            stroke="#22d3a7"
            strokeWidth={1}
            opacity={0.6}
            rx={1}
          />
        )}
      </svg>
    </div>
  )
}
