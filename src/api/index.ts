import axios from "axios"

const   options_json = {
    formats: ["text", "html", "docx"],
    include_line_data: true,
    data_options: { include_tsv: true, include_latex: true }
  }
export async function processFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('options_json', JSON.stringify(options_json))
  const response = await axios.post('http://localhost:3001/api/pdf', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    }
  })
  return response.data
}

export async function streamPdf(pdf_id: string) {
  const response = await axios.get(`http://localhost:3001/api/pdf/${pdf_id}/stream`, {
    params : {
      page_ranges	: "1"
    },
    headers: {
      'app_id': import.meta.env.VITE_MATHPIX_APP_ID,
      'app_key': import.meta.env.VITE_MATHPIX_APP_KEY
    }
  })
  return response.data
}