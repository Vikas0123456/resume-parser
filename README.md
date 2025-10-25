# Resume Parser

A modern, AI-powered resume parsing application built with React.js and Vite. Extract structured data from resumes in multiple formats with support for various Indian languages.

## Features

- **Multi-Format Support**: Parse PDF, DOC, DOCX, and TXT files
- **AI-Powered Extraction**: Advanced text analysis and data extraction
- **ATS Score Analysis**: Get ATS (Applicant Tracking System) scores and recommendations
- **Multiple Download Formats**: Export data as PDF, Word, TXT, or JSON
- **Multi-Language Support**: Supports multiple Indian languages including Hindi, Urdu, Bhojpuri, Bengali, Tamil, Telugu, Marathi, Gujarati, and Punjabi
- **Dark/Light Theme**: Beautiful, responsive design with theme switching
- **Backend API**: Node.js backend with Express for advanced file processing
- **Modern UI**: Clean, intuitive interface with smooth animations

## Supported Languages

- English
- Hindi (हिन्दी)
- Urdu (اردو)
- Bhojpuri (भोजपुरी)
- Bengali (বাংলা)
- Tamil (தமிழ்)
- Telugu (తెలుగు)
- Marathi (मराठी)
- Gujarati (ગુજરાતી)
- Punjabi (ਪੰਜਾਬੀ)

## Technologies Used

### Frontend
- **React.js** - Frontend framework
- **Vite** - Build tool and development server
- **i18next** - Internationalization
- **React Router** - Client-side routing
- **Lucide React** - Icon library
- **React Dropzone** - File upload handling

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **Mammoth** - Word document parsing
- **PDF-Parse** - PDF document parsing
- **Puppeteer** - PDF generation
- **Multer** - File upload handling
- **Natural** - Natural language processing
- **Compromise** - Text analysis

## Getting Started

### Prerequisites

- Node.js (version 16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd resume-parser
```

2. Install all dependencies (frontend and backend):
```bash
npm run install:all
```

3. Start both frontend and backend servers:
```bash
npm run dev:full
```

4. Open your browser and navigate to `http://localhost:5173` (frontend) and `http://localhost:5000` (backend API)

### Alternative: Run Frontend and Backend Separately

**Frontend only:**
```bash
npm run dev
```

**Backend only:**
```bash
npm run backend:dev
```

### Building for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Usage

1. **Upload Resume**: Drag and drop or click to upload your resume file (PDF, DOC, DOCX, or TXT)
2. **Extract Data**: Click the "Extract Data" button to parse the resume
3. **View ATS Score**: Get your ATS score with detailed feedback and recommendations
4. **View Results**: Review the extracted information including personal details, experience, education, skills, and more
5. **Download Data**: Export the extracted data in multiple formats (PDF, Word, TXT, or JSON)
6. **Language Support**: Switch between different Indian languages using the language selector
7. **Theme Toggle**: Switch between light and dark themes

## ATS Score Analysis

The application provides ATS (Applicant Tracking System) scoring based on:

- **Essential Sections** (40 points): Personal info, experience, education, skills
- **Contact Information** (20 points): Email, phone, LinkedIn, GitHub
- **Keywords & Skills** (20 points): Technical keywords and relevant skills
- **Quantifiable Achievements** (10 points): Numbers, percentages, metrics
- **Action Verbs** (10 points): Strong action words in descriptions

The system provides a grade (A, B, C, D) and specific recommendations for improvement.

## Project Structure

```
resume-parser/
├── src/                    # Frontend source code
│   ├── components/         # Reusable UI components
│   │   ├── Header.jsx     # Navigation header
│   │   └── Header.css     # Header styles
│   ├── contexts/          # React contexts
│   │   ├── ThemeContext.jsx    # Theme management
│   │   └── LanguageContext.jsx # Language management
│   ├── locales/           # Translation files
│   │   ├── en.json        # English translations
│   │   ├── hi.json        # Hindi translations
│   │   ├── ur.json        # Urdu translations
│   │   └── ...            # Other language files
│   ├── pages/             # Page components
│   │   ├── Home.jsx       # Home page
│   │   ├── Home.css       # Home page styles
│   │   ├── ResumeParser.jsx # Resume parser page
│   │   └── ResumeParser.css # Resume parser styles
│   ├── utils/             # Utility functions
│   │   └── resumeParser.js # Resume parsing logic (legacy)
│   ├── App.jsx            # Main app component
│   ├── App.css            # Global styles
│   ├── main.jsx           # App entry point
│   └── i18n.js            # i18n configuration
├── backend/               # Backend server
│   ├── server.js          # Main server file
│   ├── package.json      # Backend dependencies
│   ├── start.js          # Startup script
│   └── README.md         # Backend documentation
├── package.json           # Frontend dependencies and scripts
├── vite.config.js        # Vite configuration
└── README.md             # This file
```

## Customization

### Adding New Languages

1. Create a new translation file in `src/locales/` (e.g., `new-lang.json`)
2. Add the language to the `languages` array in `src/contexts/LanguageContext.jsx`
3. Import and add the translation to `src/i18n.js`

### Styling

The application uses CSS custom properties for theming. You can customize colors by modifying the CSS variables in `src/index.css` and `src/App.css`.

### Resume Parsing

The resume parsing logic is in `src/utils/resumeParser.js`. You can extend this to support more file formats or improve the extraction accuracy.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test your changes
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support, please open an issue in the repository or contact the development team.
