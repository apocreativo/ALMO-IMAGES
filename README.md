# AL&MO Creador de imágenes

MVP completo para generar imágenes con la API de Google (Imagen). Frontend React (Vite) en 9:16, backend Express.

## Dev rápido

```bash
# 1) Instalar dependencias
npm i

# 2) Instalar dependencias de cada app
cd apps/web && npm i && cd ../api && npm i && cd ../..

# 3) Arrancar ambos (dos terminales)
npm run dev:web
npm run dev:api
```

- Frontend: http://localhost:5173  
- Backend:  http://localhost:3001

## Variables de entorno (backend)
Crea un archivo `.env` en `apps/api` con:
```
GEMINI_API_KEY=TU_CLAVE_DE_GOOGLE_AI_STUDIO
```

## Deploy en Vercel

```bash
npm i -g vercel
vercel
vercel --prod
```
En *Project Settings → Environment Variables* agrega `GEMINI_API_KEY` con el mismo valor.

## Notas
- Endpoint principal: `POST /api/generate` → genera imágenes 9:16 (1–4).
- Endpoint referencias (fase 2): `POST /api/customize` con `FormData` (`refs[]`) – listo para integrar Vertex AI Imagen Editing.
