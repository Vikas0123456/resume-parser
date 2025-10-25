import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, Github, Linkedin, Mail } from 'lucide-react';
import './Footer.css';

const Footer = () => {
  const { t } = useTranslation();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <h3 className="footer-title">{t('footer.description')}</h3>
            <p className="footer-description">
              {t('footer.subtitle')}
            </p>
          </div>
          
          <div className="footer-section">
            <h4 className="footer-heading">{t('footer.quickLinks')}</h4>
            <ul className="footer-links">
              <li>
                <Link to="/" className="footer-link">
                  {t('footer.links.home')}
                </Link>
              </li>
              <li>
                <Link to="/parser" className="footer-link">
                  {t('footer.links.parser')}
                </Link>
              </li>
              <li>
                <Link to="/ats-checker" className="footer-link">
                  {t('footer.links.ats')}
                </Link>
              </li>
            </ul>
          </div>
          
          <div className="footer-section">
            <h4 className="footer-heading">{t('footer.features')}</h4>
            <ul className="footer-links">
              <li>{t('footer.featureList.aiAnalysis')}</li>
              <li>{t('footer.featureList.multiFormat')}</li>
              <li>{t('footer.featureList.atsOptimization')}</li>
              <li>{t('footer.featureList.professionalInsights')}</li>
            </ul>
          </div>
          
          <div className="footer-section">
            <h4 className="footer-heading">{t('footer.connect')}</h4>
            <div className="footer-social">
              <a href="https://github.com/Vikas0123456" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="GitHub">
                <Github className="social-icon" />
              </a>
              <a href="https://www.linkedin.com/in/vikas-tomar-a9756520a/" target="_blank" rel="noopener noreferrer" className="social-link" aria-label="LinkedIn">
                <Linkedin className="social-icon" />
              </a>
              <a href="mailto:vikastomar1308@gmail.com" className="social-link" aria-label="Email">
                <Mail className="social-icon" />
              </a>
            </div>
          </div>
        </div>
        
        <div className="footer-bottom">
          <div className="footer-copyright">
            <p>{t('footer.copyright', { year: currentYear })}</p>
          </div>
          <div className="footer-made-with">
            <p>
              {t('footer.madeWith')}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
