import React, { useEffect, useMemo, useState } from 'react';
import { MdShoppingCartCheckout } from "react-icons/md";

const Prodcutoenamrillo = ({ productosf,numero }) => {
  const [productosBajos, setProductosBajos] = useState({});
  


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
  localStorage.setItem('productosBajos', JSON.stringify(filtrados));

  }, [productosf]);











  // Generar URL de WhatsApp si hay productos bajos en stock
const whatsappURL = useMemo(() => {
  if (Object.keys(productosBajos).length === 0 || !numero) return '';

  const lista = Object.values(productosBajos)
    .map(prod => `- ${prod.Nombre}: ${prod.cantidadExistente} ${prod.unidadDeMedida}`)
    .join('\n');

  const mensaje = `🛑Alerta productos con bajo stock:\n${lista}`;
  const numeroDestino = '593' + numero;

  return `https://wa.me/${numeroDestino}?text=${encodeURIComponent(mensaje)}`;
}, [productosBajos, numero]);
 

/*saber solo hay productos en bajo stock*/


 const haybjos = Object.keys(productosBajos).length > 0;




return (
    <>
    
    
    <section   className="contenedorpructosbjoestokfull">

<div className="contenedorpructosbjoestok">     
      
{
haybjos?
 <ul  className="listaroductosbjoestok" >
      <h2 className="titulos"   >Productos en bajo stock</h2>
        {Object.entries(productosBajos).map(([key, prod]) => (
          <li className='productocardbjoestok'   key={key}>
         <div className='conte4dalldeprodto' >
          <h3 className='detlldesdeprodto'  > {prod.Nombre} </h3>
          <h3 className='detlldesdeprodto'  > Cantidad existente: {prod.cantidadExistente} {prod.unidadDeMedida} </h3>
      </div>
         
         <button  className="btngiadecompra" title='Guia de compra' >
<MdShoppingCartCheckout />
         </button>
        
   
          
 
          </li>
        ))}
{whatsappURL && (
  <a href={whatsappURL} target="_blank" rel="noopener noreferrer">
    <button className='btnenviarwsderecuedo'>Enviar WhatsApp de recuerdo</button>
  </a>
)}

      </ul>
:
<p className='sinprodutobajoestok'>No hay productos en bajo stock</p> 
}

     

  

</div>

</section>
   
      </>
  );
};

export default Prodcutoenamrillo;
