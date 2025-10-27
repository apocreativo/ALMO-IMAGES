import express from "express";
import cors from "cors";
import multer from "multer";
import 'dotenv/config';

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const upload = multer({ storage: multer.memoryStorage() });

const GOOGLE_IMAGES_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models/imagegeneration:generate";

// Helper: call Google Image Generation API (AI Studio)
async function generateWithGoogle({ prompt, aspectRatio="9:16", numberOfImages=2 }){
  const apiKey = process.env.GEMINI_API_KEY;
  if(!apiKey) throw new Error("Falta GEMINI_API_KEY");

  const body = {
    prompt: { text: prompt },
    imageConfig: {
      numberOfImages: Math.min(Math.max(numberOfImages,1),4),
      aspectRatio
    }
  };

  const url = `${GOOGLE_IMAGES_ENDPOINT}?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  if(!res.ok){
    const errText = await res.text();
    throw new Error(`Google API error: ${res.status} ${errText}`);
  }
  const data = await res.json();
  // Expected structure: data.images[i].b64
  const out = (data?.images ?? []).map((img, i) => ({
    id: crypto.randomUUID(),
    idx: i,
    mime: "image/png",
    b64: img.b64 || img?.content || img?.imageBytes || ""
  }));
  return out;
}

// Map simple style -> prompt tag
function styleTag(style){
  const map = {
    "realista": "photorealistic, 4k, hdr, studio lighting",
    "cartoon": "cartoon, cel shaded, clean outlines, flat shading",
    "artístico": "digital art, painterly, textured brush strokes",
    "sci-fi": "futuristic, sci-fi, high tech details, volumetric lighting",
    "dreamy": "dreamy, soft focus, pastel tones, bokeh, ethereal"
  };
  const key = String(style||"").toLowerCase();
  return map[key] || "";
}

app.post("/api/generate", async (req, res) => {
  try{
    const { prompt, style, aspectRatio="9:16", count=2 } = req.body || {};
    if(!prompt || !String(prompt).trim()) throw new Error("Falta 'prompt'");
    const sTag = styleTag(style);
    const fullPrompt = [prompt, sTag].filter(Boolean).join(", ");

    const images = await generateWithGoogle({
      prompt: fullPrompt,
      aspectRatio,
      numberOfImages: count
    });

    res.json({ ok:true, images });
  }catch(e){
    console.error(e);
    res.status(500).json({ ok:false, error: e?.message || "Error generando imágenes" });
  }
});

// References upload (Phase 2 - Vertex AI editing/customization placeholder)
app.post("/api/customize", upload.array("refs", 6), async (req, res) => {
  try{
    const refs = (req.files||[]).map(f => ({
      filename: f.originalname, size: f.size, mimetype: f.mimetype
    }));
    res.json({ ok:true, message:"Referencias recibidas (integra Vertex AI Imagen Editing aquí).", refs });
  }catch(e){
    res.status(500).json({ ok:false, error: e?.message || "Error subiendo referencias" });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log("AL&MO API on :"+port));
