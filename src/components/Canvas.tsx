import { useCallback, useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { useCanvas } from '@/hooks/useCanvas'
import { log, MODULES } from '@/utils/logger'
import DeviceNode from './DeviceNode'
import ConnectionLine from './ConnectionLine'
import Minimap from './Minimap'
import Legend from './Legend'
import type { Device, DeviceType, Port } from '../../shared/types'

export interface CanvasHandle {
  fitToContent: () => void
}

const BOX_SELECT_THRESHOLD = 5

function snapToGrid(value: number, gridSize: number): number {
  return Math.round(value / gridSize) * gridSize
}

const Canvas = forwardRef<CanvasHandle>((_props, ref) => {
  const { currentProject, deviceTypes, addDevice, addConnection } = useProjectStore()
  const {
    selectedDeviceIds,
    selectedConnectionId,
    connectingFrom,
    setConnectingFrom,
    gridSnap,
    gridSize,
    setMousePosition,
    selectDevice,
    setZoom,
    setPan,
  } = useEditorStore()

  const svgRef = useRef<SVGSVGElement>(null)
  const [tempLineTarget, setTempLineTarget] = useState({ x: 0, y: 0 })
  const [boxSelection, setBoxSelection] = useState<{
    startX: number
    startY: number
    endX: number
    endY: number
  } | null>(null)
  const boxSelectStart = useRef<{ x: number; y: number } | null>(null)
  const isBoxSelecting = useRef(false)
  const spaceHeldRef = useRef(false)

  const { onWheel, onMouseDown, onMouseMove, onMouseUp, onKeyDown, onKeyUp, viewBox } = useCanvas()

  const fitToContent = useCallback(() => {
    if (!currentProject || currentProject.devices.length === 0) return
    const svg = svgRef.current
    if (!svg) return

    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity

    for (const device of currentProject.devices) {
      const dt = deviceTypes.find((t) => t.id === device.typeId)
      const w = dt?.width ?? 120
      const h = dt?.height ?? 80
      minX = Math.min(minX, device.x)
      minY = Math.min(minY, device.y)
      maxX = Math.max(maxX, device.x + w)
      maxY = Math.max(maxY, device.y + h)
    }

    const padding = 60
    const contentW = maxX - minX + padding * 2
    const contentH = maxY - minY + padding * 2
    const rect = svg.getBoundingClientRect()
    const scaleX = rect.width / contentW
    const scaleY = rect.height / contentH
    const newZoom = Math.min(scaleX, scaleY, 2)

    const centerX = (minX + maxX) / 2
    const centerY = (minY + maxY) / 2

    setZoom(newZoom)
    setPan(rect.width / 2 - centerX * newZoom, rect.height / 2 - centerY * newZoom)
    log.info(MODULES.CANVAS, '适配内容', { deviceCount: currentProject.devices.length, bounds: { minX, minY, maxX, maxY }, newZoom })
  }, [currentProject, deviceTypes, setZoom, setPan])

  useImperativeHandle(ref, () => ({ fitToContent }), [fitToContent])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const handler = (e: WheelEvent) => onWheel(e)
    svg.addEventListener('wheel', handler, { passive: false })
    return () => svg.removeEventListener('wheel', handler)
  }, [onWheel])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        spaceHeldRef.current = true
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyF') {
        e.preventDefault()
        fitToContent()
      }
    }
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeldRef.current = false
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [fitToContent])

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [onKeyDown, onKeyUp])

  const toSvgCoords = useCallback(
    (clientX: number, clientY: number) => {
      const svg = svgRef.current
      if (!svg) return { x: 0, y: 0 }
      const pt = svg.createSVGPoint()
      pt.x = clientX
      pt.y = clientY
      const ctm = svg.getScreenCTM()
      if (!ctm) return { x: 0, y: 0 }
      const svgPt = pt.matrixTransform(ctm.inverse())
      return { x: svgPt.x, y: svgPt.y }
    },
    []
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const raw = e.dataTransfer.getData('application/device-type')
      if (!raw || !currentProject) return
      const dt: DeviceType = JSON.parse(raw)
      const pos = toSvgCoords(e.clientX, e.clientY)
      let dropX = pos.x - (dt.width ?? 120) / 2
      let dropY = pos.y - (dt.height ?? 80) / 2
      if (gridSnap) {
        dropX = snapToGrid(dropX, gridSize)
        dropY = snapToGrid(dropY, gridSize)
      }
      const newDevice: Device = {
        id: uuidv4(),
        projectId: currentProject.id,
        typeId: dt.id,
        name: `${dt.name}-${currentProject.devices.length + 1}`,
        x: dropX,
        y: dropY,
        ports: Array.from({ length: dt.defaultPortCount }, (_, i): Port => ({
          id: uuidv4(),
          deviceId: '',
          index: i,
          label: `P${i + 1}`,
          side: i < dt.defaultPortCount / 2 ? ('left' as const) : ('right' as const),
        })).map((p) => ({ ...p, deviceId: '' })),
      }
      newDevice.ports.forEach((p) => {
        p.deviceId = newDevice.id
      })
      addDevice(newDevice)
      log.info(MODULES.CANVAS, '设备拖放', { typeId: dt.id, name: newDevice.name, position: { x: dropX, y: dropY }, gridSnap, portsCount: newDevice.ports.length })
    },
    [currentProject, addDevice, toSvgCoords, gridSnap, gridSize]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      onMouseDown(e)

      if (connectingFrom) return

      const target = e.target as SVGElement
      const isOnDevice = target.closest('[data-device]') !== null
      const isOnConnection = target.closest('[data-connection]') !== null

      if (e.button === 0 && !isOnDevice && !isOnConnection && !spaceHeldRef.current) {
        const pos = toSvgCoords(e.clientX, e.clientY)
        boxSelectStart.current = pos
        isBoxSelecting.current = true
      }
    },
    [onMouseDown, toSvgCoords, connectingFrom]
  )

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      onMouseMove(e)

      const pos = toSvgCoords(e.clientX, e.clientY)
      setMousePosition(pos)

      if (connectingFrom) {
        setTempLineTarget(pos)
      }

      if (isBoxSelecting.current && boxSelectStart.current) {
        const dx = pos.x - boxSelectStart.current.x
        const dy = pos.y - boxSelectStart.current.y
        if (Math.abs(dx) > BOX_SELECT_THRESHOLD || Math.abs(dy) > BOX_SELECT_THRESHOLD) {
          setBoxSelection({
            startX: boxSelectStart.current.x,
            startY: boxSelectStart.current.y,
            endX: pos.x,
            endY: pos.y,
          })
        }
      }
    },
    [onMouseMove, connectingFrom, toSvgCoords, setMousePosition]
  )

  const handleCanvasMouseUp = useCallback(
    (e: React.MouseEvent) => {
      onMouseUp()

      if (isBoxSelecting.current && boxSelection) {
        const selMinX = Math.min(boxSelection.startX, boxSelection.endX)
        const selMinY = Math.min(boxSelection.startY, boxSelection.endY)
        const selMaxX = Math.max(boxSelection.startX, boxSelection.endX)
        const selMaxY = Math.max(boxSelection.startY, boxSelection.endY)

        const selectedIds = (currentProject?.devices ?? [])
          .filter((device) => {
            const dt = deviceTypes.find((t) => t.id === device.typeId)
            const w = dt?.width ?? 120
            const h = dt?.height ?? 80
            return (
              device.x < selMaxX &&
              device.x + w > selMinX &&
              device.y < selMaxY &&
              device.y + h > selMinY
            )
          })
          .map((d) => d.id)

        if (selectedIds.length > 0) {
          selectDevice(selectedIds)
          log.info(MODULES.CANVAS, '框选设备', { count: selectedIds.length, deviceIds: selectedIds })
        }
      }

      isBoxSelecting.current = false
      boxSelectStart.current = null
      setBoxSelection(null)

      if (!connectingFrom) return

      const target = (e.target as SVGElement).closest('[data-device]')
      if (target) {
        const targetDeviceId = target.getAttribute('data-device')!
        if (targetDeviceId !== connectingFrom.deviceId) {
          const targetDevice = currentProject?.devices.find((d) => d.id === targetDeviceId)
          if (targetDevice) {
            const portEl = (e.target as SVGElement).closest('[data-port-id]')
            if (portEl) {
              const targetPortId = portEl.getAttribute('data-port-id')!
              const targetPort = targetDevice.ports.find((p) => p.id === targetPortId)
              if (targetPort) {
                addConnection({
                  id: uuidv4(),
                  projectId: currentProject!.id,
                  sourcePortId: connectingFrom.portId,
                  targetPortId: targetPort.id,
                  cableType: 'cat6',
                  label: '',
                })
                log.info(MODULES.CANVAS, '连线创建', { sourcePortId: connectingFrom.portId, targetPortId: targetPort.id, sourceDevice: connectingFrom.deviceId, targetDevice: targetDeviceId, cableType: 'cat6' })
              } else {
                log.warn(MODULES.CANVAS, '连线中断', { reason: 'no_port', sourceDevice: connectingFrom.deviceId, targetDevice: targetDeviceId })
              }
            } else {
              log.warn(MODULES.CANVAS, '连线中断', { reason: 'no_port', sourceDevice: connectingFrom.deviceId, targetDevice: targetDeviceId })
            }
          }
        } else {
          log.warn(MODULES.CANVAS, '连线中断', { reason: 'same_device', sourceDevice: connectingFrom.deviceId, targetDevice: targetDeviceId })
        }
      }
      setConnectingFrom(null)
    },
    [
      onMouseUp,
      boxSelection,
      currentProject,
      deviceTypes,
      selectDevice,
      connectingFrom,
      addConnection,
      setConnectingFrom,
    ]
  )

  const connectingFromDevice = currentProject?.devices.find(
    (d) => d.id === connectingFrom?.deviceId
  )
  const connectingFromPort = connectingFromDevice?.ports.find(
    (p) => p.id === connectingFrom?.portId
  )

  let tempLineStart: { x: number; y: number } | null = null
  if (connectingFromDevice && connectingFromPort) {
    const dt = deviceTypes.find((t) => t.id === connectingFromDevice.typeId)
    const w = dt?.width ?? 120
    const h = dt?.height ?? 80
    const leftPorts = connectingFromDevice.ports.filter((p) => p.side === 'left')
    const rightPorts = connectingFromDevice.ports.filter((p) => p.side === 'right')

    if (connectingFromPort.side === 'left') {
      const idx = leftPorts.findIndex((p) => p.id === connectingFromPort.id)
      tempLineStart = {
        x: connectingFromDevice.x,
        y: connectingFromDevice.y + (idx + 1) * (h / (leftPorts.length + 1)),
      }
    } else {
      const idx = rightPorts.findIndex((p) => p.id === connectingFromPort.id)
      tempLineStart = {
        x: connectingFromDevice.x + w,
        y: connectingFromDevice.y + (idx + 1) * (h / (rightPorts.length + 1)),
      }
    }
  }

  const boxSelRect = boxSelection
    ? {
        x: Math.min(boxSelection.startX, boxSelection.endX),
        y: Math.min(boxSelection.startY, boxSelection.endY),
        width: Math.abs(boxSelection.endX - boxSelection.startX),
        height: Math.abs(boxSelection.endY - boxSelection.startY),
      }
    : null

  return (
    <div className="relative flex-1 overflow-hidden bg-canvas-bg">
      <svg
        ref={svgRef}
        data-canvas
        className="svg-canvas h-full w-full"
        viewBox={viewBox}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={handleCanvasMouseMove}
        onMouseUp={handleCanvasMouseUp}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
      >
        <defs>
          <pattern
            id="grid-dots"
            x="0"
            y="0"
            width={gridSize}
            height={gridSize}
            patternUnits="userSpaceOnUse"
          >
            <circle cx={gridSize / 2} cy={gridSize / 2} r="0.8" fill="#2e4055" />
          </pattern>
        </defs>
        <rect x="-10000" y="-10000" width="20000" height="20000" fill="url(#grid-dots)" />

        {currentProject?.connections.map((conn, index) => (
          <ConnectionLine
            key={conn.id}
            connection={conn}
            devices={currentProject.devices}
            isSelected={conn.id === selectedConnectionId}
            connectionIndex={index}
          />
        ))}

        {currentProject?.devices.map((device) => (
          <DeviceNode
            key={device.id}
            device={device}
            deviceType={deviceTypes.find((dt) => dt.id === device.typeId)}
            isSelected={selectedDeviceIds.includes(device.id)}
          />
        ))}

        {connectingFrom && tempLineStart && (
          <line
            x1={tempLineStart.x}
            y1={tempLineStart.y}
            x2={tempLineTarget.x}
            y2={tempLineTarget.y}
            stroke="#22d3a7"
            strokeWidth={2}
            strokeDasharray="6 3"
            opacity={0.7}
            pointerEvents="none"
          />
        )}

        {boxSelRect && (
          <rect
            x={boxSelRect.x}
            y={boxSelRect.y}
            width={boxSelRect.width}
            height={boxSelRect.height}
            fill="rgba(34, 211, 167, 0.1)"
            stroke="#22d3a7"
            strokeWidth={1}
            strokeDasharray="4 2"
            pointerEvents="none"
          />
        )}
      </svg>

      <Minimap />
      <Legend />
    </div>
  )
})

Canvas.displayName = 'Canvas'

export default Canvas
