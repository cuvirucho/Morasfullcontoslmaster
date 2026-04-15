import React, { useEffect, useMemo, useState } from "react";
import { MdShoppingCartCheckout } from "react-icons/md";
import { FaTrash, FaPaperPlane, FaCheck } from "react-icons/fa";
import { db } from "../Firebase";
import { collection, addDoc, getDocs } from "firebase/firestore";

const Prodcutoenamrillo = ({ productosf, numero }) => {
  const [productosBajos, setProductosBajos] = useState({});
  const [listaCompras, setListaCompras] = useState([]);
  const [enviando, setEnviando] = useState(false);
  const [productosEnLista, setProductosEnLista] = useState(new Set());
  const [productosYaEnFirebase, setProductosYaEnFirebase] = useState(new Set());

  // Consultar Firebase para ver qué productos ya están en listas de compras
  useEffect(() => {
    const consultarListasExistentes = async () => {
      try {
        const listasRef = collection(
          db,
          "usuarios",
          "principamorasadmi@moritas.com",
          "ListasDeCompras",
        );
        const snapshot = await getDocs(listasRef);
        const productosEncontrados = new Set();

        snapshot.docs.forEach((doc) => {
          const lista = doc.data();
          if (lista.productos && Array.isArray(lista.productos)) {
            lista.productos.forEach((prod) => {
              // Usar el key o Nombre del producto
              if (prod.key) {
                productosEncontrados.add(prod.key);
              }
              if (prod.Nombre) {
                productosEncontrados.add(prod.Nombre);
              }
            });
          }
        });

        setProductosYaEnFirebase(productosEncontrados);
      } catch (error) {
        console.error("Error al consultar listas existentes:", error);
      }
    };

    consultarListasExistentes();
  }, [enviando]); // Se vuelve a ejecutar después de enviar

  useEffect(() => {
    const productos = productosf[0];
    const filtrados = {};

    for (const [key, prod] of Object.entries(productos)) {
      const existente = Number(prod.cantidadExistente);
      const minima = Number(prod.cantidadMinima);

      if (existente <= minima) {
        filtrados[key] = prod;
      }
    }
    setProductosBajos({ ...filtrados }); // 👈 esto fuerza una nueva referencia
    // Guarda en localStorage compras
    localStorage.setItem("productosBajos", JSON.stringify(filtrados));
  }, [productosf]);

  // Agregar producto a la lista de compras
  const agregarALista = (key, producto) => {
    const yaExiste = listaCompras.some((item) => item.key === key);

    if (!yaExiste) {
      const itemCompra = {
        key,
        ...producto,
        fechaAgregado: new Date().toISOString(),
        cantidadSugerida:
          parseFloat(producto.cantidadMaxima || 0) -
            parseFloat(producto.cantidadExistente || 0) || 0,
      };
      setListaCompras([...listaCompras, itemCompra]);
      setProductosEnLista((prev) => new Set([...prev, key]));
    }
  };

  // Quitar producto de la lista de compras
  const quitarDeLista = (key) => {
    setListaCompras(listaCompras.filter((item) => item.key !== key));
    setProductosEnLista((prev) => {
      const newSet = new Set(prev);
      newSet.delete(key);
      return newSet;
    });
  };

  // Enviar lista a Firebase
  const enviarLista = async () => {
    if (listaCompras.length === 0) {
      alert("La lista está vacía");
      return;
    }

    setEnviando(true);

    try {
      const listaParaEnviar = {
        fecha: new Date().toISOString(),
        productos: listaCompras,
        total: listaCompras.length,
      };

      // Guardar en Firebase - colección "ListasDeCompras"
      const listasRef = collection(
        db,
        "usuarios",
        "principamorasadmi@moritas.com",
        "ListasDeCompras",
      );
      await addDoc(listasRef, listaParaEnviar);

      alert("✅ Lista de compras enviada exitosamente!");
      setListaCompras([]);
      setProductosEnLista(new Set());
    } catch (error) {
      console.error("Error al enviar lista:", error);
      alert("❌ Error al enviar la lista");
    } finally {
      setEnviando(false);
    }
  };

  // Generar URL de WhatsApp si hay productos bajos en stock
  const whatsappURL = useMemo(() => {
    if (Object.keys(productosBajos).length === 0 || !numero) return "";

    const lista = Object.values(productosBajos)
      .map(
        (prod) =>
          `- ${prod.Nombre}: ${prod.cantidadExistente} ${prod.unidadDeMedida}`,
      )
      .join("\n");

    const mensaje = `🛑Alerta productos con bajo stock:\n${lista}`;
    const numeroDestino = "593" + numero;

    return `https://wa.me/${numeroDestino}?text=${encodeURIComponent(mensaje)}`;
  }, [productosBajos, numero]);

  /*saber solo hay productos en bajo stock*/

  const hayBajos = Object.keys(productosBajos).length > 0;
  const hayEnLista = listaCompras.length > 0;

  // Función para verificar si un producto está en lista (local o Firebase)
  const estaEnAlgunaLista = (key, nombre) => {
    return productosEnLista.has(key) || 
           productosYaEnFirebase.has(key) || 
           productosYaEnFirebase.has(nombre);
  };

  return (
    <>
      {/* Sección de Lista de Compras pendiente de enviar */}
      {hayEnLista && (
        <section className="contenedorlistacompras">
          <div className="listacomprasheader">
            <h2 className="titulos">
              Lista de Compras
              <span style={{ 
                background: '#5f02b6', 
                color: '#fff', 
                padding: '4px 12px', 
                borderRadius: '20px', 
                fontSize: '0.8em' 
              }}>
                {listaCompras.length}
              </span>
            </h2>
            <button
              className="btnenviarlistacompras"
              onClick={enviarLista}
              disabled={enviando}
            >
              {enviando ? "Enviando..." : <><FaPaperPlane /> Enviar Lista</>}
            </button>
          </div>
          <ul className="listacomprasitems">
            {listaCompras.map((item) => (
              <li className="itemlistacompra" key={item.key}>
                <div className="infoitemcompra">
                  <span className="nombreitemcompra">{item.Nombre}</span>
                  <span className="cantidaditemcompra">
                    Sugerido: {item.cantidadSugerida} {item.unidadDeMedida}
                  </span>
                </div>
                <button
                  className="btnquitardelista"
                  onClick={() => quitarDeLista(item.key)}
                  title="Quitar de la lista"
                >
                  <FaTrash />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="contenedorpructosbjoestokfull">
        <div className="contenedorpructosbjoestok">
          {hayBajos ? (
            <ul className="listaroductosbjoestok">
              <h2 className="titulos">Productos en bajo stock</h2>
              {Object.entries(productosBajos).map(([key, prod]) => {
                const estaEnLista = estaEnAlgunaLista(key, prod.Nombre);
                return (
                  <li 
                    className={`productocardbjoestok ${estaEnLista ? 'enlista' : ''}`} 
                    key={key}
                  >
                    <div className="conte4dalldeprodto">
                      <h3 className="detlldesdeprodto">
                        {prod.Nombre}
                        {estaEnLista && (
                          <span className="indicadorenlista">
                            <FaCheck /> En lista
                          </span>
                        )}
                      </h3>
                      <h3 className="detlldesdeprodto">
                        Cantidad existente: {prod.cantidadExistente}{" "}
                        {prod.unidadDeMedida}
                      </h3>
                    </div>

                    <button
                      className={`btngiadecompra ${estaEnLista ? 'yaenlista' : ''}`}
                      title={estaEnLista ? "Ya está en la lista" : "Agregar a lista de compras"}
                      onClick={() => !estaEnLista && agregarALista(key, prod)}
                      disabled={estaEnLista}
                    >
                      {estaEnLista ? <FaCheck /> : <MdShoppingCartCheckout />}
                    </button>
                  </li>
                );
              })}
              {whatsappURL && (
                <a href={whatsappURL} target="_blank" rel="noopener noreferrer">
                  <button className="btnenviarwsderecuedo">
                    Enviar WhatsApp de recuerdo
                  </button>
                </a>
              )}
            </ul>
          ) : (
            <p className="sinprodutobajoestok">
              No hay productos en bajo stock
            </p>
          )}
        </div>
      </section>
    </>
  );
};

export default Prodcutoenamrillo;
