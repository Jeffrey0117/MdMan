interface VideoPlayerProps {
  filePath: string
}

export function VideoPlayer({ filePath }: VideoPlayerProps): JSX.Element {
  const fileUrl = `file://${filePath.replace(/\\/g, '/')}`

  return (
    <div className="h-full flex items-center justify-center bg-gray-900 p-4">
      <video
        src={fileUrl}
        controls
        className="max-w-full max-h-full rounded"
      >
        Your browser does not support the video tag.
      </video>
    </div>
  )
}
