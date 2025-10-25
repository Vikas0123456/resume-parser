import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { X, Mail, Lock, Eye, EyeOff, AlertCircle, UserPlus, Key } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import GoogleLoginButton from './GoogleLoginButton'
import './LoginModal.css'

const LoginModal = ({ isOpen, onClose, onLoginSuccess, onShowSignup, onShowForgotPassword, onGoogleLogin }) => {
  const { t } = useTranslation()
  const { login, loginWithGoogle } = useAuth()
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      const result = await login(formData.email, formData.password)
      
      if (result.success) {
        onLoginSuccess()
        onClose()
        setFormData({ email: '', password: '' })
      } else {
        setError(result.error || 'Login failed')
      }
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setFormData({ email: '', password: '' })
    setError('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="login-modal-overlay">
      <div className="login-modal">
        <div className="login-modal-header">
          <h2 className="login-title">Login Required</h2>
          <button 
            className="close-btn"
            onClick={handleClose}
            disabled={isLoading}
          >
            <X size={20} />
          </button>
        </div>

        <div className="login-modal-body">
          <p className="login-description">
            Please login to download files. This helps us provide better service and track usage.
          </p>

          <GoogleLoginButton 
            onClick={() => onGoogleLogin ? onGoogleLogin(loginWithGoogle) : loginWithGoogle()}
            disabled={isLoading}
          />

          <div className="divider">
            <span className="divider-text">or</span>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">
                <Mail className="input-icon" />
                Email Address
              </label>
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

            <div className="form-group">
              <label htmlFor="password" className="form-label">
                <Lock className="input-icon" />
                Password
              </label>
              <div className="password-input-container">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="form-input"
                  placeholder="Enter your password"
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="error-message">
                <AlertCircle className="error-icon" />
                {error}
              </div>
            )}

            <div className="demo-credentials">
              <p className="demo-title">Demo Credentials:</p>
              <p className="demo-info">
                <strong>Email:</strong> demo@example.com<br />
                <strong>Password:</strong> password
              </p>
            </div>

            <button
              type="submit"
              className="login-btn"
              disabled={isLoading}
            >
              {isLoading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <div className="login-footer">
            <div className="auth-links">
              <button 
                type="button"
                className="auth-link"
                onClick={onShowSignup}
                disabled={isLoading}
              >
                <UserPlus className="link-icon" />
                Create Account
              </button>
              <button 
                type="button"
                className="auth-link"
                onClick={onShowForgotPassword}
                disabled={isLoading}
              >
                <Key className="link-icon" />
                Forgot Password?
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LoginModal
