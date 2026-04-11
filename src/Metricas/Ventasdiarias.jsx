import React from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export const Ventasdiarias = ({ ventasenlocal }) => {
  const fechaActual = new Date();
  const metaDiaria = 100;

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

  const totalDia = productosDelDia.reduce(
    (total, p) => total + (p.total || 0),
    0,
  );
  const porcentaje = Math.min((totalDia / metaDiaria) * 100, 100);
  const gastoMax = totalDia * 0.3;
  const ahorro = totalDia * 0.5;
  const compras = totalDia * 0.2;

  const formatearHora = (timestamp) => {
    const fecha = timestamp?.seconds
      ? new Date(timestamp.seconds * 1000)
      : new Date(timestamp);
    return format(fecha, "HH:mm", { locale: es });
  };

  const fechaFormateada = format(fechaActual, "EEEE, dd 'de' MMMM yyyy", {
    locale: es,
  });

  return (
    <div className="ventas-diarias-container">
      {/* ENCABEZADO */}
      <div className="vd-header">
        <span className="vd-fecha-icon">📅</span>
        <div className="vd-fecha-info">
          <h2 className="vd-titulo">Ventas del Día</h2>
          <p className="vd-fecha">{fechaFormateada}</p>
        </div>
      </div>

      {/* TOTAL DESTACADO */}
      <div className="vd-total-card">
        <span className="vd-total-icon">💰</span>
        <div className="vd-total-info">
          <p className="vd-total-label">Total vendido hoy</p>
          <h3 className="vd-total-amount">${totalDia.toFixed(2)}</h3>
        </div>
        <span className="vd-ventas-count">{productosDelDia.length} ventas</span>
      </div>

      {/* BARRA DE PROGRESO */}
      <div className="vd-progreso-section">
        <div className="vd-progreso-header">
          <span>🎯 Meta diaria</span>
          <span className="vd-progreso-meta">${metaDiaria}</span>
        </div>
        <div className="vd-progreso-barra">
          <div
            className="vd-progreso-fill"
            style={{
              width: `${porcentaje}%`,
              background:
                porcentaje < 50
                  ? "linear-gradient(90deg, #ef4444, #f87171)"
                  : porcentaje < 90
                    ? "linear-gradient(90deg, #f59e0b, #fbbf24)"
                    : "linear-gradient(90deg, #22c55e, #4ade80)",
            }}
          ></div>
        </div>
        <p className="vd-progreso-texto">
          {porcentaje >= 100
            ? "¡Meta cumplida! 🎉"
            : `${porcentaje.toFixed(1)}% completado`}
        </p>
      </div>

      {/* DISTRIBUCIÓN DEL DINERO */}
      <div className="vd-distribucion">
        <h4 className="vd-distribucion-titulo">📊 Distribución sugerida</h4>
        <div className="vd-distribucion-cards">
          <div className="vd-dist-card vd-dist-gasto">
            <span className="vd-dist-icono">🛒</span>
            <div className="vd-dist-info">
              <p className="vd-dist-label">Gastos (30%)</p>
              <p className="vd-dist-valor">${gastoMax.toFixed(2)}</p>
            </div>
          </div>
          <div className="vd-dist-card vd-dist-ahorro">
            <span className="vd-dist-icono">🏦</span>
            <div className="vd-dist-info">
              <p className="vd-dist-label">Ahorro (50%)</p>
              <p className="vd-dist-valor">${ahorro.toFixed(2)}</p>
            </div>
          </div>
          <div className="vd-dist-card vd-dist-compras">
            <span className="vd-dist-icono">📦</span>
            <div className="vd-dist-info">
              <p className="vd-dist-label">Compras (20%)</p>
              <p className="vd-dist-valor">${compras.toFixed(2)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* DETALLE DE VENTAS */}
      <div className="vd-detalle-section">
        <h4 className="vd-detalle-titulo">📋 Detalle de ventas</h4>

        {productosDelDia.length > 0 ? (
          <div className="vd-ventas-lista">
            {productosDelDia.map((p, i) => (
              <div key={i} className="vd-venta-card">
                <div className="vd-venta-header">
                  <span className="vd-venta-numero">#{i + 1}</span>
                  <span className="vd-venta-hora">
                    🕐 {formatearHora(p.createdAt)}
                  </span>
                </div>

                <div className="vd-venta-productos">
                  {p.pedido?.map((prod, index) => (
                    <div key={index} className="vd-producto-item">
                      <span className="vd-producto-nombre">
                        • {prod.nombre || "Sin nombre"}
                      </span>
                      <span className="vd-producto-precio">
                        ${prod.precioVenta}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="vd-venta-footer">
                  <span className="vd-venta-id">
                    ID: {p.id?.slice(0, 8) || "N/A"}
                  </span>
                  <span className="vd-venta-total">${p.total || 0}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="vd-sin-ventas">
            <span className="vd-sin-ventas-icon">📭</span>
            <p>No hay ventas registradas hoy</p>
            <span className="vd-sin-ventas-hint">
              Las ventas aparecerán aquí automáticamente
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
