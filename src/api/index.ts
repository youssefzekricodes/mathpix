interface ProcessFileResponse {
  pdf_id: string;
  [key: string]: unknown;
}

const   options_json = {
    streaming: true,
    formats: ["text", "html", "docx"],
    include_line_data: true,
    data_options: { include_tsv: true, include_latex: true }
  }

export async function processFile(
  file: File,
  onProgress?: (progress: number) => void
): Promise<ProcessFileResponse> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('options_json', JSON.stringify(options_json))

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()

    // Track upload progress
    if (onProgress) {
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const percentComplete = (event.loaded / event.total) * 100
          onProgress(percentComplete)
        }
      })
    }

    // Handle completion
    xhr.addEventListener('load', () => {
      if (xhr.status === 200 || xhr.status === 201) {
        try {
          const response: ProcessFileResponse = JSON.parse(xhr.responseText)
          resolve(response)
        } catch (error) {
          reject(new Error('Failed to parse response'))
        }
      } else {
        reject(new Error(`Upload failed with status ${xhr.status}`))
      }
    })

    // Handle errors
    xhr.addEventListener('error', () => {
      reject(new Error('Network error during upload'))
    })

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload cancelled'))
    })

    // Open and send request
    xhr.open('POST', 'http://localhost:3001/api/pdf')
    xhr.send(formData)
  })
}

export interface StreamEvent {
  type: string;
  data: Record<string, unknown>;
}

export interface StreamedData {
  text?: string;
  html?: string;
  docx?: Blob;
  mmd?: string;
  latex?: string;
  [key: string]: unknown;
}

export async function streamPdf(
  pdf_id: string,
  onChunk?: (event: StreamEvent) => void,
  onProgress?: (loaded: number, total: number) => void
): Promise<StreamedData> {
  return new Promise((resolve, reject) => {
    const eventSource = new EventSource(
      `http://localhost:3001/api/pdf/${pdf_id}/stream?page_ranges=1`
    );

    const streamedData: StreamedData = {};
    let totalEvents = 0;
    let processedEvents = 0;
    let hasReceivedData = false;
    const timeoutId = setTimeout(() => {
      if (hasReceivedData) {
        // Data was received, resolve with what we have
        eventSource.close();
        resolve(streamedData);
      } else {
        // No data received
        eventSource.close();
        reject(new Error('Stream connection timeout - no data received'));
      }
    }, 60000); // 60 second timeout

    eventSource.addEventListener('message', (event) => {
      try {
        hasReceivedData = true;
        const eventData = event.data?.trim();

        if (!eventData) return;

        console.log('Stream event received:', eventData.substring(0, 100));

        // Try to parse as JSON
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(eventData);
        } catch {
          // If not JSON, try to extract the type and content
          console.warn('Event data is not JSON:', eventData.substring(0, 50));
          return;
        }

        const streamEvent: StreamEvent = {
          type: parsed.type as string || 'unknown',
          data: parsed,
        };

        // Call progress callback
        totalEvents += 1;
        processedEvents += 1;
        if (onProgress) {
          onProgress(processedEvents, totalEvents + 5);
        }

        // Call chunk callback for real-time updates
        if (onChunk) {
          onChunk(streamEvent);
        }

        // Store data by type - handle nested properties
        if (parsed.type === 'mmd' && (parsed.mmd || parsed.data)) {
          streamedData.mmd = (parsed.mmd || parsed.data) as string;
        } else if (parsed.type === 'text' && (parsed.text || parsed.data)) {
          streamedData.text = (parsed.text || parsed.data) as string;
        } else if (parsed.type === 'html' && (parsed.html || parsed.data)) {
          streamedData.html = (parsed.html || parsed.data) as string;
        } else if (parsed.type === 'latex' && (parsed.latex || parsed.data)) {
          streamedData.latex = (parsed.latex || parsed.data) as string;
        }
      } catch (error) {
        console.error('Failed to process event:', error);
      }
    });

    eventSource.addEventListener('done', () => {
      clearTimeout(timeoutId);
      eventSource.close();
      resolve(streamedData);
    });

    eventSource.addEventListener('error', (e) => {
      clearTimeout(timeoutId);
      console.error('EventSource error:', e, 'readyState:', eventSource.readyState);

      eventSource.close();

      // Check if connection closed naturally (readyState === CLOSED)
      if (eventSource.readyState === EventSource.CLOSED && hasReceivedData) {
        // Connection closed normally after receiving data
        resolve(streamedData);
      } else if (hasReceivedData && Object.keys(streamedData).length > 0) {
        // We have data even if connection errored
        resolve(streamedData);
      } else if (!hasReceivedData) {
        reject(new Error('Stream connection error - no data received'));
      } else {
        resolve(streamedData);
      }
    });

    // Cleanup on unsubscribe
    return () => {
      clearTimeout(timeoutId);
      eventSource.close();
    };
  })
}