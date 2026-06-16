import { useCallback, useRef, useState, useEffect } from 'react'
import { useEditorStore } from '@/store/editorStore'

const ZOOM_SENSITIVITY = 0.001
const ZOOM_MIN = 0.1
const ZOOM_MAX = 5

export function useCanvas() {
  const {
    zoom, panX, panY,
    setZoom, setPan,
    clearSelection,
    setIsDragging,
  } = useEditorStore()

  const isPanning = useRef(false)
  const panStart = useRef({ x: 0, y: 0 })
  const spaceHeld = useRef(false)
  const [svgSize, setSvgSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const update = () => {
      const svg = document.querySelector('[data-canvas]') as SVGSVGElement | null
      if (svg) {
        const rect = svg.getBoundingClientRect()
        setSvgSize({ w: rect.width, h: rect.height })
      }
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  const onWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault()
      const delta = -e.deltaY * ZOOM_SENSITIVITY
      const newZoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom + delta * zoom))

      const rect = (e.currentTarget as SVGElement).getBoundingClientRect()
      const mouseX = e.clientX - rect.left
      const mouseY = e.clientY - rect.top

      const scale = newZoom / zoom
      const newPanX = mouseX - scale * (mouseX - panX)
      const newPanY = mouseY - scale * (mouseY - panY)

      setZoom(newZoom)
      setPan(newPanX, newPanY)
    },
    [zoom, panX, panY, setZoom, setPan]
  )

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button === 1 || (e.button === 0 && spaceHeld.current)) {
        isPanning.current = true
        panStart.current = { x: e.clientX - panX, y: e.clientY - panY }
        setIsDragging(true)
        e.preventDefault()
        return
      }
      if (e.button === 0 && (e.target as SVGElement).closest('[data-device]') === null && (e.target as SVGElement).closest('[data-connection]') === null) {
        clearSelection()
      }
    },
    [panX, panY, setIsDragging, clearSelection]
  )

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isPanning.current) return
      const newX = e.clientX - panStart.current.x
      const newY = e.clientY - panStart.current.y
      setPan(newX, newY)
    },
    [setPan]
  )

  const onMouseUp = useCallback(() => {
    if (isPanning.current) {
      isPanning.current = false
      setIsDragging(false)
    }
  }, [setIsDragging])

  const onKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault()
      spaceHeld.current = true
    }
  }, [])

  const onKeyUp = useCallback((e: KeyboardEvent) => {
    if (e.code === 'Space') {
      spaceHeld.current = false
    }
  }, [])

  const viewBox = `${-panX / zoom} ${-panY / zoom} ${svgSize.w / zoom} ${svgSize.h / zoom}`

  return {
    onWheel,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onKeyDown,
    onKeyUp,
    viewBox,
  }
}
