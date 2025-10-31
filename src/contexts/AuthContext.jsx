import React, { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext()

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [token, setToken] = useState(null)

  const API_BASE_URL = 'http://localhost:5000'

  useEffect(() => {
    // Check if user is logged in from localStorage
    const savedUser = localStorage.getItem('user')
    const savedToken = localStorage.getItem('token')
    
    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser))
      setToken(savedToken)
    }
    
    // Check for authentication success from Google OAuth
    const urlParams = new URLSearchParams(window.location.search)
    const authSuccess = urlParams.get('auth')
    const tokenParam = urlParams.get('token')
    
    if (authSuccess === 'success' && tokenParam) {
      // Store the token
      localStorage.setItem('token', tokenParam)
      setToken(tokenParam)
      
      // Fetch user profile
      fetchUserProfile(tokenParam)
      
      // Clean up URL parameters
      const newUrl = window.location.pathname
      window.history.replaceState({}, document.title, newUrl)
    }
    
    // Listen for authentication updates from other tabs
    const handleAuthSuccess = (event) => {
      const { user, token } = event.detail
      setUser(user)
      setToken(token)
      localStorage.setItem('user', JSON.stringify(user))
      localStorage.setItem('token', token)
    }
    
    window.addEventListener('authSuccess', handleAuthSuccess)
    
    setIsLoading(false)
    
    return () => {
      window.removeEventListener('authSuccess', handleAuthSuccess)
    }
  }, [])

  const fetchUserProfile = async (authToken) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.success) {
          setUser(data.user)
          localStorage.setItem('user', JSON.stringify(data.user))
        }
      }
    } catch (error) {
      console.error('Error fetching user profile:', error)
    }
  }

  const sendVerificationCode = async (email) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/send-verification-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      })
      
      const data = await response.json()
      
      if (data.success) {
        return { success: true, message: data.message }
      } else {
        return { success: false, error: data.error || 'Failed to send verification code' }
      }
    } catch (error) {
      console.error('Send verification code error:', error)
      return { success: false, error: 'Network error. Please try again.' }
    }
  }

  const loginWithEmailCode = async (email, code) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login-with-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, code })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setUser(data.user)
        setToken(data.token)
        localStorage.setItem('user', JSON.stringify(data.user))
        localStorage.setItem('token', data.token)
        return { success: true, user: data.user }
      } else {
        return { success: false, error: data.error || 'Login failed' }
      }
    } catch (error) {
      console.error('Login error:', error)
      return { success: false, error: 'Network error. Please try again.' }
    }
  }

  /**
   * Login with Google using popup window instead of redirect
   * This keeps the user on their current page during authentication
   * @param {string} returnUrl - URL to return to after successful authentication
   * @returns {Promise} Promise that resolves with authentication result
   */
  const loginWithGoogle = (returnUrl = window.location.pathname) => {
    return new Promise((resolve, reject) => {
      // Calculate center position for popup
      const popupWidth = 500
      const popupHeight = 600
      const left = Math.max(0, (window.screen.width - popupWidth) / 2 + (window.screenLeft || window.screenX || 0))
      const top = Math.max(0, (window.screen.height - popupHeight) / 2 + (window.screenTop || window.screenY || 0))
      
      // Open popup window for Google OAuth (centered)
      const popup = window.open(
        `${API_BASE_URL}/auth/google?returnUrl=${encodeURIComponent(returnUrl)}&popup=true`,
        'googleAuth',
        `width=${popupWidth},height=${popupHeight},left=${left},top=${top},scrollbars=yes,resizable=yes`
      )

      if (!popup) {
        reject(new Error('Popup blocked. Please allow popups for this site.'))
        return
      }

      // Focus the popup
      popup.focus()

      // Check if popup is closed manually
      const checkClosed = setInterval(() => {
        if (popup.closed) {
          clearInterval(checkClosed)
          window.removeEventListener('message', messageListener)
          reject(new Error('Authentication cancelled'))
        }
      }, 1000)

      // Listen for messages from the popup
      const messageListener = (event) => {
        console.log('Received message from popup:', event.data, 'Origin:', event.origin)
        
        // Accept messages from any origin for popup authentication
        // The backend will send messages with '*' origin for popup mode
        if (event.data && event.data.type) {
          if (event.data.type === 'GOOGLE_AUTH_SUCCESS') {
            console.log('Google auth success received')
            // Clean up
            window.removeEventListener('message', messageListener)
            clearInterval(checkClosed)
            popup.close()

            // Handle successful authentication
            const { token, user } = event.data
            setToken(token)
            setUser(user)
            localStorage.setItem('token', token)
            localStorage.setItem('user', JSON.stringify(user))
            
            // Broadcast authentication success to other tabs
            window.dispatchEvent(new CustomEvent('authSuccess', { 
              detail: { user, token } 
            }))
            
            resolve({ success: true, user, token })
          } else if (event.data.type === 'GOOGLE_AUTH_ERROR') {
            console.log('Google auth error received:', event.data.error)
            // Clean up
            window.removeEventListener('message', messageListener)
            clearInterval(checkClosed)
            popup.close()
            
            reject(new Error(event.data.error || 'Authentication failed'))
          }
        }
      }

      window.addEventListener('message', messageListener)
    })
  }


  const logout = () => {
    setUser(null)
    setToken(null)
    localStorage.removeItem('user')
    localStorage.removeItem('token')
  }

  const isAuthenticated = () => {
    return user !== null && token !== null
  }

  const getAuthHeaders = () => {
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    }
  }

  const value = {
    user,
    token,
    sendVerificationCode,
    loginWithEmailCode,
    loginWithGoogle,
    logout,
    isAuthenticated,
    isLoading,
    getAuthHeaders
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
