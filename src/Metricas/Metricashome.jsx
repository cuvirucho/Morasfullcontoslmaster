import { Ventasdiarias } from "./Ventasdiarias";
import Ventassemanels from "./Ventassemanels";


const Metricashome = ({ ventasenlocal }) => {
 
  return (
    <section >

      <Ventasdiarias   ventasenlocal={ventasenlocal}  />

      <Ventassemanels ventasenlocal={ventasenlocal} />

    </section>
  );
}

export default Metricashome;
