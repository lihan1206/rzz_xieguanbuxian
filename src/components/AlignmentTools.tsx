import { useMemo, useCallback } from 'react'
import {
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
  Space,
} from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'

export default function AlignmentTools() {
  const { currentProject, deviceTypes, updateDevice } = useProjectStore()
  const { selectedDeviceIds } = useEditorStore()

  const selectedDevices = useMemo(() => {
    if (!currentProject || selectedDeviceIds.length < 2) return []
    return currentProject.devices.filter((d) => selectedDeviceIds.includes(d.id))
  }, [currentProject, selectedDeviceIds])

  const getDeviceRect = useCallback(
    (d: (typeof selectedDevices)[number]) => {
      const dt = deviceTypes.find((t) => t.id === d.typeId)
      const w = dt?.width ?? 120
      const h = dt?.height ?? 80
      return { x: d.x, y: d.y, w, h, cx: d.x + w / 2, cy: d.y + h / 2 }
    },
    [deviceTypes]
  )

  const alignLeft = useCallback(() => {
    if (selectedDevices.length < 2) return
    const minX = Math.min(...selectedDevices.map((d) => d.x))
    selectedDevices.forEach((d) => updateDevice(d.id, { x: minX }))
  }, [selectedDevices, updateDevice])

  const alignCenterH = useCallback(() => {
    if (selectedDevices.length < 2) return
    const rects = selectedDevices.map(getDeviceRect)
    const avgCx = rects.reduce((s, r) => s + r.cx, 0) / rects.length
    selectedDevices.forEach((d, i) => updateDevice(d.id, { x: avgCx - rects[i].w / 2 }))
  }, [selectedDevices, updateDevice, getDeviceRect])

  const alignRight = useCallback(() => {
    if (selectedDevices.length < 2) return
    const rects = selectedDevices.map(getDeviceRect)
    const maxRight = Math.max(...rects.map((r) => r.x + r.w))
    selectedDevices.forEach((d, i) => updateDevice(d.id, { x: maxRight - rects[i].w }))
  }, [selectedDevices, updateDevice, getDeviceRect])

  const alignTop = useCallback(() => {
    if (selectedDevices.length < 2) return
    const minY = Math.min(...selectedDevices.map((d) => d.y))
    selectedDevices.forEach((d) => updateDevice(d.id, { y: minY }))
  }, [selectedDevices, updateDevice])

  const alignCenterV = useCallback(() => {
    if (selectedDevices.length < 2) return
    const rects = selectedDevices.map(getDeviceRect)
    const avgCy = rects.reduce((s, r) => s + r.cy, 0) / rects.length
    selectedDevices.forEach((d, i) => updateDevice(d.id, { y: avgCy - rects[i].h / 2 }))
  }, [selectedDevices, updateDevice, getDeviceRect])

  const alignBottom = useCallback(() => {
    if (selectedDevices.length < 2) return
    const rects = selectedDevices.map(getDeviceRect)
    const maxBottom = Math.max(...rects.map((r) => r.y + r.h))
    selectedDevices.forEach((d, i) => updateDevice(d.id, { y: maxBottom - rects[i].h }))
  }, [selectedDevices, updateDevice, getDeviceRect])

  const distributeH = useCallback(() => {
    if (selectedDevices.length < 3) return
    const rects = selectedDevices.map(getDeviceRect)
    const sorted = rects
      .map((r, i) => ({ ...r, idx: i }))
      .sort((a, b) => a.cx - b.cx)
    const first = sorted[0].cx
    const last = sorted[sorted.length - 1].cx
    const step = (last - first) / (sorted.length - 1)
    sorted.forEach((r, i) => {
      const newCx = first + step * i
      updateDevice(selectedDevices[r.idx].id, { x: newCx - r.w / 2 })
    })
  }, [selectedDevices, updateDevice, getDeviceRect])

  const distributeV = useCallback(() => {
    if (selectedDevices.length < 3) return
    const rects = selectedDevices.map(getDeviceRect)
    const sorted = rects
      .map((r, i) => ({ ...r, idx: i }))
      .sort((a, b) => a.cy - b.cy)
    const first = sorted[0].cy
    const last = sorted[sorted.length - 1].cy
    const step = (last - first) / (sorted.length - 1)
    sorted.forEach((r, i) => {
      const newCy = first + step * i
      updateDevice(selectedDevices[r.idx].id, { y: newCy - r.h / 2 })
    })
  }, [selectedDevices, updateDevice, getDeviceRect])

  if (selectedDevices.length < 2) return null

  const btnClass =
    'flex h-7 w-7 items-center justify-center rounded text-text-muted transition-colors hover:bg-panel-hover hover:text-text-primary'

  return (
    <div className="pointer-events-auto absolute left-1/2 top-3 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded border border-panel-border bg-panel-bg/90 px-1.5 py-1 shadow-lg backdrop-blur-sm">
      <button onClick={alignLeft} className={btnClass} title="左对齐">
        <AlignStartVertical size={14} />
      </button>
      <button onClick={alignCenterH} className={btnClass} title="水平居中">
        <AlignCenterVertical size={14} />
      </button>
      <button onClick={alignRight} className={btnClass} title="右对齐">
        <AlignEndVertical size={14} />
      </button>
      <div className="mx-1 h-4 w-px bg-panel-border" />
      <button onClick={alignTop} className={btnClass} title="顶对齐">
        <AlignStartHorizontal size={14} />
      </button>
      <button onClick={alignCenterV} className={btnClass} title="垂直居中">
        <AlignCenterHorizontal size={14} />
      </button>
      <button onClick={alignBottom} className={btnClass} title="底对齐">
        <AlignEndHorizontal size={14} />
      </button>
      <div className="mx-1 h-4 w-px bg-panel-border" />
      <button onClick={distributeH} className={btnClass} title="水平等距分布">
        <Space size={14} className="rotate-90" />
      </button>
      <button onClick={distributeV} className={btnClass} title="垂直等距分布">
        <Space size={14} />
      </button>
    </div>
  )
}
