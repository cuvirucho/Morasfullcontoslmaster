import React, { useState, useEffect, useMemo } from 'react';
import { doc, setDoc } from "firebase/firestore"; // ⬅️ sin collection/onSnapshot
import { useAuth } from '../AuthContext';
import { db } from '../Firebase';

const Creadordemenu = ({ bodega }) => {
  const { user } = useAuth(); // Obtenemos el usuario autenticado

  // ====== ESTADO EXISTENTE ======
  const [ingredienteInput, setIngredienteInput] = useState('');
  const [ingredienteSeleccionado, setIngredienteSeleccionado] = useState('');
  const [cantidad, setCantidad] = useState('');
  const [ingredientesDelPlato, setIngredientesDelPlato] = useState([]);
  const [nombrePlato, setNombrePlato] = useState('');
  const [menu, setMenu] = useState(JSON.parse(localStorage.getItem('Menu')) || []);
  const [precioVenta, setPrecioVenta] = useState('');
  const [mostrarSugerencias, setMostrarSugerencias] = useState(false);

  // ====== NUEVO ESTADO PARA CAMPOS TIPO "platosComplejos" ======
  const [descripcion, setDescripcion] = useState('');
  const [aliasInput, setAliasInput] = useState('');          // coma-separado -> array
  const [etiquetasInput, setEtiquetasInput] = useState('');  // coma-separado -> array

  // Items + preguntas
  const [itemNombre, setItemNombre] = useState('');
  const [itemPregunta, setItemPregunta] = useState('');
  const [items, setItems] = useState([]);        // array de strings
  const [preguntas, setPreguntas] = useState({}); // objeto { item: "..." }

  const nombresIngredientes = Object.keys(bodega).filter(key => key !== 'id');
  const sugerenciasFiltradas = nombresIngredientes.filter(nombre =>
    nombre.toLowerCase().includes(ingredienteInput.toLowerCase())
  );

  const handleSeleccionarIngrediente = (nombre) => {
    setIngredienteSeleccionado(nombre);
    setIngredienteInput(nombre);
    setMostrarSugerencias(false);
  };

  const handleAgregarIngrediente = () => {
    if (!ingredienteSeleccionado || !cantidad) return;

    const ingrediente = bodega[ingredienteSeleccionado];

    setIngredientesDelPlato(prev => [
      ...prev,
      {
        nombre: ingrediente.Nombre || ingredienteSeleccionado,
        cantidad,
        unidad: ingrediente.unidadDeMedida || '',
        costounitario: ingrediente.costounitario || 0,
        costoTotal: parseFloat(((ingrediente.costounitario || 0) * cantidad).toFixed(2)),
      },
    ]);

    setIngredienteSeleccionado('');
    setIngredienteInput('');
    setCantidad('');
  };

  const handleEliminarIngrediente = (index) => {
    const nuevosIngredientes = ingredientesDelPlato.filter((_, i) => i !== index);
    setIngredientesDelPlato(nuevosIngredientes);
  };

  // ====== Items + preguntas ======
  const handleAgregarItemPregunta = () => {
    const nombre = (itemNombre || '').trim();
    const pregunta = (itemPregunta || '').trim();
    if (!nombre || !pregunta) return;

    if (!items.includes(nombre)) {
      setItems(prev => [...prev, nombre]);
    }
    setPreguntas(prev => ({ ...prev, [nombre]: pregunta }));

    setItemNombre('');
    setItemPregunta('');
  };

  const handleEliminarItem = (nombre) => {
    setItems(prev => prev.filter(i => i !== nombre));
    setPreguntas(prev => {
      const copia = { ...prev };
      delete copia[nombre];
      return copia;
    });
  };

  const parseCSV = (texto) =>
    (texto || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

  const handleCrearPlato = async () => {
    if (!nombrePlato || ingredientesDelPlato.length === 0) return;

    const costoTotalPlato = ingredientesDelPlato.reduce(
      (acum, ingrediente) => acum + (Number(ingrediente.costoTotal) || 0),
      0
    );

    const precioVentaPlato = parseFloat(precioVenta) || 0;
    const ganicas = precioVentaPlato - costoTotalPlato;
    const porsentaj = precioVentaPlato > 0 ? (ganicas * 100) / precioVentaPlato : 0;

    const alias = parseCSV(aliasInput);
    const etiquetas = parseCSV(etiquetasInput);

    const nuevoPlato = {
      // --- Campos existentes ---
      nombrePlato,
      ingredientes: ingredientesDelPlato,
      costoTotal: costoTotalPlato,
      precioVenta: precioVentaPlato,
      ganancia: ganicas,
      porcentajeGanancia: porsentaj.toFixed(2) + '%',

      // --- Campos nuevos tipo "platosComplejos" ---
      descripcion: descripcion || '',
      alias,
      items,
      preguntas,
      etiquetas,
    };

    // Actualiza UI local
    setMenu(prev => [...prev, nuevoPlato]);

    // Limpia formularios
    setNombrePlato('');
    setIngredientesDelPlato([]);
    setPrecioVenta('');
    setDescripcion('');
    setAliasInput('');
    setEtiquetasInput('');
    setItems([]);
    setPreguntas({});

    // LocalStorage
    const nuevoMenu = [...menu, nuevoPlato];
    localStorage.setItem('Menu', JSON.stringify(nuevoMenu));

    // 🔥 Guardar en Firebase (sin tiempo real)
    try {
      const productoDocRef = doc(db, "usuarios", user.email, "Menu", nombrePlato);
      await setDoc(productoDocRef, nuevoPlato, { merge: true });
      console.log("Plato guardado en Firebase correctamente");
    } catch (error) {
      console.error("Error al guardar el plato en Firebase:", error);
    }
  };

  const handleEliminarPlato = (index) => {
    const nuevoMenu = menu.filter((_, i) => i !== index);
    setMenu(nuevoMenu);
    localStorage.setItem('Menu', JSON.stringify(nuevoMenu));
  };

  // ====== Actualización de costos cuando cambia bodega (tu lógica) ======
  useEffect(() => {
    const actualizarMenu = async () => {
      const menuActualizado = await Promise.all(menu.map(async plato => {
        const ingredientesActualizados = (plato.ingredientes || []).map(ingrediente => {
          const nuevoDato = bodega[ingrediente.nombre];
          const costounitario = nuevoDato?.costounitario || ingrediente.costounitario || 0;
          const cantidad = Number(ingrediente.cantidad);
          const costoTotal = costounitario * cantidad;

          return {
            ...ingrediente,
            costounitario,
            costoTotal,
          };
        });

        const costoTotalPlato = ingredientesActualizados.reduce(
          (acum, ing) => acum + ing.costoTotal,
          0
        );

        const precioVenta = parseFloat(plato.precioVenta) || 0;
        const ganancia = precioVenta - costoTotalPlato;
        const porcentajeGanancia = precioVenta > 0 ? ((ganancia * 100) / precioVenta).toFixed(2) + '%' : '0%';

        const platoActualizado = {
          ...plato,
          ingredientes: ingredientesActualizados,
          costoTotal: costoTotalPlato,
          ganancia,
          porcentajeGanancia,
        };

        // 🔥 Actualizar en Firebase (merge) — sin suscripción
        try {
          const productoDocRef = doc(db, "usuarios", user.email, "Menu", plato.nombrePlato);
          await setDoc(productoDocRef, platoActualizado, { merge: true });
          console.log(`✅ Plato ${plato.nombrePlato} actualizado en Firebase`);
        } catch (error) {
          console.error(`❌ Error al actualizar ${plato.nombrePlato} en Firebase:`, error);
        }

        return platoActualizado;
      }));

      setMenu(menuActualizado);
      localStorage.setItem('Menu', JSON.stringify(menuActualizado));
    };

    if (user?.email && menu.length > 0) {
      actualizarMenu();
    }
  }, [bodega]); // eslint-disable-line react-hooks/exhaustive-deps

  // ====== Objeto "platosComplejos" derivado del estado ======
  const platosComplejos = useMemo(() => {
    const resultado = {};
    (menu || []).forEach(plato => {
      if (!plato?.nombrePlato) return;
      resultado[plato.nombrePlato] = {
        descripcion: plato.descripcion || "",
        alias: Array.isArray(plato.alias) ? plato.alias : [],
        items: Array.isArray(plato.items) ? plato.items : [],
        preguntas: typeof plato.preguntas === 'object' && plato.preguntas !== null ? plato.preguntas : {},
        etiquetas: Array.isArray(plato.etiquetas) ? plato.etiquetas : [],
      };
    });
    return resultado;
  }, [menu]);

  useEffect(() => {
    console.log("platosComplejos (derivado del estado):", platosComplejos);
  }, [platosComplejos]);






// ====== NUEVO ESTADO ======
const [editando, setEditando] = useState(false);
const [platoEditando, setPlatoEditando] = useState(null);

// === Nuevo handle para EDITAR ===
const handleEditarPlato = (idx) => {
  const plato = menu[idx];
  setNombrePlato(plato.nombrePlato);
  setPrecioVenta(plato.precioVenta);
  setDescripcion(plato.descripcion || "");
  setAliasInput(plato.alias?.join(", ") || "");
  setEtiquetasInput(plato.etiquetas?.join(", ") || "");
  setItems(plato.items || []);
  setPreguntas(plato.preguntas || {});
  setIngredientesDelPlato(plato.ingredientes || []);
  setEditando(true);
  setPlatoEditando(idx);
};

// === Guardar los cambios ===
const handleGuardarCambios = async () => {
  if (platoEditando === null) return;

  const costoTotalPlato = ingredientesDelPlato.reduce(
    (acum, ingrediente) => acum + (Number(ingrediente.costoTotal) || 0),
    0
  );

  const precioVentaPlato = parseFloat(precioVenta) || 0;
  const ganancia = precioVentaPlato - costoTotalPlato;
  const porcentajeGanancia =
    precioVentaPlato > 0 ? ((ganancia * 100) / precioVentaPlato).toFixed(2) + "%" : "0%";

  const alias = parseCSV(aliasInput);
  const etiquetas = parseCSV(etiquetasInput);

  const platoActualizado = {
    nombrePlato,
    ingredientes: ingredientesDelPlato,
    costoTotal: costoTotalPlato,
    precioVenta: precioVentaPlato,
    ganancia,
    porcentajeGanancia,
    descripcion,
    alias,
    items,
    preguntas,
    etiquetas,
  };

  // Actualizar en el estado local
  const nuevoMenu = [...menu];
  nuevoMenu[platoEditando] = platoActualizado;
  setMenu(nuevoMenu);
  localStorage.setItem("Menu", JSON.stringify(nuevoMenu));

  // 🔥 Actualizar en Firebase
  try {
    const productoDocRef = doc(db, "usuarios", user.email, "Menu", nombrePlato);
    await setDoc(productoDocRef, platoActualizado, { merge: true });
    console.log("✅ Plato actualizado en Firebase");
  } catch (error) {
    console.error("❌ Error al actualizar en Firebase:", error);
  }

  // Resetear formulario
  setNombrePlato("");
  setPrecioVenta("");
  setDescripcion("");
  setAliasInput("");
  setEtiquetasInput("");
  setItems([]);
  setPreguntas({});
  setIngredientesDelPlato([]);
  setEditando(false);
  setPlatoEditando(null);
};











  return (
    <div className="creadormenucontainer">
      <h3 className="titulo">📋 Menú Completo</h3>

      <div className="menulista">
        {menu.map((plato, idx) => (
          <div key={idx} className="platocard">
            <div className="platoheader">
              <h4>{plato.nombrePlato}</h4>
            </div>

            {(plato.descripcion || (plato.alias?.length || 0) > 0 || (plato.items?.length || 0) > 0) && (
              <div className="platometa">
                {plato.descripcion && <p><strong>Descripción:</strong> {plato.descripcion}</p>}
                {(plato.alias && plato.alias.length > 0) && (
                  <p><strong>Alias:</strong> {plato.alias.join(', ')}</p>
                )}
                {(plato.etiquetas && plato.etiquetas.length > 0) && (
                  <p><strong>Etiquetas:</strong> {plato.etiquetas.join(', ')}</p>
                )}
                {(plato.items && plato.items.length > 0) && (
                  <p><strong>Items:</strong> {plato.items.join(', ')}</p>
                )}
                {plato.preguntas && Object.keys(plato.preguntas).length > 0 && (
                  <div>
                    <strong>Preguntas:</strong>
                    <ul>
                      {Object.entries(plato.preguntas).map(([it, q]) => (
                        <li key={it}><em>{it}:</em> {q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="tablacontainer">
              <table>
                <thead className="tablaingredientesthead">
                  <tr>
                    <th className='enca'>Ingrediente</th>
                    <th className='enca'>Cantidad</th>
                    <th className='enca'>Medida</th>
                    <th className='enca'>Costo Unitario</th>
                    <th className='enca'>Costo Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(plato.ingredientes || []).map((ing, i) => (
                    <tr key={i}>
                      <td className='enca2'>{(ing && ing.nombre) || ''}</td>
                      <td className='enca2'>{(ing && ing.cantidad) || ''}</td>
                      <td className='enca2'>{(ing && ing.unidad) || ''}</td>
                      <td className='enca2'>${(ing && ing.costounitario) ?? 0}</td>
                      <td className='enca2'>${(ing && ing.costoTotal) ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="platodaosfinalse">
              <p className='costototal'><strong>Costo total del plato: ${Number(plato.costoTotal || 0).toFixed(2)}</strong></p>
              <p className='costototal'>💰 Precio de venta: ${Number(plato.precioVenta || 0).toFixed(2)}</p>
              <p className='costototal'>📈 Ganancia: ${Number(plato.ganancia || 0).toFixed(2)}</p>
              <p className='costototal'>📊 porcentaje Ganancia {plato.porcentajeGanancia}</p>
             <button className="btn-editar" onClick={() => handleEditarPlato(idx)}>✏️ Editar</button>

              <button className="btn-eliminar" onClick={() => handleEliminarPlato(idx)}>🗑️</button>
            </div>
          </div>
        ))}
      </div>

      <section className='agrgarunnuevproduto'>
        <h2 className="titulo">🧑‍🍳 Crear un Nuevo Plato</h2>

        <div className="formulario">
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

          {/* ====== Campos nuevos ====== */}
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

          {/* Items + Preguntas */}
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
            <button className="btn-agregar" type="button" onClick={handleAgregarItemPregunta}>
              Agregar Item + Pregunta
            </button>
          </div>

          {items.length > 0 && (
            <div className="ingredientes-lista">
              <strong>Items agregados:</strong>
              {items.map((it) => (
                <div key={it} className="ingrediente-item">
                  {it} — {preguntas[it]}
                  <button className="btn-eliminar" onClick={() => handleEliminarItem(it)}>✕</button>
                </div>
              ))}
            </div>
          )}

          {/* ====== (TUS CAMPOS ORIGINALES) Ingredientes del plato ====== */}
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
                onBlur={() => setTimeout(() => setMostrarSugerencias(false), 200)}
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

            <button className="btn-agregar" type="button" onClick={handleAgregarIngrediente}>
              Agregar
            </button>
          </div>

          <div className="ingredientes-lista">
            {ingredientesDelPlato.map((item, idx) => (
              <div key={idx} className="ingrediente-item">
                {item.nombre} - {item.cantidad} {item.unidad} - ${item.costounitario} - ${item.costoTotal}
                <button className="btn-eliminar" onClick={() => handleEliminarIngrediente(idx)}>✕</button>
              </div>
            ))}
          </div>

      {editando ? (
  <button className="btn-guardar" type="button" onClick={handleGuardarCambios}>
    💾 Guardar Cambios
  </button>
) : (
  <button className="btn-crear" type="button" onClick={handleCrearPlato}>
    Crear Plato y Agregar al Menú
  </button>
)}

        </div>
      </section>
    </div>
  );
};

export default Creadordemenu;

