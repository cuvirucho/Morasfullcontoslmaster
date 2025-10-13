import React from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale'; // 👈 Para que los días salgan en español

export const Ventasdiarias = ({ ventasenlocal }) => {
  const fechaActual = new Date();
  const metaDiaria = 100; // 💰 Meta diaria ajustable

  // Filtrar ventas del día actual
  const productosDelDia = ventasenlocal.filter((v) => {
    let fechaVenta;
    if (v.createdAt?.seconds) {
      fechaVenta = new Date(v.createdAt.seconds * 1000);
    } else {
      fechaVenta = new Date(v.createdAt);
    }
    return (
      fechaVenta.getDate() === fechaActual.getDate() &&
      fechaVenta.getMonth() === fechaActual.getMonth() &&
      fechaVenta.getFullYear() === fechaActual.getFullYear()
    );
  });

  const totalDia = productosDelDia.reduce((total, p) => total + (p.total || 0), 0);
  const porcentaje = Math.min((totalDia / metaDiaria) * 100, 100);
  const gastoMax = totalDia * 0.3;
  const ahorro = totalDia * 0.5;
  const compras = totalDia * 0.2;

  // ✅ Formato de fecha con día incluido
  const formatearFecha = (timestamp) => {
    const fecha = timestamp?.seconds
      ? new Date(timestamp.seconds * 1000)
      : new Date(timestamp);
    return format(fecha, "EEEE, dd 'de' MMMM yyyy", { locale: es });
  };

  const fechaFormateada = format(fechaActual, "EEEE, dd 'de' MMMM yyyy", { locale: es });

  return (
    <div className="ventas-diarias-container">
      <h2 className="ventas-diarias-titulo">
        Ventas del día {fechaFormateada}
      </h2>

     
      {/* 🔥 Barra de progreso */}
      <div className="barra-progreso">
        <div
          className="barra-progreso-fill"
          style={{
            width: `${porcentaje}%`,
            background:
              porcentaje < 50
                ? '#ef4444' // rojo
                : porcentaje < 90
                ? '#f59e0b' // amarillo
                : '#22c55e', // verde
          }}
        ></div>
      </div>

      <p className="barra-progreso-texto">
        {porcentaje.toFixed(1)}% de la meta diaria (${metaDiaria})
      </p>
 <h3 className="ventas-diarias-subtitulo">Total del día: ${totalDia.toFixed(2)}</h3>

      {/* 💡 Resumen de distribución */}
      <div className="ventas-diarias-resumen">
        <div className="resumen-card">
          <h3>Puedes gastar (30%)</h3>
          <p>${gastoMax.toFixed(2)}</p>
        </div>
        <div className="resumen-card">
          <h3>Debes ahorrar (50%)</h3>
          <p>${ahorro.toFixed(2)}</p>
        </div>
        <div className="resumen-card">
          <h3>Tienes para compras (20%)</h3>
          <p>${compras.toFixed(2)}</p>
        </div>
      </div>
   <h2 className="ventas-diarias-titulo">
        Detalles del día 
      </h2>
      {/* 📋 Lista de ventas */}
      {productosDelDia.length > 0 ? (
        <ul className="ventas-diarias-lista">
          {productosDelDia.map((p, i) => (
            <li key={i} className="ventas-diarias-item">
             
              <p  className='idpedi' ><strong>ID:</strong> {p.id || 'Sin nombre'}</p>
              <p className='idpedi2' ><strong>Fecha:</strong> {formatearFecha(p.createdAt)}</p>
          
              <div className="ventas-diarias-producto">
                {p.pedido?.map((prod, index) => (
                  <div key={index}>
                    <p>Producto: {prod.nombre || 'Sin nombre'} -  ${prod.precioVenta}  </p>
                
                  </div>
                ))}
            

              </div>
                <p  className='idpedi3'   ><strong>Total de la mesa:</strong> ${p.total || 0}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sin-ventas">No hay ventas registradas hoy.</p>
      )}
    </div>
  );
};
