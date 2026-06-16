import { useRef, useCallback } from 'react'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { getDeviceIcon } from '@/utils/deviceIcons'
import { log, MODULES } from '@/utils/logger'
import type { Device, DeviceType } from '../../shared/types'

interface DeviceNodeProps {
  device: Device
  deviceType: DeviceType | undefined
  isSelected: boolean
}

export default function DeviceNode({ device, deviceType, isSelected }: DeviceNodeProps) {
  const { updateDevice } = useProjectStore()
  const { selectDevice, setConnectingFrom, connectingFrom } = useEditorStore()
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  )

  const w = deviceType?.width ?? 120
  const h = deviceType?.height ?? 80

  const leftPorts = device.ports.filter((p) => p.side === 'left')
  const rightPorts = device.ports.filter((p) => p.side === 'right')

  const getPortPos = useCallback(
    (port: Device['ports'][number]) => {
      if (port.side === 'left') {
        const idx = leftPorts.indexOf(port)
        return {
          x: device.x,
          y: device.y + (idx + 1) * (h / (leftPorts.length + 1)),
        }
      }
      const idx = rightPorts.indexOf(port)
      return {
        x: device.x + w,
        y: device.y + (idx + 1) * (h / (rightPorts.length + 1)),
      }
    },
    [device.x, device.y, w, h, leftPorts, rightPorts]
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return
      e.stopPropagation()
      selectDevice([device.id])

      const svgEl = (e.target as SVGElement).closest('svg')
      if (!svgEl) return

      const point = svgEl.createSVGPoint()
      point.x = e.clientX
      point.y = e.clientY
      const ctm = svgEl.getScreenCTM()
      if (!ctm) return
      const svgPoint = point.matrixTransform(ctm.inverse())

      dragRef.current = {
        startX: svgPoint.x,
        startY: svgPoint.y,
        origX: device.x,
        origY: device.y,
      }
      log.info(MODULES.DEVICE, '开始拖拽', { deviceId: device.id, deviceName: device.name, position: { x: device.x, y: device.y } })

      const handleMove = (ev: MouseEvent) => {
        if (!dragRef.current) return
        const pt = svgEl.createSVGPoint()
        pt.x = ev.clientX
        pt.y = ev.clientY
        const sp = pt.matrixTransform(ctm.inverse())
        const dx = sp.x - dragRef.current.startX
        const dy = sp.y - dragRef.current.startY
        let newX = dragRef.current.origX + dx
        let newY = dragRef.current.origY + dy
        const { gridSnap: snap, gridSize: gs } = useEditorStore.getState()
        if (snap) {
          newX = Math.round(newX / gs) * gs
          newY = Math.round(newY / gs) * gs
        }
        updateDevice(device.id, {
          x: newX,
          y: newY,
        })
      }

      const handleUp = () => {
        dragRef.current = null
        const finalDevice = useProjectStore.getState().currentProject?.devices.find(d => d.id === device.id)
        log.info(MODULES.DEVICE, '拖拽结束', { deviceId: device.id, deviceName: device.name, position: { x: finalDevice?.x, y: finalDevice?.y } })
        window.removeEventListener('mousemove', handleMove)
        window.removeEventListener('mouseup', handleUp)
      }

      window.addEventListener('mousemove', handleMove)
      window.addEventListener('mouseup', handleUp)
    },
    [device.id, device.x, device.y, selectDevice, updateDevice]
  )

  const handlePortMouseDown = useCallback(
    (e: React.MouseEvent, port: Device['ports'][number]) => {
      e.stopPropagation()
      if (connectingFrom) {
        return
      }
      setConnectingFrom({ deviceId: device.id, portId: port.id })
      log.info(MODULES.DEVICE, '端口点击', { deviceId: device.id, portId: port.id, portLabel: port.label, portSide: port.side })
    },
    [connectingFrom, device.id, setConnectingFrom]
  )

  return (
    <g data-device={device.id} onMouseDown={handleMouseDown} className="device-node">
      <rect
        x={device.x}
        y={device.y}
        width={w}
        height={h}
        rx={6}
        fill="#243447"
        stroke={isSelected ? '#22d3a7' : '#3a5068'}
        strokeWidth={isSelected ? 2 : 1}
      />
      {isSelected && (
        <rect
          x={device.x - 2}
          y={device.y - 2}
          width={w + 4}
          height={h + 4}
          rx={8}
          fill="none"
          stroke="#22d3a7"
          strokeWidth={1}
          opacity={0.3}
        />
      )}

      <g transform={`translate(${device.x + w / 2 - 16}, ${device.y + 8})`}>
        <foreignObject width={32} height={32}>
          <div className="flex h-full w-full items-center justify-center">{getDeviceIcon(device.typeId)}</div>
        </foreignObject>
      </g>

      <text
        x={device.x + w / 2}
        y={device.y + h - 8}
        textAnchor="middle"
        fill="#f0f4f8"
        fontSize={11}
        fontFamily="inherit"
      >
        {device.name}
      </text>

      {leftPorts.map((port) => {
        const pos = getPortPos(port)
        return (
          <g key={port.id} data-port-id={port.id} onMouseDown={(e) => handlePortMouseDown(e, port)} className="port-dot">
            <circle cx={pos.x} cy={pos.y} r={5} fill="transparent" stroke="none" />
            <circle
              cx={pos.x}
              cy={pos.y}
              r={3}
              fill="#3a5068"
              stroke="#6e8498"
              strokeWidth={1}
            />
            <circle
              cx={pos.x}
              cy={pos.y}
              r={3}
              fill="#22d3a7"
              stroke="#22d3a7"
              strokeWidth={1}
              opacity={0}
              className="port-hover"
            />
            <text
              x={pos.x - 8}
              y={pos.y + 4}
              textAnchor="end"
              fill="#6e8498"
              fontSize={8}
              fontFamily="inherit"
            >
              {port.label}
            </text>
          </g>
        )
      })}

      {rightPorts.map((port) => {
        const pos = getPortPos(port)
        return (
          <g key={port.id} data-port-id={port.id} onMouseDown={(e) => handlePortMouseDown(e, port)} className="port-dot">
            <circle cx={pos.x} cy={pos.y} r={5} fill="transparent" stroke="none" />
            <circle
              cx={pos.x}
              cy={pos.y}
              r={3}
              fill="#3a5068"
              stroke="#6e8498"
              strokeWidth={1}
            />
            <circle
              cx={pos.x}
              cy={pos.y}
              r={3}
              fill="#22d3a7"
              stroke="#22d3a7"
              strokeWidth={1}
              opacity={0}
              className="port-hover"
            />
            <text
              x={pos.x + 8}
              y={pos.y + 4}
              textAnchor="start"
              fill="#6e8498"
              fontSize={8}
              fontFamily="inherit"
            >
              {port.label}
            </text>
          </g>
        )
      })}
    </g>
  )
}
