import { Ventasdiarias } from "./Ventasdiarias";
import Ventassemanels from "./Ventassemanels";
import HistorialVentas from "./HistorialVentas";
import Fujocaja from "./Fujocaja";

const Metricashome = ({ ventasenlocal }) => {
  return (
    <section>
      <Ventasdiarias ventasenlocal={ventasenlocal} />

      <Ventassemanels ventasenlocal={ventasenlocal} />
      <Fujocaja ventasenlocal={ventasenlocal} />
      <HistorialVentas ventasenlocal={ventasenlocal} />
    </section>
  );
};

export default Metricashome;
