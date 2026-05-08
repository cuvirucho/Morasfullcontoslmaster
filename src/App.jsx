import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";

import Login from "./Login/Login";
import Pantallaprincipla from "./Home/Pantallaprincipla";
import { AuthProvider } from "./AuthContext";
import RutaPrivada from "./Recurso/Rutapriva";
import Bodegahome from "./Bodega/Bodegahome";
import Comprashome from "./Compras/Comprashome";
import Menuhome from "./Menu/Menuhome";
import Controlodega from "./Bodega/Controlodega";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route
            path="/bodega"
            element={
              <RutaPrivada>
                {" "}
                <Bodegahome />{" "}
              </RutaPrivada>
            }
          />
          <Route
            path="/compras"
            element={
              <RutaPrivada>
                {" "}
                <Comprashome />{" "}
              </RutaPrivada>
            }
          />
          <Route path="/menu" element={<Menuhome />} />
          <Route path="/Controlodega" element={<Controlodega />} />

          <Route
            path="/home"
            element={
              <RutaPrivada>
                {" "}
                <Pantallaprincipla />{" "}
              </RutaPrivada>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
