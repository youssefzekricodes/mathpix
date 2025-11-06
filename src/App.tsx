import './App.scss'
import { Icon } from '@iconify/react';
import { useState } from 'react'
import logo from './assets/logo.svg'
import { useMutation } from '@tanstack/react-query'
import { processFile, streamPdf } from './api';
const App = () => {
  const [file, setFile] = useState<File | null>(null)

  const {mutate : processFileMutation , data: processFileData} = useMutation({
    mutationFn: processFile,
  })

  const {mutate : streamPdfMutation, data: streamPdfData} = useMutation({
    mutationFn: streamPdf,
  })
  console.log({processFileData , streamPdfData})


  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setFile(file)
  }

  function handleStreamPdf() {
    if (!processFileData) return
    streamPdfMutation(processFileData.pdf_id)
  }
  function handleSubmit() {
    if (!file) return
    processFileMutation(file)
  }

  return (
    <div className='app'>
      <img src={logo} alt="logo"  className='logo'/>
        <div className="image-upload">
          <input type="file" accept="pdf" onChange={handleFileChange} />
          {!file && <Icon icon="cuida:upload-outline"  width={30} height={30} />}
          {file  && !processFileData && <div className="file-card">{file.name}</div>}
        </div>
        <button className='submit-button' disabled={!file} onClick={handleSubmit} >
          Process File <Icon icon="mdi-light:arrow-right" width={20} height={20} />
        </button>
          {processFileData && <button className='submit-button' onClick={handleStreamPdf} >Stream Pdf</button>}
    </div>
  )
}

export default App