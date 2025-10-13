import React from 'react';

const Foder2 = ({aydac}) => {
  const whatsappNumber = '593963200325'; // ← Reemplaza con tu número real
  const mensaje = 'Hola, necesito ayuda con'+aydac; // ← Personaliza el mensaje

  const whatsappLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(mensaje)}`;

  return (
    <footer className="footer2">
      <div className="footer-content2">
        <p className="footer-company">Moritas Corp ©</p>
        <p className="footer-description">
          Franquicia de cafeterías con sabor auténtico y atención de calidad.
        </p>
        <p className="footer-contact">
          ¿Dudas o necesitas ayuda?&nbsp;
          <a href={whatsappLink} target="_blank" rel="noopener noreferrer">
            Contactanos
          </a>
        </p>
      </div>
    </footer>
  );
};

export default Foder2;
