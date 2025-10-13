// src/EstadisticasConGraficos.js
import React from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer
} from "recharts";
import Extractordeestasidricasdecompras from "./Extractordeestasidricasdecompras";


// Detectar si es móvil (ancho de pantalla menor a 600px)
const isMobile = window.innerWidth < 600;
//fin de la detección de móvil

/* Generador de colores */
const generarColorHSL = (index) => {
  const hueBase = [270, 280, 260, 250, 290, 300];
  const hue = hueBase[index % hueBase.length] + (index * 2);
  return `hsl(${hue % 360}, 40%, ${35 + (index * 5) % 20}%)`;
};

/* Iniciales si nombre es largo */
const obtenerIniciales = (nombre) => {
  const palabras = nombre.split(" ");
  return palabras.map(p => p[0].toUpperCase()).join("");
};

/* Tooltip personalizado con cálculo de porcentaje */
const renderTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const { nombre, frecuencia, totalFrecuenciaGlobal } = payload[0].payload;
    const porcentaje = ((frecuencia / totalFrecuenciaGlobal) * 100).toFixed(0);

    return (
      <div style={{ background: "#fff", padding: "10px", border: "1px solid  #5f02b6" ,     borderRadius: '8px'}}>
        <p><strong>{nombre}</strong></p>
        <p>Frecuencia: {frecuencia}</p>
        <p>Porcentaje: {porcentaje}%</p>
      </div>
    );
  }
  return null;
};

/* Etiqueta personalizada para pastel */
const renderCustomLabel = ({
  cx,
  cy,
  midAngle,
  outerRadius,
  percent,
  payload
}) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 20;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  const texto = `${payload.etiqueta} (${(percent * 100).toFixed(0)}%)`;
  const textoCorto = texto.length > 10 ? texto.slice(0, 16) + "…" : texto;

  return (
    <text
      x={x}
      y={y}
      fill="#333"
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      fontSize={12}
      style={{ whiteSpace: "nowrap" }}
    >
      {textoCorto}
    </text>
  );
};

const EstadisticasConGraficos = ({ data }) => {
  const baseStats = Extractordeestasidricasdecompras(data);

  // Calcular total de frecuencia
  const totalFrecuencia = baseStats.reduce((sum, item) => sum + item.frecuencia, 0);

  // Agregar etiquetas y el total global a cada item
  const estadisticas = baseStats
    .map(item => ({
      ...item,
      etiqueta: item.nombre.length > 10 ? obtenerIniciales(item.nombre) : item.nombre,
      totalFrecuenciaGlobal: totalFrecuencia
    }))
    .sort((a, b) => b.frecuencia - a.frecuencia);

  return (
    <>
      <h2  className="titulos2"  >📊 Estadísticas de Compras</h2>
 
      <section className="estadisticascontainer" style={{ maxWidth: '100%', overflow: 'hidden' }}>
        {/* Tabla */}
        <table
          className="estadisticas-table"
          border="1"
          cellPadding="5"
          style={{ borderCollapse: "collapse" }}
        >
          <thead>
            <tr>
              <th>Producto</th>
              <th>Ordenes realizadas</th>
              <th>Cantidad pedida Total</th>
            </tr>
          </thead>
          <tbody>
            {estadisticas.map(item => (
              <tr key={item.nombre}>
                <td>{item.nombre}</td>
                <td>{item.frecuencia}</td>
                <td>{item.cantidadMaximaTotal} {item.unidadDeMedida}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Gráfico pastel */}
        <div className="containerpaste">
          <ResponsiveContainer width="100%" height={450}>
            <PieChart>
              <Pie
                data={estadisticas}
                dataKey="frecuencia"
                nameKey="etiqueta"
                cx="50%"
                cy="50%"
                outerRadius={150}
                innerRadius={100}
                      paddingAngle={3}
          label={isMobile ? false : renderCustomLabel} // Desactivar etiquetas en móviles
        labelLine={!isMobile}
              >
                {estadisticas.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={generarColorHSL(index)}  style={{ outline: "none" }}    />
                ))}
              </Pie>
              <Tooltip    content={renderTooltip} />
            
              <Legend   wrapperStyle={{
    fontSize: '1.2rem',
    color: '#444',
    marginTop: '20px',
    textAlign: 'center',
     backgroundColor: 'rgba(193, 194, 206, 0.94)   ',
     borderRadius: '8px',
  }} />
          
          
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  );
};

export default EstadisticasConGraficos;