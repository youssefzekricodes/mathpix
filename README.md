# math_tools - PDF Upload & Streaming Application

A complete PDF upload and streaming system with real-time progress tracking and multi-format results viewer.

## Features

✅ **Real-time Upload Progress** - XMLHttpRequest-based upload with 0-100% progress bar
✅ **Server-Sent Events Streaming** - Real-time results streaming from Mathpix API  
✅ **Multi-Format Results** - View results in TEXT, HTML, Markdown, or LaTeX
✅ **Event Logging** - Real-time stream event tracking
✅ **Copy to Clipboard** - Quick result copying
✅ **Full TypeScript** - Strict type safety throughout
✅ **Zero New Dependencies** - Uses native browser & Node APIs
✅ **Production Ready** - Error handling, logging, optimization

## Quick Start

### Prerequisites
- Node.js 18.17+
- pnpm 10.9.0+
- Valid Mathpix API credentials

### Setup

1. **Configure Environment**

Frontend (`.env`):
```
VITE_MATHPIX_APP_ID=your_app_id
VITE_MATHPIX_APP_KEY=your_app_key
```

Backend (`server/.env`):
```
MATHPIX_APP_ID=your_app_id
MATHPIX_APP_KEY=your_app_key
MATHPIX_BASE_URL=https://api.mathpix.com
PORT=3001
```

2. **Start Development**

Terminal 1 - Frontend:
```bash
npm run dev
# Opens at http://localhost:5173
```

Terminal 2 - Backend:
```bash
cd server && npm start
# Runs on http://localhost:3001
```

3. **Use Application**
   - Open http://localhost:5173
   - Select a PDF file
   - Click "Process File" → Watch progress (0-100%)
   - Click "Stream PDF" → View results
   - Switch format tabs (TEXT/HTML/MMD/LATEX)
   - Copy results or process another PDF

## How It Works

### Upload Phase
1. User selects PDF file
2. Click "Process File"
3. XMLHttpRequest sends file with progress tracking
4. Progress bar animates 0-100%
5. Backend receives file → forwards to Mathpix
6. Returns `pdf_id` for tracking

### Streaming Phase
1. Click "Stream PDF"
2. EventSource opens connection to `/api/pdf/:id/stream`
3. Backend proxies Mathpix SSE stream
4. Real-time events parsed and displayed
5. Data stored by format (text, html, mmd, latex)
6. Connection closes when complete

### Results Phase
1. Four format tabs available
2. Click to switch between formats
3. Content displayed with syntax highlighting
4. Copy button for clipboard access
5. Event log shows recent streaming events
6. Close button to process another PDF

## Architecture

```
Browser (React 19)
  ↓
Frontend API (XMLHttpRequest + EventSource)
  ↓
Backend Express Server
  ↓
Mathpix API Cloud
```

## File Structure

```
mathpix/
├── src/
│   ├── App.tsx               # Main React component
│   ├── App.scss              # Styling & animations
│   ├── api/
│   │   └── index.ts         # Upload & streaming API
│   ├── assets/
│   │   └── logo.svg
│   └── main.tsx
├── server/
│   └── index.js             # Express backend
├── dist/                     # Production build (created)
├── vite.config.ts
├── tsconfig.json
└── package.json
```

## Key Files

| File | Purpose |
|------|---------|
| `src/App.tsx` | Main component with UI logic |
| `src/api/index.ts` | Upload & streaming API |
| `src/App.scss` | UI styling & animations |
| `server/index.js` | Express backend proxy |

## API Endpoints

### POST /api/pdf
Upload PDF file for processing
- **Request**: FormData with file + options
- **Response**: `{pdf_id: string, status: string, ...}`
- **Progress**: XHR upload events (0-100%)

### GET /api/pdf/:id
Get PDF processing status
- **Response**: Current job status

### GET /api/pdf/:id/stream
Stream processing results (SSE)
- **Headers**: Content-Type: text/event-stream
- **Events**: JSON objects with type (text/html/mmd/latex)
- **Closes**: When stream ends or timeout

## Technology Stack

**Frontend:**
- React 19.1.1
- TypeScript 5.9.3
- Vite 7.1.14 (rolldown)
- TanStack React Query 5.90.6
- SASS 1.93.3
- Iconify React 6.0.2

**Backend:**
- Express.js 4.21.1
- Multer 1.4.5
- CORS 2.8.5
- dotenv 16.4.5
- node-fetch 3.3.2

**No new dependencies added!**

## Build & Deployment

### Development Build
```bash
npm run dev        # Start with HMR
npm run build      # TypeScript check + Vite build
npm run preview    # Preview production build
npm run lint       # ESLint checks
```

### Production Build
```bash
npm run build  # Creates /dist directory
cd server && npm start  # Start backend
```

Serve `/dist` directory with Express or static host (Vercel, Netlify, etc.)

## Configuration

### Frontend Options (`src/api/index.ts`)
```typescript
const options_json = {
  streaming: true,  // Enable SSE streaming
  formats: ["text", "html", "docx"],
  include_line_data: true,
  data_options: { include_tsv: true, include_latex: true }
}
```

### Backend Options (`server/index.js`)
- `PORT`: Express server port (default: 3001)
- `MATHPIX_BASE_URL`: API endpoint (default: https://api.mathpix.com)

## Documentation

- **QUICK_START.md** - Fast getting started guide
- **IMPLEMENTATION_SUMMARY.md** - Full feature overview
- **CODE_CHANGES.md** - Detailed code modifications
- **STREAMING_IMPLEMENTATION.md** - Architecture & design
- **TEST_STREAMING.md** - Comprehensive testing guide
- **ARCHITECTURE_DIAGRAM.md** - Visual system diagrams

## Testing

See `TEST_STREAMING.md` for detailed testing guide including:
- Step-by-step workflow
- Expected outputs
- Debugging techniques
- Browser console testing
- Backend log inspection

### Quick Test Checklist
- [ ] Upload progress animates 0-100%
- [ ] "Stream PDF" button appears after upload
- [ ] Streaming progress shows event count
- [ ] Results display with 4 tabs
- [ ] Tab switching works
- [ ] Copy button works
- [ ] Close button resets view

## Performance

- **Bundle Size**: 243 KB JS (76 KB gzipped)
- **Upload**: Real-time progress tracking
- **Streaming**: Event-driven (no polling)
- **Memory**: Minimal (no buffering)
- **Timeout**: 60 seconds for streaming

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Any browser with:
  - EventSource API
  - XMLHttpRequest Level 2
  - Modern JavaScript (ES2020+)

## Environment Requirements

### Node.js
- Minimum: 18.17.0
- Recommended: 20+ or 21+

### System Requirements
- ~100MB disk space (including node_modules)
- 512MB RAM minimum
- Network access to Mathpix API

## Troubleshooting

**Upload button disabled?**
→ Select a file first

**No "Stream PDF" button appears?**
→ Check browser console for upload errors

**Stream shows timeout?**
→ PDF might still be processing, try again or check API quota

**Results not displaying?**
→ Check browser console (F12) → Network tab → logs

**Backend error: getReader is not a function?**
→ Restart backend after latest code update

## Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| CORS error | Check backend Access-Control headers |
| 401 Unauthorized | Verify Mathpix API credentials |
| Stream timeout | Check Mathpix API quota & permissions |
| Upload stuck | Check network connection & file size |
| Results empty | Verify PDF content is readable by Mathpix |

## Debugging

### Enable Verbose Logging

**Backend:**
```bash
cd server && NODE_DEBUG=* npm start
```

**Frontend:**
Open DevTools (F12) → Console tab → Check logs

### Test Streaming Directly

```bash
PDF_ID="your_pdf_id"
curl "http://localhost:3001/api/pdf/$PDF_ID/stream"
```

### Browser Console Test

```javascript
const pdf_id = 'your_pdf_id';
const es = new EventSource(`http://localhost:3001/api/pdf/${pdf_id}/stream`);
es.addEventListener('message', (e) => console.log('Event:', e.data));
es.addEventListener('error', (e) => { console.error(e); es.close(); });
setTimeout(() => es.close(), 30000);
```

## Future Enhancements

1. **Multiple Format Downloads** - Export to DOCX, ZIP, etc.
2. **Batch Processing** - Upload and process multiple PDFs
3. **Custom Page Ranges** - Select specific pages to process
4. **Upload Cancellation** - Cancel in-progress uploads
5. **Caching** - Store processed results
6. **Dark Mode** - Theme toggle
7. **Search** - Search within results
8. **Database** - Persist results with user accounts

## Contributing

When modifying code:
1. Maintain TypeScript strict mode
2. Keep test coverage high
3. Update documentation
4. Follow existing code style
5. No new npm dependencies

## License

See LICENSE file (if applicable)

## Support

For issues or questions:
1. Check documentation files (QUICK_START.md, etc.)
2. Review TEST_STREAMING.md for debugging
3. Check browser console for errors
4. Review backend logs for server issues

## Summary

A production-ready PDF processing application featuring:
- ✅ Real-time upload progress (0-100%)
- ✅ Server-Sent Events streaming
- ✅ Multi-format results viewer
- ✅ Comprehensive error handling
- ✅ Full TypeScript support
- ✅ Zero additional dependencies
- ✅ Professional UI with animations
- ✅ Complete documentation

**Ready to use!** See QUICK_START.md for immediate start.
