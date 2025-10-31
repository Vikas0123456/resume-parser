import { useState, useEffect } from 'react'
import { useAuth } from '../contexts/AuthContext'

const useDownloadWithAuth = () => {
  const { isAuthenticated } = useAuth()
  const [showLoginModal, setShowLoginModal] = useState(false)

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

  const handleLoginModalClose = () => {
    setShowLoginModal(false)
  }

  const handleGoogleLogin = async (loginWithGoogle) => {
    // Get current page URL for return after login
    const currentUrl = window.location.pathname + window.location.search
    try {
      await loginWithGoogle(currentUrl)
    } catch (error) {
      console.error('Google login failed:', error)
      throw error
    }
  }

  return {
    requireAuthForDownload,
    showLoginModal,
    handleLoginSuccess,
    handleLoginModalClose,
    handleGoogleLogin
  }
}

export default useDownloadWithAuth
