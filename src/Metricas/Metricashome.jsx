import { Ventasdiarias } from "./Ventasdiarias";
import Ventassemanels from "./Ventassemanels";
import HistorialVentas from "./HistorialVentas";

const Metricashome = ({ ventasenlocal }) => {
  return (
    <section>
      <Ventasdiarias ventasenlocal={ventasenlocal} />

      <Ventassemanels ventasenlocal={ventasenlocal} />

      <HistorialVentas ventasenlocal={ventasenlocal} />
    </section>
  );
};

export default Metricashome;
