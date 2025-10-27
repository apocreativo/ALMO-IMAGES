import express from "express";
import cors from "cors";
import multer from "multer";
import "dotenv/config";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const upload = multer({ storage: multer.memoryStorage() });

const GOOGLE_IMAGES_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/imagegeneration:generate";

const ASPECT_MAP = {
  "9:16": "ASPECT_RATIO_9_16",
  "16:9": "ASPECT_RATIO_16_9",
  "1:1": "ASPECT_RATIO_1_1",
  "3:4": "ASPECT_RATIO_3_4",
  "4:3": "ASPECT_RATIO_4_3",
};

// --- estilos a tags de prompt ---
function styleTag(style) {
  const map = {
    realista: "photorealistic, 4k, hdr, studio lighting",
    cartoon: "cartoon, cel shaded, clean outlines, flat shading",
    "artístico": "digital art, painterly, textured brush strokes",
    "sci-fi": "futuristic, sci-fi, high tech details, volumetric lighting",
    dreamy: "dreamy, soft focus, pastel tones, bokeh, ethereal",
  };
  const key = String(style || "").toLowerCase();
  return map[key] || "";
}

// --- llamada REST robusta ---
async function generateWithGoogle({ prompt, aspectRatio = "9:16", numberOfImages = 2 }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("Falta GEMINI_API_KEY");

  // Mapear a enum si aplica
  const ar = ASPECT_MAP[aspectRatio] || aspectRatio;

  const body = {
    prompt: { text: prompt },
    imageConfig: {
      numberOfImages: Math.min(Math.max(Number(numberOfImages) || 1, 1), 4),
      aspectRatio: ar, // acepta "ASPECT_RATIO_9_16" o, en algunos entornos, "9:16"
      // opcional: imageMimeType: "image/png"
    },
  };

  const url = `${GOOGLE_IMAGES_ENDPOINT}?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  if (!res.ok) {
    console.error("Google API error:", res.status, text); // 👈 veremos el error exacto en los logs de Vercel
    throw new Error(`Google API error: ${res.status}`);
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    console.error("JSON parse error:", text);
    throw new Error("Respuesta inválida del proveedor");
  }

  // Normalizar posibles formas de respuesta
  const rawImages = data?.images || data?.generatedImages || [];
  const out = rawImages.map((img, i) => {
    const b64 =
      img?.b64 ||
      img?.image?.imageBytes ||
      img?.content ||
      img?.imageBytes ||
      "";
    return {
      id: crypto.randomUUID(),
      idx: i,
      mime: "image/png",
      b64,
    };
  });

  if (!out.length) throw new Error("Proveedor no devolvió imágenes");
  return out;
}

app.post("/api/generate", async (req, res) => {
  try {
    const { prompt, style, aspectRatio = "9:16", count = 2 } = req.body || {};
    if (!prompt || !String(prompt).trim()) throw new Error("Falta 'prompt'");
    const fullPrompt = [prompt, styleTag(style)].filter(Boolean).join(", ");

    const images = await generateWithGoogle({
      prompt: fullPrompt,
      aspectRatio,
      numberOfImages: count,
    });

    res.json({ ok: true, images });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, error: e?.message || "Error generando imágenes" });
  }
});

// Subida de referencias (placeholder Vertex)
app.post("/api/customize", upload.array("refs", 6), async (req, res) => {
  try {
    const refs = (req.files || []).map((f) => ({
      filename: f.originalname,
      size: f.size,
      mimetype: f.mimetype,
    }));
    res.json({
      ok: true,
      message: "Referencias recibidas (integra Vertex AI Imagen Editing aquí).",
      refs,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e?.message || "Error subiendo referencias" });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, () => console.log("AL&MO API on :" + port));
