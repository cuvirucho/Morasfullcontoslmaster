import React, { useMemo, useState, useEffect } from "react";
import {
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  format,
  eachWeekOfInterval,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../Firebase";
import { useAuth } from "../AuthContext";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Sparklines, SparklinesLine } from "react-sparklines";
import { motion } from "framer-motion";

const Ventassemanels = ({ ventasenlocal }) => {
  const { user } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [detalleDia, setDetalleDia] = useState([]);
  const [selectedWeekStart, setSelectedWeekStart] = useState(
    startOfWeek(new Date(), { weekStartsOn: 1 }),
  );
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [infoDia, setInfoDia] = useState({
    fecha: "",
    totalDia: 0,
    cantidadProductosDia: 0,
  });
  const [productosComprados, setProductosComprados] = useState([]);
  const [modalComprasOpen, setModalComprasOpen] = useState(false);
  const [detalleComprasDia, setDetalleComprasDia] = useState([]);
  const [infoCompraDia, setInfoCompraDia] = useState({
    fecha: "",
    totalDia: 0,
    cantidadProductosDia: 0,
  });

  // Cargar compras desde localStorage o Firebase
  useEffect(() => {
    const cargarCompras = async () => {
      const comprasGuardadas = localStorage.getItem("productosComprados");

      // Si hay datos locales, usarlos
      if (comprasGuardadas) {
        try {
          const comprasLocal = JSON.parse(comprasGuardadas);
          if (comprasLocal.length > 0) {
            setProductosComprados(comprasLocal);
            console.log("Compras cargadas desde localStorage");
            return;
          }
        } catch (e) {
          console.error("Error al parsear productosComprados:", e);
        }
      }

      // Si no hay datos locales y hay usuario, buscar en Firebase
      if (user?.email) {
        try {
          const gastosRef = collection(db, "usuarios", user.email, "Gastos");
          const snapshot = await getDocs(gastosRef);
          const comprasFirebase = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          if (comprasFirebase.length > 0) {
            // Guardar en localStorage para próximas cargas
            localStorage.setItem(
              "productosComprados",
              JSON.stringify(comprasFirebase),
            );
            setProductosComprados(comprasFirebase);
            console.log("Compras cargadas desde Firebase");
          }
        } catch (error) {
          console.error("Error al cargar compras desde Firebase:", error);
        }
      }
    };

    cargarCompras();
  }, [user]);

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.1, type: "spring", stiffness: 100 },
    }),
  };

  const abrirModal = (fecha) => {
    const ventasDelDia = ventasenlocal.filter(
      (v) => formatearFecha(v.createdAt) === fecha,
    );

    // Total y productos del día
    const totalDia = ventasDelDia.reduce(
      (sum, v) => sum + (v.total || v.amount || 0),
      0,
    );
    const cantidadProductosDia = ventasDelDia.reduce(
      (sum, v) => sum + (v.productos?.length || 1),
      0,
    );

    setDetalleDia(ventasDelDia);
    setModalOpen(true);

    // Guardamos info extra para mostrar en el modal
    setInfoDia({ fecha, totalDia, cantidadProductosDia });
  };

  const cerrarModal = () => {
    setModalOpen(false);
    setDetalleDia([]);
  };
  const cerrarModalCompras = () => {
    setModalComprasOpen(false);
    setDetalleComprasDia([]);
  };

  // Abrir modal de compras
  const abrirModalCompras = (fecha) => {
    const comprasDelDia = productosComprados.filter((c) => {
      const fechaCompra = c.fechaCompra || c.fecha || c.createdAt;
      if (!fechaCompra) return false;
      const fechaFormateada =
        typeof fechaCompra === "string"
          ? fechaCompra.split("T")[0]
          : fechaCompra.seconds
            ? format(new Date(fechaCompra.seconds * 1000), "yyyy-MM-dd")
            : format(new Date(fechaCompra), "yyyy-MM-dd");
      return fechaFormateada === fecha;
    });

    const totalDia = comprasDelDia.reduce(
      (sum, c) => sum + (c.costoTotal || 0),
      0,
    );
    // Cada item es 1 producto (ej: Mote, Servilletas = 2 productos)
    const cantidadProductosDia = comprasDelDia.length;

    setDetalleComprasDia(comprasDelDia);
    setModalComprasOpen(true);
    setInfoCompraDia({ fecha, totalDia, cantidadProductosDia });
  };

  // --- FORMATEO DE FECHA LOCAL ---

  const formatearFecha = (timestamp) =>
    timestamp?.seconds
      ? format(new Date(timestamp.seconds * 1000), "yyyy-MM-dd")
      : "Sin fecha";

  const inicioSemana = (fecha) => startOfWeek(fecha, { weekStartsOn: 1 });
  const finSemana = (fecha) => endOfWeek(fecha, { weekStartsOn: 1 });
  const fechaInicio = inicioSemana(selectedWeekStart);
  const fechaFin = finSemana(selectedWeekStart);

  // --- FILTRAR VENTAS POR SEMANA ---
  const ventasFiltradas = ventasenlocal?.filter((v) => {
    if (!v.createdAt?.seconds) return false;
    const fecha = new Date(v.createdAt.seconds * 1000);
    return fecha >= fechaInicio && fecha <= fechaFin;
  });

  // --- AGRUPAR VENTAS POR DÍA ---
  const ventasPorDia = {};
  let totalSemana = 0;
  let totalProductos = 0;
  let sparkVentas = Array(7).fill(0);
  let sparkProductos = Array(7).fill(0);
  const diasSemana = ["Lun", "Mar", "Miér", "Jue", "Vier", "Sáb", "Dom"];

  ventasFiltradas?.forEach((v) => {
    if (!v.createdAt?.seconds) return;

    const fecha = new Date(v.createdAt.seconds * 1000); // fecha real
    const total = v.total || v.amount || 0;
    const cantidad = v.productos?.length || 1;

    // Índice correcto (lunes=0, domingo=6)
    const jsDay = fecha.getDay();
    const diaIndice = jsDay === 0 ? 6 : jsDay - 1;

    const fechaStr = format(fecha, "yyyy-MM-dd");

    if (!ventasPorDia[fechaStr])
      ventasPorDia[fechaStr] = { total: 0, cantidad: 0 };
    ventasPorDia[fechaStr].total += total;
    ventasPorDia[fechaStr].cantidad += cantidad;

    totalSemana += total;
    totalProductos += cantidad;

    sparkVentas[diaIndice] += total;
    sparkProductos[diaIndice] += cantidad;
  });

  const promedioDiario = (totalSemana / 7).toFixed(2);

  // --- FILTRAR COMPRAS POR SEMANA ---
  const comprasFiltradas = productosComprados?.filter((c) => {
    const fechaCompra = c.fechaCompra || c.fecha || c.createdAt;
    if (!fechaCompra) return false;
    let fecha;
    if (typeof fechaCompra === "string") {
      fecha = new Date(fechaCompra);
    } else if (fechaCompra.seconds) {
      fecha = new Date(fechaCompra.seconds * 1000);
    } else {
      fecha = new Date(fechaCompra);
    }
    return fecha >= fechaInicio && fecha <= fechaFin;
  });

  // --- AGRUPAR COMPRAS POR DÍA ---
  const comprasPorDia = {};
  let totalComprasSemana = 0;
  let totalProductosComprados = 0;
  let sparkCompras = Array(7).fill(0);
  let sparkProductosComprados = Array(7).fill(0);

  comprasFiltradas?.forEach((c) => {
    const fechaCompra = c.fechaCompra || c.fecha || c.createdAt;
    if (!fechaCompra) return;

    let fecha;
    if (typeof fechaCompra === "string") {
      fecha = new Date(fechaCompra);
    } else if (fechaCompra.seconds) {
      fecha = new Date(fechaCompra.seconds * 1000);
    } else {
      fecha = new Date(fechaCompra);
    }

    const total = c.costoTotal || 0;
    // Cada item cuenta como 1 producto (ej: Mote, Servilletas = 2 productos)
    const cantidad = 1;

    const jsDay = fecha.getDay();
    const diaIndice = jsDay === 0 ? 6 : jsDay - 1;

    const fechaStr = format(fecha, "yyyy-MM-dd");

    if (!comprasPorDia[fechaStr])
      comprasPorDia[fechaStr] = { total: 0, cantidad: 0 };
    comprasPorDia[fechaStr].total += total;
    comprasPorDia[fechaStr].cantidad += cantidad;

    totalComprasSemana += total;
    totalProductosComprados += cantidad;

    sparkCompras[diaIndice] += total;
    sparkProductosComprados[diaIndice] += cantidad;
  });

  const promedioDiarioCompras = (totalComprasSemana / 7).toFixed(2);

  // --- DATOS PARA EL GRÁFICO ---
  const datosGrafico = useMemo(() => {
    const resumen = diasSemana.map((dia) => ({
      dia,
      total: 0,
      cantidad: 0,
      fecha: null,
    }));
    Object.entries(ventasPorDia).forEach(([fecha, datos]) => {
      const dateParts = fecha.split("-"); // ['yyyy','MM','dd']
      const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

      const jsDay = date.getDay();
      const diaIndice = jsDay === 0 ? 6 : jsDay - 1;

      resumen[diaIndice].total += datos.total;
      resumen[diaIndice].cantidad += datos.cantidad;
      resumen[diaIndice].fecha = fecha;
    });
    return resumen;
  }, [ventasFiltradas]);

  // --- DATOS PARA EL GRÁFICO DE COMPRAS ---
  const datosGraficoCompras = useMemo(() => {
    const resumen = diasSemana.map((dia) => ({
      dia,
      total: 0,
      cantidad: 0,
      fecha: null,
    }));
    Object.entries(comprasPorDia).forEach(([fecha, datos]) => {
      const dateParts = fecha.split("-");
      const date = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);

      const jsDay = date.getDay();
      const diaIndice = jsDay === 0 ? 6 : jsDay - 1;

      resumen[diaIndice].total += datos.total;
      resumen[diaIndice].cantidad += datos.cantidad;
      resumen[diaIndice].fecha = fecha;
    });
    return resumen;
  }, [comprasFiltradas]);

  // --- TOOLTIP PERSONALIZADO ---
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            background: "linear-gradient(135deg, #8a2be2, #a477ff)",
            padding: "10px",
            borderRadius: "8px",
            color: "#fff",
            fontWeight: "bold",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          <p>{label}</p>
          <p>Total: ${data.total.toFixed(2)}</p>
          <p>Productos: {data.cantidad}</p>
        </motion.div>
      );
    }
    return null;
  };

  // --- TOOLTIP PERSONALIZADO COMPRAS ---
  const CustomTooltipCompras = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          style={{
            background: "linear-gradient(135deg, #e74c3c, #ff7675)",
            padding: "10px",
            borderRadius: "8px",
            color: "#fff",
            fontWeight: "bold",
            boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          }}
        >
          <p>{label}</p>
          <p>Total: ${data.total.toFixed(2)}</p>
          <p>Productos: {data.cantidad}</p>
        </motion.div>
      );
    }
    return null;
  };

  const semanasDelMes = eachWeekOfInterval(
    { start: startOfMonth(currentMonth), end: endOfMonth(currentMonth) },
    { weekStartsOn: 1 },
  );

  return (
    <section
      style={{
        fontFamily: "Arial, sans-serif",
        padding: "20px",
        background: "linear-gradient(to right, #f0f4f8, #ffffff)",
        minHeight: "100vh",
      }}
    >
      <h2 style={{ textAlign: "center", marginBottom: "20px", color: "#333" }}>
        📊 Dashboard de Ventas Semanal
      </h2>

      {/* Calendario */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          marginBottom: "30px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            marginBottom: "10px",
          }}
        >
          <button
            style={navButton}
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          >
            ◀
          </button>
          <h4 style={{ margin: "0 15px", color: "#555" }}>
            {format(currentMonth, "MMMM yyyy")}
          </h4>
          <button
            style={navButton}
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          >
            ▶
          </button>
        </div>
        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            justifyContent: "center",
          }}
        >
          {semanasDelMes.map((semStart, i) => {
            const semEnd = finSemana(semStart);
            const isSelected =
              format(semStart, "yyyy-MM-dd") ===
              format(selectedWeekStart, "yyyy-MM-dd");
            return (
              <motion.div
                key={i}
                onClick={() => setSelectedWeekStart(semStart)}
                whileHover={{ scale: 1.05 }}
                style={{
                  padding: "14px 12px",
                  borderRadius: "12px",
                  minWidth: "120px",
                  textAlign: "center",
                  cursor: "pointer",
                  backgroundColor: isSelected ? "#8a2be2" : "#fff",
                  color: isSelected ? "#fff" : "#333",
                  boxShadow: isSelected
                    ? "0 6px 16px rgba(138,43,226,0.3)"
                    : "0 2px 6px rgba(0,0,0,0.1)",
                  transition: "all 0.3s",
                  fontWeight: "bold",
                }}
              >
                {format(semStart, "dd/MM")} - {format(semEnd, "dd/MM")}
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Panel métricas + gráfico VENTAS */}
      <h3
        style={{ textAlign: "center", marginBottom: "15px", color: "#8a2be2" }}
      >
        💰 Ventas
      </h3>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "25px",
          justifyContent: "center",
          marginBottom: "40px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            flex: "1 1 250px",
          }}
        >
          <MetricCard
            title="Total de ventas Semanales"
            value={`$${totalSemana.toFixed(2)}`}
            color="#8a2be2"
            sparkline={sparkVentas}
            index={0}
            variants={cardVariants}
          />
          <MetricCard
            title="Productos Vendidos"
            value={totalProductos}
            color="#ff8c00"
            sparkline={sparkProductos}
            index={1}
            variants={cardVariants}
          />
          <MetricCard
            title="Promedio Diario"
            value={`$${promedioDiario}`}
            color="#32cd32"
            sparkline={sparkVentas}
            index={2}
            variants={cardVariants}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{
            flex: "2 1 500px",
            minWidth: "300px",
            height: "360px",
            background: "#ffffffff",
            borderRadius: "12px",
            padding: "5px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={datosGrafico}
              margin={{ top: 20, right: 0, bottom: 0, left: -34 }}
            >
              <XAxis dataKey="dia" stroke="#555" />
              <YAxis
                stroke="#555"
                angle={-20}
                interval={0}
                style={{ fontSize: "0.95rem" }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar
                dataKey="total"
                fill="#8a2be2"
                radius={[6, 6, 0, 0]}
                barSize={22}
                onClick={(data) => abrirModal(data.fecha)}
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Panel métricas + gráfico COMPRAS */}
      <h3
        style={{ textAlign: "center", marginBottom: "15px", color: "#e74c3c" }}
      >
        🛒 Compras
      </h3>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "25px",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            flex: "1 1 250px",
          }}
        >
          <MetricCard
            title="Total de Compras Semanales"
            value={`$${totalComprasSemana.toFixed(2)}`}
            color="#e74c3c"
            sparkline={sparkCompras}
            index={0}
            variants={cardVariants}
          />
          <MetricCard
            title="Productos Comprados"
            value={totalProductosComprados}
            color="#3498db"
            sparkline={sparkProductosComprados}
            index={1}
            variants={cardVariants}
          />
          <MetricCard
            title="Promedio Diario Compras"
            value={`$${promedioDiarioCompras}`}
            color="#9b59b6"
            sparkline={sparkCompras}
            index={2}
            variants={cardVariants}
          />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{
            flex: "2 1 500px",
            minWidth: "300px",
            height: "360px",
            background: "#ffffffff",
            borderRadius: "12px",
            padding: "5px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={datosGraficoCompras}
              margin={{ top: 20, right: 0, bottom: 0, left: -34 }}
            >
              <XAxis dataKey="dia" stroke="#555" />
              <YAxis
                stroke="#555"
                angle={-20}
                interval={0}
                style={{ fontSize: "0.95rem" }}
              />
              <Tooltip content={<CustomTooltipCompras />} />
              <Bar
                dataKey="total"
                fill="#e74c3c"
                radius={[6, 6, 0, 0]}
                barSize={22}
                onClick={(data) => abrirModalCompras(data.fecha)}
              />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={cerrarModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="tilomodl">Detalle de productos vendidos</h3>
            <p>
              <strong>Fecha:</strong> {infoDia.fecha}
            </p>
            <p>
              <strong>Total del día:</strong> ${infoDia.totalDia.toFixed(2)}
            </p>
            <p>
              <strong>Productos vendidos:</strong>{" "}
              {infoDia.cantidadProductosDia}
            </p>
            <hr />
            <div className="detalle-ventas">
              {detalleDia.map((venta) => (
                <div key={venta.id} className="venta-item">
                  <p className="imtmvebdi3">
                    Creado: {formatearFecha(venta.createdAt)}
                  </p>
                  <p className="imtmvebdi3">Mesa: {venta.mesa || "Online"}</p>
                  <p className="imtmvebdi3">
                    Total: ${venta.total || venta.amount}
                  </p>

                  <div className="venta-detalle">
                    <p className="imtmvebdi2">
                      <strong>Platos vendidos</strong>
                    </p>
                    <ul className="listdevetas">
                      {venta.pedido?.map((producto) => (
                        <li className="imtmvebdi" key={producto.id}>
                          {producto.nombre}{" "}
                        </li>
                      )) || <li>No hay datos</li>}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
            <button className="btn-cerrar" onClick={cerrarModal}>
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Modal Compras */}
      {modalComprasOpen && (
        <div className="modal-backdrop" onClick={cerrarModalCompras}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="tilomodl" style={{ color: "#e74c3c" }}>
              Detalle de compras del día
            </h3>
            <p>
              <strong>Fecha:</strong> {infoCompraDia.fecha}
            </p>
            <p>
              <strong>Total del día:</strong> $
              {infoCompraDia.totalDia.toFixed(2)}
            </p>
            <p>
              <strong>Productos comprados:</strong>{" "}
              {infoCompraDia.cantidadProductosDia}
            </p>
            <hr />
            <div className="detalle-ventas">
              {detalleComprasDia.map((compra, idx) => (
                <div
                  key={compra.id || idx}
                  className="venta-item"
                  style={{ borderLeft: "3px solid #e74c3c" }}
                >
                  <p className="imtmvebdi3">
                    <strong>
                      {compra.nombre || compra.producto || "Producto"}
                    </strong>
                  </p>
                  <p className="imtmvebdi3">
                    Cantidad: {compra.cantidadComprada || 1}{" "}
                    {compra.unidadDeMedida || "uni"}
                  </p>
                  <p className="imtmvebdi3">
                    Costo Total: ${compra.costoTotal || 0}
                  </p>
                  {compra.cantidadPorPaquete && (
                    <p className="imtmvebdi3">
                      Por paquete: {compra.cantidadPorPaquete}
                    </p>
                  )}
                  <p className="imtmvebdi3">
                    Fecha: {compra.fechaFormateada || "Sin fecha"}
                  </p>
                </div>
              ))}
              {detalleComprasDia.length === 0 && (
                <p>No hay compras registradas este día</p>
              )}
            </div>
            <button
              className="btn-cerrar"
              style={{ backgroundColor: "#e74c3c" }}
              onClick={cerrarModalCompras}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

// ===== Componentes y estilos =====
const MetricCard = ({ title, value, color, sparkline, index, variants }) => (
  <motion.div
    custom={index}
    initial="hidden"
    animate="visible"
    variants={variants}
    style={{
      background: `linear-gradient(135deg, ${color}, ${lighten(color, 0.3)})`,
      color: "#fff",
      padding: "18px",
      borderRadius: "12px",
      boxShadow: "0 6px 16px rgba(0,0,0,0.2)",
      fontWeight: "bold",
      textAlign: "center",
      fontSize: "1rem",
      cursor: "default",
    }}
  >
    <div style={{ fontSize: "0.9rem" }}>{title}</div>
    <div style={{ fontSize: "1.6rem", marginTop: "5px" }}>{value}</div>
    {sparkline && (
      <Sparklines data={sparkline} svgWidth={100} svgHeight={30} margin={5}>
        <SparklinesLine color="#fff" style={{ strokeWidth: 3, fill: "none" }} />
      </Sparklines>
    )}
  </motion.div>
);

function lighten(color, percent) {
  const num = parseInt(color.replace("#", ""), 16),
    amt = Math.round(2.55 * percent * 100),
    R = (num >> 16) + amt,
    G = ((num >> 8) & 0x00ff) + amt,
    B = (num & 0x0000ff) + amt;
  return (
    "#" +
    (
      0x1000000 +
      (R < 255 ? (R < 1 ? 0 : R) : 255) * 0x10000 +
      (G < 255 ? (G < 1 ? 0 : G) : 255) * 0x100 +
      (B < 255 ? (B < 1 ? 0 : B) : 255)
    )
      .toString(16)
      .slice(1)
  );
}

const navButton = {
  padding: "6px 14px",
  borderRadius: "6px",
  border: "none",
  backgroundColor: "#8a2be2",
  color: "#fff",
  cursor: "pointer",
  fontSize: "1rem",
};
const buttonStyle = {
  padding: "8px 14px",
  borderRadius: "6px",
  border: "none",
  backgroundColor: "#8a2be2",
  color: "#fff",
  cursor: "pointer",
};
const modalBackdropStyle = {
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: "rgba(0,0,0,0.4)",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  zIndex: 1000,
};
const modalContentStyle = {
  backgroundColor: "#fff",
  padding: "20px",
  borderRadius: "12px",
  width: "450px",
  maxHeight: "80vh",
  overflowY: "auto",
  boxShadow: "0 6px 20px rgba(0,0,0,0.25)",
};
export default Ventassemanels;
