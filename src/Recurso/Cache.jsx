import { getDoc, getDocs, DocumentReference } from "firebase/firestore";

export const obtenerDocConCache = async (clave, ref, setState, expira ) => {
  const ahora = new Date().getTime();
  const cache = localStorage.getItem(clave);

  if (cache && expira) {
    setState(JSON.parse(cache));
   console.log("Desde cache:", clave);
  } else {
 
    let data = null;

    if (ref instanceof DocumentReference) {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        data = snap.data();
      }
    } else {
      const snap = await getDocs(ref);
      data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    }

    if (data) {
      setState(data);
      localStorage.setItem(clave, JSON.stringify(data));
     
    } else {
      setState(null);
      localStorage.removeItem(clave);
      
    }
  }
};
