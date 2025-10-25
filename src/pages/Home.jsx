import React from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { FileText, Brain, Globe, Download, ArrowRight, Sparkles, Target, TrendingUp, RefreshCw } from 'lucide-react'
import './Home.css'

const Home = () => {
  const { t, ready } = useTranslation()
  
  if (!ready) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading...</p>
      </div>
    )
  }

  const features = [
    {
      icon: <FileText className="feature-icon" />,
      title: t('home.features.multiFormat'),
      description: t('home.features.multiFormatDesc')
    },
    {
      icon: <Brain className="feature-icon" />,
      title: t('home.features.aiPowered'),
      description: t('home.features.aiPoweredDesc')
    },
      {
        icon: <RefreshCw className="feature-icon" />,
        title: 'Document Converter',
        description: 'Convert PDF ↔ Word, PDF ↔ Image with precision. Combine images into PDF'
      },
    {
      icon: <Download className="feature-icon" />,
      title: t('home.features.exportData'),
      description: t('home.features.exportDataDesc')
    },
    {
      icon: <Target className="feature-icon" />,
      title: t('home.features.multiLanguage'),
      description: t('home.features.multiLanguageDesc')
    }
  ]

  return (
    <div className="home">
      <div className="container">
        <div className="hero">
          <div className="hero-content">
            <div className="hero-badge">
              <Sparkles className="badge-icon" />
              <span>{t('home.badge')}</span>
            </div>
            <h1 className="hero-title">
              {t('home.title')}
            </h1>
            <p className="hero-subtitle">
              {t('home.subtitle')}
            </p>
            <div className="hero-actions">
              <Link to="/parser" className="btn btn-primary hero-btn">
                {t('home.getStarted')}
                <ArrowRight className="btn-icon" />
              </Link>
              <Link to="/ats-checker" className="btn btn-secondary hero-btn">
                <Target className="btn-icon" />
                {t('home.atsChecker')}
              </Link>
              <Link to="/converter" className="btn btn-secondary hero-btn">
                <RefreshCw className="btn-icon" />
                {t('navigation.converter')}
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-card">
              <div className="card-header">
                <div className="card-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
              <div className="card-content">
                <div className="demo-section">
                  <h3>{t('home.demo.personalInfo')}</h3>
                  <div className="demo-field">
                    <span className="field-label">{t('home.demo.name')}</span>
                    <span className="field-value">{t('home.demo.sampleName')}</span>
                  </div>
                  <div className="demo-field">
                    <span className="field-label">{t('home.demo.email')}</span>
                    <span className="field-value">{t('home.demo.sampleEmail')}</span>
                  </div>
                </div>
                <div className="demo-section">
                  <h3>{t('home.demo.experience')}</h3>
                  <div className="demo-item">
                    <strong>{t('home.demo.sampleJob')}</strong>
                    <span>{t('home.demo.samplePeriod')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="features-section">
          <h2 className="section-title">{t('home.features.title')}</h2>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div key={index} className="feature-card">
                <div className="feature-icon-wrapper">
                  {feature.icon}
                </div>
                <h3 className="feature-title">{feature.title}</h3>
                <p className="feature-description">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home
