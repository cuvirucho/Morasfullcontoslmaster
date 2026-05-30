import React, { useEffect, useState } from "react";
import Heder from "../Recurso/Heder";
import Detallesdecompras from "./Detallesdecompras";
import Foder2 from "../Recurso/Foder2";
const Comprashome = () => {
  const [ifodelusurao, setIfodelusurao] = useState(() => {
    return JSON.parse(localStorage.getItem("datosUsuario")) || [];
  });

  return (
    <>
      <Heder uso="Compras" />
      <Detallesdecompras usurio={ifodelusurao} />

      <Foder2 aydac="Compras" />
    </>
  );
};

export default Comprashome;
