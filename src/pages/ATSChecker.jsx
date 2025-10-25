import React, { useState, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useDropzone } from 'react-dropzone'
import { 
  Upload, 
  FileText, 
  Download, 
  Trash2, 
  RefreshCw, 
  CheckCircle, 
  AlertCircle, 
  TrendingUp, 
  Target,
  BarChart3,
  Lightbulb,
  AlertTriangle,
  CheckSquare,
  XCircle,
  Star,
  Zap,
  Brain,
  FileSearch,
  Award,
  Users,
  Briefcase,
  GraduationCap,
  Wrench,
  MessageSquare,
  ArrowRight,
  Shield,
  Clock
} from 'lucide-react'
import './ATSChecker.css'

const ATSChecker = () => {
  const { t } = useTranslation()
  const [file, setFile] = useState(null)
  const [jobDescription, setJobDescription] = useState('')
  const [atsReport, setAtsReport] = useState(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState(null)
  const [showJobDescription, setShowJobDescription] = useState(false)

  const onDrop = useCallback((acceptedFiles) => {
    const selectedFile = acceptedFiles[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setAtsReport(null)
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

  const handleAnalyze = async () => {
    if (!file) return

    setIsProcessing(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('file', file)
      if (jobDescription.trim()) {
        formData.append('jobDescription', jobDescription)
      }

      const response = await fetch('http://localhost:5000/api/ats-analyze', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to analyze resume')
      }

      const result = await response.json()
      setAtsReport(result.report)
    } catch (err) {
      setError(err.message || 'Failed to analyze resume')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleClear = () => {
    setFile(null)
    setJobDescription('')
    setAtsReport(null)
    setError(null)
  }

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getScoreColor = (score) => {
    if (score >= 80) return '#10b981' // green
    if (score >= 60) return '#f59e0b' // yellow
    if (score >= 40) return '#f97316' // orange
    return '#ef4444' // red
  }

  const getScoreGrade = (score) => {
    if (score >= 90) return 'A+'
    if (score >= 80) return 'A'
    if (score >= 70) return 'B+'
    if (score >= 60) return 'B'
    if (score >= 50) return 'C+'
    if (score >= 40) return 'C'
    return 'D'
  }

  return (
    <div className="ats-checker">
      <div className="container">
        {/* Header Section */}
        <div className="ats-header">
          <div className="header-content">
            <div className="header-badge">
              <Shield className="badge-icon" />
              <span>Professional ATS Analysis</span>
            </div>
            <h1 className="ats-title">
              {t('atsChecker.title')}
            </h1>
            <p className="ats-description">
              {t('atsChecker.subtitle')}
            </p>
          </div>
        </div>

        {/* Main Content */}
        <div className="ats-content">
          {/* Upload Section */}
          <div className="upload-section">
            <div className="section-card">
              <div className="section-header">
                <h2 className="section-title">
                  <Upload className="section-icon" />
                  {t('atsChecker.upload.title')}
                </h2>
                <p className="section-description">
                  {t('atsChecker.upload.subtitle')}
                </p>
              </div>
              
              <div
                {...getRootProps()}
                className={`upload-area ${isDragActive ? 'drag-active' : ''} ${file ? 'has-file' : ''}`}
              >
                <input {...getInputProps()} />
                <div className="upload-content">
                  {file ? (
                    <div className="file-info">
                      <div className="file-icon-wrapper">
                        <FileText className="file-icon" />
                      </div>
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
                      <div className="upload-icon-wrapper">
                        <Upload className="upload-icon" />
                      </div>
                      <h3 className="upload-title">
                        {isDragActive ? t('atsChecker.upload.dragDrop') : t('atsChecker.upload.dragDrop')}
                      </h3>
                      <p className="upload-subtitle">
                        {t('atsChecker.upload.orClick')}
                      </p>
                      <div className="supported-formats">
                        <span className="format-tag">PDF</span>
                        <span className="format-tag">DOC</span>
                        <span className="format-tag">DOCX</span>
                        <span className="format-tag">TXT</span>
                      </div>
                      <p className="upload-note">
                        {t('atsChecker.upload.maxSize')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {file && (
                <div className="upload-actions">
                  <button
                    onClick={handleAnalyze}
                    disabled={isProcessing}
                    className="btn btn-primary analyze-btn"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="btn-icon spinning" />
                        {t('atsChecker.buttons.analyzing')}
                      </>
                    ) : (
                      <>
                        <Brain className="btn-icon" />
                        {t('atsChecker.buttons.analyze')}
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleClear}
                    className="btn btn-secondary"
                  >
                    <Trash2 className="btn-icon" />
                    {t('atsChecker.buttons.clear')}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Job Description Section */}
          <div className="job-description-section">
            <div className="section-card">
              <div className="section-header">
                <h2 className="section-title">
                  <Target className="section-icon" />
                  {t('atsChecker.jobDescription.title')}
                </h2>
                <p className="section-description">
                  {t('atsChecker.jobDescription.subtitle')}
                </p>
                <button
                  onClick={() => setShowJobDescription(!showJobDescription)}
                  className="toggle-btn"
                >
                  {showJobDescription ? t('atsChecker.jobDescription.hide') : t('atsChecker.jobDescription.toggle')}
                  <ArrowRight className={`toggle-arrow ${showJobDescription ? 'rotated' : ''}`} />
                </button>
              </div>
              
              {showJobDescription && (
                <div className="job-description-input">
                  <textarea
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder={t('atsChecker.jobDescription.placeholder')}
                    className="job-description-textarea"
                    rows="6"
                  />
                  <div className="job-description-note">
                    <Lightbulb className="note-icon" />
                    <span>{t('atsChecker.jobDescription.note')}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-message">
              <AlertCircle className="error-icon" />
              <div className="error-content">
                <h3>{t('common.error')}</h3>
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* ATS Report */}
          {atsReport && (
            <div className="ats-report">
              {/* Overall Score Card */}
              <div className="score-card">
                <div className="score-header">
                  <div className="score-title-section">
                    <h2 className="score-title">
                      <Award className="score-icon" />
                      {t('atsChecker.analysis.title')}
                    </h2>
                    <p className="score-subtitle">{t('atsChecker.analysis.subtitle')}</p>
                  </div>
                  <div className="score-display">
                    <div className="score-circle">
                      <span className="score-number" style={{ color: getScoreColor(atsReport.overallScore) }}>
                        {atsReport.overallScore}
                      </span>
                      <span className="score-max">/100</span>
                    </div>
                    <div className="score-grade">
                      {t('atsChecker.analysis.grade')}: <span className="grade-text" style={{ color: getScoreColor(atsReport.overallScore) }}>
                        {getScoreGrade(atsReport.overallScore)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="score-progress">
                  <div className="progress-bar">
                    <div 
                      className="progress-fill"
                      style={{ 
                        width: `${atsReport.overallScore}%`,
                        backgroundColor: getScoreColor(atsReport.overallScore)
                      }}
                    ></div>
                  </div>
                  <div className="progress-labels">
                    <span>{t('atsChecker.analysis.progress.poor')}</span>
                    <span>{t('atsChecker.analysis.progress.good')}</span>
                    <span>{t('atsChecker.analysis.progress.excellent')}</span>
                  </div>
                </div>
              </div>

              {/* Analysis Breakdown */}
              <div className="breakdown-section">
                <div className="section-header">
                  <h2 className="section-title">
                    <BarChart3 className="section-icon" />
                    {t('atsChecker.breakdown.title')}
                  </h2>
                  <p className="section-description">
                    {t('atsChecker.breakdown.subtitle')}
                  </p>
                </div>
                
                <div className="breakdown-grid">
                  {atsReport.breakdown.map((category, index) => (
                    <div key={index} className="breakdown-card">
                      <div className="breakdown-header">
                        <div className="breakdown-icon-wrapper">
                          {index === 0 && <Users className="breakdown-icon" />}
                          {index === 1 && <MessageSquare className="breakdown-icon" />}
                          {index === 2 && <Target className="breakdown-icon" />}
                          {index === 3 && <Briefcase className="breakdown-icon" />}
                          {index === 4 && <Wrench className="breakdown-icon" />}
                        </div>
                        <div className="breakdown-info">
                          <h3 className="breakdown-name">{category.name}</h3>
                          <span className="breakdown-score">{category.score}/100</span>
                        </div>
                      </div>
                      <div className="breakdown-progress">
                        <div className="progress-bar-small">
                          <div 
                            className="progress-fill-small"
                            style={{ 
                              width: `${category.score}%`,
                              backgroundColor: getScoreColor(category.score)
                            }}
                          ></div>
                        </div>
                      </div>
                      <p className="breakdown-description">{category.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI-Powered Keyword Analysis */}
              {atsReport.keywordAnalysis && (
                <div className="keyword-section">
                  <div className="section-header">
                    <h2 className="section-title">
                      <Brain className="section-icon" />
                      AI-Powered Keyword Analysis
                    </h2>
                    <p className="section-description">
                      Advanced semantic analysis using AI to understand context and meaning
                    </p>
                  </div>
                  
                  <div className="keyword-stats">
                    <div className="stat-card">
                      <div className="stat-icon">
                        <TrendingUp className="stat-icon-svg" />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">{atsReport.keywordAnalysis.matchRate}%</span>
                        <span className="stat-label">AI Match Rate</span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">
                        <CheckSquare className="stat-icon-svg" />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">{atsReport.keywordAnalysis.foundKeywords.length}</span>
                        <span className="stat-label">Semantic Matches</span>
                      </div>
                    </div>
                    <div className="stat-card">
                      <div className="stat-icon">
                        <XCircle className="stat-icon-svg" />
                      </div>
                      <div className="stat-content">
                        <span className="stat-value">{atsReport.keywordAnalysis.missingKeywords.length}</span>
                        <span className="stat-label">Missing Keywords</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Semantic Matches */}
                  {atsReport.semanticAnalysis && atsReport.semanticAnalysis.semanticMatches.length > 0 && (
                    <div className="semantic-matches">
                      <h3 className="semantic-title">
                        <Target className="semantic-icon" />
                        AI-Detected Semantic Matches
                      </h3>
                      <div className="semantic-list">
                        {atsReport.semanticAnalysis.semanticMatches.slice(0, 10).map((match, index) => (
                          <div key={index} className="semantic-item">
                            <div className="semantic-match">
                              <span className="job-keyword">{match.jobKeyword}</span>
                              <span className="match-arrow">→</span>
                              <span className="resume-keyword">{match.resumeKeyword}</span>
                            </div>
                            <div className="semantic-details">
                              <span className="similarity-score">
                                {Math.round(match.similarity * 100)}% match
                              </span>
                              <span className="relation-type">
                                {match.semanticRelation === 'semantic_equivalent' ? 'Equivalent' : 'Similar'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Missing Keywords with AI Suggestions */}
                  {atsReport.semanticAnalysis && atsReport.semanticAnalysis.missingSemantic.length > 0 && (
                    <div className="missing-keywords">
                      <h3 className="missing-title">
                        <AlertTriangle className="missing-icon" />
                        AI-Identified Missing Keywords
                      </h3>
                      <div className="missing-list">
                        {atsReport.semanticAnalysis.missingSemantic.slice(0, 8).map((missing, index) => (
                          <div key={index} className="missing-item">
                            <div className="missing-header">
                              <span className="missing-keyword">{missing.keyword}</span>
                              <span className="importance-badge">
                                Importance: {missing.importance}
                              </span>
                            </div>
                            <div className="ai-suggestions">
                              <strong>AI Suggestions:</strong> {missing.suggestions.join(', ')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* AI Context Analysis */}
              {atsReport.humanLikeInsights && (
                <div className="context-analysis">
                  <div className="section-header">
                    <h2 className="section-title">
                      <Brain className="section-icon" />
                      AI Context Analysis
                    </h2>
                    <p className="section-description">
                      Intelligent analysis of your professional profile and industry positioning
                    </p>
                  </div>
                  
                  <div className="context-grid">
                    <div className="context-card">
                      <div className="context-icon">
                        <Briefcase className="context-icon-svg" />
                      </div>
                      <div className="context-content">
                        <h3 className="context-label">Industry</h3>
                        <span className="context-value">{atsReport.humanLikeInsights.industry}</span>
                      </div>
                    </div>
                    
                    <div className="context-card">
                      <div className="context-icon">
                        <Users className="context-icon-svg" />
                      </div>
                      <div className="context-content">
                        <h3 className="context-label">Seniority Level</h3>
                        <span className="context-value">{atsReport.humanLikeInsights.seniority}</span>
                      </div>
                    </div>
                    
                    <div className="context-card">
                      <div className="context-icon">
                        <Wrench className="context-icon-svg" />
                      </div>
                      <div className="context-content">
                        <h3 className="context-label">Specialization</h3>
                        <span className="context-value">{atsReport.humanLikeInsights.specialization}</span>
                      </div>
                    </div>
                    
                    <div className="context-card">
                      <div className="context-icon">
                        <Clock className="context-icon-svg" />
                      </div>
                      <div className="context-content">
                        <h3 className="context-label">Experience Level</h3>
                        <span className="context-value">{atsReport.humanLikeInsights.experienceLevel}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Strengths and Skill Gaps */}
                  <div className="insights-section">
                    <div className="insights-column">
                      <h3 className="insights-title">
                        <CheckCircle className="insights-icon" />
                        AI-Identified Strengths
                      </h3>
                      <div className="insights-list">
                        {atsReport.humanLikeInsights.strengths.map((strength, index) => (
                          <div key={index} className="insight-item positive">
                            <CheckCircle className="insight-icon" />
                            <span>{strength}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="insights-column">
                      <h3 className="insights-title">
                        <AlertTriangle className="insights-icon" />
                        Potential Skill Gaps
                      </h3>
                      <div className="insights-list">
                        {atsReport.humanLikeInsights.skillGaps.map((gap, index) => (
                          <div key={index} className="insight-item negative">
                            <XCircle className="insight-icon" />
                            <span>{gap}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* AI Explanations */}
              {atsReport.aiExplanations && atsReport.aiExplanations.length > 0 && (
                <div className="ai-explanations">
                  <div className="section-header">
                    <h2 className="section-title">
                      <MessageSquare className="section-icon" />
                      AI-Generated Insights
                    </h2>
                    <p className="section-description">
                      Human-like explanations and recommendations from our AI analysis
                    </p>
                  </div>
                  
                  <div className="explanations-list">
                    {atsReport.aiExplanations.map((explanation, index) => (
                      <div key={index} className="explanation-item">
                        <div className="explanation-icon">
                          <Brain className="explanation-icon-svg" />
                        </div>
                        <div className="explanation-content">
                          <p className="explanation-text">{explanation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Formatting Issues */}
              {atsReport.formattingIssues && atsReport.formattingIssues.length > 0 && (
                <div className="formatting-section">
                  <div className="section-header">
                    <h2 className="section-title">
                      <AlertTriangle className="section-icon" />
                      Formatting Issues
                    </h2>
                    <p className="section-description">
                      Issues that may affect ATS compatibility
                    </p>
                  </div>
                  
                  <div className="formatting-list">
                    {atsReport.formattingIssues.map((issue, index) => (
                      <div key={index} className="formatting-item">
                        <div className="formatting-icon">
                          <AlertTriangle className="formatting-item-icon" />
                        </div>
                        <div className="formatting-content">
                          <h3 className="formatting-issue-title">{issue.title}</h3>
                          <p className="formatting-issue-description">{issue.description}</p>
                          <div className="formatting-solution">
                            <strong>💡 Solution:</strong> {issue.solution}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommendations */}
              <div className="recommendations-section">
                <div className="section-header">
                  <h2 className="section-title">
                    <Lightbulb className="section-icon" />
                    AI-Powered Recommendations
                  </h2>
                  <p className="section-description">
                    Personalized suggestions to improve your resume's ATS compatibility
                  </p>
                </div>
                
                <div className="recommendations-list">
                  {atsReport.recommendations.map((recommendation, index) => (
                    <div key={index} className="recommendation-card">
                      <div className="recommendation-header">
                        <div className="recommendation-priority">
                          <span className={`priority-badge ${recommendation.priority}`}>
                            {recommendation.priority === 'high' ? '🔴 High Priority' : 
                             recommendation.priority === 'medium' ? '🟡 Medium Priority' : '🟢 Low Priority'}
                          </span>
                          <span className="recommendation-category">{recommendation.category}</span>
                        </div>
                      </div>
                      <h3 className="recommendation-title">{recommendation.title}</h3>
                      <p className="recommendation-description">{recommendation.description}</p>
                      {recommendation.example && (
                        <div className="recommendation-example">
                          <strong>💡 Example:</strong> {recommendation.example}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Items */}
              <div className="action-items-section">
                <div className="section-header">
                  <h2 className="section-title">
                    <Zap className="section-icon" />
                    Action Items
                  </h2>
                  <p className="section-description">
                    Concrete steps to improve your resume
                  </p>
                </div>
                
                <div className="action-items-list">
                  {atsReport.actionItems.map((item, index) => (
                    <div key={index} className="action-item">
                      <div className="action-item-icon">
                        <CheckCircle className="action-item-icon-svg" />
                      </div>
                      <span className="action-item-text">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!file && !atsReport && (
            <div className="empty-state">
              <div className="empty-content">
                <div className="empty-icon-wrapper">
                  <Brain className="empty-icon" />
                </div>
                <h2 className="empty-title">{t('atsChecker.empty.title')}</h2>
                <p className="empty-description">
                  {t('atsChecker.empty.subtitle')}
                </p>
                <div className="empty-features">
                  <div className="feature-item">
                    <CheckCircle className="feature-icon" />
                    <span>{t('atsChecker.empty.features.ai')}</span>
                  </div>
                  <div className="feature-item">
                    <CheckCircle className="feature-icon" />
                    <span>{t('atsChecker.empty.features.keywords')}</span>
                  </div>
                  <div className="feature-item">
                    <CheckCircle className="feature-icon" />
                    <span>{t('atsChecker.empty.features.recommendations')}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default ATSChecker
