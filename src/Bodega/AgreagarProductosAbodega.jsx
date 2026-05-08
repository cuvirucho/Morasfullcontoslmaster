import React, { useState, useEffect } from "react";
import { useAuth } from "../AuthContext";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../Firebase";
import { QRCodeCanvas } from "qrcode.react";

const AgregarProducto = ({ onClose, nombre }) => {
  const { user } = useAuth(); // Obtenemos el usuario autenticado

  // 🔹 Estado del formulario
  const [formData, setFormData] = useState({
    Nombre: nombre || "",
    unidadDeMedida: "",
    cantidadExistente: "",
    cantidadCritica: "",
    cantidadMaxima: "",
    cantidadPorPaquete: "",
    precioPorPaquete: "",
    costounitario: "",
    cantidadMinima: "",
    codigoUnico: "", // ← generado automáticamente
    fechaCaducidad: "", // ← nuevo campo
  });

  // ✅ NUEVO ESTADO: Almacena el valor que se va a mostrar en el QR
  const [codigoParaQR, setCodigoParaQR] = useState("");

  // 🔸 Manejo de inputs
  const handleChange = (e) => {
    const { name, value } = e.target;
    const newFormData = {
      ...formData,
      [name]: value,
    };

    // Calcula automáticamente el costo unitario si cambia el precio o cantidad
    if (name === "precioPorPaquete" || name === "cantidadPorPaquete") {
      const precio = parseFloat(
        name === "precioPorPaquete" ? value : newFormData.precioPorPaquete,
      );
      const cantidad = parseFloat(
        name === "cantidadPorPaquete" ? value : newFormData.cantidadPorPaquete,
      );

      if (!isNaN(precio) && !isNaN(cantidad) && cantidad !== 0) {
        const costoUnitario = (precio / cantidad).toFixed(2);
        newFormData.costounitario = costoUnitario <= 0.0 ? 0.01 : costoUnitario;
      } else {
        newFormData.costounitario = "";
      }
    }

    setFormData(newFormData);
  };

  // 🔹 Guardado en LocalStorage
  const guardarEnLocalStorage = (productoId, datosProducto) => {
    const dataExistente =
      JSON.parse(localStorage.getItem("bodegausuario")) || [];
    let bodega = dataExistente.find((obj) => obj.id === "ProductosDeComida");
    if (!bodega) {
      bodega = { id: "ProductosDeComida" };
      dataExistente.push(bodega);
    }
    bodega[productoId] = datosProducto;
    localStorage.setItem("bodegausuario", JSON.stringify(dataExistente));
  };

  // ✅ DESCARGAR QR (después de que se renderiza)
  const descargarQR = (codigo) => {
    const canvas = document.getElementById("qr-canvas");
    if (!canvas) return;
    const pngUrl = canvas
      .toDataURL("image/png")
      .replace("image/png", "image/octet-stream");
    const link = document.createElement("a");
    link.href = pngUrl;
    link.download = `${codigo}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 🔸 Manejo del envío del formulario
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validación de campos vacíos
    for (let key in formData) {
      if (
        key !== "codigoUnico" &&
        !formData[key] &&
        key !== "cantidadCritica"
      ) {
        alert(`El campo ${key} es obligatorio.`);
        return;
      }
    }

    // ✅ Generar un código único
    const codigoUnico = `prod${formData.Nombre}${Math.floor(Math.random() * 100)}`;
    const nombreProducto = formData.Nombre;

    const datosProducto = {
      codigoUnico,
      cantidadCritica: formData.cantidadMinima / 2,
      cantidadExistente: formData.cantidadExistente,
      cantidadMaxima: formData.cantidadMaxima,
      cantidadPorPaquete: formData.cantidadPorPaquete,
      precioPorPaquete: formData.precioPorPaquete,
      costounitario: formData.costounitario,
      Nombre: formData.Nombre,
      cantidadMinima: formData.cantidadMinima,
      unidadDeMedida: formData.unidadDeMedida,
      fechaCaducidad: formData.fechaCaducidad,
    };

    try {
      const productoDocRef = doc(
        db,
        "usuarios",
        user.email,
        "Bodega",
        "ProductosDeComida",
      );
      await setDoc(
        productoDocRef,
        {
          [nombreProducto]: datosProducto,
        },
        { merge: true },
      );

      guardarEnLocalStorage(nombreProducto, datosProducto);
      alert(`Producto agregado correctamente con código único: ${codigoUnico}`);

      // ✅ Actualizamos el código para el QR (separado de formData)
      setCodigoParaQR(codigoUnico);

      // Limpiar formulario, pero mantener el código generado
      setFormData({
        Nombre: "",
        unidadDeMedida: "",
        cantidadExistente: "",
        cantidadCritica: "",
        cantidadMaxima: "",
        cantidadPorPaquete: "",
        precioPorPaquete: "",
        costounitario: "",
        cantidadMinima: "",
        fechaCaducidad: "",
        codigoUnico: "", // para mostrarlo si se quiere
      });

      // NO llamar descargarQR aquí, se hará en useEffect
    } catch (error) {
      console.error("Error al agregar producto: ", error);
      alert("Hubo un error al guardar el producto.");
    }
  };

  // ➡️ Este efecto se activa cuando cambia el QR para descargarlo
  useEffect(() => {
    if (codigoParaQR) {
      const timer = setTimeout(() => {
        descargarQR(codigoParaQR);
        window.location.reload();
      }, 300); // espera 300 ms para que el QRCanvas se pinte bien

      return () => clearTimeout(timer);
    }
  }, [codigoParaQR]);

  // 🔻 FORMULARIO DE PRODUCTO
  return (
    <form className="formulario-producto" onSubmit={handleSubmit}>
      <h2>Agregar Producto</h2>

      <label>
        Nombre del Producto:
        <input
          type="text"
          name="Nombre"
          value={formData.Nombre}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Unidad de Medida:
        <select
          className="selectnuevopruci"
          name="unidadDeMedida"
          value={formData.unidadDeMedida}
          onChange={handleChange}
          required
        >
          <option value="">Selecciona una opción</option>
          <option value="g">Gramos (g)</option>
          <option value="ml">Mililitros (ml)</option>
          <option value="uni">Unidad (uni)</option>
        </select>
      </label>

      <label>
        Cantidad Existente:
        <input
          type="number"
          name="cantidadExistente"
          value={formData.cantidadExistente}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Cantidad Máxima:
        <input
          type="number"
          name="cantidadMaxima"
          value={formData.cantidadMaxima}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Cantidad Mínima:
        <input
          type="number"
          name="cantidadMinima"
          value={formData.cantidadMinima}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Fecha de Caducidad:
        <input
          type="date"
          name="fechaCaducidad"
          value={formData.fechaCaducidad}
          onChange={handleChange}
        />
      </label>

      <label>
        Cantidad por Paquete:
        <input
          type="number"
          name="cantidadPorPaquete"
          value={formData.cantidadPorPaquete}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Costo por Paquete:
        <input
          type="number"
          step="0.01"
          name="precioPorPaquete"
          value={formData.precioPorPaquete}
          onChange={handleChange}
          required
        />
      </label>

      <label>
        Costo Unitario:
        <input
          type="number"
          name="costounitario"
          value={formData.costounitario}
          readOnly
        />
      </label>

      <button type="submit">Agregar Producto</button>

      {onClose && <button onClick={onClose}>Cancelar</button>}
      {/* Código QR oculto */}
      <QRCodeCanvas
        id="qr-canvas"
        value={codigoParaQR || " "}
        size={256}
        style={{ display: "none" }}
      />
    </form>
  );
};

export default AgregarProducto;
