import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";


function RutaPrivada({ children }) {
  const { user } = useAuth();

  return user ? children : <Navigate to="/" />;
}

export default RutaPrivada;
