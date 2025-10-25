import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { FileText, Brain, Menu, X, RefreshCw, Home, FileSearch, User, LogOut } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import ThemeToggle from './ThemeToggle'
import LanguageSelector from './LanguageSelector'
import './Header.css'

const Header = () => {
  const { t, ready } = useTranslation()
  const location = useLocation()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const { user, logout, isAuthenticated } = useAuth()
  
  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    
    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isMobileMenuOpen])
  
  // Close menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false)
  }, [location.pathname])
  
  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen)
  }
  
  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false)
  }
  
  const isActive = (path) => {
    return location.pathname === path
  }
  
  if (!ready) {
    return (
      <header className="header">
        <div className="container">
          <div className="header-content">
            <div className="logo">
              <FileText className="logo-icon" />
              <span className="logo-text">{t('header.title')}</span>
            </div>
            <div className="header-controls">
              <div className="loading">
                <div className="spinner"></div>
              </div>
            </div>
          </div>
        </div>
      </header>
    )
  }

  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <Link to="/" className="logo" onClick={closeMobileMenu}>
            <FileText className="logo-icon" />
            <span className="logo-text">{t('header.title')}</span>
          </Link>

          <button 
            className="mobile-menu-toggle" 
            onClick={toggleMobileMenu}
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <X className="menu-icon" /> : <Menu className="menu-icon" />}
          </button>

          <nav className={`nav ${isMobileMenuOpen ? 'nav-open' : ''}`}>
            <Link 
              to="/" 
              className={`nav-link ${isActive('/') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <Home className="nav-icon" />
              <span>{t('navigation.home')}</span>
            </Link>
            <Link 
              to="/parser" 
              className={`nav-link ${isActive('/parser') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <FileSearch className="nav-icon" />
              <span>{t('navigation.parser')}</span>
            </Link>
            <Link 
              to="/ats-checker" 
              className={`nav-link ${isActive('/ats-checker') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <Brain className="nav-icon" />
              <span>{t('header.atsChecker')}</span>
            </Link>
            <Link 
              to="/converter" 
              className={`nav-link ${isActive('/converter') ? 'active' : ''}`}
              onClick={closeMobileMenu}
            >
              <RefreshCw className="nav-icon" />
              <span>{t('navigation.converter')}</span>
            </Link>
          </nav>

          <div className="header-controls">
            {isAuthenticated() ? (
              <div className="user-status">
                <div className="user-info">
                  <User className="user-icon" />
                  <span className="user-name">{user?.name || 'User'}</span>
                </div>
                <button 
                  onClick={logout}
                  className="logout-btn"
                  title="Logout"
                >
                  <LogOut className="logout-icon" />
                </button>
              </div>
            ) : (
              <div className="login-status">
                <User className="user-icon" />
                <span className="login-text">Not logged in</span>
              </div>
            )}
            <LanguageSelector />
            <ThemeToggle />
          </div>
        </div>
      </div>
      {isMobileMenuOpen && <div className="nav-overlay" onClick={closeMobileMenu}></div>}
    </header>
  )
}

export default Header
