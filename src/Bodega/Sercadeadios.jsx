import React from 'react';

const Sercadeadios = ({ productosexpira }) => {
  const hoy = new Date();

  const productosObj = Array.isArray(productosexpira) ? productosexpira[0] : {};

  const productosFiltrados = Object.entries(productosObj)
    .filter(([key, prod]) => prod?.fechaCaducidad && typeof prod.fechaCaducidad === 'string')
    .map(([key, prod]) => {
      const fechaExpiracion = new Date(prod.fechaCaducidad);
      const diferenciaDias = Math.ceil((fechaExpiracion - hoy) / (1000 * 60 * 60 * 24));
      return {
        nombre: prod.Nombre,
        fecha: fechaExpiracion,
        diasRestantes: diferenciaDias,
        cantidadExistente: prod.cantidadExistente || 0,
        unidadDeMedida: prod.unidadDeMedida || '',
      };
    })
    .filter((producto) => producto.diasRestantes >= 0 && producto.diasRestantes <= 7);

  return (
<section className="contenedorsercadeadios">
  


    <div className="alerta-expiracion">
    
      {productosFiltrados.length === 0 ? (
        <p className='titulono'  >No hay productos por expirar en los próximos 7 días.</p>
      ) : (

        <>
      
        <h2 className="tituloexpi">Productos cerca de expiración</h2>
        <ul className="lista-productos">
          {productosFiltrados.map((producto, index) => (
            <li key={index} className="producto-item">
              <p className="fecha">{producto.fecha.toISOString().split('T')[0]}</p> {' '}
              <p className="nombre">{producto.nombre}</p> 
              <p className="existe">existe {producto.cantidadExistente} {producto.unidadDeMedida} </p> 
              
              <p className="dias-restantes">
                {producto.diasRestantes === 0
                  ? 'Expira hoy'
                  : `Faltan ${producto.diasRestantes} día${producto.diasRestantes > 1 ? 's' : ''}`}
              </p>
            </li>
          ))}
        </ul>
          </>
      )}
    </div>
      </section>
  );
};

export default Sercadeadios;




  
