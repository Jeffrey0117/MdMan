import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import './markdown-preview.css'

interface MarkdownPreviewProps {
  content: string
  basePath?: string
}

export function MarkdownPreview({
  content,
  basePath
}: MarkdownPreviewProps): JSX.Element {
  return (
    <div className="h-full overflow-y-auto p-6 bg-gray-900 markdown-preview">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          img: ({ src, alt, ...props }) => {
            let resolvedSrc = src ?? ''
            if (
              basePath &&
              src &&
              !src.startsWith('http') &&
              !src.startsWith('data:') &&
              !src.startsWith('file://')
            ) {
              resolvedSrc = `file://${basePath.replace(/\\/g, '/')}/${src}`
            }
            return <img src={resolvedSrc} alt={alt} {...props} />
          }
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
