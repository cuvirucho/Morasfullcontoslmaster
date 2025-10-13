import { useState, useEffect } from 'react';
import Heder from '../Recurso/Heder';
import AgregarProducto from './AgreagarProductosAbodega';
import Producosdebodega from './Producosdebodega';
import Prodcutoenamrillo from './Prodcutoenamrillo';
import Sercadeadios from './Sercadeadios';
import Foder2 from '../Recurso/Foder2';
const Bodegahome = () => {
  const [datosUsuario, setDatosUsuario] = useState(() => {
    return JSON.parse(localStorage.getItem('bodegausuario')) || [];
  });


const [ifodelusurao, setIfodelusurao] = useState(() => {
    return JSON.parse(localStorage.getItem('datosUsuario')) || [];
  });



  
  const [hayproductos, sethayproductos] = useState(false);
  const [nueporcuto, setNueporcuto] = useState(false);

useEffect(() => {
  if (Array.isArray(datosUsuario) && datosUsuario.length > 0) {
    const item0 = datosUsuario[0];
    const tieneMasQueSoloId = Object.keys(item0).some(key => key !== 'id');
    sethayproductos(tieneMasQueSoloId);
  } else {
    sethayproductos(false);
  }
}, [datosUsuario]);




  const nuebroProducto = () => {
    setNueporcuto(!nueporcuto);
  };




  return (
    <>
      <Heder  uso={"bodega"} />

      <section className="CONTEFLLBODEGA">
        {hayproductos ? (

          <>
         
        <div className='COTBTNS'>

           
              <button className="botonagregar" onClick={nuebroProducto}>
                {nueporcuto ? "Cancelar" : "Agregar Producto"}
              </button>
                        
                        
                  
              <button className="botonagregar" >
               Control diario bodega 
              </button>

        </div>

 {nueporcuto ? <AgregarProducto /> : null}
    
    
     <Producosdebodega
            productos={datosUsuario}
            setProductos={setDatosUsuario}
            />

<h2 className="titulo"   >Detalles de Bodega</h2>

<section className="contenedordellsedebodega">

<article className="contedetllse1">
 
  <Prodcutoenamrillo

productosf={datosUsuario}
numero={ifodelusurao.numero}
/>

<Sercadeadios
productosexpira={datosUsuario}
/>




  
  </article>

<article className="contedetllse2">
  dwd
  </article>
</section>


<Foder2
aydac=" Bodega"
/>

            </>
        
      ) 
        :
      (

          <article className="contenohaybodega">
            <section className="bodega">
              <h2>Sin productos en la bodega</h2>
              <p>Agrega productos a la bodega para comenzar a gestionar tu inventario.</p>
              <button className="botonagregar" onClick={nuebroProducto}>
                {nueporcuto ? "Cancelar" : "Agregar Producto"}
              </button>
            </section>

            {nueporcuto ? <AgregarProducto /> : null}
          </article>
      
      )
      
      }
      </section>
    </>
  );
};

export default Bodegahome;
