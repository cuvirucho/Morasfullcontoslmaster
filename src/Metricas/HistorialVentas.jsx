import React, { useState, useMemo, useEffect } from "react";
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
} from "date-fns";
import { es } from "date-fns/locale";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";

const HistorialVentas = ({ ventasenlocal, asegurarVentasDesde }) => {
  const [filtroActivo, setFiltroActivo] = useState("todo");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [vistaActiva, setVistaActiva] = useState("tabla");
  const [mostrarTodos, setMostrarTodos] = useState(false);

  // Rango personalizado: pedir las ventas antiguas que falten
  useEffect(() => {
    if (filtroActivo === "personalizado" && fechaInicio) {
      asegurarVentasDesde?.(new Date(fechaInicio + "T00:00:00"));
    }
  }, [filtroActivo, fechaInicio, asegurarVentasDesde]);

  // Función para convertir timestamp de Firebase
  const obtenerFecha = (timestamp) => {
    if (!timestamp) return null;
    return timestamp?.seconds
      ? new Date(timestamp.seconds * 1000)
      : new Date(timestamp);
  };

  // Aplicar filtros de fecha
  const ventasFiltradas = useMemo(() => {
    if (!ventasenlocal) return [];
    const hoy = new Date();

    return ventasenlocal.filter((v) => {
      const fecha = obtenerFecha(v.createdAt);
      if (!fecha) return false;

      switch (filtroActivo) {
        case "hoy":
          return fecha.toDateString() === hoy.toDateString();
        case "semana":
          return isWithinInterval(fecha, {
            start: startOfWeek(hoy, { weekStartsOn: 1 }),
            end: endOfWeek(hoy, { weekStartsOn: 1 }),
          });
        case "mes":
          return isWithinInterval(fecha, {
            start: startOfMonth(hoy),
            end: endOfMonth(hoy),
          });
        case "personalizado":
          if (!fechaInicio || !fechaFin) return true;
          return isWithinInterval(fecha, {
            start: new Date(fechaInicio),
            end: new Date(fechaFin + "T23:59:59"),
          });
        default:
          return true;
      }
    });
  }, [ventasenlocal, filtroActivo, fechaInicio, fechaFin]);

  // Extraer y agrupar productos
  const productosAgrupados = useMemo(() => {
    const productos = {};

    ventasFiltradas.forEach((venta) => {
      const fechaVenta = obtenerFecha(venta.createdAt);
      (venta.pedido || []).forEach((prod) => {
        const nombre = prod.nombre || "Sin nombre";
        if (!productos[nombre]) {
          productos[nombre] = {
            nombre,
            cantidad: 0,
            ingresos: 0,
            ultimaVenta: fechaVenta,
          };
        }
        productos[nombre].cantidad += 1;
        productos[nombre].ingresos += prod.precioVenta || 0;
        if (fechaVenta > productos[nombre].ultimaVenta) {
          productos[nombre].ultimaVenta = fechaVenta;
        }
      });
    });

    return Object.values(productos).sort((a, b) => b.cantidad - a.cantidad);
  }, [ventasFiltradas]);

  // Limitar a Top 10 o mostrar todos
  const productosVisibles = mostrarTodos
    ? productosAgrupados
    : productosAgrupados.slice(0, 10);

  // Totales
  const totalProductos = productosAgrupados.reduce(
    (sum, p) => sum + p.cantidad,
    0
  );
  const totalIngresos = productosAgrupados.reduce(
    (sum, p) => sum + p.ingresos,
    0
  );
  const productoEstrella = productosAgrupados[0]?.nombre || "N/A";

  // Colores para el gráfico (basados en #5f02b6)
  const colores = [
    "#5f02b6", // principal
    "#7a1fcf", // más claro
    "#4a0190", // más oscuro
    "#6d34ad", // variante
    "#8b47c5", // claro
    "#3d006e", // muy oscuro
    "#9f5fd6", // pastel
    "#520099", // intenso
    "#b87de8", // suave
    "#2e004d", // profundo
  ];

  const formatearFechaCorta = (fecha) => {
    if (!fecha) return "N/A";
    return format(fecha, "dd MMM yyyy", { locale: es });
  };

  return (
    <section className="historial-ventas-container">
      <h2 className="historial-titulo">📦 Historial de Productos Vendidos</h2>

      {/* Filtros de fecha */}
      <div className="filtros-container">
        <div className="filtros-presets">
          {["hoy", "semana", "mes", "todo"].map((filtro) => (
            <button
              key={filtro}
              className={`filtro-btn ${
                filtroActivo === filtro ? "activo" : ""
              }`}
              onClick={() => setFiltroActivo(filtro)}
            >
              {filtro === "hoy" && "📅 Hoy"}
              {filtro === "semana" && "📆 Esta semana"}
              {filtro === "mes" && "🗓️ Este mes"}
              {filtro === "todo" && "🌐 Todo"}
            </button>
          ))}
          <button
            className={`filtro-btn ${
              filtroActivo === "personalizado" ? "activo" : ""
            }`}
            onClick={() => setFiltroActivo("personalizado")}
          >
            🔧 Personalizado
          </button>
        </div>

        {filtroActivo === "personalizado" && (
          <div className="filtros-fechas">
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
            />
            <span>hasta</span>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Toggle vista y límite */}
      <div className="toggles-container">
        <div className="toggle-vista">
          <button
            className={vistaActiva === "tabla" ? "activo" : ""}
            onClick={() => setVistaActiva("tabla")}
          >
            📋 Tabla
          </button>
          <button
            className={vistaActiva === "grafico" ? "activo" : ""}
            onClick={() => setVistaActiva("grafico")}
          >
            📊 Gráfico
          </button>
        </div>
        <button
          className="toggle-limite"
          onClick={() => setMostrarTodos(!mostrarTodos)}
        >
          {mostrarTodos ? "🔝 Ver Top 10" : "📜 Ver todos"}
        </button>
      </div>

      {/* Cards de resumen */}
      <div className="resumen-totales">
        <motion.div className="resumen-card-total" whileHover={{ scale: 1.02 }}>
          <h4>🛒 Total Productos</h4>
          <p>{totalProductos}</p>
        </motion.div>
        <motion.div className="resumen-card-total" whileHover={{ scale: 1.02 }}>
          <h4>💰 Ingresos Totales</h4>
          <p>${totalIngresos.toFixed(2)}</p>
        </motion.div>
        <motion.div
          className="resumen-card-total estrella"
          whileHover={{ scale: 1.02 }}
        >
          <h4>⭐ Producto Estrella</h4>
          <p>{productoEstrella}</p>
        </motion.div>
      </div>

      {/* Contenido principal */}
      <AnimatePresence mode="wait">
        {vistaActiva === "tabla" ? (
          <motion.div
            key="tabla"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="tabla-container"
          >
            {productosVisibles.length > 0 ? (
              <table className="tabla-productos">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Producto</th>
                    <th>Cantidad</th>
                    <th>Ingresos</th>
                    <th>Última venta</th>
                  </tr>
                </thead>
                <tbody>
                  {productosVisibles.map((prod, i) => (
                    <motion.tr
                      key={prod.nombre}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <td className="ranking">{i + 1}</td>
                      <td>{prod.nombre}</td>
                      <td>{prod.cantidad}</td>
                      <td>${prod.ingresos.toFixed(2)}</td>
                      <td>{formatearFechaCorta(prod.ultimaVenta)}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="sin-datos">
                No hay productos en este rango de fechas.
              </p>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="grafico"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="grafico-container"
          >
            {productosVisibles.length > 0 ? (
              <ResponsiveContainer width="100%" height={400}>
                <BarChart
                  data={productosVisibles}
                  layout="vertical"
                  margin={{ left: 100 }}
                >
                  <XAxis type="number" />
                  <YAxis
                    dataKey="nombre"
                    type="category"
                    width={100}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="tooltip-custom">
                            <p>
                              <strong>{data.nombre}</strong>
                            </p>
                            <p>Cantidad: {data.cantidad}</p>
                            <p>Ingresos: ${data.ingresos.toFixed(2)}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="cantidad" radius={[0, 8, 8, 0]}>
                    {productosVisibles.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={colores[index % colores.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="sin-datos">
                No hay datos para mostrar en el gráfico.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default HistorialVentas;
