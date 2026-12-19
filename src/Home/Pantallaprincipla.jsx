import React, { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../AuthContext";
import { useNavigate } from "react-router-dom";
import { db } from "../Firebase";
import {
  collection,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  Timestamp,
} from "firebase/firestore";
import { startOfMonth, subMonths } from "date-fns";
import Reloj from "../Recurso/Relog";
import DropdownMenu from "../Recurso/Menudespel";
import { obtenerDocConCache } from "../Recurso/Cache";
import Metricashome from "../Metricas/Metricashome";
import ReporteVentasPDF from "../Metricas/ReporteVentasPDF";

const Pantallaprincipla = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [datosUsuario, setDatosUsuario] = useState(null);
  const [Bodega, setBodega] = useState([]);
  const [compras, setCompras] = useState([]);
  const [mesdetrabjo, setMesdetrabjo] = useState();
  const [ventas, setVentas] = useState([]);
  const [menu, setMenu] = useState([]);
  const [cargadoDesde, setCargadoDesde] = useState(null);
  const [cargandoVentas, setCargandoVentas] = useState(false);
  // Refs para que asegurarVentasDesde lea siempre el último valor
  const ventasRef = useRef([]);
  const desdeRef = useRef(null);
  const pendienteRef = useRef(null);

  // Consulta las ventas (orders) con createdAt en [desde, hasta)
  const consultarVentas = async (desde, hasta) => {
    const filtros = [where("createdAt", ">=", Timestamp.fromDate(desde))];
    if (hasta) filtros.push(where("createdAt", "<", Timestamp.fromDate(hasta)));
    const q = query(
      collection(db, "usuarios", user.email, "orders"),
      ...filtros,
      orderBy("createdAt", "desc"),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  };

  // Carga ventas anteriores a lo ya cargado (solo el hueco que falta).
  // Devuelve la lista completa fusionada.
  const asegurarVentasDesde = useCallback(
    async (fecha) => {
      if (!user?.email || !fecha || !desdeRef.current) return ventasRef.current;
      const desde = startOfMonth(fecha);
      if (desde >= desdeRef.current) return ventasRef.current;

      // Evitar consultas duplicadas en paralelo
      if (pendienteRef.current) {
        await pendienteRef.current;
        return asegurarVentasDesde(fecha);
      }

      const tarea = (async () => {
        setCargandoVentas(true);
        try {
          const nuevas = await consultarVentas(desde, desdeRef.current);
          const ids = new Set(ventasRef.current.map((v) => v.id));
          const fusion = [
            ...ventasRef.current,
            ...nuevas.filter((v) => !ids.has(v.id)),
          ];
          ventasRef.current = fusion;
          desdeRef.current = desde;
          setVentas(fusion);
          setCargadoDesde(desde);
        } catch (error) {
          console.error("Error al cargar ventas anteriores:", error);
        } finally {
          setCargandoVentas(false);
        }
      })();

      pendienteRef.current = tarea;
      await tarea;
      pendienteRef.current = null;
      return ventasRef.current;
    },
    [user],
  );

  // Función para cerrar sesión
  const cerrarSesion = async () => {
    await logout();
    localStorage.clear();
    navigate("/");
  };
  //fin de cerrar sesion

  // Buscar datos en Firestore usando el correo
  useEffect(() => {
    const obtenerDatos = async () => {
      if (!user?.email) return;

      // 1. Documento principal cacheado
      await obtenerDocConCache(
        "datosUsuario",
        doc(db, "usuarios", user.email),
        setDatosUsuario,
      );

      // 🔹 Subcolección "Bodega"
      await obtenerDocConCache(
        "bodegausuario",
        collection(db, "usuarios", user.email, "Bodega"),
        setBodega,
      );

      // 🔹 Subcolección "menu"
      await obtenerDocConCache(
        "Menu",
        collection(db, "usuarios", user.email, "Menu"),
        setMenu,
      );

      // 🔹 Subcolección "orders": solo mes actual + 2 anteriores.
      // Los meses más antiguos se piden bajo demanda (asegurarVentasDesde).
      localStorage.removeItem("orders"); // caché antiguo con todas las ventas
      const desde = startOfMonth(subMonths(new Date(), 2));
      setCargandoVentas(true);
      try {
        const recientes = await consultarVentas(desde);
        ventasRef.current = recientes;
        desdeRef.current = desde;
        setVentas(recientes);
        setCargadoDesde(desde);
      } catch (error) {
        console.error("Error al cargar ventas:", error);
      } finally {
        setCargandoVentas(false);
      }
    };

    obtenerDatos();
  }, [user]);

  if (!user) return <p>Recargar la página...</p>;
  /* verifica si hay datos en del usuario
  console.log(datosUsuario);
console.log(Bodega);
 console.log(compras);
console.log(user + " firebase auteutifuvacion  " );
*/
  ///fin de busacr los datos

  /*vetaqs*/

  const vetaslocal = ventas.filter((v) => v.mesa);
  const ventasoline = ventas.filter((v) => !v.mesa);

  return (
    <section>
      <header className="contefulheder">
        <article className="cotedata">
          <img
            className="imgheder"
            src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731167405/Que_esperas_._938_x_781_px_1_d7l8lq.png"
            alt="Logo"
          />
          <div className="cobienvenida">
            <h2 className="tithede">Bienvenido {datosUsuario?.Nombre}</h2>
          </div>
        </article>

        <DropdownMenu onLogout={cerrarSesion} />
      </header>

      <div style={{ display: "flex", justifyContent: "center", padding: "16px" }}>
        <ReporteVentasPDF
          ventas={ventas}
          nombreNegocio={datosUsuario?.Nombre}
          asegurarVentasDesde={asegurarVentasDesde}
        />
      </div>

      <Metricashome
        ventasenlocal={vetaslocal}
        ventasoonline={ventasoline}
        asegurarVentasDesde={asegurarVentasDesde}
        cargadoDesde={cargadoDesde}
        cargandoVentas={cargandoVentas}
      />
    </section>
  );
};

export default Pantallaprincipla;
