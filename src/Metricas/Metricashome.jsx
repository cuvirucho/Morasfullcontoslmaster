import { format, subMonths } from "date-fns";
import { Ventasdiarias } from "./Ventasdiarias";
import Ventassemanels from "./Ventassemanels";
import HistorialVentas from "./HistorialVentas";
import Fujocaja from "./Fujocaja";

const Metricashome = ({
  ventasenlocal,
  asegurarVentasDesde,
  cargadoDesde,
  cargandoVentas,
}) => {
  return (
    <section>
      {cargadoDesde && (
        <div
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            justifyContent: "center",
            flexWrap: "wrap",
            padding: "8px 16px",
            color: "#555",
            fontSize: "0.9rem",
          }}
        >
          <span>
            Mostrando ventas desde {format(cargadoDesde, "dd/MM/yyyy")}
            {cargandoVentas && " · Cargando…"}
          </span>
          <button
            disabled={cargandoVentas}
            onClick={() => asegurarVentasDesde(subMonths(cargadoDesde, 3))}
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: "#8a2be2",
              color: "#fff",
              cursor: cargandoVentas ? "wait" : "pointer",
              opacity: cargandoVentas ? 0.6 : 1,
            }}
          >
            Cargar 3 meses más
          </button>
        </div>
      )}

      <Ventasdiarias ventasenlocal={ventasenlocal} />

      <Ventassemanels
        ventasenlocal={ventasenlocal}
        asegurarVentasDesde={asegurarVentasDesde}
      />
      <Fujocaja
        ventasenlocal={ventasenlocal}
        asegurarVentasDesde={asegurarVentasDesde}
      />
      <HistorialVentas
        ventasenlocal={ventasenlocal}
        asegurarVentasDesde={asegurarVentasDesde}
      />
    </section>
  );
};

export default Metricashome;
