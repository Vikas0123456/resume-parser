import React, { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, Download, Trash2, RefreshCw, CheckCircle, AlertCircle, Star, TrendingUp } from 'lucide-react'
import useDownloadWithAuth from '../hooks/useDownloadWithAuth'
import LoginModal from '../components/LoginModal'
import SignupModal from '../components/SignupModal'
import ForgotPasswordModal from '../components/ForgotPasswordModal'
import ResetPasswordModal from '../components/ResetPasswordModal'
import './ResumeParser.css'

const ResumeParser = () => {
  const { t } = useTranslation()
  const [file, setFile] = useState(null)
  const [extractedData, setExtractedData] = useState(null)
  const [atsScore, setAtsScore] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState(null)
  const [downloadFormat, setDownloadFormat] = useState('json')
  
  const {
    requireAuthForDownload,
    showLoginModal,
    showSignupModal,
    showForgotPasswordModal,
    showResetPasswordModal,
    handleLoginSuccess,
    handleSignupSuccess,
    handleResetSuccess,
    handleLoginModalClose,
    handleSignupModalClose,
    handleForgotPasswordModalClose,
    handleResetPasswordModalClose,
    showSignup,
    showForgotPassword,
    showResetPassword,
    handleGoogleLogin,
    backToLogin
  } = useDownloadWithAuth()

  const onDrop = useCallback((acceptedFiles) => {
    const selectedFile = acceptedFiles[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setExtractedData(null)
      setAtsScore(null)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/msword': ['.doc'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt']
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: false
  })

  const handleExtract = async () => {
    if (!file) return

    setIsProcessing(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('http://localhost:5000/api/parse-resume', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to parse resume')
      }

      const result = await response.json()
      setExtractedData(result.data)
      setAtsScore(result.atsScore)
    } catch (err) {
      setError(err.message || t('parser.extractionError'))
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDownload = async (format = downloadFormat) => {
    if (!extractedData) return

    try {
      if (format === 'json') {
        const dataStr = JSON.stringify(extractedData, null, 2)
        const dataBlob = new Blob([dataStr], { type: 'application/json' })
        const url = URL.createObjectURL(dataBlob)
        const link = document.createElement('a')
        link.href = url
        link.download = 'extracted-resume-data.json'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      } else {
        const response = await fetch(`http://localhost:5000/api/download/${format}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(extractedData)
        })

        if (!response.ok) {
          throw new Error('Failed to generate file')
        }

        const blob = await response.blob()
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `resume-data.${format}`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
      }
    } catch (error) {
      setError('Failed to download file: ' + error.message)
    }
  }

  const handleClear = () => {
    setFile(null)
    setExtractedData(null)
    setAtsScore(null)
    setError(null)
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="resume-parser">
      <div className="container">
        <div className="parser-header">
          <h1 className="parser-title">{t('parser.title')}</h1>
          <p className="parser-description">
            {t('parser.upload.description')}
          </p>
        </div>

        <div className="parser-content">
          <div className="upload-section">
            <div
              {...getRootProps()}
              className={`upload-area ${isDragActive ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
            >
              <input {...getInputProps()} />
              <div className="upload-content">
                {file ? (
                  <div className="file-info">
                    <FileText className="file-icon" />
                    <div className="file-details">
                      <h3 className="file-name">{file.name}</h3>
                      <p className="file-size">{formatFileSize(file.size)}</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleClear()
                      }}
                      className="remove-file"
                    >
                      <Trash2 className="remove-icon" />
                    </button>
                  </div>
                ) : (
                  <div className="upload-placeholder">
                    <Upload className="upload-icon" />
                    <h3 className="upload-title">
                      {isDragActive ? t('parser.upload.dragDrop') : t('parser.upload.dragDrop')}
                    </h3>
                    <p className="upload-subtitle">
                      Supported formats: PDF, DOC, DOCX, TXT
                    </p>
                    <p className="upload-note">
                      {t('parser.upload.maxSize')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {file && (
              <div className="upload-actions">
                <button
                  onClick={handleExtract}
                  disabled={isProcessing}
                  className="btn btn-primary"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="btn-icon spinning" />
                      {t('parser.upload.processing')}
                    </>
                  ) : (
                    <>
                      <FileText className="btn-icon" />
                      {t('parser.actions.extract')}
                    </>
                  )}
                </button>
                <button
                  onClick={handleClear}
                  className="btn btn-secondary"
                >
                  <Trash2 className="btn-icon" />
                  {t('parser.actions.clear')}
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="error-message">
              <AlertCircle className="error-icon" />
              <span>{error}</span>
            </div>
          )}

          {atsScore && (
            <div className="ats-score">
              <div className="ats-header">
                <h2 className="ats-title">
                  <TrendingUp className="ats-icon" />
                  ATS Score Analysis
                </h2>
                <div className="score-display">
                  <div className="score-circle">
                    <span className="score-number">{atsScore.score}</span>
                    <span className="score-max">/{atsScore.maxScore}</span>
                  </div>
                  <div className="score-grade">Grade: {atsScore.grade}</div>
                </div>
              </div>
              <div className="ats-feedback">
                <h3>Recommendations:</h3>
                <ul>
                  {atsScore.feedback.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {extractedData && (
            <div className="extracted-data">
              <div className="data-header">
                <h2 className="data-title">
                  <CheckCircle className="success-icon" />
                  {t('parser.extractedData.title')}
                </h2>
                <div className="download-section">
                  <select 
                    value={downloadFormat} 
                    onChange={(e) => setDownloadFormat(e.target.value)}
                    className="format-select"
                  >
                    <option value="json">JSON</option>
                    <option value="pdf">PDF</option>
                    <option value="docx">Word</option>
                    <option value="txt">TXT</option>
                  </select>
                  <button
                    onClick={() => requireAuthForDownload(handleDownload, downloadFormat)}
                    className="btn btn-success"
                  >
                    <Download className="btn-icon" />
                    Download {downloadFormat.toUpperCase()}
                  </button>
                </div>
              </div>

              <div className="data-content">
                {extractedData.personalInfo && (
                  <div className="data-section">
                    <h3 className="section-title">{t('parser.extractedData.personalInfo')}</h3>
                    <div className="data-grid">
                      {Object.entries(extractedData.personalInfo).map(([key, value]) => (
                        <div key={key} className="data-field">
                          <span className="field-label">{key}:</span>
                          <span className="field-value">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {extractedData.experience && extractedData.experience.length > 0 && (
                  <div className="data-section">
                    <h3 className="section-title">{t('parser.extractedData.experience')}</h3>
                    <div className="experience-list">
                      {extractedData.experience.map((exp, index) => (
                        <div key={index} className="experience-item">
                          <h4 className="job-title">{exp.role || exp.title}</h4>
                          <p className="company">{exp.company}</p>
                          <p className="duration">
                            {exp.start_date && exp.end_date ? `${exp.start_date} - ${exp.end_date}` : 
                             exp.duration || `${exp.start_date || ''} ${exp.end_date || ''}`}
                          </p>
                          {exp.description && <p className="description">{exp.description}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {extractedData.education && extractedData.education.length > 0 && (
                  <div className="data-section">
                    <h3 className="section-title">{t('parser.extractedData.education')}</h3>
                    <div className="education-list">
                      {extractedData.education.map((edu, index) => (
                        <div key={index} className="education-item">
                          <h4 className="degree">{edu.degree}</h4>
                          <p className="institution">{edu.university || edu.institution}</p>
                          <p className="year">{edu.year}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {extractedData.skills && extractedData.skills.length > 0 && (
                  <div className="data-section">
                    <h3 className="section-title">{t('parser.extractedData.skills')}</h3>
                    <div className="skills-list">
                      {extractedData.skills.map((skill, index) => (
                        <span key={index} className="skill-tag">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {extractedData.projects && extractedData.projects.length > 0 && (
                  <div className="data-section">
                    <h3 className="section-title">Projects</h3>
                    <div className="projects-list">
                      {extractedData.projects.map((project, index) => (
                        <div key={index} className="project-item">
                          <h4 className="project-title">{project.title}</h4>
                          {project.description && <p className="project-description">{project.description}</p>}
                          {project.technologies && project.technologies.length > 0 && (
                            <div className="project-technologies">
                              {project.technologies.map((tech, techIndex) => (
                                <span key={techIndex} className="tech-tag">
                                  {tech}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {!file && !extractedData && (
            <div className="empty-state">
              <FileText className="empty-icon" />
              <h3 className="empty-title">{t('parser.noData')}</h3>
              <p className="empty-description">
                Upload a resume file to get started with data extraction.
              </p>
            </div>
          )}
        </div>
      </div>
      
      <LoginModal
        isOpen={showLoginModal}
        onClose={handleLoginModalClose}
        onLoginSuccess={handleLoginSuccess}
        onShowSignup={showSignup}
        onShowForgotPassword={showForgotPassword}
        onGoogleLogin={handleGoogleLogin}
      />
      
      <SignupModal
        isOpen={showSignupModal}
        onClose={handleSignupModalClose}
        onSignupSuccess={handleSignupSuccess}
      />
      
      <ForgotPasswordModal
        isOpen={showForgotPasswordModal}
        onClose={handleForgotPasswordModalClose}
        onBackToLogin={backToLogin}
        onResetSuccess={showResetPassword}
      />
      
      <ResetPasswordModal
        isOpen={showResetPasswordModal}
        onClose={handleResetPasswordModalClose}
        onResetSuccess={handleResetSuccess}
      />
    </div>
  )
}

export default ResumeParser
