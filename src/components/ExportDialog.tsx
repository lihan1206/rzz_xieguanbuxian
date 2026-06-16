import { useState, useCallback } from 'react'
import { X, Download } from 'lucide-react'
import { toPng } from 'html-to-image'
import { log, MODULES } from '@/utils/logger'

type ExportFormat = 'png' | 'svg'

interface ExportDialogProps {
  open: boolean
  onClose: () => void
}

export default function ExportDialog({ open, onClose }: ExportDialogProps) {
  const [scale, setScale] = useState(2)
  const [exportRange, setExportRange] = useState<'viewport' | 'all'>('all')
  const [format, setFormat] = useState<ExportFormat>('png')
  const [exporting, setExporting] = useState(false)

  const handleExportSvg = useCallback(() => {
    const svgEl = document.querySelector('[data-canvas]') as SVGSVGElement | null
    if (!svgEl) return

    const clone = svgEl.cloneNode(true) as SVGSVGElement
    const devices = document.querySelectorAll('[data-device]')
    if (devices.length === 0) return

    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    devices.forEach((d) => {
      const rect = d.getBoundingClientRect()
      const svgPt = svgEl.createSVGPoint()
      svgPt.x = rect.left
      svgPt.y = rect.top
      const ctm = svgEl.getScreenCTM()
      if (ctm) {
        const p = svgPt.matrixTransform(ctm.inverse())
        minX = Math.min(minX, p.x)
        minY = Math.min(minY, p.y)
      }
      svgPt.x = rect.right
      svgPt.y = rect.bottom
      if (ctm) {
        const p = svgPt.matrixTransform(ctm.inverse())
        maxX = Math.max(maxX, p.x)
        maxY = Math.max(maxY, p.y)
      }
    })

    const padding = 60
    const vbX = minX - padding
    const vbY = minY - padding
    const vbW = maxX - minX + padding * 2
    const vbH = maxY - minY + padding * 2

    clone.setAttribute('viewBox', `${vbX} ${vbY} ${vbW} ${vbH}`)
    clone.setAttribute('width', String(vbW * scale))
    clone.setAttribute('height', String(vbH * scale))
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')

    const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect')
    bgRect.setAttribute('x', String(vbX))
    bgRect.setAttribute('y', String(vbY))
    bgRect.setAttribute('width', String(vbW))
    bgRect.setAttribute('height', String(vbH))
    bgRect.setAttribute('fill', '#1b2838')
    clone.insertBefore(bgRect, clone.firstChild)

    const serializer = new XMLSerializer()
    const svgString = serializer.serializeToString(clone)
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = `xieguan-layout-${Date.now()}.svg`
    link.href = url
    link.click()
    URL.revokeObjectURL(url)
    log.info(MODULES.EXPORT, 'SVG导出完成', { viewBox: `${vbX} ${vbY} ${vbW} ${vbH}`, scale, deviceCount: devices.length })
  }, [scale])

  const handleExportPng = useCallback(async () => {
    const svgEl = document.querySelector('[data-canvas]') as SVGSVGElement | null
    if (!svgEl) return

    let targetEl: HTMLElement

    if (exportRange === 'all') {
      const clone = svgEl.cloneNode(true) as SVGSVGElement
      const devices = document.querySelectorAll('[data-device]')
      if (devices.length === 0) return

      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      devices.forEach((d) => {
        const rect = d.getBoundingClientRect()
        const svgPt = svgEl.createSVGPoint()
        svgPt.x = rect.left
        svgPt.y = rect.top
        const ctm = svgEl.getScreenCTM()
        if (ctm) {
          const p = svgPt.matrixTransform(ctm.inverse())
          minX = Math.min(minX, p.x)
          minY = Math.min(minY, p.y)
        }
        svgPt.x = rect.right
        svgPt.y = rect.bottom
        if (ctm) {
          const p = svgPt.matrixTransform(ctm.inverse())
          maxX = Math.max(maxX, p.x)
          maxY = Math.max(maxY, p.y)
        }
      })

      const padding = 60
      log.info(MODULES.EXPORT, 'PNG导出-计算边界', { bounds: { minX, minY, maxX, maxY }, padding, deviceCount: devices.length })
      clone.setAttribute(
        'viewBox',
        `${minX - padding} ${minY - padding} ${maxX - minX + padding * 2} ${maxY - minY + padding * 2}`
      )
      clone.setAttribute('width', String((maxX - minX + padding * 2) * scale))
      clone.setAttribute('height', String((maxY - minY + padding * 2) * scale))

      const container = document.createElement('div')
      container.style.position = 'absolute'
      container.style.left = '-9999px'
      container.style.top = '-9999px'
      container.style.background = '#1b2838'
      container.appendChild(clone)
      document.body.appendChild(container)
      targetEl = container
    } else {
      const wrapper = svgEl.parentElement
      if (!wrapper) return
      targetEl = wrapper
    }

    const dataUrl = await toPng(targetEl, {
      backgroundColor: '#1b2838',
      pixelRatio: scale,
      quality: 0.95,
    })

    if (exportRange === 'all') {
      targetEl.remove()
    }

    const link = document.createElement('a')
    link.download = `xieguan-layout-${Date.now()}.png`
    link.href = dataUrl
    link.click()
    log.info(MODULES.EXPORT, 'PNG导出完成', { scale, exportRange })
  }, [scale, exportRange])

  const handleExport = useCallback(async () => {
    setExporting(true)
    log.info(MODULES.EXPORT, '开始导出', { format, scale, exportRange })
    try {
      if (format === 'svg') {
        handleExportSvg()
      } else {
        await handleExportPng()
      }
    } catch (err) {
      log.error(MODULES.EXPORT, '导出失败', err)
    } finally {
      setExporting(false)
      onClose()
    }
  }, [format, handleExportSvg, handleExportPng, onClose])

  if (!open) return null

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="w-80 rounded-lg border border-panel-border bg-panel-bg shadow-2xl">
        <div className="flex items-center justify-between border-b border-panel-border px-4 py-3">
          <span className="text-sm font-semibold text-text-primary">导出</span>
          <button
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-panel-hover hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-4 px-4 py-4">
          <div>
            <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              格式
            </label>
            <div className="flex gap-2">
              {(['png', 'svg'] as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFormat(f)}
                  className={`flex-1 rounded border px-3 py-1.5 text-xs uppercase ${
                    format === f
                      ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                      : 'border-panel-border bg-canvas-bg text-text-secondary hover:border-panel-hover'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              分辨率
            </label>
            <div className="flex gap-2">
              {[1, 2, 3].map((s) => (
                <button
                  key={s}
                  onClick={() => setScale(s)}
                  className={`flex-1 rounded border px-3 py-1.5 text-xs ${
                    scale === s
                      ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                      : 'border-panel-border bg-canvas-bg text-text-secondary hover:border-panel-hover'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {format === 'png' && (
            <div>
              <label className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                导出范围
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setExportRange('viewport')}
                  className={`flex-1 rounded border px-3 py-1.5 text-xs ${
                    exportRange === 'viewport'
                      ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                      : 'border-panel-border bg-canvas-bg text-text-secondary hover:border-panel-hover'
                  }`}
                >
                  当前视图
                </button>
                <button
                  onClick={() => setExportRange('all')}
                  className={`flex-1 rounded border px-3 py-1.5 text-xs ${
                    exportRange === 'all'
                      ? 'border-accent-cyan bg-accent-cyan/10 text-accent-cyan'
                      : 'border-panel-border bg-canvas-bg text-text-secondary hover:border-panel-hover'
                  }`}
                >
                  全部内容
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-panel-border px-4 py-3">
          <button
            onClick={onClose}
            className="rounded border border-panel-border px-3 py-1.5 text-xs text-text-secondary hover:bg-panel-hover"
          >
            取消
          </button>
          <button
            onClick={handleExport}
            disabled={exporting}
            className="flex items-center gap-1.5 rounded bg-accent-cyan px-3 py-1.5 text-xs font-medium text-canvas-bg hover:bg-accent-cyanDark disabled:opacity-50"
          >
            <Download size={14} />
            {exporting ? '导出中...' : '导出'}
          </button>
        </div>
      </div>
    </div>
  )
}
