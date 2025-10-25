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

  useEffect(() => {
    // Check if user is logged in from localStorage
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      setUser(JSON.parse(savedUser))
    }
    
    // Check for authentication success from Google OAuth
    const urlParams = new URLSearchParams(window.location.search)
    const authSuccess = urlParams.get('auth')
    const token = urlParams.get('token')
    
    if (authSuccess === 'success' && token) {
      // Store the token
      localStorage.setItem('token', token)
      
      // Create a basic user object (in production, you'd decode the JWT)
      const userData = {
        id: 'google_user',
        email: 'user@gmail.com',
        name: 'Google User',
        loginTime: new Date().toISOString()
      }
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
      
      // Clean up URL parameters
      const newUrl = window.location.pathname
      window.history.replaceState({}, document.title, newUrl)
      
      // User is now authenticated and can download manually
      // No automatic download execution - user must click download button again
    }
    
    setIsLoading(false)
  }, [])

  const login = async (email, password) => {
    try {
      // Simple mock authentication - in real app, this would be an API call
      if (email === 'demo@example.com' && password === 'password') {
        const userData = {
          id: 1,
          email: email,
          name: 'Demo User',
          loginTime: new Date().toISOString()
        }
        setUser(userData)
        localStorage.setItem('user', JSON.stringify(userData))
        return { success: true }
      } else {
        return { success: false, error: 'Invalid credentials' }
      }
    } catch (error) {
      return { success: false, error: 'Login failed' }
    }
  }

  const loginWithGoogle = (returnUrl = window.location.pathname) => {
    // Redirect to Google OAuth with return URL
    window.location.href = `http://localhost:5000/auth/google?returnUrl=${encodeURIComponent(returnUrl)}`
  }

  const handleGoogleAuthSuccess = (token) => {
    // Store the token and user data
    localStorage.setItem('token', token)
    // You might want to decode the JWT token to get user info
    // For now, we'll set a basic user object
    const userData = {
      id: 'google_user',
      email: 'user@gmail.com',
      name: 'Google User',
      loginTime: new Date().toISOString()
    }
    setUser(userData)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const signup = async (name, email, password) => {
    try {
      // Mock signup - in real app, this would be an API call
      // For demo purposes, we'll just simulate success
      const userData = {
        id: Date.now(), // Simple ID generation
        email: email,
        name: name,
        loginTime: new Date().toISOString()
      }
      setUser(userData)
      localStorage.setItem('user', JSON.stringify(userData))
      return { success: true }
    } catch (error) {
      return { success: false, error: 'Signup failed' }
    }
  }

  const forgotPassword = async (email) => {
    try {
      // Mock forgot password - in real app, this would be an API call
      // For demo purposes, we'll just simulate success
      return { success: true }
    } catch (error) {
      return { success: false, error: 'Failed to send reset link' }
    }
  }

  const resetPassword = async (password) => {
    try {
      // Mock password reset - in real app, this would be an API call
      // For demo purposes, we'll just simulate success
      return { success: true }
    } catch (error) {
      return { success: false, error: 'Failed to reset password' }
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('user')
  }

  const isAuthenticated = () => {
    return user !== null
  }

  const value = {
    user,
    login,
    loginWithGoogle,
    handleGoogleAuthSuccess,
    signup,
    forgotPassword,
    resetPassword,
    logout,
    isAuthenticated,
    isLoading
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
