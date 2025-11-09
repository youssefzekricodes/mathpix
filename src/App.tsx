import './App.scss'
import { Icon } from '@iconify/react';
import { useState } from 'react'
import logo from './assets/logo.svg'
import { useMutation } from '@tanstack/react-query'
import { processFile, streamPdf } from './api';
import type { StreamedData, StreamEvent } from './api';

interface ProcessFileResponse {
  pdf_id: string;
  [key: string]: unknown;
}

type ResultFormat = 'text' | 'html' | 'mmd' | 'latex';

const App = () => {
  const [file, setFile] = useState<File | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [streamData, setStreamData] = useState<StreamedData | null>(null)
  const [streamProgress, setStreamProgress] = useState(0)
  const [activeFormat, setActiveFormat] = useState<ResultFormat>('text')
  const [realtimeEvents, setRealtimeEvents] = useState<StreamEvent[]>([])

  const {mutate : processFileMutation , data: processFileData, isPending: isProcessing} = useMutation<ProcessFileResponse, Error, File>({
    mutationFn: (file: File) => processFile(file, setUploadProgress),
    onSuccess: () => {
      setUploadProgress(0)
    },
    onError: () => {
      setUploadProgress(0)
    }
  })

  const {mutate : streamPdfMutation, isPending: isStreaming} = useMutation<StreamedData, Error, string>({
    mutationFn: (pdf_id: string) => streamPdf(pdf_id, handleStreamChunk, setStreamProgress),
    onSuccess: (data) => {
      setStreamData(data)
      setStreamProgress(0)
    },
    onError: () => {
      setStreamProgress(0)
    }
  })

  function handleStreamChunk(event: StreamEvent) {
    setRealtimeEvents((prev) => [...prev.slice(-9), event])
  }

  console.log({processFileData , streamData})


  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setFile(file)
  }

  function handleStreamPdf() {
    if (!processFileData) return
    setStreamData(null)
    setStreamProgress(0)
    setRealtimeEvents([])
    setActiveFormat('text')
    streamPdfMutation(processFileData.pdf_id)
  }

  function handleSubmit() {
    if (!file) return
    setUploadProgress(0)
    setStreamData(null)
    setStreamProgress(0)
    setRealtimeEvents([])
    processFileMutation(file)
  }

  function handleReset() {
    setFile(null)
    setUploadProgress(0)
    setStreamData(null)
    setStreamProgress(0)
    setRealtimeEvents([])
    setActiveFormat('text')
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => {
      alert('Copied to clipboard!')
    })
  }

  function downloadResult(format: ResultFormat) {
    const content = getResultContent()
    const element = document.createElement('a')

    let filename = `document.${format}`
    let mimeType = 'text/plain'

    if (format === 'html') {
      mimeType = 'text/html'
      filename = 'document.html'
    } else if (format === 'mmd') {
      mimeType = 'text/markdown'
      filename = 'document.md'
    } else if (format === 'latex') {
      mimeType = 'text/plain'
      filename = 'document.tex'
    } else if (format === 'text') {
      mimeType = 'text/plain'
      filename = 'document.txt'
    }

    element.setAttribute('href', `data:${mimeType};charset=utf-8,${encodeURIComponent(content)}`)
    element.setAttribute('download', filename)
    element.style.display = 'none'
    document.body.appendChild(element)
    element.click()
    document.body.removeChild(element)
  }

  function getResultContent(): string {
    if (!streamData) return ''
    switch (activeFormat) {
      case 'text':
        return streamData.text || 'No text content available'
      case 'html':
        return streamData.html || 'No HTML content available'
      case 'mmd':
        return streamData.mmd || 'No Markdown content available'
      case 'latex':
        return streamData.latex || 'No LaTeX content available'
      default:
        return ''
    }
  }

  if (streamData) {
    return (
      <div className='app results-view'>
        <img src={logo} alt="logo"  className='logo'/>

        <div className="results-container">
          <div className="results-header">
            <h2>PDF Processing Results</h2>
            <button className='close-button' onClick={handleReset} title="Process another PDF">
              <Icon icon="mdi:close" width={20} height={20} />
            </button>
          </div>

          <div className="format-tabs">
            {(['text', 'html', 'mmd', 'latex'] as const).map((format) => (
              <button
                key={format}
                className={`tab ${activeFormat === format ? 'active' : ''}`}
                onClick={() => setActiveFormat(format)}
              >
                {format.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="results-content">
            <div className="content-area">
              {activeFormat === 'html' && streamData.html ? (
                <div
                  className="html-preview"
                  dangerouslySetInnerHTML={{ __html: streamData.html }}
                />
              ) : (
                <pre>{getResultContent()}</pre>
              )}
            </div>
            <div className="results-actions">
              <button
                className='copy-button'
                onClick={() => copyToClipboard(getResultContent())}
              >
                <Icon icon="mdi:content-copy" width={16} height={16} />
                Copy
              </button>
              <button
                className='download-button'
                onClick={() => downloadResult(activeFormat)}
              >
                <Icon icon="mdi:download" width={16} height={16} />
                Download
              </button>
            </div>
          </div>

          {realtimeEvents.length > 0 && (
            <div className="events-log">
              <h3>Stream Events ({realtimeEvents.length})</h3>
              <div className="events-list">
                {realtimeEvents.map((event, idx) => (
                  <div key={idx} className="event-item">
                    <span className="event-type">{event.type}</span>
                    <span className="event-data">
                      {JSON.stringify(event.data).substring(0, 100)}...
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className='app'>
      <img src={logo} alt="logo"  className='logo'/>
        <div className="image-upload">
          <input type="file" accept="pdf" onChange={handleFileChange} disabled={isProcessing || isStreaming} />
          {!file && <Icon icon="cuida:upload-outline"  width={30} height={30} />}
          {file  && !processFileData && <div className="file-card">{file.name}</div>}
          {isProcessing && uploadProgress > 0 && (
            <div className="upload-progress-container">
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
              <div className="progress-text">{Math.round(uploadProgress)}%</div>
            </div>
          )}
          {isStreaming && streamProgress > 0 && (
            <div className="upload-progress-container">
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${(streamProgress / 50) * 100}%` }}
                ></div>
              </div>
              <div className="progress-text">Streaming... {streamProgress} events</div>
            </div>
          )}
        </div>
        <div className="button-group">
          <button
            className='submit-button'
            disabled={!file || isProcessing || isStreaming}
            onClick={handleSubmit}
          >
            {isProcessing ? (
              <>
                <Icon icon="mdi:loading" width={20} height={20} className="spinner" /> Processing...
              </>
            ) : (
              <>
                Process File <Icon icon="mdi-light:arrow-right" width={20} height={20} />
              </>
            )}
          </button>
          {processFileData && (
            <button
              className='submit-button stream-button'
              onClick={handleStreamPdf}
              disabled={isStreaming}
            >
              {isStreaming ? (
                <>
                  <Icon icon="mdi:loading" width={20} height={20} className="spinner" /> Streaming...
                </>
              ) : (
                <>
                  Stream PDF <Icon icon="mdi:cloud-download-outline" width={20} height={20} />
                </>
              )}
            </button>
          )}
        </div>
    </div>
  )
}

export default App