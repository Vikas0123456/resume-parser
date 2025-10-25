# Resume Parser Backend

This is the backend server for the Resume Parser application, built with Node.js and Express.

## Features

- **PDF Support**: Parse PDF resumes using pdf-parse
- **Word Document Support**: Parse DOC and DOCX files using mammoth
- **Text File Support**: Parse plain text files
- **ATS Scoring**: Calculate ATS (Applicant Tracking System) scores for resumes
- **Multiple Download Formats**: Generate PDF, Word, and TXT files from parsed data
- **File Upload**: Handle file uploads with size and type validation

## Installation

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

## Running the Server

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm start
```

The server will start on port 5000 by default.

## API Endpoints

### POST /api/parse-resume
Upload and parse a resume file.

**Request:**
- Content-Type: multipart/form-data
- Body: file (PDF, DOC, DOCX, or TXT)

**Response:**
```json
{
  "success": true,
  "data": {
    "personalInfo": {...},
    "experience": [...],
    "education": [...],
    "skills": [...],
    "projects": [...],
    "certifications": [...],
    "languages": [...],
    "summary": "..."
  },
  "atsScore": {
    "score": 85,
    "maxScore": 100,
    "grade": "A",
    "feedback": ["Add more technical keywords", "Include quantifiable achievements"]
  }
}
```

### POST /api/download/:format
Download parsed resume data in various formats.

**Parameters:**
- format: pdf, docx, txt, json

**Request Body:**
```json
{
  "personalInfo": {...},
  "experience": [...],
  "education": [...],
  "skills": [...]
}
```

**Response:**
- File download with appropriate Content-Type and Content-Disposition headers

### GET /api/health
Health check endpoint.

**Response:**
```json
{
  "status": "OK",
  "message": "Resume Parser Backend is running"
}
```

## Dependencies

- **express**: Web framework
- **cors**: Cross-origin resource sharing
- **multer**: File upload handling
- **pdf-parse**: PDF text extraction
- **mammoth**: Word document parsing
- **docx**: Word document generation
- **puppeteer**: PDF generation
- **natural**: Natural language processing
- **compromise**: Text analysis

## File Structure

```
backend/
├── server.js          # Main server file
├── package.json       # Dependencies and scripts
├── start.js          # Startup script
├── README.md         # This file
└── uploads/          # Temporary file storage (created automatically)
```

## Configuration

The server can be configured using environment variables:

- `PORT`: Server port (default: 5000)
- `MAX_FILE_SIZE`: Maximum file size in bytes (default: 10MB)

## Error Handling

The server includes comprehensive error handling for:

- Invalid file types
- File size limits
- Parsing errors
- Server errors

All errors are returned with appropriate HTTP status codes and error messages.
