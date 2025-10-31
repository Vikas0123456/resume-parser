import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { X, Mail, Check, AlertCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import GoogleLoginButton from './GoogleLoginButton'
import './LoginModal.css'

const LoginModal = ({ isOpen, onClose, onLoginSuccess, onGoogleLogin }) => {
  const { t } = useTranslation()
  const { loginWithEmailCode, loginWithGoogle, sendVerificationCode } = useAuth()
  const [formData, setFormData] = useState({
    email: '',
    code: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isSendingCode, setIsSendingCode] = useState(false)
  const [error, setError] = useState('')
  const [codeSent, setCodeSent] = useState(false)

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    setError('')
  }

  const handleSendCode = async () => {
    if (!formData.email.trim()) {
      setError('Please enter your email address')
      return
    }

    if (!/\S+@\S+\.\S+/.test(formData.email)) {
      setError('Please enter a valid email address')
      return
    }

    setIsSendingCode(true)
    setError('')

    try {
      const result = await sendVerificationCode(formData.email)
      
      if (result.success) {
        setCodeSent(true)
        setError('')
      } else {
        setError(result.error || 'Failed to send verification code')
      }
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setIsSendingCode(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const result = await loginWithEmailCode(formData.email, formData.code)
      
      if (result.success) {
        onLoginSuccess()
        onClose()
        setFormData({ email: '', code: '' })
        setCodeSent(false)
      } else {
        setError(result.error || 'Login failed')
      }
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true)
    setError('')
    try {
      if (onGoogleLogin) {
        await onGoogleLogin(loginWithGoogle)
      } else {
        await loginWithGoogle()
      }
      onLoginSuccess()
      onClose()
    } catch (err) {
      setError(err.message || 'Google login failed')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setFormData({ email: '', code: '' })
    setError('')
    setCodeSent(false)
    onClose()
  }

  if (!isOpen) return null

  const modalContent = (
    <div className="login-modal-overlay">
      <div className="login-modal-container">
        {/* Left Panel - Welcome & Features */}
        <div className="login-modal-left">
          <h2 className="welcome-title">Welcome to Resume Parser</h2>
          <ul className="features-list">
            <li className="feature-item">
              <Check className="check-icon" />
              <span>One-step Login, Across devices access</span>
            </li>
            <li className="feature-item">
              <Check className="check-icon" />
              <span>Easy-to-use Resume Parsing features</span>
            </li>
            <li className="feature-item">
              <Check className="check-icon" />
              <span>User-friendly interface for beginners</span>
            </li>
            <li className="feature-item">
              <Check className="check-icon" />
              <span>Secure and reliable data protection</span>
            </li>
            <li className="feature-item">
              <Check className="check-icon" />
              <span>Works on both mobile and desktop browsers</span>
            </li>
          </ul>
        </div>

        {/* Right Panel - Login Form */}
        <div className="login-modal-right">
          <button 
            className="close-btn"
            onClick={handleClose}
            disabled={isLoading}
          >
            <X size={20} />
          </button>

          <h2 className="login-title">Log in</h2>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">Email</label>
              <div className="input-with-icon">
                <Mail className="input-icon-left" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter your email"
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="code" className="form-label">Verification Code</label>
              <div className="input-with-button">
                <input
                  type="text"
                  id="code"
                  name="code"
                  value={formData.code}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter code"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="send-code-btn"
                  onClick={handleSendCode}
                  disabled={isSendingCode || !formData.email}
                >
                  {isSendingCode ? 'Sending...' : codeSent ? 'Resend Code' : 'Send Code'}
                </button>
              </div>
            </div>

            {error && (
              <div className="error-message">
                <AlertCircle className="error-icon" />
                {error}
              </div>
            )}

            {codeSent && !error && (
              <div className="success-message">
                <Check className="success-icon" />
                Verification code sent to your email!
              </div>
            )}

            <button
              type="submit"
              className="login-btn"
              disabled={isLoading || !formData.code}
            >
              {isLoading ? 'Logging in...' : 'Log in'}
            </button>
          </form>

          <div className="google-login-section">
            <GoogleLoginButton 
              onClick={handleGoogleLogin}
              disabled={isLoading}
            />
          </div>
        </div>
      </div>
    </div>
  )

  return createPortal(modalContent, document.body)
}

export default LoginModal
