import React, { useEffect, useState } from "react";
import { useAuth } from "../AuthContext";
import { useNavigate } from "react-router-dom";
import { db } from "../Firebase";
import { collection, doc, getDoc } from "firebase/firestore";
import Reloj from "../Recurso/Relog";
import DropdownMenu from "../Recurso/Menudespel";
import { obtenerDocConCache } from "../Recurso/Cache";
import Metricashome from "../Metricas/Metricashome";

const Pantallaprincipla = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [datosUsuario, setDatosUsuario] = useState(null);
  const [Bodega, setBodega] = useState([]);
  const [compras, setCompras] = useState([]);
  const [mesdetrabjo, setMesdetrabjo] = useState();
  const [ventas, setVentas] = useState([]);
  const [menu, setMenu] = useState([]);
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

      // 🔹 Subcolección "orders"
      await obtenerDocConCache(
        "orders",
        collection(db, "usuarios", user.email, "orders"),
        setVentas,
      );

      // 🔹 Subcolección "Compras"
      await obtenerDocConCache(
        "comprasusuario",
        collection(db, "usuarios", user.email, "Compras"),
        setCompras,
      );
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

      <Metricashome ventasenlocal={vetaslocal} ventasoonline={ventasoline} />
    </section>
  );
};

export default Pantallaprincipla;
