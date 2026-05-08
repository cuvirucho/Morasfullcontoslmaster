import React, { useMemo, useState, useEffect } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Area,
  AreaChart,
} from "recharts";
import "./Estadisticascompar.css";

// Colores para los gráficos
const COLORES = [
  "#5f02b6",
  "#8b3fd9",
  "#a855f7",
  "#c084fc",
  "#d8b4fe",
  "#7c3aed",
  "#6366f1",
  "#8b5cf6",
  "#a78bfa",
  "#c4b5fd",
  "#9333ea",
  "#a855f7",
  "#d946ef",
  "#e879f9",
  "#f0abfc",
];

const generarColor = (index) => COLORES[index % COLORES.length];

const parsearFechaDiaMesAnio = (valor) => {
  if (typeof valor !== "string") return null;

  const match = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!match) return null;

  const dia = Number(match[1]);
  const mes = Number(match[2]);
  let anio = Number(match[3]);

  if (anio < 100) anio += 2000;

  const fecha = new Date(anio, mes - 1, dia);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
};

const convertirAInputFecha = (fecha) => {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

const extraerFechaDeGasto = (gasto) => {
  if (!gasto) return null;

  const { fecha, fechaFormateada } = gasto;

  if (fecha instanceof Date && !Number.isNaN(fecha.getTime())) {
    return fecha;
  }

  if (typeof fecha === "number") {
    const fechaDesdeNumero = new Date(fecha);
    if (!Number.isNaN(fechaDesdeNumero.getTime())) return fechaDesdeNumero;
  }

  if (typeof fecha === "string") {
    const fechaDesdeString = new Date(fecha);
    if (!Number.isNaN(fechaDesdeString.getTime())) return fechaDesdeString;

    const fechaLocal = parsearFechaDiaMesAnio(fecha);
    if (fechaLocal) return fechaLocal;
  }

  if (fecha && typeof fecha === "object") {
    if (typeof fecha.toDate === "function") {
      const fechaConvertida = fecha.toDate();
      if (
        fechaConvertida instanceof Date &&
        !Number.isNaN(fechaConvertida.getTime())
      ) {
        return fechaConvertida;
      }
    }

    if (typeof fecha.seconds === "number") {
      const fechaDesdeSegundos = new Date(fecha.seconds * 1000);
      if (!Number.isNaN(fechaDesdeSegundos.getTime()))
        return fechaDesdeSegundos;
    }
  }

  return parsearFechaDiaMesAnio(fechaFormateada);
};

// Hook para detectar móvil
const useEsMobil = () => {
  const [esMobil, setEsMobil] = useState(window.innerWidth < 768);

  useEffect(() => {
    const handleResize = () => setEsMobil(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return esMobil;
};

const Estadisticascompar = ({ gastos, onGastosFiltradosChange }) => {
  const [vistaActiva, setVistaActiva] = useState("resumen");
  const [tipoFiltroFecha, setTipoFiltroFecha] = useState("todos");
  const [fechaDia, setFechaDia] = useState("");
  const [mesSeleccionado, setMesSeleccionado] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const esMobil = useEsMobil();

  const gastosConFecha = useMemo(
    () =>
      (gastos || []).map((g, index) => ({
        ...g,
        _indexOriginal: index,
        _fechaObj: extraerFechaDeGasto(g),
      })),
    [gastos],
  );

  useEffect(() => {
    if (!gastosConFecha.length) return;

    const fechasValidas = gastosConFecha
      .map((g) => g._fechaObj)
      .filter(Boolean)
      .sort((a, b) => a - b);

    if (!fechasValidas.length) return;

    const primeraFecha = convertirAInputFecha(fechasValidas[0]);
    const ultimaFecha = convertirAInputFecha(
      fechasValidas[fechasValidas.length - 1],
    );

    if (!fechaDia) setFechaDia(primeraFecha);
    if (!mesSeleccionado) setMesSeleccionado(primeraFecha.slice(0, 7));
    if (!fechaInicio) setFechaInicio(primeraFecha);
    if (!fechaFin) setFechaFin(ultimaFecha);
  }, [gastosConFecha, fechaDia, mesSeleccionado, fechaInicio, fechaFin]);

  const gastosFiltrados = useMemo(() => {
    if (tipoFiltroFecha === "todos") return gastosConFecha;

    if (tipoFiltroFecha === "dia") {
      if (!fechaDia) return gastosConFecha;
      return gastosConFecha.filter(
        (g) => g._fechaObj && convertirAInputFecha(g._fechaObj) === fechaDia,
      );
    }

    if (tipoFiltroFecha === "mes") {
      if (!mesSeleccionado) return gastosConFecha;
      return gastosConFecha.filter(
        (g) =>
          g._fechaObj &&
          convertirAInputFecha(g._fechaObj).startsWith(mesSeleccionado),
      );
    }

    if (tipoFiltroFecha === "personalizado") {
      if (!fechaInicio && !fechaFin) return gastosConFecha;

      const fechaInicioObj = fechaInicio
        ? new Date(`${fechaInicio}T00:00:00`)
        : null;
      const fechaFinObj = fechaFin ? new Date(`${fechaFin}T23:59:59`) : null;

      return gastosConFecha.filter((g) => {
        if (!g._fechaObj) return false;

        if (fechaInicioObj && g._fechaObj < fechaInicioObj) return false;
        if (fechaFinObj && g._fechaObj > fechaFinObj) return false;

        return true;
      });
    }

    return gastosConFecha;
  }, [
    gastosConFecha,
    tipoFiltroFecha,
    fechaDia,
    mesSeleccionado,
    fechaInicio,
    fechaFin,
  ]);

  useEffect(() => {
    if (typeof onGastosFiltradosChange !== "function") return;

    const gastosLimpios = gastosFiltrados.map((g) => ({
      gasto: {
        ...g,
      },
      indexOriginal: g._indexOriginal,
    }));

    gastosLimpios.forEach((item) => {
      delete item.gasto._fechaObj;
      delete item.gasto._indexOriginal;
    });

    onGastosFiltradosChange(gastosLimpios);
  }, [gastosFiltrados, onGastosFiltradosChange]);

  const descripcionFiltro = useMemo(() => {
    if (tipoFiltroFecha === "todos") return "sin filtro de fecha";
    if (tipoFiltroFecha === "dia") {
      return fechaDia ? `del día ${fechaDia}` : "por día";
    }
    if (tipoFiltroFecha === "mes") {
      return mesSeleccionado ? `del mes ${mesSeleccionado}` : "por mes";
    }

    if (fechaInicio && fechaFin)
      return `desde ${fechaInicio} hasta ${fechaFin}`;
    if (fechaInicio) return `desde ${fechaInicio}`;
    if (fechaFin) return `hasta ${fechaFin}`;
    return "rango personalizado";
  }, [tipoFiltroFecha, fechaDia, mesSeleccionado, fechaInicio, fechaFin]);

  const limpiarFiltrosFecha = () => {
    setTipoFiltroFecha("todos");
    setFechaDia("");
    setMesSeleccionado("");
    setFechaInicio("");
    setFechaFin("");
  };

  if (!gastos || gastos.length === 0) {
    return (
      <div className="estadisticas-vacio">
        <span className="icono-vacio">📊</span>
        <p>No hay datos de gastos disponibles</p>
      </div>
    );
  }

  // Procesar datos para estadísticas
  const estadisticas = useMemo(() => {
    if (!gastosFiltrados || gastosFiltrados.length === 0) return null;

    // Total gastado
    const totalGastado = gastosFiltrados.reduce(
      (sum, g) => sum + (g.costoTotal || 0),
      0,
    );

    // Agrupar por ingrediente
    const porIngrediente = {};
    gastosFiltrados.forEach((g) => {
      const nombre = g.nombre || "Sin nombre";
      if (!porIngrediente[nombre]) {
        porIngrediente[nombre] = {
          nombre,
          totalGastado: 0,
          cantidadTotal: 0,
          compras: 0,
          unidad: g.unidadDeMedida || "",
          historial: [],
        };
      }
      porIngrediente[nombre].totalGastado += g.costoTotal || 0;
      porIngrediente[nombre].cantidadTotal +=
        g.cantidadComprada || g.cantidadPorPaquete || 0;
      porIngrediente[nombre].compras += 1;
      porIngrediente[nombre].historial.push({
        fecha: g.fecha,
        fechaFormateada: g.fechaFormateada,
        costo: g.costoTotal,
        cantidad: g.cantidadComprada || g.cantidadPorPaquete,
      });
    });

    // Convertir a array y ordenar
    const ingredientesArray = Object.values(porIngrediente);
    const topPorGasto = [...ingredientesArray].sort(
      (a, b) => b.totalGastado - a.totalGastado,
    );
    const topPorCompras = [...ingredientesArray].sort(
      (a, b) => b.compras - a.compras,
    );

    // Agrupar por fecha
    const porFecha = {};
    gastosFiltrados.forEach((g) => {
      const fecha =
        g.fechaFormateada ||
        (g._fechaObj ? convertirAInputFecha(g._fechaObj) : "Sin fecha");
      if (!porFecha[fecha]) {
        porFecha[fecha] = {
          fecha,
          total: 0,
          compras: 0,
          timestamp: g._fechaObj
            ? g._fechaObj.getTime()
            : Number.MAX_SAFE_INTEGER,
        };
      }
      porFecha[fecha].total += g.costoTotal || 0;
      porFecha[fecha].compras += 1;
    });

    const tendenciaDiaria = Object.values(porFecha)
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(({ timestamp, ...resto }) => resto);

    // Calcular proyecciones
    const diasConDatos = tendenciaDiaria.length;
    const promedioDiario = diasConDatos > 0 ? totalGastado / diasConDatos : 0;
    const proyeccionSemanal = promedioDiario * 7;
    const proyeccionMensual = promedioDiario * 30;

    // Costo promedio por ingrediente
    const costoPorUnidad = ingredientesArray.map((ing) => ({
      nombre: ing.nombre,
      costoPorUnidad:
        ing.cantidadTotal > 0
          ? (ing.totalGastado / ing.cantidadTotal).toFixed(4)
          : 0,
      unidad: ing.unidad,
    }));

    return {
      totalGastado,
      totalCompras: gastosFiltrados.length,
      ingredientesUnicos: ingredientesArray.length,
      promedioCompra: totalGastado / gastosFiltrados.length,
      topPorGasto: topPorGasto.slice(0, 10),
      topPorCompras: topPorCompras.slice(0, 10),
      todosIngredientes: topPorGasto,
      tendenciaDiaria,
      promedioDiario,
      proyeccionSemanal,
      proyeccionMensual,
      costoPorUnidad,
    };
  }, [gastosFiltrados]);

  const renderResumen = () => (
    <div className="resumen-grid">
      {/* KPIs principales */}
      <div className="kpi-card principal">
        <div className="kpi-icono">💰</div>
        <div className="kpi-contenido">
          <span className="kpi-valor">
            ${estadisticas.totalGastado.toFixed(2)}
          </span>
          <span className="kpi-titulo">Total Gastado</span>
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-icono">🛒</div>
        <div className="kpi-contenido">
          <span className="kpi-valor">{estadisticas.totalCompras}</span>
          <span className="kpi-titulo">Compras Realizadas</span>
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-icono">📦</div>
        <div className="kpi-contenido">
          <span className="kpi-valor">{estadisticas.ingredientesUnicos}</span>
          <span className="kpi-titulo">Ingredientes Únicos</span>
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-icono">📈</div>
        <div className="kpi-contenido">
          <span className="kpi-valor">
            ${estadisticas.promedioCompra.toFixed(2)}
          </span>
          <span className="kpi-titulo">Promedio por Compra</span>
        </div>
      </div>

      {/* Proyecciones */}
      <div className="proyecciones-card">
        <h3>📅 Proyecciones de Gasto</h3>
        <div className="proyecciones-grid">
          <div className="proyeccion-item">
            <span className="proyeccion-label">Promedio Diario</span>
            <span className="proyeccion-valor">
              ${estadisticas.promedioDiario.toFixed(2)}
            </span>
          </div>
          <div className="proyeccion-item">
            <span className="proyeccion-label">Proyección Semanal</span>
            <span className="proyeccion-valor">
              ${estadisticas.proyeccionSemanal.toFixed(2)}
            </span>
          </div>
          <div className="proyeccion-item destacado">
            <span className="proyeccion-label">Proyección Mensual</span>
            <span className="proyeccion-valor">
              ${estadisticas.proyeccionMensual.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Gráfico circular de distribución */}
      <div className="grafico-card">
        <h3>🥧 Distribución de Gastos</h3>
        <ResponsiveContainer width="100%" height={esMobil ? 250 : 300}>
          <PieChart>
            <Pie
              data={estadisticas.topPorGasto.slice(0, esMobil ? 5 : 8)}
              dataKey="totalGastado"
              nameKey="nombre"
              cx="50%"
              cy="50%"
              outerRadius={esMobil ? 70 : 100}
              innerRadius={esMobil ? 40 : 60}
              paddingAngle={2}
              label={
                esMobil
                  ? false
                  : ({ nombre, percent }) =>
                      `${nombre.length > 8 ? nombre.slice(0, 8) + "..." : nombre} (${(percent * 100).toFixed(0)}%)`
              }
            >
              {estadisticas.topPorGasto
                .slice(0, esMobil ? 5 : 8)
                .map((_, index) => (
                  <Cell key={`cell-${index}`} fill={generarColor(index)} />
                ))}
            </Pie>
            <Tooltip formatter={(value) => [`$${value.toFixed(2)}`, "Gasto"]} />
            {esMobil && (
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                wrapperStyle={{ fontSize: "11px" }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderTopIngredientes = () => (
    <div className="top-ingredientes-container">
      {/* Top por Gasto */}
      <div className="ranking-card">
        <h3>💵 Top Ingredientes por Gasto</h3>
        <div className="ranking-lista">
          {estadisticas.topPorGasto.map((ing, index) => (
            <div key={ing.nombre} className="ranking-item">
              <span className={`ranking-posicion pos-${index + 1}`}>
                {index + 1}
              </span>
              <div className="ranking-info">
                <span className="ranking-nombre">{ing.nombre}</span>
                <div className="ranking-barra-container">
                  <div
                    className="ranking-barra"
                    style={{
                      width: `${(ing.totalGastado / estadisticas.topPorGasto[0].totalGastado) * 100}%`,
                      backgroundColor: generarColor(index),
                    }}
                  />
                </div>
              </div>
              <span className="ranking-valor">
                ${ing.totalGastado.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Top por Frecuencia de Compras */}
      <div className="ranking-card">
        <h3>🔄 Ingredientes Más Comprados</h3>
        <div className="ranking-lista">
          {estadisticas.topPorCompras.map((ing, index) => (
            <div key={ing.nombre} className="ranking-item">
              <span className={`ranking-posicion pos-${index + 1}`}>
                {index + 1}
              </span>
              <div className="ranking-info">
                <span className="ranking-nombre">{ing.nombre}</span>
                <div className="ranking-barra-container">
                  <div
                    className="ranking-barra"
                    style={{
                      width: `${(ing.compras / estadisticas.topPorCompras[0].compras) * 100}%`,
                      backgroundColor: generarColor(index),
                    }}
                  />
                </div>
              </div>
              <span className="ranking-valor">{ing.compras} compras</span>
            </div>
          ))}
        </div>
      </div>

      {/* Gráfico de barras comparativo */}
      <div className="grafico-barras-card">
        <h3>📊 Comparativa de Gastos</h3>
        <ResponsiveContainer width="100%" height={esMobil ? 280 : 350}>
          <BarChart
            data={estadisticas.topPorGasto.slice(0, esMobil ? 6 : 8)}
            layout="vertical"
            margin={
              esMobil
                ? { top: 10, right: 20, left: 80, bottom: 5 }
                : { top: 20, right: 30, left: 100, bottom: 5 }
            }
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              type="number"
              tickFormatter={(v) => `$${v}`}
              tick={{ fontSize: esMobil ? 10 : 12 }}
            />
            <YAxis
              type="category"
              dataKey="nombre"
              width={esMobil ? 70 : 90}
              tick={{ fontSize: esMobil ? 10 : 12 }}
              tickFormatter={(v) =>
                v.length > 10 ? v.slice(0, 10) + "..." : v
              }
            />
            <Tooltip formatter={(v) => [`$${v.toFixed(2)}`, "Total"]} />
            <Bar dataKey="totalGastado" radius={[0, 8, 8, 0]}>
              {estadisticas.topPorGasto
                .slice(0, esMobil ? 6 : 8)
                .map((_, index) => (
                  <Cell key={`bar-${index}`} fill={generarColor(index)} />
                ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  const renderTendencias = () => (
    <div className="tendencias-container">
      {/* Gráfico de línea - Tendencia diaria */}
      <div className="tendencia-card principal">
        <h3>📈 Tendencia de Gastos Diarios</h3>
        <ResponsiveContainer width="100%" height={esMobil ? 220 : 300}>
          <AreaChart
            data={estadisticas.tendenciaDiaria}
            margin={
              esMobil
                ? { top: 10, right: 10, left: -10, bottom: 0 }
                : { top: 10, right: 30, left: 0, bottom: 0 }
            }
          >
            <defs>
              <linearGradient id="colorGasto" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#5f02b6" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#5f02b6" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              dataKey="fecha"
              tick={{ fontSize: esMobil ? 9 : 11 }}
              angle={esMobil ? -45 : 0}
              textAnchor={esMobil ? "end" : "middle"}
              height={esMobil ? 50 : 30}
            />
            <YAxis
              tickFormatter={(v) => `$${v}`}
              tick={{ fontSize: esMobil ? 9 : 11 }}
              width={esMobil ? 40 : 60}
            />
            <Tooltip
              formatter={(v) => [`$${v.toFixed(2)}`, "Gasto"]}
              labelFormatter={(label) => `Fecha: ${label}`}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#5f02b6"
              fillOpacity={1}
              fill="url(#colorGasto)"
              strokeWidth={esMobil ? 2 : 3}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Cantidad de compras por día */}
      <div className="tendencia-card">
        <h3>🛒 Compras por Día</h3>
        <ResponsiveContainer width="100%" height={esMobil ? 200 : 250}>
          <BarChart
            data={estadisticas.tendenciaDiaria}
            margin={
              esMobil
                ? { top: 10, right: 10, left: -10, bottom: 0 }
                : { top: 10, right: 30, left: 0, bottom: 0 }
            }
          >
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              dataKey="fecha"
              tick={{ fontSize: esMobil ? 9 : 11 }}
              angle={esMobil ? -45 : 0}
              textAnchor={esMobil ? "end" : "middle"}
              height={esMobil ? 50 : 30}
            />
            <YAxis
              tick={{ fontSize: esMobil ? 9 : 11 }}
              width={esMobil ? 30 : 40}
            />
            <Tooltip
              formatter={(v) => [v, "Compras"]}
              labelFormatter={(label) => `Fecha: ${label}`}
            />
            <Bar dataKey="compras" fill="#8b3fd9" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Resumen de tendencia */}
      <div className="tendencia-resumen">
        <div className="tendencia-stat">
          <span className="tendencia-icono">📅</span>
          <div>
            <span className="tendencia-numero">
              {estadisticas.tendenciaDiaria.length}
            </span>
            <span className="tendencia-label">Días con compras</span>
          </div>
        </div>
        <div className="tendencia-stat">
          <span className="tendencia-icono">📈</span>
          <div>
            <span className="tendencia-numero">
              $
              {Math.max(
                ...estadisticas.tendenciaDiaria.map((d) => d.total),
              ).toFixed(2)}
            </span>
            <span className="tendencia-label">Máximo diario</span>
          </div>
        </div>
        <div className="tendencia-stat">
          <span className="tendencia-icono">📉</span>
          <div>
            <span className="tendencia-numero">
              $
              {Math.min(
                ...estadisticas.tendenciaDiaria.map((d) => d.total),
              ).toFixed(2)}
            </span>
            <span className="tendencia-label">Mínimo diario</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderDetalleIngredientes = () => (
    <div className="detalle-ingredientes-container">
      <h3>📋 Detalle Completo de Ingredientes</h3>

      {/* Vista de cards para móvil */}
      <div className="detalle-cards-movil">
        {estadisticas.todosIngredientes.map((ing, index) => (
          <div
            key={ing.nombre}
            className="ingrediente-card-movil"
            style={{ "--color-ingrediente": generarColor(index) }}
          >
            <div className="ingrediente-card-header">
              <span className="ingrediente-card-nombre">{ing.nombre}</span>
              <span className="ingrediente-card-monto">
                ${ing.totalGastado.toFixed(2)}
              </span>
            </div>
            <div className="ingrediente-card-stats">
              <div className="ingrediente-stat-item">
                <span className="ingrediente-stat-valor">
                  {ing.cantidadTotal.toLocaleString()}
                </span>
                <span className="ingrediente-stat-label">
                  {ing.unidad || "unid"}
                </span>
              </div>
              <div className="ingrediente-stat-item">
                <span className="ingrediente-stat-valor">{ing.compras}</span>
                <span className="ingrediente-stat-label">compras</span>
              </div>
              <div className="ingrediente-stat-item">
                <span className="ingrediente-stat-valor">
                  {(
                    (ing.totalGastado / estadisticas.totalGastado) *
                    100
                  ).toFixed(1)}
                  %
                </span>
                <span className="ingrediente-stat-label">del total</span>
              </div>
            </div>
            <div className="ingrediente-card-barra">
              <div
                className="ingrediente-card-barra-fill"
                style={{
                  width: `${(ing.totalGastado / estadisticas.totalGastado) * 100}%`,
                  backgroundColor: generarColor(index),
                }}
              />
            </div>
          </div>
        ))}

        {/* Total card móvil */}
        <div className="total-card-movil">
          <div className="ingrediente-card-header">
            <span className="ingrediente-card-nombre">TOTAL</span>
            <span className="ingrediente-card-monto">
              ${estadisticas.totalGastado.toFixed(2)}
            </span>
          </div>
          <div className="ingrediente-card-stats">
            <div className="ingrediente-stat-item">
              <span className="ingrediente-stat-valor">
                {estadisticas.totalCompras}
              </span>
              <span className="ingrediente-stat-label">compras</span>
            </div>
            <div className="ingrediente-stat-item">
              <span className="ingrediente-stat-valor">
                ${estadisticas.promedioCompra.toFixed(2)}
              </span>
              <span className="ingrediente-stat-label">promedio</span>
            </div>
            <div className="ingrediente-stat-item">
              <span className="ingrediente-stat-valor">100%</span>
              <span className="ingrediente-stat-label">total</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabla para desktop */}
      <div className="tabla-container">
        <table className="tabla-ingredientes">
          <thead>
            <tr>
              <th>Ingrediente</th>
              <th>Total Gastado</th>
              <th>Cantidad Total</th>
              <th>Compras</th>
              <th>Costo Promedio</th>
              <th>% del Total</th>
            </tr>
          </thead>
          <tbody>
            {estadisticas.todosIngredientes.map((ing, index) => (
              <tr
                key={ing.nombre}
                style={{ "--row-color": generarColor(index) }}
              >
                <td className="nombre-celda">
                  <span
                    className="color-indicador"
                    style={{ backgroundColor: generarColor(index) }}
                  />
                  {ing.nombre}
                </td>
                <td className="monto">${ing.totalGastado.toFixed(2)}</td>
                <td>
                  {ing.cantidadTotal.toLocaleString()} {ing.unidad}
                </td>
                <td>{ing.compras}</td>
                <td>${(ing.totalGastado / ing.compras).toFixed(2)}</td>
                <td>
                  <div className="porcentaje-barra">
                    <div
                      className="porcentaje-fill"
                      style={{
                        width: `${(ing.totalGastado / estadisticas.totalGastado) * 100}%`,
                        backgroundColor: generarColor(index),
                      }}
                    />
                    <span>
                      {(
                        (ing.totalGastado / estadisticas.totalGastado) *
                        100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="fila-total">
              <td>
                <strong>TOTAL</strong>
              </td>
              <td className="monto">
                <strong>${estadisticas.totalGastado.toFixed(2)}</strong>
              </td>
              <td>-</td>
              <td>
                <strong>{estadisticas.totalCompras}</strong>
              </td>
              <td>
                <strong>${estadisticas.promedioCompra.toFixed(2)}</strong>
              </td>
              <td>
                <strong>100%</strong>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );

  return (
    <div className="estadisticas-compras">
      <header className="estadisticas-header">
        <h2>📊 Estadísticas de Gastos</h2>
        <p className="estadisticas-subtitulo">
          Análisis completo de compras e ingredientes
        </p>
      </header>

      <section className="filtros-fecha-card">
        <div className="filtros-fecha-header">
          <h3>🗓️ Filtro por fecha</h3>
          <button className="filtro-limpiar-btn" onClick={limpiarFiltrosFecha}>
            Limpiar
          </button>
        </div>

        <div className="filtros-tipo-grid">
          <button
            className={`filtro-tipo-btn ${tipoFiltroFecha === "todos" ? "activo" : ""}`}
            onClick={() => setTipoFiltroFecha("todos")}
          >
            Todo
          </button>
          <button
            className={`filtro-tipo-btn ${tipoFiltroFecha === "dia" ? "activo" : ""}`}
            onClick={() => setTipoFiltroFecha("dia")}
          >
            Día
          </button>
          <button
            className={`filtro-tipo-btn ${tipoFiltroFecha === "mes" ? "activo" : ""}`}
            onClick={() => setTipoFiltroFecha("mes")}
          >
            Mes
          </button>
          <button
            className={`filtro-tipo-btn ${tipoFiltroFecha === "personalizado" ? "activo" : ""}`}
            onClick={() => setTipoFiltroFecha("personalizado")}
          >
            Personalizado
          </button>
        </div>

        <div className="filtros-inputs">
          {tipoFiltroFecha === "dia" && (
            <label className="filtro-campo">
              Fecha
              <input
                type="date"
                value={fechaDia}
                onChange={(e) => setFechaDia(e.target.value)}
              />
            </label>
          )}

          {tipoFiltroFecha === "mes" && (
            <label className="filtro-campo">
              Mes
              <input
                type="month"
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(e.target.value)}
              />
            </label>
          )}

          {tipoFiltroFecha === "personalizado" && (
            <>
              <label className="filtro-campo">
                Desde
                <input
                  type="date"
                  value={fechaInicio}
                  onChange={(e) => setFechaInicio(e.target.value)}
                />
              </label>
              <label className="filtro-campo">
                Hasta
                <input
                  type="date"
                  value={fechaFin}
                  onChange={(e) => setFechaFin(e.target.value)}
                />
              </label>
            </>
          )}
        </div>

        <p className="filtro-resumen">
          Mostrando {gastosFiltrados.length} de {gastos.length} compras (
          {descripcionFiltro}).
        </p>
      </section>

      {/* Navegación por tabs */}
      <nav className="estadisticas-nav">
        <button
          className={`nav-btn ${vistaActiva === "resumen" ? "activo" : ""}`}
          onClick={() => setVistaActiva("resumen")}
        >
          <span>🏠</span> Resumen
        </button>
        <button
          className={`nav-btn ${vistaActiva === "ingredientes" ? "activo" : ""}`}
          onClick={() => setVistaActiva("ingredientes")}
        >
          <span>🥗</span> Top Ingredientes
        </button>
        <button
          className={`nav-btn ${vistaActiva === "tendencias" ? "activo" : ""}`}
          onClick={() => setVistaActiva("tendencias")}
        >
          <span>📈</span> Tendencias
        </button>
        <button
          className={`nav-btn ${vistaActiva === "detalle" ? "activo" : ""}`}
          onClick={() => setVistaActiva("detalle")}
        >
          <span>📋</span> Detalle
        </button>
      </nav>

      {/* Contenido dinámico */}
      <div className="estadisticas-contenido">
        {estadisticas ? (
          <>
            {vistaActiva === "resumen" && renderResumen()}
            {vistaActiva === "ingredientes" && renderTopIngredientes()}
            {vistaActiva === "tendencias" && renderTendencias()}
            {vistaActiva === "detalle" && renderDetalleIngredientes()}
          </>
        ) : (
          <div className="estadisticas-vacio">
            <span className="icono-vacio">🔎</span>
            <p>No hay compras para el filtro seleccionado</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Estadisticascompar;
