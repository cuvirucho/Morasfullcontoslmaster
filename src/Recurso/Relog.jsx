import React, { useEffect, useState } from 'react';

function Reloj({ mesdetrabajo }) {
  const [horaActual, setHoraActual] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setHoraActual(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Ejecutar la función `mesdetrabajo` SOLO cuando cambia el mes
  useEffect(() => {
    const mes = horaActual.toLocaleDateString('es-ES', {
      month: 'long',
    });
    mesdetrabajo?.(mes); // usa el operador opcional en caso de que no se pase la prop
  }, [horaActual, mesdetrabajo]);

  const fecha = horaActual.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const hora = horaActual.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <h2 className="tithede">
      {fecha} {hora}
    </h2>
  );
}

export default Reloj;
