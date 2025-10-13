import React from 'react'
import DropdownMenu from '../Recurso/Menudespel'
const Heder = ({uso}) => {
  return (
    <header className='contefulheder'  >

<article   className="cotedata">
  <img className="imgheder" src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731167405/Que_esperas_._938_x_781_px_1_d7l8lq.png" alt="Logo" />
  <div className="cobienvenida">
   
    <h2 className="tithede">Bienvenido  {uso}</h2>
  </div>
</article>


<DropdownMenu    />
</header>
  )
}

export default Heder
