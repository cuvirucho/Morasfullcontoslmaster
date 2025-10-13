import React from 'react'

const Extractordeestasidricasdecompras = (data) => {
  const resumen = {};

  data.forEach(item => {
      const nombre = item.nombre || "desconocido";
      const unidadDeMedida = item.unidadDeMedida || "desconocido";
    const cantidadMaxima = parseInt(item.cantidadMaxima) || 0;
    
    if (!resumen[nombre]) {
      resumen[nombre] = {
        nombre,
        frecuencia: 0,
        cantidadMaximaTotal: 0,
        unidadDeMedida: unidadDeMedida
      };
    }

    resumen[nombre].frecuencia += 1;
    resumen[nombre].cantidadMaximaTotal += cantidadMaxima;

  });

  // Convertimos el objeto en un array para usarlo en tablas y gráficos
  return Object.values(resumen);
}

export default Extractordeestasidricasdecompras











