import React from 'react';


const Finanzasdecompras = ({ numerorelisada,fechaInicio, fechaFin, nombreFiltro, totalPrecio, ordenesFiltradas }) => {
  if (!ordenesFiltradas || ordenesFiltradas.length === 0) {
    return (
      <div className="finanzas-compras-empty">
          <p>No hay compras registradas</p>
      </div>
    );
  }

  return (
    <div className="finanzas-compras">
      <h2 className="finanzas-compras-title">Resumen de Compras Realizadas</h2>
      <div className="finanzas-compras-info">
        <p>
          <span className="finanzas-compras-label">Periodo:</span> {fechaInicio} - {fechaFin}
        </p>
        <p>
         <h2 className='finanzas-compras-label'   >Órdenes realizadas: {numerorelisada} </h2>
        </p>
        <p>
          <span className="finanzas-compras-label">
            Total de inversión{nombreFiltro ? ` en ${nombreFiltro}` : ''}:
          </span>{' '}
          <span className="finanzas-compras-amount">${totalPrecio}</span>
        </p>
      </div>
    </div>
  );
};

export default Finanzasdecompras;
