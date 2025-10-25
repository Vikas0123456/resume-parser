import React from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { LanguageProvider } from './contexts/LanguageContext'
import { AuthProvider } from './contexts/AuthContext'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import ResumeParser from './pages/ResumeParser'
import ATSChecker from './pages/ATSChecker'
import DocumentConverter from './pages/DocumentConverter'
import './i18n'
import './styles/themes.css'
import './styles/icons.css'
import './App.css'

function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <Router>
            <div className="app">
              <Header />
              <main className="main-content">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/parser" element={<ResumeParser />} />
                  <Route path="/ats-checker" element={<ATSChecker />} />
                  <Route path="/converter" element={<DocumentConverter />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </Router>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  )
}

export default App
