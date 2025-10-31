import React, { useState, useEffect, useRef } from 'react'
import { ChevronDown, LogOut, Sun, Moon, User } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import LoginModal from './LoginModal'
import './UserWidget.css'

const UserWidget = () => {
  const { user, logout, isAuthenticated } = useAuth()
  const { theme, toggleTheme, isDark } = useTheme()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [showLoginModal, setShowLoginModal] = useState(false)
  const dropdownRef = useRef(null)

  // Get user initials for avatar
  const getUserInitials = () => {
    if (!user || !user.name) return 'U'
    const names = user.name.trim().split(' ')
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase()
    }
    return names[0][0].toUpperCase()
  }

  // Mask email for display
  const getMaskedEmail = (email) => {
    if (!email) return ''
    const [username, domain] = email.split('@')
    if (username.length <= 3) {
      return `${username[0]}***@${domain}`
    }
    return `${username[0]}***${username[username.length - 1]}@${domain}`
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false)
      }
    }

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDropdownOpen])

  const handleLogout = () => {
    logout()
    setIsDropdownOpen(false)
  }

  const handleLoginSuccess = () => {
    setShowLoginModal(false)
  }

  const handleGoogleLogin = async (loginWithGoogle) => {
    const currentUrl = window.location.pathname + window.location.search
    try {
      await loginWithGoogle(currentUrl)
    } catch (error) {
      console.error('Google login failed:', error)
      throw error
    }
  }

  return (
    <>
      <div className="user-widget-container" ref={dropdownRef}>
        <button
          className="user-widget-trigger"
          onClick={() => setIsDropdownOpen(!isDropdownOpen)}
          aria-expanded={isDropdownOpen}
        >
          {isAuthenticated() ? (
            <div className="user-widget-avatar">
              {getUserInitials()}
            </div>
          ) : (
            <div className="user-widget-avatar guest-avatar">
              <User className="guest-icon" />
            </div>
          )}
        </button>

        {isDropdownOpen && (
          <div className="user-widget-dropdown">
            {isAuthenticated() ? (
              <>
                {/* User Profile Section */}
                <div className="user-widget-header">
                  <div className="user-widget-avatar-large">
                    {getUserInitials()}
                  </div>
                  <div className="user-widget-info">
                    <div className="user-widget-name">{user.name}</div>
                    <div className="user-widget-email-full">{user.email}</div>
                  </div>
                </div>

                <div className="user-widget-divider" />

                {/* Theme Toggle Item */}
                <button
                  className="user-widget-item"
                  onClick={() => {
                    toggleTheme()
                    setIsDropdownOpen(false)
                  }}
                >
                  <div className="item-icon-wrapper">
                    {isDark ? (
                      <Moon className="item-icon" />
                    ) : (
                      <Sun className="item-icon" />
                    )}
                  </div>
                  <span className="item-text">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
                  <ChevronDown className="item-chevron" style={{ transform: 'rotate(-90deg)' }} />
                </button>

                {/* Sign Out */}
                <button
                  className="user-widget-item logout-item"
                  onClick={handleLogout}
                >
                  <div className="item-icon-wrapper">
                    <LogOut className="item-icon" />
                  </div>
                  <span className="item-text">Sign Out</span>
                  <ChevronDown className="item-chevron" style={{ transform: 'rotate(-90deg)' }} />
                </button>
              </>
            ) : (
              <>
                {/* Guest User - Login Section */}
                <div className="guest-section">
                  <div className="guest-avatar-large">
                    <User className="guest-icon-large" />
                  </div>
                  <h3 className="guest-title">Welcome!</h3>
                  <p className="guest-message">Sign in to access all features</p>
                  <button
                    className="login-modal-btn"
                    onClick={() => {
                      setShowLoginModal(true)
                      setIsDropdownOpen(false)
                    }}
                  >
                    Log in
                  </button>
                </div>

                <div className="user-widget-divider" />

                {/* Theme Toggle for Guest */}
                <button
                  className="user-widget-item"
                  onClick={() => {
                    toggleTheme()
                    setIsDropdownOpen(false)
                  }}
                >
                  <div className="item-icon-wrapper">
                    {isDark ? (
                      <Moon className="item-icon" />
                    ) : (
                      <Sun className="item-icon" />
                    )}
                  </div>
                  <span className="item-text">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
                  <ChevronDown className="item-chevron" style={{ transform: 'rotate(-90deg)' }} />
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLoginSuccess={handleLoginSuccess}
        onGoogleLogin={handleGoogleLogin}
      />
    </>
  )
}

export default UserWidget

