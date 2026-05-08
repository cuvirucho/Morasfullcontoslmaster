import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

function DropdownMenu({ onLogout }) {
  const [abierto, setAbierto] = useState(false);
  const menuRef = useRef();

  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const cerrarSesion = async () => {
    await logout();
    localStorage.clear();
    navigate("/");
  };

  // Función para sincronizar con base de datos (borra localStorage)
  const sincronizarConBD = () => {
    localStorage.clear();
    window.location.reload();
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setAbierto(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="dropdown" ref={menuRef}>
      <button className="dropdown-toggle" onClick={() => setAbierto(!abierto)}>
        ☰ Menú
      </button>

      {abierto && (
        <ul className="dropdown-menu">
          <li>
            <Link className="goto" to="/home" onClick={() => setAbierto(false)}>
              Home
            </Link>
          </li>

          <li>
            <Link
              className="goto"
              to="/bodega"
              onClick={() => setAbierto(false)}
            >
              Bodega
            </Link>
          </li>
          <li>
            <Link
              className="goto"
              to="/Controlodega"
              onClick={() => setAbierto(false)}
            >
              Control diario bodega
            </Link>
          </li>

          <li>
            <Link
              className="goto"
              to="/compras"
              onClick={() => setAbierto(false)}
            >
              Compras
            </Link>
          </li>
          <li>
            <Link className="goto" to="/menu" onClick={() => setAbierto(false)}>
              Menu
            </Link>
          </li>

          <li>
            <button className="goto2" onClick={cerrarSesion}>
              Cerrar sesión
            </button>
          </li>

          <li>
            <button className="goto2" onClick={sincronizarConBD}>
              Sincronizar con BD
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

export default DropdownMenu;
