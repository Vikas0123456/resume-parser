import React, { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useDropzone } from 'react-dropzone'
import { FileText, File, Download, Upload, ArrowRight, CheckCircle, AlertCircle, Loader, RefreshCw, X, Image as ImageIcon, Plus, Trash2 } from 'lucide-react'
import useDownloadWithAuth from '../hooks/useDownloadWithAuth'
import LoginModal from '../components/LoginModal'
import SignupModal from '../components/SignupModal'
import ForgotPasswordModal from '../components/ForgotPasswordModal'
import ResetPasswordModal from '../components/ResetPasswordModal'
import './DocumentConverter.css'

const DocumentConverter = () => {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState('pdf-to-word')
  const [files, setFiles] = useState([])
  const [converting, setConverting] = useState(false)
  const [converted, setConverted] = useState(false)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState(0)
  const [convertedFileUrl, setConvertedFileUrl] = useState(null)
  const [convertedFileName, setConvertedFileName] = useState(null)
  const [showPreview, setShowPreview] = useState(false)
  const [pageCount, setPageCount] = useState(0)
  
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

  function getAllowedTypes(tab) {
    switch(tab) {
      case 'pdf-to-word':
        return { 'application/pdf': ['.pdf'] }
      case 'word-to-pdf':
        return { 
          'application/msword': ['.doc'],
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx']
        }
      case 'pdf-to-image':
        return { 'application/pdf': ['.pdf'] }
      case 'image-to-pdf':
        return {
          'image/jpeg': ['.jpg', '.jpeg'],
          'image/png': ['.png'],
          'image/webp': ['.webp'],
          'image/gif': ['.gif']
        }
      default:
        return {}
    }
  }

  const allowedTypes = getAllowedTypes(activeTab)
  const isMultipleFiles = activeTab === 'image-to-pdf'

  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      if (isMultipleFiles) {
        setFiles(prev => [...prev, ...acceptedFiles])
      } else {
        setFiles([acceptedFiles[0]])
      }
      setConverted(false)
      setError(null)
      setProgress(0)
    }
  }, [isMultipleFiles])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: allowedTypes,
    maxFiles: isMultipleFiles ? 20 : 1,
    multiple: isMultipleFiles
  })

  const removeFile = (index) => {
    setFiles(files.filter((_, i) => i !== index))
  }

  const handleConvert = async () => {
    if (files.length === 0) return

    setConverting(true)
    setError(null)
    setProgress(10)
    setShowPreview(false)
    
    // Clean up previous conversion
    if (convertedFileUrl) {
      window.URL.revokeObjectURL(convertedFileUrl)
    }

    const formData = new FormData()
    
    if (isMultipleFiles) {
      files.forEach(file => formData.append('files', file))
    } else {
      formData.append('file', files[0])
    }

    const endpoints = {
      'pdf-to-word': 'http://localhost:5000/api/convert/pdf-to-word',
      'word-to-pdf': 'http://localhost:5000/api/convert/word-to-pdf',
      'pdf-to-image': 'http://localhost:5000/api/convert/pdf-to-image',
      'image-to-pdf': 'http://localhost:5000/api/convert/image-to-pdf'
    }

    try {
      // Start with realistic progress simulation
      setProgress(10)
      
      // Simulate file upload progress
      const uploadProgress = setInterval(() => {
        setProgress(prev => {
          if (prev < 25) return prev + 2
          return prev
        })
      }, 100)

      const response = await fetch(endpoints[activeTab], {
        method: 'POST',
        body: formData
      })

      clearInterval(uploadProgress)
      setProgress(30)

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Conversion failed')
      }

      // Simulate processing progress
      const processingProgress = setInterval(() => {
        setProgress(prev => {
          if (prev < 85) return prev + 3
          return prev
        })
      }, 200)

      const blob = await response.blob()
      
      clearInterval(processingProgress)
      setProgress(90)
      
      // Validate blob
      if (!blob || blob.size === 0) {
        throw new Error('Received empty file from server')
      }
      
      console.log('Received blob:', blob.type, blob.size, 'bytes')
      
      // Get metadata from headers
      const filename = response.headers.get('X-Filename') || getDefaultFilename()
      const pages = response.headers.get('X-Page-Count')
      if (pages) setPageCount(parseInt(pages))
      
      console.log('Converted filename:', filename)
      
      // Create blob URL for preview/download
      const url = window.URL.createObjectURL(blob)
      console.log('Created blob URL:', url)
      
      setConvertedFileUrl(url)
      setConvertedFileName(filename)
      
      setProgress(100)
      setConverted(true)
      
      setTimeout(() => {
        setProgress(0)
      }, 2000)
    } catch (err) {
      setError(err.message || t('converter.errors.conversionFailed'))
      setProgress(0)
    } finally {
      setConverting(false)
    }
  }

  const getDefaultFilename = () => {
    if (files.length === 0) return 'converted'
    
    const baseName = files[0].name.split('.')[0]
    switch(activeTab) {
      case 'pdf-to-word': return `${baseName}.docx`
      case 'word-to-pdf': return `${baseName}.pdf`
      case 'pdf-to-image': return `${baseName}.png`
      case 'image-to-pdf': return `${baseName}.pdf`
      default: return 'converted'
    }
  }

  const handleDownload = () => {
    if (!convertedFileUrl || !convertedFileName) return
    
    const a = document.createElement('a')
    a.href = convertedFileUrl
    a.download = convertedFileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const handlePreview = (e) => {
    e.preventDefault()
    e.stopPropagation()
    console.log('Preview clicked, setting showPreview to true')
    setShowPreview(true)
  }

  const handleClosePreview = () => {
    setShowPreview(false)
  }

  const handleReset = () => {
    // Clean up blob URL
    if (convertedFileUrl) {
      window.URL.revokeObjectURL(convertedFileUrl)
    }
    
    setFiles([])
    setConverted(false)
    setError(null)
    setProgress(0)
    setConvertedFileUrl(null)
    setConvertedFileName(null)
    setShowPreview(false)
    setPageCount(0)
  }

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    handleReset()
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const canPreview = () => {
    return activeTab === 'pdf-to-word' || activeTab === 'word-to-pdf' || activeTab === 'image-to-pdf' || activeTab === 'pdf-to-image'
  }

  return (
    <div className="document-converter">
      <div className="converter-container">
        {/* Header */}
        <div className="converter-header">
          <div className="header-content">
            <h1 className="converter-title">{t('converter.title')}</h1>
            <p className="converter-subtitle">{t('converter.subtitle')}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="converter-tabs">
          <button
            className={`tab-button ${activeTab === 'pdf-to-word' ? 'active' : ''}`}
            onClick={() => handleTabChange('pdf-to-word')}
          >
            <FileText className="tab-icon" />
            <div className="tab-content">
              <span className="tab-title">{t('converter.tabs.pdfToWord')}</span>
              <span className="tab-desc">{t('converter.tabs.pdfToWordDesc')}</span>
            </div>
          </button>
          <button
            className={`tab-button ${activeTab === 'word-to-pdf' ? 'active' : ''}`}
            onClick={() => handleTabChange('word-to-pdf')}
          >
            <File className="tab-icon" />
            <div className="tab-content">
              <span className="tab-title">{t('converter.tabs.wordToPdf')}</span>
              <span className="tab-desc">{t('converter.tabs.wordToPdfDesc')}</span>
            </div>
          </button>
          <button
            className={`tab-button ${activeTab === 'pdf-to-image' ? 'active' : ''}`}
            onClick={() => handleTabChange('pdf-to-image')}
          >
            <ImageIcon className="tab-icon" />
            <div className="tab-content">
              <span className="tab-title">{t('converter.tabs.pdfToJpg')}</span>
              <span className="tab-desc">{t('converter.tabs.pdfToJpgDesc')}</span>
            </div>
          </button>
          <button
            className={`tab-button ${activeTab === 'image-to-pdf' ? 'active' : ''}`}
            onClick={() => handleTabChange('image-to-pdf')}
          >
            <RefreshCw className="tab-icon" />
            <div className="tab-content">
              <span className="tab-title">{t('converter.tabs.imageToPdf')}</span>
              <span className="tab-desc">{t('converter.tabs.imageToPdfDesc')}</span>
            </div>
          </button>
        </div>

        {/* Upload Area */}
        <div className="converter-content">
          {files.length === 0 ? (
            <div
              {...getRootProps()}
              className={`upload-area ${isDragActive ? 'drag-active' : ''}`}
            >
              <input {...getInputProps()} />
              <div className="upload-icon-wrapper">
                <Upload className="upload-icon" />
              </div>
              <h3 className="upload-title">
                {isDragActive ? t('converter.upload.dropHere') : t('converter.upload.dragDrop')}
              </h3>
              <p className="upload-subtitle">{t('converter.upload.orClick')}</p>
              <div className="upload-info">
                <p className="upload-format">
                  {t(`converter.upload.${activeTab.replaceAll('-', '')}Format`)}
                </p>
                {isMultipleFiles && (
                  <p className="upload-multiple">{t('converter.upload.multiple')}</p>
                )}
                <p className="upload-size">{t('converter.upload.maxSize')}</p>
              </div>
            </div>
          ) : (
            <div className="file-preview">
              {/* File List */}
              <div className="files-list">
                {files.map((file, index) => (
                  <div key={index} className="file-item">
                    <div className="file-icon-wrapper">
                      {activeTab.includes('image') ? (
                        <ImageIcon className="file-icon" />
                      ) : activeTab.includes('pdf') ? (
                        <FileText className="file-icon" />
                      ) : (
                        <File className="file-icon" />
                      )}
                    </div>
                    <div className="file-details">
                      <h4 className="file-name">{file.name}</h4>
                      <p className="file-size">{formatFileSize(file.size)}</p>
                    </div>
                    {isMultipleFiles && !converting && !converted && (
                      <button 
                        className="remove-file-btn"
                        onClick={() => removeFile(index)}
                      >
                        <Trash2 className="icon" />
                      </button>
                    )}
                  </div>
                ))}
                
                {isMultipleFiles && !converting && !converted && (
                  <div {...getRootProps()} className="add-more-btn">
                    <input {...getInputProps()} />
                    <Plus className="icon" />
                    <span>{t('converter.upload.addMore')}</span>
                  </div>
                )}
              </div>

              {converted && (
                <div className="conversion-success">
                  <CheckCircle className="success-icon" />
                  <p className="success-text">{t('converter.status.converted')}</p>
                  {pageCount > 1 && (
                    <p className="page-info">{t('converter.status.pages', { count: pageCount })}</p>
                  )}
                </div>
              )}

              {error && (
                <div className="error-message">
                  <AlertCircle className="error-icon" />
                  <p>{error}</p>
                </div>
              )}

              {converting && (
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${progress}%` }}></div>
                  <span className="progress-text">{progress}%</span>
                </div>
              )}

              <div className="file-actions">
                {!converting && !converted && (
                  <>
                    <button
                      className="btn btn-primary btn-convert"
                      onClick={handleConvert}
                    >
                      {t('converter.buttons.convert')}
                      <ArrowRight className="btn-icon" />
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={handleReset}
                    >
                      {t('converter.buttons.cancel')}
                    </button>
                  </>
                )}
                {converting && (
                  <button className="btn btn-primary btn-converting" disabled>
                    <Loader className="btn-icon spinning" />
                    {t('converter.buttons.converting')}
                  </button>
                )}
                {converted && (
                  <div className="converted-actions">
                    <button
                      className="btn btn-primary"
                      onClick={() => requireAuthForDownload(handleDownload)}
                    >
                      <Download className="btn-icon" />
                      {t('converter.buttons.download')}
                    </button>
                    {canPreview() && (
                      <button
                        className="btn btn-secondary"
                        onClick={handlePreview}
                        type="button"
                      >
                        <FileText className="btn-icon" />
                        {t('converter.buttons.preview')}
                      </button>
                    )}
                    <button
                      className="btn btn-secondary"
                      onClick={handleReset}
                    >
                      <RefreshCw className="btn-icon" />
                      {t('converter.buttons.convertAnother')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Preview Modal */}
        {showPreview && convertedFileUrl && canPreview() && (
          <div className="preview-modal" onClick={handleClosePreview}>
            <div className="preview-content" onClick={(e) => e.stopPropagation()}>
              <div className="preview-header">
                <h3>{t('converter.preview.title')}</h3>
                <button className="preview-close" onClick={handleClosePreview}>
                  <X className="icon" />
                </button>
              </div>
              <div className="preview-body">
                {activeTab === 'pdf-to-image' ? (
                  <img src={convertedFileUrl} alt="Converted" className="image-preview" />
                ) : activeTab === 'pdf-to-word' ? (
                  <div className="word-preview">
                    <div className="preview-notice">
                      <FileText className="preview-icon" />
                      <h4>Word Document Ready</h4>
                      <div className="document-info">
                        <div className="info-item">
                          <span className="info-label">File:</span>
                          <span className="info-value">{convertedFileName}</span>
                        </div>
                        <div className="info-item">
                          <span className="info-label">Format:</span>
                          <span className="info-value">Microsoft Word (.docx)</span>
                        </div>
                        <div className="info-item">
                          <span className="info-label">Status:</span>
                          <span className="info-value success">✓ Conversion Complete</span>
                        </div>
                      </div>
                      <p className="preview-note">Word documents are best viewed in Microsoft Word, Google Docs, or LibreOffice.</p>
                    </div>
                  </div>
                ) : (
                  <iframe
                    src={convertedFileUrl}
                    title="Document Preview"
                    className="pdf-preview"
                  />
                )}
              </div>
              <div className="preview-footer">
                <button className="btn btn-primary" onClick={() => requireAuthForDownload(handleDownload)}>
                  <Download className="btn-icon" />
                  {t('converter.buttons.download')}
                </button>
                <button className="btn btn-secondary" onClick={handleClosePreview}>
                  {t('converter.buttons.close')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Features */}
        <div className="converter-features">
          <div className="feature-item">
            <CheckCircle className="feature-icon" />
            <div className="feature-content">
              <h4>{t('converter.features.fast.title')}</h4>
              <p>{t('converter.features.fast.desc')}</p>
            </div>
          </div>
          <div className="feature-item">
            <CheckCircle className="feature-icon" />
            <div className="feature-content">
              <h4>{t('converter.features.secure.title')}</h4>
              <p>{t('converter.features.secure.desc')}</p>
            </div>
          </div>
          <div className="feature-item">
            <CheckCircle className="feature-icon" />
            <div className="feature-content">
              <h4>{t('converter.features.quality.title')}</h4>
              <p>{t('converter.features.quality.desc')}</p>
            </div>
          </div>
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

export default DocumentConverter

