import React, { useState, useEffect, useMemo } from "react";
import { doc, setDoc, deleteDoc } from "firebase/firestore";
import { useAuth } from "../AuthContext";
import { db } from "../Firebase";

const TIPOS_PLATO = ["desayuno", "tigrillo", "pancakes", "bebidas", "combos"];

const Creadordemenu = ({ bodega }) => {
  const { user } = useAuth();

  // Creacion
  const [ingredienteInput, setIngredienteInput] = useState("");
  const [ingredienteSeleccionado, setIngredienteSeleccionado] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [ingredientesDelPlato, setIngredientesDelPlato] = useState([]);
  const [nombrePlato, setNombrePlato] = useState("");
  const [menu, setMenu] = useState(
    JSON.parse(localStorage.getItem("Menu")) || [],
  );
  const [precioVenta, setPrecioVenta] = useState("");
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);
  const [tipoPlato, setTipoPlato] = useState("desayuno");
  const [descripcion, setDescripcion] = useState("");
  const [aliasInput, setAliasInput] = useState("");
  const [etiquetasInput, setEtiquetasInput] = useState("");

  const [itemNombre, setItemNombre] = useState("");
  const [itemPregunta, setItemPregunta] = useState("");
  const [items, setItems] = useState([]);
  const [preguntas, setPreguntas] = useState({});

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [ordenGanancia, setOrdenGanancia] = useState("desc");
  const [busquedaPlato, setBusquedaPlato] = useState("");
  const [platosAbiertos, setPlatosAbiertos] = useState({});

  // Crear en modal
  const [modalCrearAbierto, setModalCrearAbierto] = useState(false);

  // Edicion en modal
  const [modalEdicionAbierto, setModalEdicionAbierto] = useState(false);
  const [platoEditando, setPlatoEditando] = useState(null);
  const [editIngredienteInput, setEditIngredienteInput] = useState("");
  const [editIngredienteSeleccionado, setEditIngredienteSeleccionado] =
    useState("");
  const [editCantidad, setEditCantidad] = useState("");
  const [mostrarSugerenciasEdit, setMostrarSugerenciasEdit] = useState(false);
  const [editItemNombre, setEditItemNombre] = useState("");
  const [editItemPregunta, setEditItemPregunta] = useState("");
  const [editForm, setEditForm] = useState({
    nombrePlato: "",
    precioVenta: "",
    tipo: "desayuno",
    descripcion: "",
    aliasInput: "",
    etiquetasInput: "",
    items: [],
    preguntas: {},
    ingredientes: [],
  });

  const nombresIngredientes = Object.keys(bodega || {}).filter(
    (key) => key !== "id",
  );
  const sugerenciasFiltradas = nombresIngredientes.filter((nombre) =>
    nombre.toLowerCase().includes(ingredienteInput.toLowerCase()),
  );
  const sugerenciasFiltradasEdit = nombresIngredientes.filter((nombre) =>
    nombre.toLowerCase().includes(editIngredienteInput.toLowerCase()),
  );

  const parseCSV = (texto) =>
    (texto || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  const construirIngrediente = (nombreSeleccionado, cantidadIngresada) => {
    if (!nombreSeleccionado || !cantidadIngresada) return null;

    const ingrediente = (bodega || {})[nombreSeleccionado] || {};
    const cantidadNumerica = Number(cantidadIngresada) || 0;
    const costoUnitario = Number(ingrediente.costounitario) || 0;

    return {
      nombre: ingrediente.Nombre || nombreSeleccionado,
      cantidad: cantidadIngresada,
      unidad: ingrediente.unidadDeMedida || "",
      costounitario: costoUnitario,
      costoTotal: parseFloat((costoUnitario * cantidadNumerica).toFixed(2)),
    };
  };

  const construirPlato = ({
    nombre,
    ingredientes,
    precio,
    descripcionTexto,
    aliasTexto,
    etiquetasTexto,
    listaItems,
    mapaPreguntas,
    tipo,
  }) => {
    const costoTotalPlato = (ingredientes || []).reduce(
      (acum, ingrediente) => acum + (Number(ingrediente.costoTotal) || 0),
      0,
    );
    const precioVentaPlato = parseFloat(precio) || 0;
    const ganancia = precioVentaPlato - costoTotalPlato;
    const porcentajeGanancia =
      precioVentaPlato > 0
        ? ((ganancia * 100) / precioVentaPlato).toFixed(2) + "%"
        : "0%";

    return {
      nombrePlato: (nombre || "").trim(),
      ingredientes: ingredientes || [],
      costoTotal: costoTotalPlato,
      precioVenta: precioVentaPlato,
      ganancia,
      porcentajeGanancia,
      tipo: tipo || "desayuno",
      descripcion: descripcionTexto || "",
      alias: parseCSV(aliasTexto),
      items: listaItems || [],
      preguntas: mapaPreguntas || {},
      etiquetas: parseCSV(etiquetasTexto),
    };
  };

  const handleSeleccionarIngrediente = (nombre) => {
    setIngredienteSeleccionado(nombre);
    setIngredienteInput(nombre);
    setMostrarSugerencias(false);
  };

  const handleAgregarIngrediente = () => {
    const ingrediente = construirIngrediente(ingredienteSeleccionado, cantidad);
    if (!ingrediente) return;

    setIngredientesDelPlato((prev) => [...prev, ingrediente]);

    setIngredienteSeleccionado("");
    setIngredienteInput("");
    setCantidad("");
  };

  const handleEliminarIngrediente = (index) => {
    const nuevosIngredientes = ingredientesDelPlato.filter(
      (_, i) => i !== index,
    );
    setIngredientesDelPlato(nuevosIngredientes);
  };

  const handleAgregarItemPregunta = () => {
    const nombre = (itemNombre || "").trim();
    const pregunta = (itemPregunta || "").trim();
    if (!nombre || !pregunta) return;

    if (!items.includes(nombre)) {
      setItems((prev) => [...prev, nombre]);
    }
    setPreguntas((prev) => ({ ...prev, [nombre]: pregunta }));

    setItemNombre("");
    setItemPregunta("");
  };

  const handleEliminarItem = (nombre) => {
    setItems((prev) => prev.filter((i) => i !== nombre));
    setPreguntas((prev) => {
      const copia = { ...prev };
      delete copia[nombre];
      return copia;
    });
  };

  const handleCrearPlato = async () => {
    const nuevoPlato = construirPlato({
      nombre: nombrePlato,
      ingredientes: ingredientesDelPlato,
      precio: precioVenta,
      descripcionTexto: descripcion,
      aliasTexto: aliasInput,
      etiquetasTexto: etiquetasInput,
      listaItems: items,
      mapaPreguntas: preguntas,
      tipo: tipoPlato,
    });

    if (!nuevoPlato.nombrePlato || nuevoPlato.ingredientes.length === 0) return;

    setMenu((prev) => {
      const nuevoMenu = [...prev, nuevoPlato];
      localStorage.setItem("Menu", JSON.stringify(nuevoMenu));
      return nuevoMenu;
    });

    setNombrePlato("");
    setIngredientesDelPlato([]);
    setPrecioVenta("");
    setTipoPlato("desayuno");
    setDescripcion("");
    setAliasInput("");
    setEtiquetasInput("");
    setItems([]);
    setPreguntas({});
    setModalCrearAbierto(false);

    if (!user?.email) return;

    try {
      const productoDocRef = doc(
        db,
        "usuarios",
        user.email,
        "Menu",
        nuevoPlato.nombrePlato,
      );
      await setDoc(productoDocRef, nuevoPlato, { merge: true });
      console.log("Plato guardado en Firebase correctamente");
    } catch (error) {
      console.error("Error al guardar el plato en Firebase:", error);
    }
  };

  const handleEliminarPlato = async (index) => {
    const platoAEliminar = menu[index];
    const nuevoMenu = menu.filter((_, i) => i !== index);
    setMenu(nuevoMenu);
    localStorage.setItem("Menu", JSON.stringify(nuevoMenu));

    if (!user?.email || !platoAEliminar?.nombrePlato) return;
    try {
      const productoDocRef = doc(
        db,
        "usuarios",
        user.email,
        "Menu",
        platoAEliminar.nombrePlato,
      );
      await deleteDoc(productoDocRef);
    } catch (error) {
      console.error("Error al eliminar en Firebase:", error);
    }
  };

  useEffect(() => {
    const actualizarMenu = async () => {
      const menuActualizado = await Promise.all(
        menu.map(async (plato) => {
          const ingredientesActualizados = (plato.ingredientes || []).map(
            (ingrediente) => {
              const nuevoDato = (bodega || {})[ingrediente.nombre];
              const costounitario =
                nuevoDato?.costounitario || ingrediente.costounitario || 0;
              const cantidad = Number(ingrediente.cantidad);
              const costoTotal = costounitario * cantidad;

              return {
                ...ingrediente,
                costounitario,
                costoTotal,
              };
            },
          );

          const costoTotalPlato = ingredientesActualizados.reduce(
            (acum, ing) => acum + ing.costoTotal,
            0,
          );

          const precioVenta = parseFloat(plato.precioVenta) || 0;
          const ganancia = precioVenta - costoTotalPlato;
          const porcentajeGanancia =
            precioVenta > 0
              ? ((ganancia * 100) / precioVenta).toFixed(2) + "%"
              : "0%";

          const platoActualizado = {
            ...plato,
            ingredientes: ingredientesActualizados,
            costoTotal: costoTotalPlato,
            ganancia,
            porcentajeGanancia,
            tipo: plato.tipo || "desayuno",
          };

          try {
            const productoDocRef = doc(
              db,
              "usuarios",
              user.email,
              "Menu",
              plato.nombrePlato,
            );
            await setDoc(productoDocRef, platoActualizado, { merge: true });
            console.log(
              `✅ Plato ${plato.nombrePlato} actualizado en Firebase`,
            );
          } catch (error) {
            console.error(
              `❌ Error al actualizar ${plato.nombrePlato} en Firebase:`,
              error,
            );
          }

          return platoActualizado;
        }),
      );

      setMenu(menuActualizado);
      localStorage.setItem("Menu", JSON.stringify(menuActualizado));
    };

    if (user?.email && menu.length > 0) {
      actualizarMenu();
    }
  }, [bodega]); // eslint-disable-line react-hooks/exhaustive-deps

  const menuFiltradoOrdenado = useMemo(() => {
    const terminoBusqueda = (busquedaPlato || "").trim().toLowerCase();

    const base = (menu || [])
      .map((plato, index) => ({ plato, index }))
      .filter(({ plato }) => {
        const cumpleTipo =
          filtroTipo === "todos" || (plato.tipo || "desayuno") === filtroTipo;

        if (!cumpleTipo) return false;
        if (!terminoBusqueda) return true;

        const texto = [
          plato.nombrePlato,
          plato.tipo,
          ...(Array.isArray(plato.alias) ? plato.alias : []),
          ...(Array.isArray(plato.etiquetas) ? plato.etiquetas : []),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return texto.includes(terminoBusqueda);
      });

    return [...base].sort((a, b) => {
      const ga = Number(a?.plato?.ganancia) || 0;
      const gb = Number(b?.plato?.ganancia) || 0;
      return ordenGanancia === "desc" ? gb - ga : ga - gb;
    });
  }, [menu, filtroTipo, ordenGanancia, busquedaPlato]);

  const handleAbrirModalEdicion = (idx) => {
    const plato = menu[idx];
    if (!plato) return;

    setPlatoEditando({ index: idx, nombreOriginal: plato.nombrePlato });
    setEditForm({
      nombrePlato: plato.nombrePlato || "",
      precioVenta: plato.precioVenta || "",
      tipo: plato.tipo || "desayuno",
      descripcion: plato.descripcion || "",
      aliasInput: plato.alias?.join(", ") || "",
      etiquetasInput: plato.etiquetas?.join(", ") || "",
      items: plato.items || [],
      preguntas: plato.preguntas || {},
      ingredientes: plato.ingredientes || [],
    });
    setEditIngredienteInput("");
    setEditIngredienteSeleccionado("");
    setEditCantidad("");
    setEditItemNombre("");
    setEditItemPregunta("");
    setModalEdicionAbierto(true);
  };

  const handleTogglePlato = (idx) => {
    setPlatosAbiertos((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const handleAbrirModalCrear = () => {
    setModalCrearAbierto(true);
  };

  const handleCerrarModalCrear = () => {
    setModalCrearAbierto(false);
  };

  const handleCerrarModalEdicion = () => {
    setModalEdicionAbierto(false);
    setPlatoEditando(null);
  };

  const handleAgregarIngredienteEdit = () => {
    const nuevoIngrediente = construirIngrediente(
      editIngredienteSeleccionado,
      editCantidad,
    );
    if (!nuevoIngrediente) return;

    setEditForm((prev) => ({
      ...prev,
      ingredientes: [...prev.ingredientes, nuevoIngrediente],
    }));
    setEditIngredienteSeleccionado("");
    setEditIngredienteInput("");
    setEditCantidad("");
  };

  const handleEliminarIngredienteEdit = (index) => {
    setEditForm((prev) => ({
      ...prev,
      ingredientes: prev.ingredientes.filter((_, i) => i !== index),
    }));
  };

  const handleAgregarItemPreguntaEdit = () => {
    const nombre = (editItemNombre || "").trim();
    const pregunta = (editItemPregunta || "").trim();
    if (!nombre || !pregunta) return;

    setEditForm((prev) => ({
      ...prev,
      items: prev.items.includes(nombre) ? prev.items : [...prev.items, nombre],
      preguntas: { ...prev.preguntas, [nombre]: pregunta },
    }));
    setEditItemNombre("");
    setEditItemPregunta("");
  };

  const handleEliminarItemEdit = (nombre) => {
    setEditForm((prev) => {
      const nuevasPreguntas = { ...prev.preguntas };
      delete nuevasPreguntas[nombre];
      return {
        ...prev,
        items: prev.items.filter((i) => i !== nombre),
        preguntas: nuevasPreguntas,
      };
    });
  };

  const handleGuardarCambios = async () => {
    if (!platoEditando) return;

    const platoActualizado = construirPlato({
      nombre: editForm.nombrePlato,
      ingredientes: editForm.ingredientes,
      precio: editForm.precioVenta,
      descripcionTexto: editForm.descripcion,
      aliasTexto: editForm.aliasInput,
      etiquetasTexto: editForm.etiquetasInput,
      listaItems: editForm.items,
      mapaPreguntas: editForm.preguntas,
      tipo: editForm.tipo,
    });

    if (
      !platoActualizado.nombrePlato ||
      platoActualizado.ingredientes.length === 0
    )
      return;

    const nuevoMenu = [...menu];
    nuevoMenu[platoEditando.index] = platoActualizado;
    setMenu(nuevoMenu);
    localStorage.setItem("Menu", JSON.stringify(nuevoMenu));

    if (!user?.email) {
      handleCerrarModalEdicion();
      return;
    }

    try {
      if (platoEditando.nombreOriginal !== platoActualizado.nombrePlato) {
        const docViejo = doc(
          db,
          "usuarios",
          user.email,
          "Menu",
          platoEditando.nombreOriginal,
        );
        await deleteDoc(docViejo);
      }

      const docNuevo = doc(
        db,
        "usuarios",
        user.email,
        "Menu",
        platoActualizado.nombrePlato,
      );
      await setDoc(docNuevo, platoActualizado, { merge: true });
      console.log("Plato actualizado en Firebase");
    } catch (error) {
      console.error("Error al actualizar el plato en Firebase:", error);
    }

    handleCerrarModalEdicion();
  };

  return (
    <div className="creadormenucontainer">
      <h3 className="titulo">📋 Menú Completo</h3>

      <div className="filtros-menu">
        <div className="filtro-control filtro-control-busqueda">
          <label>Buscar plato</label>
          <input
            type="text"
            className="select-filtro"
            value={busquedaPlato}
            onChange={(e) => setBusquedaPlato(e.target.value)}
            placeholder="Escribe nombre, tipo, alias o etiqueta..."
          />
        </div>

        <div className="filtro-control">
          <label>Tipo</label>
          <select
            className="select-filtro"
            value={filtroTipo}
            onChange={(e) => setFiltroTipo(e.target.value)}
          >
            <option value="todos">Todos</option>
            {TIPOS_PLATO.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </select>
        </div>

        <div className="filtro-control">
          <label>Ganancia</label>
          <select
            className="select-filtro"
            value={ordenGanancia}
            onChange={(e) => setOrdenGanancia(e.target.value)}
          >
            <option value="desc">Mayor a menor</option>
            <option value="asc">Menor a mayor</option>
          </select>
        </div>

        <button
          className="btn-crear btn-crear-plato-modal"
          type="button"
          onClick={handleAbrirModalCrear}
        >
          + Agregar Plato
        </button>
      </div>

      <div className="menulista">
        {menuFiltradoOrdenado.map(({ plato, index: idx }) => {
          const estaAbierto = Boolean(platosAbiertos[idx]);

          return (
            <div key={idx} className="platocard">
              <div
                className="platoheader platoheader-acordeon"
                onClick={() => handleTogglePlato(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleTogglePlato(idx);
                  }
                }}
              >
                <h4>{plato.nombrePlato}</h4>
                <div className="platoheader-actions">
                  <span className="tipo-plato-chip">
                    {plato.tipo || "desayuno"}
                  </span>
                  <button
                    type="button"
                    className="btn-toggle-plato"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePlato(idx);
                    }}
                  >
                    {estaAbierto ? "Ocultar" : "Ver"}
                  </button>
                </div>
              </div>

              {estaAbierto && (
                <>
                  {(plato.descripcion ||
                    (plato.alias?.length || 0) > 0 ||
                    (plato.items?.length || 0) > 0) && (
                    <div className="platometa">
                      {plato.descripcion && (
                        <p>
                          <strong>Descripción:</strong> {plato.descripcion}
                        </p>
                      )}
                      {plato.alias && plato.alias.length > 0 && (
                        <p>
                          <strong>Alias:</strong> {plato.alias.join(", ")}
                        </p>
                      )}
                      {plato.etiquetas && plato.etiquetas.length > 0 && (
                        <p>
                          <strong>Etiquetas:</strong>{" "}
                          {plato.etiquetas.join(", ")}
                        </p>
                      )}
                      {plato.items && plato.items.length > 0 && (
                        <p>
                          <strong>Items:</strong> {plato.items.join(", ")}
                        </p>
                      )}
                      {plato.preguntas &&
                        Object.keys(plato.preguntas).length > 0 && (
                          <div>
                            <strong>Preguntas:</strong>
                            <ul>
                              {Object.entries(plato.preguntas).map(
                                ([it, q]) => (
                                  <li key={it}>
                                    <em>{it}:</em> {q}
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        )}
                    </div>
                  )}

                  <div className="tablacontainer">
                    <table>
                      <thead className="tablaingredientesthead">
                        <tr>
                          <th className="enca">Ingrediente</th>
                          <th className="enca">Cantidad</th>
                          <th className="enca">Medida</th>
                          <th className="enca">Costo Unitario</th>
                          <th className="enca">Costo Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(plato.ingredientes || []).map((ing, i) => (
                          <tr key={i}>
                            <td className="enca2">
                              {(ing && ing.nombre) || ""}
                            </td>
                            <td className="enca2">
                              {(ing && ing.cantidad) || ""}
                            </td>
                            <td className="enca2">
                              {(ing && ing.unidad) || ""}
                            </td>
                            <td className="enca2">
                              ${(ing && ing.costounitario) ?? 0}
                            </td>
                            <td className="enca2">
                              ${(ing && ing.costoTotal) ?? 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="platodaosfinalse">
                    <p className="costototal">
                      <strong>
                        Costo total del plato: $
                        {Number(plato.costoTotal || 0).toFixed(2)}
                      </strong>
                    </p>
                    <p className="costototal">
                      💰 Precio de venta: $
                      {Number(plato.precioVenta || 0).toFixed(2)}
                    </p>
                    <p className="costototal">
                      📈 Ganancia: ${Number(plato.ganancia || 0).toFixed(2)}
                    </p>
                    <p className="costototal">
                      📊 porcentaje Ganancia {plato.porcentajeGanancia}
                    </p>
                    <button
                      className="btn-editar"
                      onClick={() => handleAbrirModalEdicion(idx)}
                    >
                      ✏️ Editar
                    </button>
                    <button
                      className="btn-eliminar"
                      onClick={() => handleEliminarPlato(idx)}
                    >
                      🗑️
                    </button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {modalCrearAbierto && (
        <div className="modal-backdrop" onClick={handleCerrarModalCrear}>
          <div
            className="modal-content modal-editar-plato"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="tilomodl">🧑‍🍳 Crear un Nuevo Plato</h3>

            <div className="formulario formulario-modal-edicion">
              <input
                type="text"
                className="input-text"
                value={nombrePlato}
                onChange={(e) => setNombrePlato(e.target.value)}
                placeholder="Nombre del plato..."
              />

              <input
                type="number"
                className="input-text"
                placeholder="Precio de venta del plato..."
                value={precioVenta}
                onChange={(e) => setPrecioVenta(e.target.value)}
              />

              <select
                className="input-text"
                value={tipoPlato}
                onChange={(e) => setTipoPlato(e.target.value)}
              >
                {TIPOS_PLATO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    Tipo: {tipo}
                  </option>
                ))}
              </select>

              <textarea
                className="input-text"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Descripción (ej: Incluye huevos a tu gusto, café y jugo natural.)"
              />

              <input
                type="text"
                className="input-text"
                value={aliasInput}
                onChange={(e) => setAliasInput(e.target.value)}
                placeholder="Alias (separados por coma, ej: americano, classic)"
              />

              <input
                type="text"
                className="input-text"
                value={etiquetasInput}
                onChange={(e) => setEtiquetasInput(e.target.value)}
                placeholder="Etiquetas (separadas por coma, ej: ligero, rápido)"
              />

              <div className="fila-formulario">
                <input
                  type="text"
                  className="input-text"
                  value={itemNombre}
                  onChange={(e) => setItemNombre(e.target.value)}
                  placeholder="Nombre del item (ej: huevos)"
                />
                <input
                  type="text"
                  className="input-text"
                  value={itemPregunta}
                  onChange={(e) => setItemPregunta(e.target.value)}
                  placeholder="Pregunta para el item (ej: ¿Cómo quieres tus huevos?)"
                />
                <button
                  className="btn-agregar"
                  type="button"
                  onClick={handleAgregarItemPregunta}
                >
                  Agregar Item + Pregunta
                </button>
              </div>

              {items.length > 0 && (
                <div className="ingredientes-lista">
                  <strong>Items agregados:</strong>
                  {items.map((it) => (
                    <div key={it} className="ingrediente-item">
                      {it} — {preguntas[it]}
                      <button
                        className="btn-eliminar"
                        onClick={() => handleEliminarItem(it)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="fila-formulario">
                <div className="autocomplete-container">
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Buscar ingrediente..."
                    value={ingredienteInput}
                    onChange={(e) => {
                      setIngredienteInput(e.target.value);
                      setMostrarSugerencias(true);
                    }}
                    onFocus={() => setMostrarSugerencias(true)}
                    onBlur={() =>
                      setTimeout(() => setMostrarSugerencias(false), 200)
                    }
                  />
                  {mostrarSugerencias && sugerenciasFiltradas.length > 0 && (
                    <ul className="sugerencias-lista">
                      {sugerenciasFiltradas.map((nombre, index) => (
                        <li
                          key={index}
                          onClick={() => handleSeleccionarIngrediente(nombre)}
                          className="sugerencia-item"
                        >
                          {nombre}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <input
                  type="number"
                  className="input-cantidad"
                  placeholder="Cantidad"
                  min="1"
                  value={cantidad}
                  onChange={(e) => setCantidad(e.target.value)}
                />

                <button
                  className="btn-agregar"
                  type="button"
                  onClick={handleAgregarIngrediente}
                >
                  Agregar
                </button>
              </div>

              <div className="ingredientes-lista">
                {ingredientesDelPlato.map((item, idx) => (
                  <div key={idx} className="ingrediente-item">
                    {item.nombre} - {item.cantidad} {item.unidad} - $
                    {item.costounitario} - ${item.costoTotal}
                    <button
                      className="btn-eliminar"
                      onClick={() => handleEliminarIngrediente(idx)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="acciones-modal-edicion">
                <button
                  className="btn-crear"
                  type="button"
                  onClick={handleCrearPlato}
                >
                  Crear Plato y Agregar al Menú
                </button>
                <button
                  className="btn-cerrar"
                  type="button"
                  onClick={handleCerrarModalCrear}
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {modalEdicionAbierto && (
        <div className="modal-backdrop" onClick={handleCerrarModalEdicion}>
          <div
            className="modal-content modal-editar-plato"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="tilomodl">Editar plato</h3>

            <div className="formulario formulario-modal-edicion">
              <input
                type="text"
                className="input-text"
                value={editForm.nombrePlato}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    nombrePlato: e.target.value,
                  }))
                }
                placeholder="Nombre del plato..."
              />

              <input
                type="number"
                className="input-text"
                value={editForm.precioVenta}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    precioVenta: e.target.value,
                  }))
                }
                placeholder="Precio de venta del plato..."
              />

              <select
                className="input-text"
                value={editForm.tipo}
                onChange={(e) =>
                  setEditForm((prev) => ({ ...prev, tipo: e.target.value }))
                }
              >
                {TIPOS_PLATO.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    Tipo: {tipo}
                  </option>
                ))}
              </select>

              <textarea
                className="input-text"
                value={editForm.descripcion}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    descripcion: e.target.value,
                  }))
                }
                placeholder="Descripcion del plato"
              />

              <input
                type="text"
                className="input-text"
                value={editForm.aliasInput}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    aliasInput: e.target.value,
                  }))
                }
                placeholder="Alias (separados por coma)"
              />

              <input
                type="text"
                className="input-text"
                value={editForm.etiquetasInput}
                onChange={(e) =>
                  setEditForm((prev) => ({
                    ...prev,
                    etiquetasInput: e.target.value,
                  }))
                }
                placeholder="Etiquetas (separadas por coma)"
              />

              <div className="fila-formulario">
                <input
                  type="text"
                  className="input-text"
                  value={editItemNombre}
                  onChange={(e) => setEditItemNombre(e.target.value)}
                  placeholder="Nombre del item"
                />
                <input
                  type="text"
                  className="input-text"
                  value={editItemPregunta}
                  onChange={(e) => setEditItemPregunta(e.target.value)}
                  placeholder="Pregunta del item"
                />
                <button
                  className="btn-agregar"
                  type="button"
                  onClick={handleAgregarItemPreguntaEdit}
                >
                  Agregar
                </button>
              </div>

              {editForm.items.length > 0 && (
                <div className="ingredientes-lista">
                  <strong>Items agregados:</strong>
                  {editForm.items.map((it) => (
                    <div key={it} className="ingrediente-item">
                      {it} - {editForm.preguntas[it]}
                      <button
                        className="btn-eliminar"
                        onClick={() => handleEliminarItemEdit(it)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="fila-formulario">
                <div className="autocomplete-container">
                  <input
                    type="text"
                    className="input-text"
                    placeholder="Buscar ingrediente..."
                    value={editIngredienteInput}
                    onChange={(e) => {
                      setEditIngredienteInput(e.target.value);
                      setMostrarSugerenciasEdit(true);
                    }}
                    onFocus={() => setMostrarSugerenciasEdit(true)}
                    onBlur={() =>
                      setTimeout(() => setMostrarSugerenciasEdit(false), 200)
                    }
                  />
                  {mostrarSugerenciasEdit &&
                    sugerenciasFiltradasEdit.length > 0 && (
                      <ul className="sugerencias-lista">
                        {sugerenciasFiltradasEdit.map((nombre, index) => (
                          <li
                            key={index}
                            onClick={() => {
                              setEditIngredienteSeleccionado(nombre);
                              setEditIngredienteInput(nombre);
                              setMostrarSugerenciasEdit(false);
                            }}
                            className="sugerencia-item"
                          >
                            {nombre}
                          </li>
                        ))}
                      </ul>
                    )}
                </div>

                <input
                  type="number"
                  className="input-cantidad"
                  placeholder="Cantidad"
                  min="1"
                  value={editCantidad}
                  onChange={(e) => setEditCantidad(e.target.value)}
                />

                <button
                  className="btn-agregar"
                  type="button"
                  onClick={handleAgregarIngredienteEdit}
                >
                  Agregar
                </button>
              </div>

              <div className="ingredientes-lista">
                {editForm.ingredientes.map((item, idx) => (
                  <div key={idx} className="ingrediente-item">
                    {item.nombre} - {item.cantidad} {item.unidad} - $
                    {item.costounitario} - ${item.costoTotal}
                    <button
                      className="btn-eliminar"
                      onClick={() => handleEliminarIngredienteEdit(idx)}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="acciones-modal-edicion">
                <button
                  className="btn-guardar"
                  type="button"
                  onClick={handleGuardarCambios}
                >
                  Guardar Cambios
                </button>
                <button
                  className="btn-cerrar"
                  type="button"
                  onClick={handleCerrarModalEdicion}
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Creadordemenu;
