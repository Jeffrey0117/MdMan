import { useState, useCallback, useRef } from 'react'

interface ImageViewerProps {
  filePath: string
}

export function ImageViewer({ filePath }: ImageViewerProps): JSX.Element {
  const [scale, setScale] = useState(1)
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const lastPos = useRef({ x: 0, y: 0 })

  const fileUrl = `file://${filePath.replace(/\\/g, '/')}`

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    setScale(prev => {
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      return Math.max(0.1, Math.min(10, prev * delta))
    })
  }, [])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return
    setDragging(true)
    lastPos.current = { x: e.clientX, y: e.clientY }
  }, [])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging) return
    const dx = e.clientX - lastPos.current.x
    const dy = e.clientY - lastPos.current.y
    lastPos.current = { x: e.clientX, y: e.clientY }
    setPosition(prev => ({ x: prev.x + dx, y: prev.y + dy }))
  }, [dragging])

  const handleMouseUp = useCallback(() => {
    setDragging(false)
  }, [])

  const handleReset = useCallback(() => {
    setScale(1)
    setPosition({ x: 0, y: 0 })
  }, [])

  return (
    <div
      className="h-full flex flex-col bg-gray-900"
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-800 border-b border-gray-700 text-xs text-gray-400">
        <button
          onClick={() => setScale(prev => Math.min(10, prev * 1.2))}
          className="hover:text-gray-200 px-1"
        >
          Zoom +
        </button>
        <button
          onClick={() => setScale(prev => Math.max(0.1, prev * 0.8))}
          className="hover:text-gray-200 px-1"
        >
          Zoom -
        </button>
        <button onClick={handleReset} className="hover:text-gray-200 px-1">
          Reset
        </button>
        <span className="ml-2">{Math.round(scale * 100)}%</span>
      </div>
      <div
        className="flex-1 overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        <img
          src={fileUrl}
          alt=""
          draggable={false}
          className="max-w-none select-none"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transformOrigin: 'center center'
          }}
        />
      </div>
    </div>
  )
}
