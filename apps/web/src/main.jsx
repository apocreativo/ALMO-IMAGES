import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import localforage from "localforage";

localforage.config({ name: "ALMO-Gallery", storeName: "images" });

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const STYLES = ["Realista", "Cartoon", "Artístico", "Sci-Fi", "Dreamy"];

function App(){
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Realista");
  const [count, setCount] = useState(2);
  const [busy, setBusy] = useState(false);
  const [images, setImages] = useState([]);
  const fileRef = useRef();

  useEffect(() => {
    (async ()=>{
      const keys = await localforage.keys();
      const items = await Promise.all(keys.map(k => localforage.getItem(k)));
      setImages(items.sort((a,b)=> b.ts - a.ts));
    })();
  },[]);

  async function addToGallery(list){
    const enriched = list.map(img => ({
      id: img.id, ts: Date.now(), mime: img.mime, b64: img.b64
    }));
    await Promise.all(enriched.map(item => localforage.setItem(item.id, item)));
    setImages(prev => [...enriched, ...prev]);
  }

  async function onGenerate(){
    setBusy(true);
    try{
      const res = await fetch(`${API_URL}/api/generate`,{
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        body: JSON.stringify({ prompt, style, aspectRatio:"9:16", count })
      });
      const data = await res.json();
      if(!data.ok) throw new Error(data.error || "Fallo");
      await addToGallery(data.images);
    }catch(e){
      alert("Error: "+e.message);
    }finally{
      setBusy(false);
    }
  }

  async function onCustomize(){
    const files = fileRef.current?.files;
    if(!files?.length){ alert("Sube al menos una imagen referencial"); return; }
    const fd = new FormData();
    [...files].forEach(f => fd.append("refs", f));
    fd.append("prompt", prompt); fd.append("style", style);
    const res = await fetch(`${API_URL}/api/customize`, { method:"POST", body: fd });
    const data = await res.json();
    if(!data.ok) alert("Error: "+(data.error || "Fallo al personalizar"));
    else alert("Referencias subidas ✅ (activa Vertex AI Imagen Editing para usarlas).");
  }

  function download(img){
    const a = document.createElement("a");
    a.href = `data:${img.mime};base64,${img.b64}`;
    a.download = `almo_${img.id}.png`;
    a.click();
  }
  async function remove(img){
    await localforage.removeItem(img.id);
    setImages(prev => prev.filter(i => i.id !== img.id));
  }

  return (
    <>
      <header className="panel">
        <h1>AL&MO Creador de imágenes</h1>
        <div style={{opacity:.7,fontSize:12}}>Formato por defecto: <b>9:16 vertical</b></div>
      </header>

      <section className="panel">
        <label>Descripción</label>
        <textarea placeholder="Describe la imagen que quieres…"
          value={prompt} onChange={e=>setPrompt(e.target.value)} />

        <div style={{marginTop:10}}>
          <label>Estilo</label>
          <div className="styles">
            {STYLES.map(s =>
              <button key={s}
                onClick={()=>setStyle(s)}
                className={style===s ? "active":""}>{s}</button>
            )}
          </div>
        </div>

        <div className="row" style={{marginTop:10}}>
          <input type="file" ref={fileRef} multiple accept="image/*" />
        </div>

        <div className="row" style={{marginTop:10}}>
          <label>Cantidad</label>
          <input type="number" min="1" max="4" value={count}
            onChange={e=>setCount(Number(e.target.value))} style={{width:80}}/>
          <button onClick={()=>setCount(2)} style={{borderRadius:8,padding:"8px 10px"}}>x2</button>
          <button onClick={()=>setCount(4)} style={{borderRadius:8,padding:"8px 10px"}}>x4</button>
        </div>

        <div className="actions" style={{marginTop:10}}>
          <button disabled={busy} onClick={onGenerate}>{busy?"Generando…":"Generar (Imagen)"}</button>
          <button onClick={onCustomize}>Usar referencias (fase 2)</button>
        </div>
      </section>

      <section className="panel">
        <h3 style={{marginTop:0}}>Galería</h3>
        <div className="gallery">
          {images.map(img =>
            <div className="card" key={img.id}>
              <img src={`data:${img.mime};base64,${img.b64}`} alt="" />
              <div className="ops">
                <button onClick={()=>download(img)}>Descargar</button>
                <button onClick={()=>remove(img)}>Borrar</button>
              </div>
            </div>
          )}
        </div>
      </section>

      <footer>Hecho con la API de Google (Imagen). Galería local (IndexedDB).</footer>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
