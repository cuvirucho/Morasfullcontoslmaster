import React, { useEffect, useState, useMemo } from "react";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  addDoc,
  deleteDoc,
} from "firebase/firestore";
import { useAuth } from "../AuthContext";
import { db } from "../Firebase";
import Estadisticascompar from "./Estadisticascompar";

const Detallesdecompras = ({ usurio }) => {
  const [cargadatootraves, setcargadatootraves] = useState(false);
  const [listasDeCompras, setListasDeCompras] = useState([]);
  const [listaGastos, setListaGastos] = useState([]);
  const [datosBodega, setDatosBodega] = useState({});
  const [modalAbierto, setModalAbierto] = useState(false);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [productosComprados, setProductosComprados] = useState(new Set());
  const [vistaActiva, setVistaActiva] = useState("compras"); // "compras", "gastos" o "semanal"
  const [comprasSemanal, setComprasSemanal] = useState([]);
  const [mostrarTablaGastos, setMostrarTablaGastos] = useState(false);
  const [gastosFiltradosTabla, setGastosFiltradosTabla] = useState([]);
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);
  const [gastoEditando, setGastoEditando] = useState(null);
  const [datosEdicion, setDatosEdicion] = useState({
    nombre: "",
    cantidadComprada: "",
    costoTotal: "",
    unidadDeMedida: "",
  });
  const [datosCompra, setDatosCompra] = useState({
    cantidadComprada: "",
    costoTotal: "",
    cantidadPorPaquete: "",
  });

  const { user } = useAuth();

  useEffect(() => {
    setGastosFiltradosTabla(
      listaGastos.map((gasto, indexOriginal) => ({ gasto, indexOriginal })),
    );
  }, [listaGastos]);

  /*calcular compra semanal */
  useEffect(() => {
    const orders = JSON.parse(localStorage.getItem("orders")) || [];

    const ordersValidas = orders.filter(
      (o) => o.pedido && Array.isArray(o.pedido),
    );

    const timestamps = ordersValidas
      .filter((o) => o.createdAt?.seconds)
      .map((o) => o.createdAt.seconds * 1000);

    const msTotal =
      timestamps.length > 1
        ? Math.max(...timestamps) - Math.min(...timestamps)
        : 7 * 24 * 60 * 60 * 1000;

    const semanas = Math.max(1, msTotal / (7 * 24 * 60 * 60 * 1000));

    const acumulado = {};
    ordersValidas.forEach((order) => {
      order.pedido.forEach((item) => {
        if (!item.ingredientes) return;
        item.ingredientes.forEach((ing) => {
          const key = ing.nombre;
          if (!acumulado[key]) {
            acumulado[key] = {
              nombre: ing.nombre,
              unidad: ing.unidad,
              totalCantidad: 0,
              costoUnitario: parseFloat(ing.costounitario) || 0,
            };
          }
          acumulado[key].totalCantidad += parseFloat(ing.cantidad) || 0;
        });
      });
    });

    console.log(acumulado);

    const resultado = Object.values(acumulado)
      .map((ing) => ({
        nombre: ing.nombre,
        unidad: ing.unidad,
        cantidadSemanal: Math.ceil(ing.totalCantidad / semanas),
        costoSemanal: (ing.totalCantidad / semanas) * ing.costoUnitario,
      }))
      .sort((a, b) => b.cantidadSemanal - a.cantidadSemanal);

    setComprasSemanal(resultado);
  }, []);

  // Cargar datos de bodega desde localStorage
  useEffect(() => {
    const bodegaLocal = JSON.parse(localStorage.getItem("bodegausuario")) || [];
    if (bodegaLocal[0]) {
      setDatosBodega(bodegaLocal[0]);
    }
  }, [cargadatootraves]);

  // Cargar gastos desde localStorage o Firebase
  useEffect(() => {
    const cargarGastos = async () => {
      const gastosLocal =
        JSON.parse(localStorage.getItem("productosComprados")) || [];

      // Si hay datos locales, usarlos
      if (gastosLocal.length > 0) {
        setListaGastos(gastosLocal);
        return;
      }

      // Si no hay datos locales y hay usuario, buscar en Firebase
      if (user?.email) {
        try {
          const gastosRef = collection(db, "usuarios", user.email, "Gastos");
          const snapshot = await getDocs(gastosRef);
          const gastosFirebase = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          }));

          if (gastosFirebase.length > 0) {
            // Guardar en localStorage para próximas cargas
            localStorage.setItem(
              "productosComprados",
              JSON.stringify(gastosFirebase),
            );
            setListaGastos(gastosFirebase);
          }
        } catch (error) {
          console.error("Error al cargar gastos desde Firebase:", error);
        }
      }
    };

    cargarGastos();
  }, [cargadatootraves, user]);

  // Función para obtener el precio de bodega de un producto
  const getPrecioBodega = (nombreProducto) => {
    const producto = datosBodega[nombreProducto];
    if (producto && producto.precioPorPaquete) {
      return parseFloat(producto.precioPorPaquete) || 0;
    }
    return 0;
  };

  // Función para obtener cantidad por paquete de bodega
  const getCantidadPorPaqueteBodega = (nombreProducto) => {
    const producto = datosBodega[nombreProducto];
    if (producto && producto.cantidadPorPaquete) {
      return parseFloat(producto.cantidadPorPaquete) || 1;
    }
    return 1;
  };

  // Función para obtener cantidad máxima de bodega (lo que necesitas)
  const getCantidadMaximaBodega = (nombreProducto) => {
    const producto = datosBodega[nombreProducto];
    if (producto && producto.cantidadMaxima) {
      return parseFloat(producto.cantidadMaxima) || 0;
    }
    return 0;
  };

  // Cargar listas de compras desde Firebase
  useEffect(() => {
    const cargarDatos = async () => {
      const listasRef = collection(
        db,
        "usuarios",
        "principamorasadmi@moritas.com",
        "ListasDeCompras",
      );

      const snapshot = await getDocs(listasRef);
      const listas = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      setListasDeCompras(listas);
    };

    cargarDatos();
  }, [cargadatootraves]);

  // Calcular resumen de presupuesto
  const resumenPresupuesto = useMemo(() => {
    let totalProductos = 0;
    let totalPresupuesto = 0;
    let productosUrgentes = 0;
    let productosBajos = 0;

    listasDeCompras.forEach((lista) => {
      if (lista.productos) {
        lista.productos.forEach((prod) => {
          totalProductos++;
          const nombreProd = prod.Nombre || prod.nombre;
          // Usar precio de bodega en lugar del precio de la lista
          const precioBodega = getPrecioBodega(nombreProd);
          const precio =
            precioBodega > 0
              ? precioBodega
              : parseFloat(prod.precioPorPaquete) || 0;
          // Usar cantidad máxima de bodega
          const cantMaximaBodega = getCantidadMaximaBodega(nombreProd);
          const cantidadNecesaria =
            cantMaximaBodega > 0
              ? cantMaximaBodega
              : parseFloat(prod.cantidadSugerida) || 0;
          const cantidadExistente = parseFloat(prod.cantidadExistente) || 0;
          // El presupuesto es directamente el precio de bodega
          totalPresupuesto += precio;

          // Clasificar urgencia
          const porcentajeExistente =
            (cantidadExistente / cantidadNecesaria) * 100;
          if (porcentajeExistente <= 10) {
            productosUrgentes++;
          } else if (porcentajeExistente <= 30) {
            productosBajos++;
          }
        });
      }
    });

    return {
      totalProductos,
      totalPresupuesto,
      productosUrgentes,
      productosBajos,
    };
  }, [listasDeCompras, datosBodega]);

  // Calcular nivel de urgencia de un producto
  const getNivelUrgencia = (prod, cantidadSugeridaOverride = null) => {
    const cantidadExistente = parseFloat(prod.cantidadExistente) || 0;
    const cantidadSugerida =
      cantidadSugeridaOverride !== null
        ? cantidadSugeridaOverride
        : parseFloat(prod.cantidadSugerida) || 1;
    const porcentaje = (cantidadExistente / cantidadSugerida) * 100;

    if (porcentaje <= 10)
      return { nivel: "critico", texto: "URGENTE", color: "#dc3545" };
    if (porcentaje <= 30)
      return { nivel: "bajo", texto: "Bajo", color: "#fd7e14" };
    if (porcentaje <= 60)
      return { nivel: "medio", texto: "Medio", color: "#ffc107" };
    return { nivel: "normal", texto: "Normal", color: "#28a745" };
  };

  // Abrir modal de compra
  const abrirModalCompra = (producto, listaId) => {
    setProductoSeleccionado({ ...producto, listaId });
    setDatosCompra({
      cantidadComprada: producto.cantidadSugerida || "",
      costoTotal: producto.precioPorPaquete || "",
      cantidadPorPaquete: producto.cantidadPorPaquete || "",
    });
    setModalAbierto(true);
  };

  // Cerrar modal
  const cerrarModal = () => {
    setModalAbierto(false);
    setProductoSeleccionado(null);
    setDatosCompra({
      cantidadComprada: "",
      costoTotal: "",
      cantidadPorPaquete: "",
    });
  };

  // Confirmar compra y actualizar bodega
  const confirmarCompra = async () => {
    if (!productoSeleccionado || !user) {
      alert("Error: No hay producto seleccionado o usuario no autenticado");
      return;
    }

    const nombreProducto =
      productoSeleccionado.Nombre || productoSeleccionado.nombre;
    const cantidadActual =
      parseFloat(productoSeleccionado.cantidadExistente) || 0;
    const cantidadNueva =
      cantidadActual + parseFloat(datosCompra.cantidadComprada);

    // Datos del gasto/compra
    const gastoData = {
      nombre: nombreProducto,
      cantidadComprada: parseFloat(datosCompra.cantidadComprada) || 0,
      costoTotal: parseFloat(datosCompra.costoTotal) || 0,
      cantidadPorPaquete: parseFloat(datosCompra.cantidadPorPaquete) || 1,
      unidadDeMedida: productoSeleccionado.unidadDeMedida || "",
      fecha: new Date().toISOString(),
      fechaFormateada: new Date().toLocaleDateString("es-MX"),
      listaId: productoSeleccionado.listaId || "",
    };

    try {
      const ref = doc(
        db,
        "usuarios",
        user.email,
        "Bodega",
        "ProductosDeComida",
      );

      await updateDoc(ref, {
        [`${nombreProducto}.cantidadExistente`]: cantidadNueva,
        [`${nombreProducto}.precioPorPaquete`]: datosCompra.costoTotal,
        [`${nombreProducto}.cantidadPorPaquete`]:
          datosCompra.cantidadPorPaquete,
      });

      // Guardar en colección Gastos en Firebase
      const gastosRef = collection(db, "usuarios", user.email, "Gastos");
      const docRef = await addDoc(gastosRef, gastoData);

      // Agregar el ID de Firebase al objeto de gasto
      gastoData.id = docRef.id;

      // Guardar en localStorage - actualizar bodega
      const nuevaData = JSON.parse(localStorage.getItem("bodegausuario")) || [];
      const productoObj = nuevaData[0];
      if (productoObj && productoObj[nombreProducto]) {
        productoObj[nombreProducto] = {
          ...productoObj[nombreProducto],
          cantidadExistente: cantidadNueva,
          precioPorPaquete: datosCompra.costoTotal,
          cantidadPorPaquete: datosCompra.cantidadPorPaquete,
        };
        localStorage.setItem("bodegausuario", JSON.stringify(nuevaData));
      }

      // Guardar en localStorage - lista de productos comprados
      const productosCompradosLocal =
        JSON.parse(localStorage.getItem("productosComprados")) || [];
      productosCompradosLocal.push(gastoData);
      localStorage.setItem(
        "productosComprados",
        JSON.stringify(productosCompradosLocal),
      );

      // Actualizar estado local de gastos
      setListaGastos(productosCompradosLocal);

      // Eliminar producto de la lista de compras en Firebase
      const listaId = productoSeleccionado.listaId;
      const listaActual = listasDeCompras.find((l) => l.id === listaId);
      if (listaActual && listaActual.productos) {
        const productosActualizados = listaActual.productos.filter(
          (p) => (p.Nombre || p.nombre) !== nombreProducto,
        );

        const listaRef = doc(
          db,
          "usuarios",
          "principamorasadmi@moritas.com",
          "ListasDeCompras",
          listaId,
        );

        // Si la lista queda vacía, eliminarla de Firebase
        if (productosActualizados.length === 0) {
          await deleteDoc(listaRef);
        } else {
          await updateDoc(listaRef, {
            productos: productosActualizados,
            total: productosActualizados.length,
          });
        }

        // Actualizar estado local de listas
        setListasDeCompras((prev) =>
          prev
            .map((lista) =>
              lista.id === listaId
                ? {
                    ...lista,
                    productos: productosActualizados,
                    total: productosActualizados.length,
                  }
                : lista,
            )
            .filter((lista) => lista.productos && lista.productos.length > 0),
        );
      }

      // Marcar como comprado
      setProductosComprados(
        (prev) =>
          new Set([
            ...prev,
            `${productoSeleccionado.listaId}-${nombreProducto}`,
          ]),
      );

      alert(`¡Compra de ${nombreProducto} registrada exitosamente!`);
      cerrarModal();
      setcargadatootraves((prev) => !prev);
    } catch (error) {
      console.error("Error al actualizar bodega:", error);
      alert("Error al registrar la compra");
    }
  };

  // Eliminar gasto de la lista
  const eliminarGasto = async (index) => {
    if (!window.confirm("¿Estás seguro de eliminar este gasto?")) return;

    const gastoAEliminar = listaGastos[index];

    // Si tiene ID de Firebase, eliminarlo también de Firebase
    if (gastoAEliminar?.id && user?.email) {
      try {
        const gastoRef = doc(
          db,
          "usuarios",
          user.email,
          "Gastos",
          gastoAEliminar.id,
        );
        await deleteDoc(gastoRef);
      } catch (error) {
        console.error("Error al eliminar gasto de Firebase:", error);
        alert("Error al eliminar el gasto de la base de datos");
        return;
      }
    }

    const gastosActualizados = listaGastos.filter((_, i) => i !== index);
    setListaGastos(gastosActualizados);
    localStorage.setItem(
      "productosComprados",
      JSON.stringify(gastosActualizados),
    );
  };

  // Abrir modal de edición de gasto
  const abrirModalEdicion = (gasto, index) => {
    setGastoEditando({ ...gasto, index });
    setDatosEdicion({
      nombre: gasto.nombre || "",
      cantidadComprada: gasto.cantidadComprada || "",
      costoTotal: gasto.costoTotal || "",
      unidadDeMedida: gasto.unidadDeMedida || "",
    });
    setModalEdicionAbierto(true);
  };

  // Cerrar modal de edición
  const cerrarModalEdicion = () => {
    setModalEdicionAbierto(false);
    setGastoEditando(null);
    setDatosEdicion({
      nombre: "",
      cantidadComprada: "",
      costoTotal: "",
      unidadDeMedida: "",
    });
  };

  // Guardar edición del gasto
  const guardarEdicionGasto = async () => {
    if (!gastoEditando) return;

    const gastoActualizado = {
      ...gastoEditando,
      nombre: datosEdicion.nombre,
      cantidadComprada: parseFloat(datosEdicion.cantidadComprada) || 0,
      costoTotal: parseFloat(datosEdicion.costoTotal) || 0,
      unidadDeMedida: datosEdicion.unidadDeMedida,
    };

    // Actualizar en Firebase si tiene ID
    if (gastoActualizado.id && user?.email) {
      try {
        const gastoRef = doc(
          db,
          "usuarios",
          user.email,
          "Gastos",
          gastoActualizado.id,
        );
        await updateDoc(gastoRef, {
          nombre: gastoActualizado.nombre,
          cantidadComprada: gastoActualizado.cantidadComprada,
          costoTotal: gastoActualizado.costoTotal,
          unidadDeMedida: gastoActualizado.unidadDeMedida,
        });
      } catch (error) {
        console.error("Error al actualizar gasto en Firebase:", error);
        alert("Error al guardar los cambios en la base de datos");
        return;
      }
    }

    // Actualizar en localStorage y estado
    const gastosActualizados = [...listaGastos];
    gastosActualizados[gastoEditando.index] = {
      ...gastosActualizados[gastoEditando.index],
      nombre: gastoActualizado.nombre,
      cantidadComprada: gastoActualizado.cantidadComprada,
      costoTotal: gastoActualizado.costoTotal,
      unidadDeMedida: gastoActualizado.unidadDeMedida,
    };

    setListaGastos(gastosActualizados);
    localStorage.setItem(
      "productosComprados",
      JSON.stringify(gastosActualizados),
    );

    alert("¡Gasto actualizado correctamente!");
    cerrarModalEdicion();
  };

  // Eliminar producto de la lista de compras
  const eliminarProductoCompra = async (listaId, nombreProducto) => {
    if (
      !window.confirm(
        `¿Estás seguro de eliminar ${nombreProducto} de la lista?`,
      )
    )
      return;

    try {
      const listaActual = listasDeCompras.find((l) => l.id === listaId);
      if (listaActual && listaActual.productos) {
        const productosActualizados = listaActual.productos.filter(
          (p) => (p.Nombre || p.nombre) !== nombreProducto,
        );

        const listaRef = doc(
          db,
          "usuarios",
          "principamorasadmi@moritas.com",
          "ListasDeCompras",
          listaId,
        );

        // Si la lista queda vacía, eliminarla de Firebase
        if (productosActualizados.length === 0) {
          await deleteDoc(listaRef);
        } else {
          await updateDoc(listaRef, {
            productos: productosActualizados,
            total: productosActualizados.length,
          });
        }

        // Actualizar estado local
        setListasDeCompras((prev) =>
          prev
            .map((lista) =>
              lista.id === listaId
                ? {
                    ...lista,
                    productos: productosActualizados,
                    total: productosActualizados.length,
                  }
                : lista,
            )
            .filter((lista) => lista.productos && lista.productos.length > 0),
        );
      }
    } catch (error) {
      console.error("Error al eliminar producto:", error);
      alert("Error al eliminar el producto");
    }
  };

  // Formatear dinero
  const formatearDinero = (cantidad) => {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
    }).format(cantidad);
  };

  return (
    <div className="compras-dashboard">
      {/* Encabezado Principal */}
      <header className="compras-header">
        <h1 className="compras-titulo">
          <span className="icono-carrito">🛒</span>
          Gestión de Compras
        </h1>
        <p className="compras-subtitulo">
          Administra compras pendientes y gastos realizados
        </p>
      </header>

      {/* Tabs de navegación */}
      <div className="compras-tabs">
        <button
          className={`tab-btn ${vistaActiva === "compras" ? "activo" : ""}`}
          onClick={() => setVistaActiva("compras")}
        >
          <span className="tab-icono">📋</span>
          Por Comprar
          <span className="tab-badge">{resumenPresupuesto.totalProductos}</span>
        </button>
        <button
          className={`tab-btn ${vistaActiva === "gastos" ? "activo" : ""}`}
          onClick={() => setVistaActiva("gastos")}
        >
          <span className="tab-icono">✅</span>
          Gastos Realizados
          <span className="tab-badge gastos-badge">{listaGastos.length}</span>
        </button>
        <button
          className={`tab-btn ${vistaActiva === "semanal" ? "activo" : ""}`}
          onClick={() => setVistaActiva("semanal")}
        >
          <span className="tab-icono">📊</span>
          Compras Semanales
          <span className="tab-badge">{comprasSemanal.length}</span>
        </button>
      </div>

      {/* Panel de Resumen de Presupuesto - Solo en vista compras */}
      {vistaActiva === "compras" && (
        <section className="presupuesto-panel">
          <div className="presupuesto-card presupuesto-total">
            <div className="presupuesto-icono">💰</div>
            <div className="presupuesto-info">
              <span className="presupuesto-label">Presupuesto Necesario</span>
              <span className="presupuesto-valor">
                {formatearDinero(resumenPresupuesto.totalPresupuesto)}
              </span>
            </div>
          </div>

          <div className="presupuesto-card presupuesto-productos">
            <div className="presupuesto-icono">📦</div>
            <div className="presupuesto-info">
              <span className="presupuesto-label">Total Productos</span>
              <span className="presupuesto-valor">
                {resumenPresupuesto.totalProductos}
              </span>
            </div>
          </div>

          <div className="presupuesto-card presupuesto-urgente">
            <div className="presupuesto-icono">🔴</div>
            <div className="presupuesto-info">
              <span className="presupuesto-label">Urgentes</span>
              <span className="presupuesto-valor">
                {resumenPresupuesto.productosUrgentes}
              </span>
            </div>
          </div>

          <div className="presupuesto-card presupuesto-bajo">
            <div className="presupuesto-icono">🟠</div>
            <div className="presupuesto-info">
              <span className="presupuesto-label">Stock Bajo</span>
              <span className="presupuesto-valor">
                {resumenPresupuesto.productosBajos}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Lista de Compras - Solo en vista compras */}
      {vistaActiva === "compras" && (
        <section className="compras-contenido">
          {listasDeCompras.length === 0 ? (
            <div className="sin-compras">
              <span className="sin-compras-icono">✅</span>
              <h3>¡No hay compras pendientes!</h3>
              <p>Tu inventario está completo</p>
            </div>
          ) : (
            listasDeCompras.map((lista) => {
              const productosLista = lista.productos || [];
              const totalLista = productosLista.reduce((sum, p) => {
                const nombreP = p.Nombre || p.nombre;
                const precioBodega = getPrecioBodega(nombreP);
                const precio =
                  precioBodega > 0
                    ? precioBodega
                    : parseFloat(p.precioPorPaquete) || 0;
                return sum + precio;
              }, 0);

              return (
                <div key={lista.id} className="compras-lista-card">
                  {/* Encabezado de Lista */}
                  <div className="compras-lista-header">
                    <div className="lista-info-principal">
                      <div className="lista-meta">
                        <span className="lista-titulo">
                          📅{" "}
                          {new Date(lista.fecha).toLocaleDateString("es-MX", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>
                    <div className="lista-resumen-rapido">
                      <div className="resumen-item">
                        <span className="resumen-numero">
                          {productosLista.length}
                        </span>
                        <span className="resumen-texto">productos</span>
                      </div>
                      <div className="resumen-item resumen-precio">
                        <span className="resumen-numero">
                          {formatearDinero(totalLista)}
                        </span>
                        <span className="resumen-texto">estimado</span>
                      </div>
                    </div>
                  </div>

                  {/* Tabla de Productos */}
                  <div className="productos-tabla-container">
                    <table className="productos-tabla">
                      <thead>
                        <tr>
                          <th className="col-estado">Estado</th>
                          <th className="col-producto">Producto</th>
                          <th className="col-existente">En Bodega</th>
                          <th className="col-necesario">Necesitas</th>
                          <th className="col-costo-sug">Costo/Paq</th>
                          <th className="col-precio">Total Est.</th>
                          <th className="col-accion">Acción</th>
                          <th className="col-eliminar">Eliminar</th>
                        </tr>
                      </thead>
                      <tbody>
                        {productosLista.map((prod, index) => {
                          const nombreProd = prod.Nombre || prod.nombre;
                          const estaComprado = productosComprados.has(
                            `${lista.id}-${nombreProd}`,
                          );
                          // Usar precio de bodega directamente
                          const precioBodega = getPrecioBodega(nombreProd);
                          const precioLista =
                            parseFloat(prod.precioPorPaquete) || 0;
                          const precio =
                            precioBodega > 0 ? precioBodega : precioLista;
                          // Usar cantidad máxima de bodega
                          const cantMaximaBodega =
                            getCantidadMaximaBodega(nombreProd);
                          const cantidadNecesitas =
                            cantMaximaBodega > 0
                              ? cantMaximaBodega
                              : parseFloat(prod.cantidadSugerida) || 0;
                          // Calcular urgencia con la cantidad correcta
                          const urgencia = getNivelUrgencia(
                            prod,
                            cantidadNecesitas,
                          );
                          // El costo estimado es el mismo precio de bodega
                          const precioEstimado = precio;

                          return (
                            <tr
                              key={index}
                              className={`producto-fila ${estaComprado ? "comprado" : ""} urgencia-${urgencia.nivel}`}
                            >
                              <td className="col-estado">
                                <span
                                  className="estado-badge"
                                  style={{
                                    backgroundColor: estaComprado
                                      ? "#28a745"
                                      : urgencia.color,
                                  }}
                                >
                                  {estaComprado ? "✓" : urgencia.texto}
                                </span>
                              </td>
                              <td className="col-producto">
                                <div className="producto-nombre-cell">
                                  <span className="nombre-principal">
                                    {nombreProd}
                                  </span>
                                  <span className="unidad-medida">
                                    {prod.unidadDeMedida}
                                  </span>
                                </div>
                              </td>
                              <td className="col-existente">
                                <div className="cantidad-cell">
                                  <span className="cantidad-numero">
                                    {prod.cantidadExistente || 0}
                                  </span>
                                  <div className="barra-nivel">
                                    <div
                                      className="barra-relleno"
                                      style={{
                                        width: `${Math.min(((prod.cantidadExistente || 0) / (cantidadNecesitas || 1)) * 100, 100)}%`,
                                        backgroundColor: urgencia.color,
                                      }}
                                    ></div>
                                  </div>
                                </div>
                              </td>
                              <td className="col-necesario">
                                <span className="cantidad-sugerida">
                                  {cantidadNecesitas}
                                </span>
                              </td>
                              <td className="col-costo-sug">
                                <span className="costo-sugerido">
                                  {formatearDinero(precio)}
                                </span>
                              </td>
                              <td className="col-precio">
                                <span className="precio-estimado">
                                  {formatearDinero(precioEstimado)}
                                </span>
                              </td>
                              <td className="col-accion">
                                <button
                                  className={`btn-marcar-comprado ${estaComprado ? "completado" : ""}`}
                                  onClick={() =>
                                    abrirModalCompra(prod, lista.id)
                                  }
                                  disabled={estaComprado}
                                >
                                  {estaComprado ? "✓ Comprado" : "Comprar"}
                                </button>
                              </td>
                              <td className="col-eliminar-compra">
                                <button
                                  className="btn-eliminar-gasto"
                                  onClick={() =>
                                    eliminarProductoCompra(lista.id, nombreProd)
                                  }
                                  title="Eliminar producto"
                                >
                                  ✕
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Footer de lista */}
                  <div className="compras-lista-footer">
                    <div className="footer-leyenda">
                      <span className="leyenda-item">
                        <span className="circulo-urgente"></span> Urgente
                      </span>
                      <span className="leyenda-item">
                        <span className="circulo-bajo"></span> Bajo
                      </span>
                      <span className="leyenda-item">
                        <span className="circulo-medio"></span> Medio
                      </span>
                      <span className="leyenda-item">
                        <span className="circulo-normal"></span> Normal
                      </span>
                    </div>
                    <div className="footer-total">
                      <span>Total Lista:</span>
                      <strong>{formatearDinero(totalLista)}</strong>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>
      )}

      {/* Sección de Gastos Realizados */}
      {vistaActiva === "gastos" && (
        <section className="gastos-contenido">
          {listaGastos.length === 0 ? (
            <div className="sin-gastos">
              <span className="sin-gastos-icono">📭</span>
              <h3>No hay gastos registrados</h3>
              <p>Los productos que compres aparecerán aquí</p>
            </div>
          ) : (
            <div className="gastos-lista-card">
              <Estadisticascompar
                gastos={listaGastos}
                onGastosFiltradosChange={setGastosFiltradosTabla}
              />

              {/* Botón para mostrar/ocultar tabla */}
              <button
                className="btn-toggle-tabla"
                onClick={() => setMostrarTablaGastos(!mostrarTablaGastos)}
              >
                <span>
                  {mostrarTablaGastos
                    ? "📋 Ocultar Lista"
                    : "📋 Ver Lista de Gastos"}
                </span>
                <span className="toggle-icono">
                  {mostrarTablaGastos ? "▲" : "▼"}
                </span>
              </button>

              {mostrarTablaGastos && (
                <div className="gastos-tabla-container">
                  <table className="gastos-tabla">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Costo</th>
                        <th>Fecha</th>
                        <th className="col-editar">Editar</th>
                        <th className="col-eliminar">Eliminar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {gastosFiltradosTabla.map(({ gasto, indexOriginal }) => (
                        <tr
                          key={gasto.id || `${gasto.nombre}-${indexOriginal}`}
                          className="gasto-fila"
                        >
                          <td className="gasto-producto">
                            <span className="gasto-nombre">{gasto.nombre}</span>
                            <span className="gasto-unidad">
                              {gasto.unidadDeMedida}
                            </span>
                          </td>
                          <td className="gasto-cantidad">
                            {gasto.cantidadComprada} {gasto.unidadDeMedida}
                          </td>
                          <td className="gasto-costo">
                            {formatearDinero(gasto.costoTotal)}
                          </td>
                          <td className="gasto-fecha">
                            {gasto.fechaFormateada}
                          </td>
                          <td className="gasto-editar">
                            <button
                              className="btn-editar-gasto"
                              onClick={() =>
                                abrirModalEdicion(gasto, indexOriginal)
                              }
                              title="Editar gasto"
                            >
                              ✏️
                            </button>
                          </td>
                          <td className="gasto-eliminar">
                            <button
                              className="btn-eliminar-gasto"
                              onClick={() => eliminarGasto(indexOriginal)}
                              title="Eliminar gasto"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Tab Compras Semanales */}
      {vistaActiva === "semanal" && (
        <section>
          {/* Cards resumen */}
          <section className="presupuesto-panel">
            <div className="presupuesto-card presupuesto-total">
              <div className="presupuesto-icono">💵</div>
              <div className="presupuesto-info">
                <span className="presupuesto-label">
                  Total a Gastar / Semana
                </span>
                <span className="presupuesto-valor">
                  {formatearDinero(
                    comprasSemanal.reduce((acc, i) => acc + i.costoSemanal, 0),
                  )}
                </span>
              </div>
            </div>
            <div className="presupuesto-card presupuesto-productos">
              <div className="presupuesto-icono">🧂</div>
              <div className="presupuesto-info">
                <span className="presupuesto-label">
                  Ingredientes Distintos
                </span>
                <span className="presupuesto-valor">
                  {comprasSemanal.length}
                </span>
              </div>
            </div>
            <div className="presupuesto-card presupuesto-urgente">
              <div className="presupuesto-icono">📦</div>
              <div className="presupuesto-info">
                <span className="presupuesto-label">Mayor Consumo</span>
                <span
                  className="presupuesto-valor"
                  style={{ fontSize: "1.1rem" }}
                >
                  {comprasSemanal[0]?.nombre || "—"}
                </span>
              </div>
            </div>
          </section>

          {/* Tabla */}
          {comprasSemanal.length === 0 ? (
            <p style={{ textAlign: "center", color: "#888", padding: "40px" }}>
              No hay datos de órdenes para calcular.
            </p>
          ) : (
            <div className="gastos-seccion">
              <div className="gastos-tabla-container">
                <table className="gastos-tabla">
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left" }}>Ingrediente</th>
                      <th style={{ textAlign: "center" }}>Cantidad / Semana</th>
                      <th style={{ textAlign: "center" }}>Unidad</th>
                      <th style={{ textAlign: "right" }}>
                        Costo Est. / Semana
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {comprasSemanal.map((item, i) => (
                      <tr key={i} className="gasto-fila">
                        <td>
                          <div className="gasto-producto">
                            <span className="gasto-nombre">{item.nombre}</span>
                          </div>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="gasto-cantidad">
                            {item.cantidadSemanal}
                          </span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span className="gasto-unidad">{item.unidad}</span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span className="gasto-costo">
                            {formatearDinero(item.costoSemanal)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Modal de Compra Mejorado */}
      {modalAbierto && (
        <div className="modal-overlay-nuevo" onClick={cerrarModal}>
          <div
            className="modal-compra-nuevo"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header-nuevo">
              <h2>🛒 Registrar Compra</h2>
              <button className="modal-cerrar" onClick={cerrarModal}>
                ×
              </button>
            </div>

            <div className="modal-producto-info">
              <span className="modal-producto-nombre">
                {productoSeleccionado?.Nombre || productoSeleccionado?.nombre}
              </span>
              <span
                className="modal-urgencia-badge"
                style={{
                  backgroundColor: getNivelUrgencia(productoSeleccionado).color,
                }}
              >
                {getNivelUrgencia(productoSeleccionado).texto}
              </span>
            </div>

            <div className="modal-form-nuevo">
              <div className="form-grupo">
                <label>
                  <span className="label-icono">📦</span>
                  Cantidad Comprada
                </label>
                <div className="input-con-unidad">
                  <input
                    type="number"
                    value={datosCompra.cantidadComprada}
                    onChange={(e) =>
                      setDatosCompra({
                        ...datosCompra,
                        cantidadComprada: e.target.value,
                      })
                    }
                    placeholder="0"
                  />
                  <span className="unidad">
                    {productoSeleccionado?.unidadDeMedida}
                  </span>
                </div>
              </div>

              <div className="form-grupo">
                <label>
                  <span className="label-icono">💵</span>
                  Costo del Paquete
                </label>
                <div className="input-con-unidad">
                  <span className="signo-peso">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={datosCompra.costoTotal}
                    onChange={(e) =>
                      setDatosCompra({
                        ...datosCompra,
                        costoTotal: e.target.value,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="form-grupo">
                <label>
                  <span className="label-icono">🔢</span>
                  Cantidad por Paquete
                </label>
                <input
                  type="number"
                  value={datosCompra.cantidadPorPaquete}
                  onChange={(e) =>
                    setDatosCompra({
                      ...datosCompra,
                      cantidadPorPaquete: e.target.value,
                    })
                  }
                  placeholder="Unidades por paquete"
                />
              </div>

              <div className="modal-calculo-previo">
                <div className="calculo-item">
                  <span>Cantidad actual en bodega</span>
                  <strong>
                    {productoSeleccionado?.cantidadExistente || 0}{" "}
                    {productoSeleccionado?.unidadDeMedida}
                  </strong>
                </div>
                <div className="calculo-item destacado">
                  <span>Nueva cantidad después de compra</span>
                  <strong>
                    {(parseFloat(productoSeleccionado?.cantidadExistente) ||
                      0) + (parseFloat(datosCompra.cantidadComprada) || 0)}{" "}
                    {productoSeleccionado?.unidadDeMedida}
                  </strong>
                </div>
              </div>

              <div className="modal-acciones-nuevo">
                <button className="btn-cancelar-nuevo" onClick={cerrarModal}>
                  Cancelar
                </button>
                <button
                  className="btn-confirmar-nuevo"
                  onClick={confirmarCompra}
                >
                  ✓ Confirmar Compra
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Edición de Gasto */}
      {modalEdicionAbierto && (
        <div className="modal-overlay-nuevo" onClick={cerrarModalEdicion}>
          <div
            className="modal-compra-nuevo"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="modal-header-nuevo"
              style={{
                background: "linear-gradient(135deg, #5f02b6 0%, #8b3fd9 100%)",
              }}
            >
              <h2>✏️ Editar Gasto</h2>
              <button className="modal-cerrar" onClick={cerrarModalEdicion}>
                ×
              </button>
            </div>

            <div className="modal-producto-info">
              <span className="modal-producto-nombre">
                {gastoEditando?.nombre}
              </span>
              <span
                className="modal-urgencia-badge"
                style={{ backgroundColor: "#5f02b6" }}
              >
                {gastoEditando?.fechaFormateada}
              </span>
            </div>

            <div className="modal-form-nuevo">
              <div className="form-grupo">
                <label>
                  <span className="label-icono">📦</span>
                  Nombre del Producto
                </label>
                <input
                  type="text"
                  value={datosEdicion.nombre}
                  onChange={(e) =>
                    setDatosEdicion({
                      ...datosEdicion,
                      nombre: e.target.value,
                    })
                  }
                  placeholder="Nombre del producto"
                />
              </div>

              <div className="form-grupo">
                <label>
                  <span className="label-icono">🔢</span>
                  Cantidad Comprada
                </label>
                <div className="input-con-unidad">
                  <input
                    type="number"
                    value={datosEdicion.cantidadComprada}
                    onChange={(e) =>
                      setDatosEdicion({
                        ...datosEdicion,
                        cantidadComprada: e.target.value,
                      })
                    }
                    placeholder="0"
                  />
                  <span className="unidad">{datosEdicion.unidadDeMedida}</span>
                </div>
              </div>

              <div className="form-grupo">
                <label>
                  <span className="label-icono">💵</span>
                  Costo Total
                </label>
                <div className="input-con-unidad">
                  <span className="signo-peso">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={datosEdicion.costoTotal}
                    onChange={(e) =>
                      setDatosEdicion({
                        ...datosEdicion,
                        costoTotal: e.target.value,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="form-grupo">
                <label>
                  <span className="label-icono">📏</span>
                  Unidad de Medida
                </label>
                <input
                  type="text"
                  value={datosEdicion.unidadDeMedida}
                  onChange={(e) =>
                    setDatosEdicion({
                      ...datosEdicion,
                      unidadDeMedida: e.target.value,
                    })
                  }
                  placeholder="g, ml, uni, etc."
                />
              </div>

              <div className="modal-acciones-nuevo">
                <button
                  className="btn-cancelar-nuevo"
                  onClick={cerrarModalEdicion}
                >
                  Cancelar
                </button>
                <button
                  className="btn-confirmar-nuevo"
                  onClick={guardarEdicionGasto}
                  style={{
                    background:
                      "linear-gradient(135deg, #5f02b6 0%, #8b3fd9 100%)",
                  }}
                >
                  ✓ Guardar Cambios
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Detallesdecompras;
