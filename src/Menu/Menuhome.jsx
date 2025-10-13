import React, { useState } from 'react'
import Heder from '../Recurso/Heder'
import Creadordemenu from './Creadordemenu';
import Foder2 from '../Recurso/Foder2';

const Menuhome = () => {
  
    const [datosUsuario, setDatosUsuario] = useState(() => {
      return JSON.parse(localStorage.getItem('bodegausuario')) || [];
    });
  
  
  const [ifodelusurao, setIfodelusurao] = useState(() => {
      return JSON.parse(localStorage.getItem('datosUsuario')) || [];
    });
  
  
  

  
    return (

<>

 <Heder uso="Creacion de menu" />


<Creadordemenu   bodega={datosUsuario[0]}  />

<Foder2/>

</>
  )
}

export default Menuhome