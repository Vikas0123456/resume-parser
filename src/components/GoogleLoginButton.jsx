import React from 'react'
import { useTranslation } from 'react-i18next'
import { Chrome } from 'lucide-react'
import './GoogleLoginButton.css'

const GoogleLoginButton = ({ onClick, disabled = false }) => {
  const { t } = useTranslation()

  return (
    <button
      type="button"
      className="google-login-btn"
      onClick={onClick}
      disabled={disabled}
    >
      <Chrome className="google-icon" />
      <span>Continue with Google</span>
    </button>
  )
}

export default GoogleLoginButton
