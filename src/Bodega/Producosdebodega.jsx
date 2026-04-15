import React, { useState, useEffect } from "react";
import { doc, updateDoc, deleteField } from "firebase/firestore";
import { useAuth } from "../AuthContext";
import { db } from "../Firebase";
import {
  MdSaveAs,
  MdDoNotDisturbOff,
  MdDelete,
  MdQrCode,
} from "react-icons/md";
import { QRCodeCanvas } from "qrcode.react"; // <-- Importamos el generador de QR
import AgregarProducto from "./AgreagarProductosAbodega";

const ProductoCard = ({ producto, id, onActualizarLocal }) => {
  const { user } = useAuth();
  const [modoEdicion, setModoEdicion] = useState(false);
  const [formData, setFormData] = useState({
    cantidadExistente: producto.cantidadExistente,
    cantidadMinima: producto.cantidadMinima,
    cantidadMaxima: producto.cantidadMaxima,
    cantidadPorPaquete: producto.cantidadPorPaquete,
    precioPorPaquete: producto.precioPorPaquete,
    costounitario: producto.costounitario,
    unidadDeMedida: producto.unidadDeMedida,
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  useEffect(() => {
    const precio = parseFloat(formData.precioPorPaquete);
    const cantidad = parseFloat(formData.cantidadPorPaquete);

    if (!isNaN(precio) && !isNaN(cantidad) && cantidad !== 0) {
      const costoUnitario = (precio / cantidad).toFixed(2);
      setFormData((prev) => ({
        ...prev,
        costounitario: costoUnitario <= 0 ? "0.01" : costoUnitario,
      }));
    } else {
      setFormData((prev) => ({ ...prev, costounitario: "" }));
    }
  }, [formData.precioPorPaquete, formData.cantidadPorPaquete]);

  const actualizarProducto = async () => {
    try {
      if (!user) return alert("Usuario no autenticado");

      const ref = doc(
        db,
        "usuarios",
        user.email,
        "Bodega",
        "ProductosDeComida",
      );
      await updateDoc(ref, {
        [`${id}.cantidadExistente`]: formData.cantidadExistente,
        [`${id}.cantidadMinima`]: formData.cantidadMinima,
        [`${id}.cantidadMaxima`]: formData.cantidadMaxima,
        [`${id}.cantidadPorPaquete`]: formData.cantidadPorPaquete,
        [`${id}.precioPorPaquete`]: formData.precioPorPaquete,
        [`${id}.costounitario`]: formData.costounitario,
        [`${id}.unidadDeMedida`]: formData.unidadDeMedida,
      });

      onActualizarLocal(id, formData);
      setModoEdicion(false);
      alert("Producto actualizado correctamente");
    } catch (error) {
      console.error("Error actualizando producto:", error);
      alert("Error al actualizar producto");
    }
  };

  const eliminarProducto = async () => {
    const confirmacion = window.confirm(
      `¿Estás seguro de eliminar "${producto.Nombre}"?`,
    );
    if (!confirmacion) return;

    try {
      const ref = doc(
        db,
        "usuarios",
        user.email,
        "Bodega",
        "ProductosDeComida",
      );
      await updateDoc(ref, {
        [id]: deleteField(),
      });

      onActualizarLocal(id, null, true);
      alert("Producto eliminado correctamente");
    } catch (error) {
      console.error("Error eliminando producto:", error);
      alert("Error al eliminar producto");
    }
  };

  const cancelarEdicion = () => {
    setFormData({
      cantidadExistente: producto.cantidadExistente,
      cantidadMinima: producto.cantidadMinima,
      cantidadMaxima: producto.cantidadMaxima,
      cantidadPorPaquete: producto.cantidadPorPaquete,
      precioPorPaquete: producto.precioPorPaquete,
      costounitario: producto.costounitario,
      unidadDeMedida: producto.unidadDeMedida,
    });
    setModoEdicion(false);
  };

  // Función para descargar QR
  const descargarQR = () => {
    const canvas = document.getElementById(`qr-canvas-${id}`);
    if (!canvas) return;
    const pngUrl = canvas
      .toDataURL("image/png")
      .replace("image/png", "image/octet-stream");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `${producto.codigoUnico}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const existente = parseFloat(formData.cantidadExistente);
  const minimo = parseFloat(formData.cantidadMinima);
  let stockClass = "stock";
  if (existente < minimo) stockClass = "stock-rojo";
  else if (existente === minimo) stockClass = "stock-amarillo";
  else if (existente > minimo) stockClass = "stock-verde";

  return (
    <div className={`producto-card ${stockClass}`}>
      <h2 className="titulodeproduto">{producto.Nombre}</h2>
      <ul>
        <li>
          <strong>Unidad de Medida:</strong>{" "}
          {modoEdicion ? (
            <input
              className="imputarulisar"
              type="text"
              name="unidadDeMedida"
              value={formData.unidadDeMedida}
              onChange={handleChange}
            />
          ) : (
            formData.unidadDeMedida
          )}
        </li>
        <li>
          <strong>Existente:</strong>{" "}
          {modoEdicion ? (
            <input
              className="imputarulisar"
              type="number"
              name="cantidadExistente"
              value={formData.cantidadExistente}
              onChange={handleChange}
            />
          ) : (
            formData.cantidadExistente
          )}{" "}
          {formData.unidadDeMedida}{" "}
        </li>
        <li>
          <strong>Cantidad Mínima:</strong>{" "}
          {modoEdicion ? (
            <input
              className="imputarulisar"
              type="number"
              name="cantidadMinima"
              value={formData.cantidadMinima}
              onChange={handleChange}
            />
          ) : (
            formData.cantidadMinima
          )}{" "}
          {formData.unidadDeMedida}{" "}
        </li>
        <li>
          <strong>Cantidad Máxima:</strong>{" "}
          {modoEdicion ? (
            <input
              className="imputarulisar"
              type="number"
              name="cantidadMaxima"
              value={formData.cantidadMaxima}
              onChange={handleChange}
            />
          ) : (
            formData.cantidadMaxima
          )}{" "}
          {formData.unidadDeMedida}{" "}
        </li>
        <li>
          <strong>Cantidad por paquete:</strong>{" "}
          {modoEdicion ? (
            <input
              className="imputarulisar"
              type="number"
              name="cantidadPorPaquete"
              value={formData.cantidadPorPaquete}
              onChange={handleChange}
            />
          ) : (
            formData.cantidadPorPaquete
          )}{" "}
          {formData.unidadDeMedida}{" "}
        </li>
        <li>
          <strong>Precio Paquete:</strong>{" "}
          {modoEdicion ? (
            <input
              className="imputarulisar"
              type="number"
              name="precioPorPaquete"
              value={formData.precioPorPaquete}
              onChange={handleChange}
            />
          ) : (
            `$${formData.precioPorPaquete}`
          )}
        </li>
        <li>
          <strong>Precio por 1{formData.unidadDeMedida} :</strong> $
          {formData.costounitario}
        </li>
        <li>
          <strong>Codigo:</strong> {producto.codigoUnico}
        </li>
      </ul>

      {/* QR oculto para descargar */}
      <QRCodeCanvas
        id={`qr-canvas-${id}`}
        value={producto.codigoUnico || ""}
        size={256}
        style={{ display: "none" }}
      />

      {modoEdicion ? (
        <div className="COTBTNS">
          <button
            title="Guardar cambios"
            className="btnguadarcabiso"
            onClick={actualizarProducto}
          >
            <MdSaveAs />
          </button>
          <button className="bntcancelar" onClick={cancelarEdicion}>
            Cancelar <MdDoNotDisturbOff />
          </button>
        </div>
      ) : (
        <div className="COTBTNS">
          <button className="btneditar" onClick={() => setModoEdicion(true)}>
            Editar
          </button>
          <button
            className="btneliminar"
            title="borrar"
            onClick={eliminarProducto}
          >
            <MdDelete />
          </button>
          <button
            className="btneliminar"
            title="Descargar Codio QR"
            onClick={descargarQR}
          >
            <MdQrCode />
          </button>
        </div>
      )}
    </div>
  );
};

// componente principal

const Producosdebodega = ({ productos, setProductos }) => {
  const listaProductos = productos[0] || {};
  const [busqueda, setBusqueda] = useState("");
  const [mostrarModal, setMostrarModal] = useState(false); // ← nuevo estado

  const productosFiltrados = Object.entries(listaProductos).filter(
    ([key, producto]) =>
      producto.Nombre?.toLowerCase().includes(busqueda.toLowerCase()),
  );

  const handleActualizarLocal = (id, nuevosDatos, eliminado = false) => {
    const nuevaData = [...productos];
    const productoObj = nuevaData[0];

    if (productoObj) {
      if (eliminado) {
        delete productoObj[id];
      } else if (productoObj[id]) {
        productoObj[id] = {
          ...productoObj[id],
          ...nuevosDatos,
        };
      }
      localStorage.setItem("bodegausuario", JSON.stringify(nuevaData));
      setProductos(nuevaData);
    }
  };
  console.log(productosFiltrados);

  return (
    <div className="contenedor-principal">
      <h1 className="titulo">Productos en Bodega</h1>

      <input
        type="text"
        placeholder="Buscar producto por nombre..."
        className="buscador"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {mostrarModal && (
        <div className="modal-fondo">
          <div className="modal-contenido">
            <AgregarProducto
              onClose={() => setMostrarModal(false)}
              nombre={busqueda}
            />
          </div>
        </div>
      )}

      <div className="listaroductos">
        {productosFiltrados.length > 0 ? (
          productosFiltrados.map(([key, producto]) => (
            <ProductoCard
              key={key}
              id={key}
              producto={producto}
              onActualizarLocal={handleActualizarLocal}
            />
          ))
        ) : (
          <div className="sin-resultados">
            <p>No se encontró el producto.</p>
            <button
              className="btn-agregar"
              onClick={() => setMostrarModal(true)}
            >
              Agregar el producto
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Producosdebodega;
