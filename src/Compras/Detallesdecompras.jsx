import React, { useEffect, useMemo, useState } from "react";
import { doc, setDoc, updateDoc } from "firebase/firestore"; // 👈 Importamos Firestore
import { useAuth } from "../AuthContext";
import { db } from "../Firebase";
import Finansasdecompras from "./Finansasdecompras";
import EstadisticasConGraficos from "./EstadisticasConGraficos";

const Detallesdecompras = ({ usurio }) => {
  const [productosBajos, setProductosBajos] = useState({});
  const [ordenes, setOrdenes] = useState([]);
  const [estadisticas, setEstadisticas] = useState({
    activas: 0,
    realizadas: 0,
  });
  const [cargadatootraves, setcargadatootraves] = useState(false);
  const [bodegausaurio, setBodegausaurio] = useState([]);
const [productosYaProcesados, setProductosYaProcesados] = useState(new Set());

  //ordesa activas y relasiasda  swich

  const [ordeneactivas, setOrdeneactivas] = useState(false);

  const abriractivas = () => {
    setOrdeneactivas(false);
  };

  const abrirrelisadas = () => {
    setOrdeneactivas(true);
  };

  /*finde swchi*/

  // fin de estaods de confrimacion

  const { user } = useAuth(); // 👈 Ajusta según tu autenticación

  // 1️⃣ Cargar datos de productos bajos  y órdenes de compra
  useEffect(() => {
    // Cargar productos bajos
    const guardadoProductos = localStorage.getItem("productosBajos");
    if (guardadoProductos) {
      setProductosBajos(JSON.parse(guardadoProductos));
    }

    // Cargar órdenes de compra
    const ordenesGuardadas = localStorage.getItem("comprasusuario");
    if (ordenesGuardadas) {
      const dataExistente = JSON.parse(ordenesGuardadas);
      const ordenesObjeto =
        dataExistente.find((obj) => obj.id === "Ordenesdecompra") || {};
      const ordenesArray = Object.keys(ordenesObjeto)
        .filter((key) => key !== "id")
        .map((key) => ordenesObjeto[key]);
      setOrdenes(ordenesArray);

      // Calcular estadísticas
      const activas = ordenesArray.filter((o) => o.estado === "activa").length;
      const realizadas = ordenesArray.filter(
        (o) => o.estado === "realizada"
      ).length;
      setEstadisticas({ activas, realizadas });
    } else {
      console.log("No hay órdenes de compra guardadas, inicializando...");
    }

    //cargar bodega full para actulisar  los datos
    setBodegausaurio(() => {
      return JSON.parse(localStorage.getItem("bodegausuario")) || [];
    });
  }, [cargadatootraves]);

  // 2️⃣ Nuevo useEffect para crear órdenes automáticas 👇
useEffect(() => {
  Object.values(productosBajos).forEach((prod) => {
    const cantidadExistente = Number(prod.cantidadExistente);
    const cantidadCritica = Number(prod.cantidadCritica);

    const yaProcesado = productosYaProcesados.has(prod.Nombre);

    if (
      !isNaN(cantidadExistente) &&
      !isNaN(cantidadCritica) &&
      cantidadExistente <= cantidadCritica &&
      !yaProcesado
    ) {
      const existeOrden = ordenes.some(
        (orden) => orden.nombre === prod.Nombre && orden.estado === "activa"
      );
      if (!existeOrden) {
        handleAgregarOrden(prod);
          console.log("Disparado useEffect para crear orden automática");
        setProductosYaProcesados((prev) => new Set(prev).add(prod.Nombre));
      }
    }
  });
}, [productosBajos, ordenes]);

  // 🔹 Guardado en LocalStorage
  const guardarEnLocalStorage = (productoId, datosProducto) => {
    const dataExistente =
      JSON.parse(localStorage.getItem("comprasusuario")) || [];
    let Compra = dataExistente.find((obj) => obj.id === "Ordenesdecompra");
    if (!Compra) {
      Compra = { id: "Ordenesdecompra" };
      dataExistente.push(Compra);
    }
    Compra[productoId] = datosProducto;
    localStorage.setItem("comprasusuario", JSON.stringify(dataExistente));
  };

  // 4️⃣ Función para agregar una nueva orden de compra
  const handleAgregarOrden = async (producto) => {
    // Verificar si el producto ya tiene una orden activa
    const existeOrden = ordenes.some(
      (orden) => orden.nombre === producto.Nombre && orden.estado === "activa"
    );

    if (existeOrden) {
      alert(`¡La orden para ${producto.Nombre} ya está creada!`);
      return;
    }

    const nuevaOrden = {
      id: producto.Nombre + Date.now(),
      nombre: producto.Nombre,
      cantidadExistente: producto.cantidadExistente,
      cantidadMaxima: producto.cantidadMaxima,
      precioPorPaquete: producto.precioPorPaquete,
      unidadDeMedida: producto.unidadDeMedida,
      codigoUnico: producto.codigoUnico,
      estado: "activa",
      fecha: new Date().toISOString(),
      llega: "",
      codigodellocal: usurio.direciondellocal,
    };

    alert(`¡Orden de compra creada y activada para ${producto.Nombre}!`);

    try {
      const ordenesRef = doc(
        db,
        "usuarios",
        user.email,
        "Compras",
        "Ordenesdecompra"
      );

      await setDoc(
        ordenesRef,
        {
          [nuevaOrden.id]: nuevaOrden,
        },
        { merge: true }
      );

      guardarEnLocalStorage(nuevaOrden.id, nuevaOrden); // Guardar en LocalStorage
      setcargadatootraves((prev) => !prev); // Forzar recarga
    } catch (error) {
      console.error("Error al guardar la orden en Firebase:", error);
    }
  };

  // 5️⃣ Función para actualizar el estado de una orden local
  const handleActualizarEstadoOrden = async (ordenId, nuevoEstado) => {
    const nuevasOrdenes = ordenes.map((orden) =>
      orden.id === ordenId ? { ...orden, estado: nuevoEstado } : orden
    );
    setOrdenes(nuevasOrdenes);

    // Actualizar en LocalStorage
    const dataExistente =
      JSON.parse(localStorage.getItem("comprasusuario")) || [];
    let Compra = dataExistente.find((obj) => obj.id === "Ordenesdecompra");
    if (Compra && Compra[ordenId]) {
      Compra[ordenId].estado = nuevoEstado;
      localStorage.setItem("comprasusuario", JSON.stringify(dataExistente));
    }

    // Actualizar en Firestore 🔥
    try {
      const ordenesRef = doc(
        db,
        "usuarios",
        user.email,
        "Compras",
        "Ordenesdecompra"
      );
      await setDoc(
        ordenesRef,
        {
          [ordenId]: {
            ...Compra[ordenId],
          },
        },
        { merge: true }
      );
    } catch (error) {
      console.error("Error al actualizar la orden en Firebase:", error);
    }

    // Actualizar estadísticas
    const activas = nuevasOrdenes.filter((o) => o.estado === "activa").length;
    const realizadas = nuevasOrdenes.filter(
      (o) => o.estado === "realizada"
    ).length;
    setEstadisticas({ activas, realizadas });

    // 🗑️ Eliminar producto bajo stock asociado a la orden
    const ordenRealizada = ordenes.find((o) => o.id === ordenId);
    if (ordenRealizada && ordenRealizada.nombre) {
      const nuevosProductosBajos = { ...productosBajos };
      delete nuevosProductosBajos[ordenRealizada.nombre];

      setProductosBajos(nuevosProductosBajos);
      localStorage.setItem(
        "productosBajos",
        JSON.stringify(nuevosProductosBajos)
      );
    }
  };

  /*estmos bien*/
  /*actuliar bode*/

  const actualizarProducto = async (produc, id, onActualizarLocal) => {
    if (!user) return alert("Usuario no autenticado");

    try {
      const ref = doc(
        db,
        "usuarios",
        user.email,
        "Bodega",
        "ProductosDeComida"
      );
      await updateDoc(ref, {
        [`${id}.cantidadExistente`]: produc.cantidadMaxima,
      });

      onActualizarLocal(id, produc.cantidadMaxima);
      alert("Producto actualizado correctamente");
    } catch (error) {
      console.error("Error actualizando producto:", error);
      alert("Error al actualizar producto");
    }
  };

  /*aculisarlocal 2*/

  const handleActualizarLocal2 = (id, nuevosDatos, eliminado = false) => {
    const nuevaData = [...bodegausaurio];
    const productoObj = nuevaData[0];

    if (productoObj) {
      if (eliminado) {
        delete productoObj[id];
      } else if (productoObj[id]) {
        productoObj[id] = {
          ...productoObj[id],
          cantidadExistente: nuevosDatos,
        };
      }
      localStorage.setItem("bodegausuario", JSON.stringify(nuevaData));
    }
  };

  /*fin de actuñlliarlocal */

  /*filtra oden de compras por fchas de creaciion */

  const [fechaInicio, setFechaInicio] = useState(() => {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return firstDayOfMonth.toISOString().split("T")[0]; // YYYY-MM-DD
  });

  const [fechaFin, setFechaFin] = useState(() => {
    const today = new Date();
    const lastDayOfMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0
    );
    return lastDayOfMonth.toISOString().split("T")[0]; // Formato YYYY-MM-DD
  });

  const [nombreFiltro, setNombreFiltro] = useState("");

  const ordenesRealizadas = ordenes.filter((o) => o.estado === "realizada");

  const ordenesFiltradas = ordenesRealizadas.filter((orden) => {
    const fechaOrden = new Date(orden.fecha);

    if (fechaInicio) {
      const inicio = new Date(fechaInicio);
      if (fechaOrden < inicio) return false;
    }

    if (fechaFin) {
      const fin = new Date(fechaFin);
      fin.setHours(23, 59, 59, 999);
      if (fechaOrden > fin) return false;
    }

    if (nombreFiltro) {
      const nombreEnMinusculas = orden.nombre.toLowerCase();
      const filtroEnMinusculas = nombreFiltro.toLowerCase();
      if (!nombreEnMinusculas.includes(filtroEnMinusculas)) return false;
    }

    return true;
  });

  /*fin del filtro de feceh de prodictos */

  /*ttotal del preco*/
  const totalPrecio = useMemo(() => {
    return ordenesFiltradas.reduce((total, orden) => {
      const precio = parseFloat(orden.precioPorPaquete);
      return total + precio;
    }, 0);
  }, [ordenesFiltradas]);

  /*ENVIAE MENSEAJ WASP DE AYUDA*/

  const phoneNumber = "+593963200325"; // sin espacios ni signos, código de país incluido
  const message = "¡Hola! mesecito ayuda con la orden de compra.";

  const handleSendWhatsApp = () => {
    const url = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
      message
    )}`;
    window.open(url, "_blank");
  };

  /*fin de enviar mensaje de wasap */

  // La función que evalúa si un producto está activo
  // Componente Padre

  const resultados = ordenes.filter((o) => o.estado === "realizada");

  console.log(resultados);

  return (
    <>
      <div className="productosbajos">
        <h2 className="titulocopras">Productos en bajo stock</h2>
        {Object.keys(productosBajos).length === 0 ? (
          <p>No hay productos en bajo stock</p>
        ) : (
          <ul className="contepructosbjisbidega">
            {Object.entries(productosBajos).map(([key, prod]) => (
              <li className="detalleproducto" key={key}>
                <p className="titpuctoscomprs">{prod.Nombre}</p>
                <p className="cantipruccompora">
                  Exite:{prod.cantidadExistente} {prod.unidadDeMedida}
                </p>

                {ordenes.some(
                  (o) => o.nombre === prod.Nombre && o.estado === "activa"
                ) ? (
                  <>
                    <p>✔️La orden fue creada</p>
                  </>
                ) : (
                  <>
                    {prod.cantidadExistente - prod.cantidadMinima / 2 <= 0 ? (
                      <p>El producto llego al punto critico</p>
                    ) : (
                      <p>
                        Falta:{" "}
                        {prod.cantidadExistente - prod.cantidadMinima / 2}{" "}
                        {prod.unidadDeMedida} para llegara al punto critico
                      </p>
                    )}

                    <button
                      className="botonagregarorden"
                      onClick={() => handleAgregarOrden(prod)}
                    >
                      Crear orden de compra
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <article className="containerdetalles">
        <h2 className="titulocopras">Resumen de Órdenes de Compra</h2>

        <section className="estadisticas">
          <div
            className={`tarjeta ${
              ordeneactivas ? "estado-inactivo" : "estado-activo"
            }`}
            onClick={abriractivas}
          >
            <span className="icono">✅</span>
            <h3>Órdenes activas</h3>
          </div>

          <div
            className={`tarjeta ${
              ordeneactivas ? "estado-activo" : "estado-inactivo"
            }`}
            onClick={abrirrelisadas}
          >
            <span className="icono">📦</span>
            <h3>Órdenes realizadas</h3>
          </div>
        </section>
      </article>

      {ordeneactivas ? (
        <>
          {/* Órdenes Realizadas */}
          <div className="ordenes-container">
            {ordenesRealizadas.length === 0 ? null : (
              <>
                <div className="filtros">
                  <label className="tuutlodelimputbudcar">
                    Buscar por nombre:
                    <input
                      type="text"
                      className="imputbusvar"
                      value={nombreFiltro}
                      onChange={(e) => setNombreFiltro(e.target.value)}
                      placeholder="Buscar orden..."
                    />
                  </label>

                  <article className="CONTEFECAHSFITOS">
                    <p className="tuutfechas">Filtrar por fecha</p>

                    <section className="CONTEFECAHSFITOS2">
                      <label className="tuutlodelimput">
                        Fecha Inicio:
                        <input
                          className="imputbusvarfeca"
                          type="date"
                          value={fechaInicio}
                          onChange={(e) => setFechaInicio(e.target.value)}
                        />
                      </label>

                      <label className="tuutlodelimput">
                        Fecha Fin:
                        <input
                          className="imputbusvarfeca"
                          type="date"
                          value={fechaFin}
                          onChange={(e) => setFechaFin(e.target.value)}
                        />
                      </label>
                    </section>
                  </article>
                </div>

                <ul className="ordeneslista">
                  {ordenesFiltradas.map((orden) => (
                    <li className="CARDorderealsiada" key={orden.id}>
                      <h2>{orden.id}</h2>

                      <div className="contedetelledepdixo">
                        <p>Orden pedida para {orden.nombre}</p>
                        <p>
                          Cantidad recivida {orden.cantidadMaxima}{" "}
                          {orden.unidadDeMedida}
                        </p>

                        <p>Fecha recivida {orden.llega}</p>

                        <p className="totaldepedifo">
                          Total de la orden $ {orden.precioPorPaquete}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <Finansasdecompras
            ordenesFiltradas={ordenesFiltradas}
            fechaFin={fechaFin}
            fechaInicio={fechaInicio}
            nombreFiltro={nombreFiltro}
            totalPrecio={totalPrecio}
            numerorelisada={ordenesFiltradas.length}
          />
        </>
      ) : (
        <>
          {/* Órdenes Activas */}
          {ordenes.filter((o) => o.estado === "activa").length > 0 ? (
            <div className="ordenesactivsd">
              <h2 className="titulocopras">
                Órdenes de compra activas: {estadisticas.activas}{" "}
              </h2>

              <ul className="ordeneslistasc">
                {ordenes
                  .filter((o) => o.estado === "activa")
                  .map((orden) => (
                    <li className="cardactivass" key={orden.id}>
                      <div className="card">
                        <div>
                          <h2 className="titulocopras2">{orden.nombre}</h2>
                        </div>

                        <div className="card-body">
                          <p className="pw">
                            Cantidad solicitada: {orden.cantidadMaxima}{" "}
                            {orden.unidadDeMedida}
                          </p>
                          <p className="pw"> Llegada estimada: {orden.fecha}</p>
                          <p className="estado">Estado: {orden.estado}</p>
                        </div>
                      </div>
                      <h2 className="tit"> codigo: {orden.id}</h2>

                      <div className="contebtns">
                        <button
                          className="btnmrcomo9relisa"
                          onClick={async () => {
                            await handleActualizarEstadoOrden(
                              orden.id,
                              "realizada"
                            );
                            await actualizarProducto(
                              orden,
                              orden.nombre,
                              handleActualizarLocal2
                            );
                            alert(
                              `¡Orden de compra para ${orden.nombre} marcada como realizada!`
                            );
                            setcargadatootraves((prev) => !prev); // Forzar recarga
                          }}
                        >
                          Marcar como Realizada
                        </button>

                        <button
                          className="bntaydaordedecompras"
                          onClick={handleSendWhatsApp}
                        >
                          Ayuda
                        </button>
                      </div>
                    </li>
                  ))}
              </ul>
      
      
      
      
      
      
      
            </div>
          ):
          
         <div className="finanzas-compras-empty">
          <p>No hay compras registradas</p>
      </div>
          
          }
        </>
      )}

      <div>
        
{
  ordenesRealizadas.length === 0 ? 
  
null
  :
<>
 <EstadisticasConGraficos data={resultados} />
        
<div>

compras extraordinarias 

</div>






</>



}
       
        
        </div>
    </>
  );
};

export default Detallesdecompras;
