import React, { useState } from "react";
import { format, isWithinInterval } from "date-fns";
import { es } from "date-fns/locale";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

// Convierte el createdAt de una venta (Timestamp de Firebase, string o número)
// a un objeto Date de forma defensiva. Mismo criterio que HistorialVentas.jsx.
const obtenerFecha = (timestamp) => {
  if (!timestamp) return null;
  return timestamp?.seconds
    ? new Date(timestamp.seconds * 1000)
    : new Date(timestamp);
};

const ReporteVentasPDF = ({ ventas = [], nombreNegocio, asegurarVentasDesde }) => {
  const [modalAbierto, setModalAbierto] = useState(false);
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [error, setError] = useState("");

  const abrirModal = () => {
    setError("");
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setError("");
  };

  const descargarPDF = async () => {
    // Validación de fechas
    if (!fechaInicio || !fechaFin) {
      setError("Selecciona la fecha de inicio y la fecha de fin.");
      return;
    }
    const inicio = new Date(fechaInicio + "T00:00:00");
    const fin = new Date(fechaFin + "T23:59:59");
    if (inicio > fin) {
      setError("La fecha de inicio no puede ser mayor que la fecha de fin.");
      return;
    }

    // 1. Asegurar que estén cargadas las ventas antiguas y filtrar el rango
    const lista = asegurarVentasDesde
      ? await asegurarVentasDesde(inicio)
      : ventas;
    const ventasFiltradas = (lista || []).filter((v) => {
      const fecha = obtenerFecha(v.createdAt);
      if (!fecha) return false;
      return isWithinInterval(fecha, { start: inicio, end: fin });
    });

    // 2. Agrupar productos vendidos por nombre (cada item de pedido = 1 unidad)
    const agrupados = {};
    ventasFiltradas.forEach((venta) => {
      (venta.pedido || []).forEach((prod) => {
        const nombre = prod.nombre || "Sin nombre";
        if (!agrupados[nombre]) {
          agrupados[nombre] = { nombre, cantidad: 0, ingresos: 0 };
        }
        agrupados[nombre].cantidad += 1;
        agrupados[nombre].ingresos += prod.precioVenta || 0;
      });
    });

    const productos = Object.values(agrupados).sort(
      (a, b) => b.cantidad - a.cantidad,
    );

    if (productos.length === 0) {
      setError("No hay ventas en el rango de fechas seleccionado.");
      return;
    }

    const totalProductos = productos.reduce((s, p) => s + p.cantidad, 0);
    const totalIngresos = productos.reduce((s, p) => s + p.ingresos, 0);

    // 3. Generar el PDF
    const fmt = (fecha) => format(fecha, "dd/MM/yyyy", { locale: es });
    const doc = new jsPDF();

    doc.setFontSize(16);
    doc.setTextColor(95, 2, 182); // #5f02b6
    doc.text(nombreNegocio || "Moritas", 14, 18);

    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.text("Reporte de Productos Vendidos", 14, 26);

    doc.setFontSize(10);
    doc.setTextColor(90, 90, 90);
    doc.text(`Rango: ${fmt(inicio)} - ${fmt(fin)}`, 14, 33);
    doc.text(`Generado: ${fmt(new Date())}`, 14, 39);

    autoTable(doc, {
      startY: 45,
      head: [["#", "Producto", "Cantidad", "Ingresos"]],
      body: productos.map((p, i) => [
        i + 1,
        p.nombre,
        p.cantidad,
        `$${p.ingresos.toFixed(2)}`,
      ]),
      foot: [
        ["", "TOTAL", totalProductos, `$${totalIngresos.toFixed(2)}`],
      ],
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 3 },
      headStyles: { fillColor: [95, 2, 182], textColor: 255 },
      footStyles: { fillColor: [139, 63, 217], textColor: 255, fontStyle: "bold" },
    });

    doc.save(`reporte-ventas-${fechaInicio}_${fechaFin}.pdf`);
    cerrarModal();
  };

  return (
    <>
      <button
        type="button"
        onClick={abrirModal}
        style={{
          background: "linear-gradient(135deg, #5f02b6 0%, #8b3fd9 100%)",
          color: "white",
          border: "none",
          padding: "10px 18px",
          borderRadius: "12px",
          fontSize: "0.95rem",
          fontWeight: 600,
          cursor: "pointer",
          boxShadow: "0 4px 14px rgba(95, 2, 182, 0.35)",
        }}
      >
        📄 Generar reporte PDF
      </button>

      {modalAbierto && (
        <div className="modal-overlay-nuevo" onClick={cerrarModal}>
          <div
            className="modal-compra-nuevo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-nuevo">
              <h2>📄 Reporte de ventas</h2>
              <button className="modal-cerrar" onClick={cerrarModal}>
                ×
              </button>
            </div>

            <div style={{ padding: "24px" }}>
              <p style={{ marginTop: 0, color: "#555" }}>
                Selecciona el rango de fechas para generar un reporte en PDF de
                todos los productos vendidos.
              </p>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  marginTop: "16px",
                }}
              >
                <label style={{ fontWeight: 600, color: "#333" }}>
                  Desde
                  <input
                    type="date"
                    value={fechaInicio}
                    onChange={(e) => {
                      setFechaInicio(e.target.value);
                      setError("");
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      marginTop: "6px",
                      padding: "10px",
                      borderRadius: "10px",
                      border: "1px solid #ccc",
                      fontSize: "1rem",
                    }}
                  />
                </label>

                <label style={{ fontWeight: 600, color: "#333" }}>
                  Hasta
                  <input
                    type="date"
                    value={fechaFin}
                    onChange={(e) => {
                      setFechaFin(e.target.value);
                      setError("");
                    }}
                    style={{
                      display: "block",
                      width: "100%",
                      marginTop: "6px",
                      padding: "10px",
                      borderRadius: "10px",
                      border: "1px solid #ccc",
                      fontSize: "1rem",
                    }}
                  />
                </label>
              </div>

              {error && (
                <p
                  style={{
                    color: "#d32f2f",
                    background: "#fdecea",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    marginTop: "16px",
                    fontSize: "0.9rem",
                  }}
                >
                  ⚠️ {error}
                </p>
              )}

              <button
                type="button"
                onClick={descargarPDF}
                style={{
                  width: "100%",
                  marginTop: "22px",
                  background: "linear-gradient(135deg, #5f02b6 0%, #8b3fd9 100%)",
                  color: "white",
                  border: "none",
                  padding: "14px",
                  borderRadius: "12px",
                  fontSize: "1rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ⬇️ Descargar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ReporteVentasPDF;
