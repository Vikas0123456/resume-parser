import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

const useDownloadWithAuth = () => {
  const { isAuthenticated } = useAuth()
  const [showLoginModal, setShowLoginModal] = useState(false)
  const [showSignupModal, setShowSignupModal] = useState(false)
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false)
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false)

  // Listen for authentication success events
  useEffect(() => {
    const handleAuthSuccess = () => {
      // User is now authenticated - they can manually click download button
      // No automatic download execution
    }

    window.addEventListener('authSuccess', handleAuthSuccess)
    return () => window.removeEventListener('authSuccess', handleAuthSuccess)
  }, [])

  const requireAuthForDownload = (downloadFunction, ...args) => {
    if (isAuthenticated()) {
      // User is authenticated, proceed with download
      downloadFunction(...args)
    } else {
      // User is not authenticated, show login modal
      // User will need to click download button again after login
      setShowLoginModal(true)
    }
  }

  const handleLoginSuccess = () => {
    // User is now authenticated - they can manually click download button
    // No automatic download execution
    window.dispatchEvent(new CustomEvent('authSuccess'))
  }

  const handleSignupSuccess = () => {
    // User is now authenticated - they can manually click download button
    // No automatic download execution
    window.dispatchEvent(new CustomEvent('authSuccess'))
  }

  const handleResetSuccess = () => {
    // User is now authenticated - they can manually click download button
    // No automatic download execution
    window.dispatchEvent(new CustomEvent('authSuccess'))
  }

  const handleLoginModalClose = () => {
    setShowLoginModal(false)
  }

  const handleSignupModalClose = () => {
    setShowSignupModal(false)
  }

  const handleForgotPasswordModalClose = () => {
    setShowForgotPasswordModal(false)
  }

  const handleResetPasswordModalClose = () => {
    setShowResetPasswordModal(false)
  }

  const showSignup = () => {
    setShowLoginModal(false)
    setShowSignupModal(true)
  }

  const showForgotPassword = () => {
    setShowLoginModal(false)
    setShowForgotPasswordModal(true)
  }

  const handleGoogleLogin = (loginWithGoogle) => {
    // Get current page URL for return after login
    const currentUrl = window.location.pathname + window.location.search
    loginWithGoogle(currentUrl)
  }

  const showResetPassword = () => {
    setShowForgotPasswordModal(false)
    setShowResetPasswordModal(true)
  }

  const backToLogin = () => {
    setShowSignupModal(false)
    setShowForgotPasswordModal(false)
    setShowResetPasswordModal(false)
    setShowLoginModal(true)
  }

  return {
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
  }
}

export default useDownloadWithAuth
