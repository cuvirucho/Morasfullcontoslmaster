import React, { useState, useEffect } from "react";
import { useAuth } from "../AuthContext";
import { db } from "../Firebase";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  Timestamp,
} from "firebase/firestore";
import {
  MdWarning,
  MdCheckCircle,
  MdTrendingDown,
  MdTrendingUp,
} from "react-icons/md";
import {
  format,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { es } from "date-fns/locale";
import "./Controlodega.css";
import Heder from "../Recurso/Heder";

const Controlodega = () => {
  const { user } = useAuth();
  const [productos, setProductos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [analisis, setAnalisis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtro, setFiltro] = useState("todos"); // todos, desfase, correcto, falta
  const [periodoTiempo, setPeriodoTiempo] = useState("dia"); // dia, semana, mes

  // Obtener datos de Firebase con filtro en el servidor
  useEffect(() => {
    const obtenerDatos = async () => {
      if (!user?.email) return;

      try {
        setLoading(true);

        // 1. Obtener productos de bodega
        const bodegaRef = doc(
          db,
          "usuarios",
          user.email,
          "Bodega",
          "ProductosDeComida",
        );
        const bodegaSnap = await getDoc(bodegaRef);
        const productosData = bodegaSnap.data() || {};
        setProductos(productosData);

        // 2. Calcular rango de fechas
        const ahora = new Date();
        let fechaInicio, fechaFin;

        if (periodoTiempo === "dia") {
          fechaInicio = new Date(
            ahora.getFullYear(),
            ahora.getMonth(),
            ahora.getDate(),
            0,
            0,
            0,
          );
          fechaFin = new Date(
            ahora.getFullYear(),
            ahora.getMonth(),
            ahora.getDate(),
            23,
            59,
            59,
          );
        } else if (periodoTiempo === "semana") {
          fechaInicio = startOfWeek(ahora, { weekStartsOn: 1 });
          fechaFin = endOfWeek(ahora, { weekStartsOn: 1 });
        } else if (periodoTiempo === "mes") {
          fechaInicio = startOfMonth(ahora);
          fechaFin = endOfMonth(ahora);
        }

        // Convertir a Timestamps de Firestore
        const timestampInicio = Timestamp.fromDate(fechaInicio);
        const timestampFin = Timestamp.fromDate(fechaFin);

        // 3. Obtener órdenes/ventas CON FILTRO EN FIREBASE
        const ordenesRef = collection(db, "usuarios", user.email, "orders");
        const q = query(
          ordenesRef,
          where("createdAt", ">=", timestampInicio),
          where("createdAt", "<=", timestampFin),
        );

        const ordenesSnap = await getDocs(q);
        const ordenesData = ordenesSnap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        console.log(
          `📊 Órdenes traídas del periodo ${periodoTiempo}:`,
          ordenesData,
        );
        setOrdenes(ordenesData);

        // 4. Analizar desfases
        const analisisData = analizarDesfases(productosData, ordenesData);
        setAnalisis(analisisData);
      } catch (error) {
        console.error("Error obteniendo datos:", error);
      } finally {
        setLoading(false);
      }
    };

    obtenerDatos();
  }, [user, periodoTiempo]);

  // Función para analizar desfases
  const analizarDesfases = (bodega, ordenes) => {
    const ventasPorProducto = {};

    const normalizarNombre = (valor) =>
      String(valor || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

    // Contar cantidades usadas por ingrediente
    ordenes.forEach((orden) => {
      // Estructura: orden.pedido es un array de items
      if (Array.isArray(orden.pedido) && orden.pedido.length > 0) {
        orden.pedido.forEach((item) => {
          // Los ingredientes están dentro de cada item del pedido
          if (
            Array.isArray(item.ingredientes) &&
            item.ingredientes.length > 0
          ) {
            item.ingredientes.forEach((ingrediente) => {
              const nombreProducto = normalizarNombre(ingrediente.nombre);
              const cantidad = parseFloat(ingrediente.cantidad) || 1;

              if (nombreProducto) {
                ventasPorProducto[nombreProducto] =
                  (ventasPorProducto[nombreProducto] || 0) + cantidad;
              }
            });
          }
        });
      }
    });

    console.log("🔍 Ventas por producto detectadas:", ventasPorProducto);

    // Comparar con bodega: solo interesa detectar faltantes reales
    const analisis = [];
    Object.keys(bodega).forEach((id) => {
      const producto = bodega[id];
      const nombreProducto = normalizarNombre(producto.Nombre);
      const usado = ventasPorProducto[nombreProducto] || 0;
      const existencia = parseFloat(producto.cantidadExistente || 0);
      const faltante = Math.max(usado - existencia, 0);
      const porcentajeFaltante =
        existencia > 0 ? (faltante / existencia) * 100 : 0;
      const tieneDesfase = faltante > 0.5;

      analisis.push({
        id,
        nombre: producto.Nombre,
        existencia,
        usado,
        faltante,
        porcentajeFaltante,
        tieneDesfase,
        estado: tieneDesfase ? "falta" : "correcto",
        precio: producto.precioPorPaquete || 0,
        costo: producto.costounitario || 0,
      });
    });

    return analisis.sort((a, b) => b.faltante - a.faltante);
  };

  // Filtrar análisis
  const productosFiltrados = analisis.filter((p) => {
    if (filtro === "desfase") return p.tieneDesfase;
    if (filtro === "correcto") return !p.tieneDesfase;
    if (filtro === "falta") return p.estado === "falta";
    return true;
  });

  // Calcular totales
  const totales = {
    productosConDesfase: analisis.filter((p) => p.tieneDesfase).length,
    desfaseTotalValor: analisis.reduce(
      (sum, p) => sum + p.faltante * p.costo,
      0,
    ),
    vendidoTotal: analisis.reduce((sum, p) => sum + p.usado, 0),
    existenciaTotal: analisis.reduce((sum, p) => sum + p.existencia, 0),
    conFalta: analisis.filter((p) => p.estado === "falta").length,
  };

  if (loading) {
    return (
      <div className="control-bodega-loading">
        Cargando información de bodega...
      </div>
    );
  }

  return (
    <section className="control-bodega-container">
      <Heder uso={"Control de Bodega"} />
      {/* HEADER */}

      <header className="control-header">
        <h1 className="control-titulo">
          📦 Control de Bodega - Vendido vs Existencia
        </h1>
        <p className="control-subtitulo">
          Identificar desajustes en inventario vs ventas
        </p>

        {/* FILTROS DE PERÍODO */}
        <div className="control-filtros-periodo">
          <button
            className={`periodo-btn ${periodoTiempo === "dia" ? "activo" : ""}`}
            onClick={() => setPeriodoTiempo("dia")}
          >
            📅 Hoy
          </button>
          <button
            className={`periodo-btn ${periodoTiempo === "semana" ? "activo" : ""}`}
            onClick={() => setPeriodoTiempo("semana")}
          >
            📆 Esta Semana
          </button>
          <button
            className={`periodo-btn ${periodoTiempo === "mes" ? "activo" : ""}`}
            onClick={() => setPeriodoTiempo("mes")}
          >
            📋 Este Mes
          </button>
        </div>

        {/* RANGO DE FECHAS MOSTRADO */}
        <p className="control-rango-fechas">
          {periodoTiempo === "dia" &&
            format(new Date(), "dd 'de' MMMM 'de' yyyy", { locale: es })}
          {periodoTiempo === "semana" &&
            `${format(startOfWeek(new Date(), { weekStartsOn: 1 }), "dd MMM", { locale: es })} - ${format(endOfWeek(new Date(), { weekStartsOn: 1 }), "dd MMM yyyy", { locale: es })}`}
          {periodoTiempo === "mes" &&
            format(new Date(), "MMMM yyyy", { locale: es })}
        </p>
      </header>

      {/* RESUMEN GENERAL */}
      <div className="control-resumen">
        <div className="resumen-card resumen-productos">
          <div className="resumen-icono">📊</div>
          <div className="resumen-contenido">
            <p className="resumen-label">Total de Productos</p>
            <h3 className="resumen-valor">{analisis.length}</h3>
          </div>
        </div>

        <div className="resumen-card resumen-desfase">
          <div className="resumen-icono">⚠️</div>
          <div className="resumen-contenido">
            <p className="resumen-label">Con Faltante</p>
            <h3 className="resumen-valor">{totales.productosConDesfase}</h3>
          </div>
        </div>

        <div className="resumen-card resumen-vendido">
          <div className="resumen-icono">💰</div>
          <div className="resumen-contenido">
            <p className="resumen-label">Valor Desfase</p>
            <h3 className="resumen-valor">
              ${totales.desfaseTotalValor.toFixed(2)}
            </h3>
          </div>
        </div>
      </div>

      {/* FILTROS */}
      <div className="control-filtros">
        <button
          className={`filtro-btn ${filtro === "todos" ? "activo" : ""}`}
          onClick={() => setFiltro("todos")}
        >
          📋 Todos ({analisis.length})
        </button>
        <button
          className={`filtro-btn ${filtro === "desfase" ? "activo" : ""}`}
          onClick={() => setFiltro("desfase")}
        >
          ⚠️ Con Faltante ({totales.productosConDesfase})
        </button>

        <button
          className={`filtro-btn ${filtro === "correcto" ? "activo" : ""}`}
          onClick={() => setFiltro("correcto")}
        >
          ✅ Correcto ({analisis.length - totales.productosConDesfase})
        </button>
      </div>

      {/* TABLA DE PRODUCTOS */}
      {productosFiltrados.length > 0 ? (
        <div className="control-tabla-container">
          <div className="control-tabla-cuerpo">
            {productosFiltrados.map((producto) => (
              <div
                key={producto.id}
                className={`control-fila ${producto.estado} ${
                  producto.tieneDesfase ? "con-desfase" : ""
                }`}
              >
                {/* ENCABEZADO DEL PRODUCTO */}
                <div className="col-producto">
                  <p className="producto-nombre">{producto.nombre}</p>
                  <div className="col-estado">
                    {producto.estado === "correcto" ? (
                      <p className="estado-badge estado-correcto">
                        <MdCheckCircle /> Correcto
                      </p>
                    ) : producto.estado === "falta" ? (
                      <p className="estado-badge estado-falta">
                        <MdTrendingUp /> Falta
                      </p>
                    ) : (
                      <p className="estado-badge estado-correcto">
                        <MdCheckCircle /> Correcto
                      </p>
                    )}
                  </div>
                </div>

                {/* DATOS PRINCIPALES */}
                <div className="datos-grid">
                  <div className="dato-item">
                    <span className="dato-label">Usado</span>
                    <span className="dato-valor">
                      {producto.usado.toFixed(1)}
                    </span>
                  </div>
                  <div className="dato-item">
                    <span className="dato-label">Existencia</span>
                    <span className="dato-valor">
                      {producto.existencia.toFixed(1)}
                    </span>
                  </div>
                </div>

                {/* DESFASE Y VALOR */}
                <div className="datos-grid">
                  <div className="dato-item">
                    <span className="dato-label">Faltante</span>
                    <span
                      className={`desfase-valor ${
                        producto.faltante > 0
                          ? "desfase-positivo"
                          : "desfase-negativo"
                      }`}
                    >
                      {producto.faltante.toFixed(2)}
                    </span>
                  </div>
                  <div className="dato-item">
                    <span className="dato-label">Pérdida $</span>
                    <span className="valor-perdida">
                      ${(producto.faltante * producto.costo).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="sin-resultados">
          <MdCheckCircle className="sin-resultados-icono" />
          <h3>¡Todo está correcto! 🎉</h3>
          <p>No hay desfases entre lo vendido y la existencia</p>
        </div>
      )}

      {/* LEYENDA Y EXPLICACIÓN */}
      <div className="control-leyenda">
        <h4>📌 Guía de Lectura:</h4>
        <ul>
          <li>
            <strong>Falta:</strong> Se vendió más de lo que hay en bodega
            (posible error de registro)
          </li>
          <li>
            <strong>Correcto:</strong> Los números coinciden entre ventas y
            bodega
          </li>
          <li>
            <strong>% Faltante:</strong> Porcentaje de diferencia respecto a la
            existencia
          </li>
        </ul>
      </div>
    </section>
  );
};

export default Controlodega;
