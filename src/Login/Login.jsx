import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../Firebase";
import { Eye, EyeClosed } from "lucide-react";
import Footer from "../Recurso/Footer";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate("/home");
    } catch (err) {
      setError("Credenciales incorrectas o error en el servidor");
    }
  };

  return (
    <section className="cotefullogin"   >
   
<img className="imglogin" src="https://res.cloudinary.com/db8e98ggo/image/upload/v1731167405/Que_esperas_._938_x_781_px_1_d7l8lq.png" alt="Logo" />


    <div className="cottuloo">|
      <h2  className="titlogin" >Bienvenido</h2>
      <h2  className="titlogin2" >Controla tu moritas</h2>
    </div>
     
      <form className="coteformu"   onSubmit={handleLogin}>
        <input
        className="imput"
          type="email"
          placeholder="Correo electrónico"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="coteinputcotraseña">
          <input
            className="imput"
            type={showPassword ? "text" : "password"}
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="botonver"
          >
            {showPassword ?  <Eye color="#5f02b6" />  :  <EyeClosed  color="#5f02b6" />  }
          </button>
        </div>

        <button  className="btngo"  type="submit">Entrar</button>
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>
   

   <Footer/>
    </section>
  );
}

export default Login;
