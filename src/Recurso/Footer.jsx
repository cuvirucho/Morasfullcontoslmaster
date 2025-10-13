import React from 'react';


function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        <span className="footer-icon">⚠️</span>
        <h2 className="footer-text">
          Esta web solo es para dueños de franquicias
        </h2>
        <a className="footer-text" > OBTEN LA TUYA  </a>
        <p className="footer-copy">&copy; {new Date().getFullYear()} Moritas COR.</p>
      </div>
    </footer>
  );
}

export default Footer;
