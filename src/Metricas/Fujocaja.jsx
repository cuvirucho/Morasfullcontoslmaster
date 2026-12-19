import React, { useState, useEffect, useMemo } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfDay,
  endOfDay,
  subMonths,
  addMonths,
  eachDayOfInterval,
  isSameDay,
  parseISO,
} from "date-fns";
import { es } from "date-fns/locale";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../Firebase";
import { useAuth } from "../AuthContext";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";

const Fujocaja = ({ ventasenlocal = [], asegurarVentasDesde }) => {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);
  const [viewMode, setViewMode] = useState("mensual"); // mensual | diario
  const [productosComprados, setProductosComprados] = useState([]);

  // Pedir ventas del mes visible y del anterior (para la comparación)
  useEffect(() => {
    asegurarVentasDesde?.(startOfMonth(subMonths(currentMonth, 1)));
  }, [currentMonth, asegurarVentasDesde]);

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
          }
        } catch (error) {
          console.error("Error al cargar compras desde Firebase:", error);
        }
      }
    };

    cargarCompras();
  }, [user]);

  // Helper para parsear fechas
  const parseFecha = (timestamp) => {
    if (!timestamp) return null;
    if (timestamp.seconds) return new Date(timestamp.seconds * 1000);
    if (typeof timestamp === "string") return parseISO(timestamp);
    return new Date(timestamp);
  };

  // Calcular métricas del mes
  const metricasMes = useMemo(() => {
    const inicio = startOfMonth(currentMonth);
    const fin = endOfMonth(currentMonth);

    // Filtrar ventas del mes
    const ventasMes = ventasenlocal.filter((v) => {
      const fecha = parseFecha(v.createdAt);
      return fecha && fecha >= inicio && fecha <= fin;
    });

    // Filtrar compras del mes
    const comprasMes = productosComprados.filter((c) => {
      const fecha = parseFecha(c.fechaCompra || c.fecha || c.createdAt);
      return fecha && fecha >= inicio && fecha <= fin;
    });

    const totalIngresos = ventasMes.reduce(
      (sum, v) => sum + (v.total || v.amount || 0),
      0,
    );
    const totalGastos = comprasMes.reduce(
      (sum, c) => sum + (c.costoTotal || 0),
      0,
    );
    const ganancia = totalIngresos - totalGastos;
    const margenGanancia =
      totalIngresos > 0 ? (ganancia / totalIngresos) * 100 : 0;
    const totalProductosVendidos = ventasMes.reduce(
      (sum, v) => sum + (v.productos?.length || v.pedido?.length || 1),
      0,
    );
    const totalComprasRealizadas = comprasMes.length;

    return {
      totalIngresos,
      totalGastos,
      ganancia,
      margenGanancia,
      cantidadVentas: ventasMes.length,
      totalProductosVendidos,
      totalComprasRealizadas,
      promedioVentaDiaria: totalIngresos / 30,
      promedioGastoDiario: totalGastos / 30,
    };
  }, [currentMonth, ventasenlocal, productosComprados]);

  // Calcular métricas del día seleccionado
  const metricasDia = useMemo(() => {
    if (!selectedDay) return null;

    const inicioDia = startOfDay(selectedDay);
    const finDia = endOfDay(selectedDay);

    const ventasDia = ventasenlocal.filter((v) => {
      const fecha = parseFecha(v.createdAt);
      return fecha && fecha >= inicioDia && fecha <= finDia;
    });

    const comprasDia = productosComprados.filter((c) => {
      const fecha = parseFecha(c.fechaCompra || c.fecha || c.createdAt);
      return fecha && fecha >= inicioDia && fecha <= finDia;
    });

    const totalIngresos = ventasDia.reduce(
      (sum, v) => sum + (v.total || v.amount || 0),
      0,
    );
    const totalGastos = comprasDia.reduce(
      (sum, c) => sum + (c.costoTotal || 0),
      0,
    );

    return {
      totalIngresos,
      totalGastos,
      ganancia: totalIngresos - totalGastos,
      ventas: ventasDia,
      compras: comprasDia,
    };
  }, [selectedDay, ventasenlocal, productosComprados]);

  // Datos para gráfico de tendencia
  const datosTendencia = useMemo(() => {
    const inicio = startOfMonth(currentMonth);
    const fin = endOfMonth(currentMonth);
    const dias = eachDayOfInterval({ start: inicio, end: fin });

    return dias.map((dia) => {
      const inicioDia = startOfDay(dia);
      const finDia = endOfDay(dia);

      const ingresosDia = ventasenlocal
        .filter((v) => {
          const fecha = parseFecha(v.createdAt);
          return fecha && fecha >= inicioDia && fecha <= finDia;
        })
        .reduce((sum, v) => sum + (v.total || v.amount || 0), 0);

      const gastosDia = productosComprados
        .filter((c) => {
          const fecha = parseFecha(c.fechaCompra || c.fecha || c.createdAt);
          return fecha && fecha >= inicioDia && fecha <= finDia;
        })
        .reduce((sum, c) => sum + (c.costoTotal || 0), 0);

      return {
        dia: format(dia, "dd"),
        fecha: dia,
        ingresos: ingresosDia,
        gastos: gastosDia,
        ganancia: ingresosDia - gastosDia,
      };
    });
  }, [currentMonth, ventasenlocal, productosComprados]);

  // Calcular saldo del mes (ventas - compras del mes actual)
  const saldoMes = useMemo(() => {
    return metricasMes.totalIngresos - metricasMes.totalGastos;
  }, [metricasMes]);

  // Datos para pie chart
  const datosPie = [
    { name: "Ingresos", value: metricasMes.totalIngresos, color: "#10B981" },
    { name: "Gastos", value: metricasMes.totalGastos, color: "#EF4444" },
  ];

  // Comparación con mes anterior
  const comparacionMesAnterior = useMemo(() => {
    const mesAnterior = subMonths(currentMonth, 1);
    const inicioAnterior = startOfMonth(mesAnterior);
    const finAnterior = endOfMonth(mesAnterior);

    const ventasMesAnterior = ventasenlocal.filter((v) => {
      const fecha = parseFecha(v.createdAt);
      return fecha && fecha >= inicioAnterior && fecha <= finAnterior;
    });

    const comprasMesAnterior = productosComprados.filter((c) => {
      const fecha = parseFecha(c.fechaCompra || c.fecha || c.createdAt);
      return fecha && fecha >= inicioAnterior && fecha <= finAnterior;
    });

    const ingresosAnterior = ventasMesAnterior.reduce(
      (sum, v) => sum + (v.total || v.amount || 0),
      0,
    );
    const gastosAnterior = comprasMesAnterior.reduce(
      (sum, c) => sum + (c.costoTotal || 0),
      0,
    );

    const cambioIngresos =
      ingresosAnterior > 0
        ? ((metricasMes.totalIngresos - ingresosAnterior) / ingresosAnterior) *
          100
        : 0;
    const cambioGastos =
      gastosAnterior > 0
        ? ((metricasMes.totalGastos - gastosAnterior) / gastosAnterior) * 100
        : 0;

    return { cambioIngresos, cambioGastos, ingresosAnterior, gastosAnterior };
  }, [currentMonth, ventasenlocal, productosComprados, metricasMes]);

  // Indicador de salud financiera
  const saludFinanciera = useMemo(() => {
    const { margenGanancia, ganancia } = metricasMes;
    if (ganancia < 0)
      return {
        status: "crítico",
        color: "#EF4444",
        emoji: "🔴",
        mensaje: "Pérdidas este mes",
      };
    if (margenGanancia < 10)
      return {
        status: "bajo",
        color: "#F59E0B",
        emoji: "🟡",
        mensaje: "Margen bajo",
      };
    if (margenGanancia < 25)
      return {
        status: "bueno",
        color: "#10B981",
        emoji: "🟢",
        mensaje: "Margen saludable",
      };
    return {
      status: "excelente",
      color: "#ffffff",
      emoji: "💚",
      mensaje: "Excelente rendimiento",
    };
  }, [metricasMes]);

  const formatCurrency = (value) =>
    new Intl.NumberFormat("es-CO", {
      style: "currency",
      currency: "COP",
      minimumFractionDigits: 0,
    }).format(value);

  return (
    <section style={styles.container}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={styles.header}
      >
        <h2 style={styles.title}>💰 Flujo de Caja</h2>
        <p style={styles.subtitle}>Panel de control financiero</p>
      </motion.div>

      {/* Navegación de mes */}
      <div style={styles.navegacionMes}>
        <button
          style={styles.navBtn}
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
        >
          ◀ Anterior
        </button>
        <h3 style={styles.mesActual}>
          {format(currentMonth, "MMMM yyyy", { locale: es })}
        </h3>
        <button
          style={styles.navBtn}
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
        >
          Siguiente ▶
        </button>
      </div>

      {/* Saldo del Mes Destacado */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={styles.cajaActualCard}
      >
        <div style={styles.cajaActualContent}>
          <div>
            <span style={styles.cajaLabel}>💵 SALDO DEL MES</span>
            <h2
              style={{
                ...styles.cajaValor,
                color: saldoMes >= 0 ? "#ffffff" : "#EF4444",
              }}
            >
              {formatCurrency(saldoMes)}
            </h2>
            <span style={styles.cajaSubtitle}>
              Ventas: {formatCurrency(metricasMes.totalIngresos)} | Compras:{" "}
              {formatCurrency(metricasMes.totalGastos)}
            </span>
          </div>
        </div>
        <div style={styles.saludIndicador}>
          <span style={{ fontSize: "1.5rem" }}>{saludFinanciera.emoji}</span>
          <span style={{ color: saludFinanciera.color, fontWeight: "bold" }}>
            {saludFinanciera.mensaje}
          </span>
        </div>
      </motion.div>

      {/* Grid de métricas principales */}
      <div style={styles.metricsGrid}>
        <MetricCard
          title="Ingresos del Mes"
          value={formatCurrency(metricasMes.totalIngresos)}
          icon="📈"
          color="#10B981"
          change={comparacionMesAnterior.cambioIngresos}
          subtitle={`${metricasMes.cantidadVentas} ventas realizadas`}
        />
        <MetricCard
          title="Gastos del Mes"
          value={formatCurrency(metricasMes.totalGastos)}
          icon="📉"
          color="#EF4444"
          change={comparacionMesAnterior.cambioGastos}
          invertChange
          subtitle={`${metricasMes.totalComprasRealizadas} compras`}
        />
        <MetricCard
          title="Ganancia Neta"
          value={formatCurrency(metricasMes.ganancia)}
          icon={metricasMes.ganancia >= 0 ? "✅" : "❌"}
          color={metricasMes.ganancia >= 0 ? "#059669" : "#DC2626"}
          subtitle={`Margen: ${metricasMes.margenGanancia.toFixed(1)}%`}
        />
        <MetricCard
          title="Promedio Diario"
          value={formatCurrency(metricasMes.promedioVentaDiaria)}
          icon="📊"
          color="#8B5CF6"
          subtitle="en ventas"
        />
      </div>

      {/* Gráficos principales */}
      <div style={styles.chartsContainer}>
        {/* Gráfico de tendencia */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          style={styles.chartCard}
        >
          <h4 style={styles.chartTitle}>📈 Tendencia Diaria del Mes</h4>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={datosTendencia}>
              <defs>
                <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#10B981" stopOpacity={0.1} />
                </linearGradient>
                <linearGradient id="colorGastos" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <XAxis dataKey="dia" stroke="#666" />
              <YAxis stroke="#666" />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Area
                type="monotone"
                dataKey="ingresos"
                stroke="#10B981"
                fillOpacity={1}
                fill="url(#colorIngresos)"
                name="Ingresos"
              />
              <Area
                type="monotone"
                dataKey="gastos"
                stroke="#EF4444"
                fillOpacity={1}
                fill="url(#colorGastos)"
                name="Gastos"
              />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Distribución */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          style={styles.chartCardSmall}
        >
          <h4 style={styles.chartTitle}>🥧 Distribución</h4>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={datosPie}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {datosPie.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
          <div style={styles.pieLabels}>
            <span style={{ color: "#10B981" }}>● Ingresos</span>
            <span style={{ color: "#EF4444" }}>● Gastos</span>
          </div>
        </motion.div>
      </div>

      {/* Calendario de días */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={styles.calendarioCard}
      >
        <h4 style={styles.chartTitle}>
          📅 Selecciona un día para ver detalles
        </h4>
        <div style={styles.diasGrid}>
          {datosTendencia.map((d, i) => (
            <motion.div
              key={i}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedDay(d.fecha)}
              style={{
                ...styles.diaItem,
                backgroundColor:
                  d.ganancia > 0
                    ? "#ffffff"
                    : d.ganancia < 0
                      ? "#FEE2E2"
                      : "#F3F4F6",
                border:
                  selectedDay && isSameDay(selectedDay, d.fecha)
                    ? "3px solid #8B5CF6"
                    : "1px solid #8B5CF6",
              }}
            >
              <span style={styles.diaNumero}>{d.dia}</span>
              {d.ingresos > 0 && (
                <span
                  style={{
                    fontSize: "0.65rem",
                    color: "#059669",
                    display: "block",
                  }}
                >
                  +{d.ingresos}
                </span>
              )}
              {d.gastos > 0 && (
                <span
                  style={{
                    fontSize: "0.65rem",
                    color: "#DC2626",
                    display: "block",
                  }}
                >
                  -{d.gastos}
                </span>
              )}
              {d.ingresos === 0 && d.gastos === 0 && (
                <span style={{ fontSize: "0.65rem", color: "#94A3B8" }}>-</span>
              )}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Modal de detalle del día seleccionado */}
      <AnimatePresence>
        {selectedDay && metricasDia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={styles.modalBackdrop}
            onClick={() => setSelectedDay(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={styles.modalContentLarge}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={styles.detalleDiaHeader}>
                <h4 style={{ margin: 0, color: "#1E293B" }}>
                  📆 {format(selectedDay, "EEEE dd 'de' MMMM", { locale: es })}
                </h4>
                <button
                  style={styles.closeBtn}
                  onClick={() => setSelectedDay(null)}
                >
                  ✕
                </button>
              </div>

              <div style={styles.detallesDiaGrid}>
                <div
                  style={{
                    ...styles.detalleDiaCard,
                    borderLeft: "4px solid #10B981",
                  }}
                >
                  <span>Ingresos</span>
                  <strong style={{ color: "#10B981", fontSize: "1.2rem" }}>
                    {formatCurrency(metricasDia.totalIngresos)}
                  </strong>
                  <small>{metricasDia.ventas.length} ventas</small>
                </div>
                <div
                  style={{
                    ...styles.detalleDiaCard,
                    borderLeft: "4px solid #EF4444",
                  }}
                >
                  <span>Gastos</span>
                  <strong style={{ color: "#EF4444", fontSize: "1.2rem" }}>
                    {formatCurrency(metricasDia.totalGastos)}
                  </strong>
                  <small>{metricasDia.compras.length} compras</small>
                </div>
                <div
                  style={{
                    ...styles.detalleDiaCard,
                    borderLeft: "4px solid #8B5CF6",
                  }}
                >
                  <span>Balance</span>
                  <strong
                    style={{
                      color: metricasDia.ganancia >= 0 ? "#059669" : "#DC2626",
                      fontSize: "1.2rem",
                    }}
                  >
                    {formatCurrency(metricasDia.ganancia)}
                  </strong>
                </div>
              </div>

              {/* Lista de transacciones del día */}
              <div style={styles.transaccionesContainer}>
                {metricasDia.ventas.length > 0 && (
                  <div style={styles.transaccionesList}>
                    <h5 style={{ color: "#10B981", marginBottom: "10px" }}>
                      💵 Ventas
                    </h5>
                    {metricasDia.ventas.map((v, i) => (
                      <div key={i} style={styles.transaccionItem}>
                        <span>Mesa {v.mesa || "Online"}</span>
                        <span style={{ color: "#10B981", fontWeight: "bold" }}>
                          +{formatCurrency(v.total || v.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {metricasDia.compras.length > 0 && (
                  <div style={styles.transaccionesList}>
                    <h5 style={{ color: "#EF4444", marginBottom: "10px" }}>
                      🛒 Compras
                    </h5>
                    {metricasDia.compras.map((c, i) => (
                      <div key={i} style={styles.transaccionItem}>
                        <span>{c.nombre || c.producto || "Producto"}</span>
                        <span style={{ color: "#EF4444", fontWeight: "bold" }}>
                          -{formatCurrency(c.costoTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {metricasDia.ventas.length === 0 &&
                  metricasDia.compras.length === 0 && (
                    <p
                      style={{
                        textAlign: "center",
                        color: "#94A3B8",
                        padding: "20px",
                      }}
                    >
                      No hay transacciones este día
                    </p>
                  )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

// Componente MetricCard
const MetricCard = ({
  title,
  value,
  icon,
  color,
  change,
  invertChange,
  subtitle,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -5, boxShadow: "0 10px 30px rgba(0,0,0,0.15)" }}
    style={{ ...styles.metricCard, borderTop: `4px solid ${color}` }}
  >
    <div style={styles.metricHeader}>
      <span style={{ fontSize: "1.5rem" }}>{icon}</span>
      {change !== undefined && (
        <span
          style={{
            fontSize: "0.8rem",
            padding: "2px 8px",
            borderRadius: "12px",
            backgroundColor: (invertChange ? change <= 0 : change >= 0)
              ? "#D1FAE5"
              : "#FEE2E2",
            color: (invertChange ? change <= 0 : change >= 0)
              ? "#059669"
              : "#DC2626",
          }}
        >
          {change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%
        </span>
      )}
    </div>
    <p style={styles.metricTitle}>{title}</p>
    <h3 style={{ ...styles.metricValue, color }}>{value}</h3>
    {subtitle && <span style={styles.metricSubtitle}>{subtitle}</span>}
  </motion.div>
);

// Componente ResumenItem
const ResumenItem = ({ label, value }) => (
  <div style={styles.resumenItem}>
    <span style={styles.resumenLabel}>{label}</span>
    <span style={styles.resumenValue}>{value}</span>
  </div>
);

// Tooltip personalizado
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={styles.customTooltip}>
        <p style={{ margin: 0, fontWeight: "bold" }}>Día {label}</p>
        <p style={{ margin: 0, color: "#10B981" }}>
          Ingresos: ${payload[0]?.value?.toLocaleString() || 0}
        </p>
        <p style={{ margin: 0, color: "#EF4444" }}>
          Gastos: ${payload[1]?.value?.toLocaleString() || 0}
        </p>
      </div>
    );
  }
  return null;
};

// Estilos
const styles = {
  container: {
    fontFamily: "'Segoe UI', sans-serif",
    padding: "12px",
    background: "linear-gradient(135deg, #F8FAFC 0%, #E2E8F0 100%)",
    minHeight: "100vh",
  },
  header: {
    textAlign: "center",
    marginBottom: "15px",
  },
  title: {
    fontSize: "clamp(1.4rem, 4vw, 2rem)",
    color: "#1E293B",
    margin: 0,
  },
  subtitle: {
    color: "#64748B",
    marginTop: "5px",
    fontSize: "clamp(0.8rem, 2vw, 1rem)",
  },
  navegacionMes: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "10px",
    marginBottom: "20px",
    flexWrap: "wrap",
  },
  navBtn: {
    padding: "8px 16px",
    border: "none",
    borderRadius: "8px",
    backgroundColor: "#8B5CF6",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "all 0.3s",
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
  },
  mesActual: {
    fontSize: "clamp(1rem, 3vw, 1.3rem)",
    color: "#1E293B",
    textTransform: "capitalize",
    minWidth: "140px",
    textAlign: "center",
  },
  cajaActualCard: {
    background: "linear-gradient(135deg, #5f02b6 0%, #EBEBEB 100%)",
    borderRadius: "16px",
    padding: "20px",
    marginBottom: "20px",
    color: "#fff",
    boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
  },
  cajaActualContent: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "15px",
  },
  cajaLabel: {
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
    opacity: 0.8,
  },
  cajaValor: {
    fontSize: "clamp(1.5rem, 5vw, 2.5rem)",
    fontWeight: "bold",
    margin: "5px 0",
    wordBreak: "break-word",
  },
  cajaSubtitle: {
    fontSize: "clamp(0.7rem, 1.8vw, 0.85rem)",
    opacity: 0.7,
  },
  cajaBtnsContainer: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  editCajaBtn: {
    padding: "10px 16px",
    background: "rgba(255,255,255,0.1)",
    border: "1px solid rgba(255,255,255,0.3)",
    borderRadius: "8px",
    color: "#fff",
    cursor: "pointer",
    transition: "all 0.3s",
    fontSize: "clamp(0.7rem, 1.8vw, 0.85rem)",
  },
  editSaldoBtn: {
    padding: "10px 16px",
    background: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
    border: "none",
    borderRadius: "8px",
    color: "#fff",
    cursor: "pointer",
    transition: "all 0.3s",
    fontWeight: "bold",
    fontSize: "clamp(0.7rem, 1.8vw, 0.85rem)",
  },
  saludIndicador: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginTop: "15px",
    padding: "10px 15px",
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: "8px",
    width: "fit-content",
    flexWrap: "wrap",
  },
  metricsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
    gap: "12px",
    marginBottom: "20px",
  },
  metricCard: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "16px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
    transition: "all 0.3s",
  },
  metricHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "8px",
    flexWrap: "wrap",
    gap: "5px",
  },
  metricTitle: {
    color: "#64748B",
    margin: "0 0 5px 0",
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
  },
  metricValue: {
    margin: 0,
    fontSize: "clamp(1.2rem, 3vw, 1.8rem)",
    fontWeight: "bold",
    wordBreak: "break-word",
  },
  metricSubtitle: {
    fontSize: "clamp(0.65rem, 1.5vw, 0.8rem)",
    color: "#94A3B8",
  },
  chartsContainer: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "15px",
    marginBottom: "20px",
  },
  chartCard: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
    overflowX: "auto",
  },
  chartCardSmall: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  chartTitle: {
    margin: "0 0 12px 0",
    color: "#1E293B",
    fontSize: "clamp(0.9rem, 2.5vw, 1.1rem)",
  },
  pieLabels: {
    display: "flex",
    gap: "15px",
    marginTop: "10px",
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  calendarioCard: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
    marginBottom: "20px",
  },
  diasGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(45px, 1fr))",
    gap: "6px",
  },
  diaItem: {
    padding: "8px 4px",
    borderRadius: "8px",
    textAlign: "center",
    cursor: "pointer",
    transition: "all 0.2s",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  diaNumero: {
    display: "block",
    fontWeight: "bold",
    fontSize: "clamp(0.85rem, 2vw, 1.1rem)",
    marginBottom: "2px",
  },
  detallesDia: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
    marginBottom: "20px",
    overflow: "hidden",
  },
  detalleDiaHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "15px",
    flexWrap: "wrap",
    gap: "10px",
  },
  closeBtn: {
    background: "none",
    border: "none",
    fontSize: "1.3rem",
    cursor: "pointer",
    color: "#94A3B8",
  },
  detallesDiaGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
    gap: "10px",
    marginBottom: "15px",
  },
  detalleDiaCard: {
    padding: "12px",
    backgroundColor: "#F8FAFC",
    borderRadius: "8px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
  },
  transaccionesContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
    gap: "15px",
  },
  transaccionesList: {
    padding: "12px",
    backgroundColor: "#F8FAFC",
    borderRadius: "8px",
  },
  transaccionItem: {
    display: "flex",
    justifyContent: "space-between",
    padding: "6px 0",
    borderBottom: "1px solid #E2E8F0",
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
  },
  resumenCard: {
    backgroundColor: "#fff",
    borderRadius: "12px",
    padding: "15px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
    marginBottom: "20px",
  },
  resumenGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "10px",
  },
  resumenItem: {
    display: "flex",
    flexDirection: "column",
    padding: "12px",
    backgroundColor: "#F8FAFC",
    borderRadius: "8px",
  },
  resumenLabel: {
    color: "#64748B",
    fontSize: "clamp(0.7rem, 1.8vw, 0.85rem)",
    marginBottom: "5px",
  },
  resumenValue: {
    fontWeight: "bold",
    fontSize: "clamp(1rem, 2.5vw, 1.2rem)",
    color: "#1E293B",
    wordBreak: "break-word",
  },
  modalBackdrop: {
    position: "fixed",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
    padding: "15px",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: "16px",
    padding: "20px",
    width: "100%",
    maxWidth: "380px",
    textAlign: "center",
    maxHeight: "90vh",
    overflowY: "auto",
  },
  modalContentLarge: {
    backgroundColor: "#fff",
    borderRadius: "16px",
    padding: "20px",
    width: "100%",
    maxWidth: "500px",
    maxHeight: "85vh",
    overflowY: "auto",
  },
  inputCaja: {
    width: "100%",
    padding: "12px",
    fontSize: "clamp(1rem, 3vw, 1.2rem)",
    border: "2px solid #E2E8F0",
    borderRadius: "8px",
    marginBottom: "15px",
    textAlign: "center",
    boxSizing: "border-box",
  },
  modalButtons: {
    display: "flex",
    gap: "10px",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  cancelBtn: {
    padding: "10px 20px",
    border: "1px solid #E2E8F0",
    borderRadius: "8px",
    backgroundColor: "#fff",
    cursor: "pointer",
    fontSize: "clamp(0.8rem, 2vw, 0.95rem)",
  },
  saveBtn: {
    padding: "10px 20px",
    border: "none",
    borderRadius: "8px",
    backgroundColor: "#8B5CF6",
    color: "#fff",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "clamp(0.8rem, 2vw, 0.95rem)",
  },
  customTooltip: {
    backgroundColor: "#fff",
    padding: "10px",
    borderRadius: "8px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.15)",
    border: "1px solid #E2E8F0",
    fontSize: "clamp(0.75rem, 2vw, 0.9rem)",
  },
};

// Media query styles (añadir en CSS o usar CSS-in-JS con media queries)
const mediaStyles = `
  @media (max-width: 768px) {
    .charts-container {
      grid-template-columns: 1fr !important;
    }
  }
`;

export default Fujocaja;
