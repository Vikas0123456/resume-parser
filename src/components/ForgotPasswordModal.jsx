import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X, Mail, ArrowLeft, AlertCircle, CheckCircle } from 'lucide-react'
import './ForgotPasswordModal.css'

const ForgotPasswordModal = ({ isOpen, onClose, onBackToLogin, onResetSuccess }) => {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleInputChange = (e) => {
    setEmail(e.target.value)
    setError('')
    setSuccess('')
  }

  const validateEmail = (email) => {
    return /\S+@\S+\.\S+/.test(email)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!email.trim()) {
      setError('Email is required')
      return
    }
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address')
      return
    }
    
    setIsLoading(true)
    setError('')
    setSuccess('')

    try {
      // Simulate API call - in real app, this would be an actual API
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Mock successful password reset request
      setSuccess('Password reset link sent to your email!')
      
      // Auto-close after success
      setTimeout(() => {
        onResetSuccess()
        onClose()
        setEmail('')
      }, 3000)
      
    } catch (err) {
      setError('Failed to send reset link. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setEmail('')
    setError('')
    setSuccess('')
    onClose()
  }

  const handleBackToLogin = () => {
    handleClose()
    onBackToLogin()
  }

  if (!isOpen) return null

  return (
    <div className="forgot-password-modal-overlay">
      <div className="forgot-password-modal">
        <div className="forgot-password-modal-header">
          <button 
            className="back-btn"
            onClick={handleBackToLogin}
            disabled={isLoading}
          >
            <ArrowLeft size={20} />
          </button>
          <h2 className="forgot-password-title">Reset Password</h2>
          <button 
            className="close-btn"
            onClick={handleClose}
            disabled={isLoading}
          >
            <X size={20} />
          </button>
        </div>

        <div className="forgot-password-modal-body">
          <p className="forgot-password-description">
            Enter your email address and we'll send you a link to reset your password.
          </p>

          <form onSubmit={handleSubmit} className="forgot-password-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                <Mail className="input-icon" />
                Email Address
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={email}
                onChange={handleInputChange}
                className="form-input"
                placeholder="Enter your email address"
                required
                disabled={isLoading}
              />
            </div>

            {error && (
              <div className="error-message">
                <AlertCircle className="error-icon" />
                {error}
              </div>
            )}

            {success && (
              <div className="success-message">
                <CheckCircle className="success-icon" />
                {success}
              </div>
            )}

            <button
              type="submit"
              className="reset-btn"
              disabled={isLoading}
            >
              {isLoading ? 'Sending Reset Link...' : 'Send Reset Link'}
            </button>
          </form>

          <div className="forgot-password-footer">
            <p className="remember-password">
              Remember your password?{' '}
              <button 
                type="button"
                className="back-to-login-link"
                onClick={handleBackToLogin}
                disabled={isLoading}
              >
                Back to Login
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordModal
