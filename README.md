# DevLabGH Reels Engine (FFmpeg + Remotion)

API de renderizado de Reels y Motion Graphics para automatizaciones con **n8n** desplegada en **Coolify**.

## Endpoints

- `GET /health` — Healthcheck público (verifica FFmpeg y bundle de Remotion).
- `POST /ffmpeg/extract-audio` — Extrae audio `.mp3` ligero (16kHz mono) para transcripción con Whisper.
- `POST /ffmpeg/clip` — Recorta un fragmento, adapta a vertical `9:16` (`1080×1920`), opcionalmente elimina silencios y normaliza el audio.
- `POST /render/reel` — Renderiza un Reel con **Remotion** (`PsychologyReel`), aceptando `async: true` para renderizado en segundo plano sin timeouts de proxy.
- `GET /jobs/:id` — Consulta el estado de un renderizado asíncrono (`rendering`, `done`, `failed`).
- `GET /outputs/:file` — Descarga archivos generados (limpieza automática cada 24 horas).

## Autenticación

Todos los endpoints excepto `/health` y `/outputs/:file` requieren el header:

```http
X-API-Key: <API_KEY>
```

## Variables de entorno

| Variable | Descripción |
| :--- | :--- |
| `API_KEY` | Clave secreta para proteger los endpoints |
| `PUBLIC_URL` | URL pública base (ej. `https://reels-engine.devlabgh.com`) |
| `PORT` | Puerto HTTP (por defecto `3000`) |

## Estructura

- `src/server.js` — Servidor Express (FFmpeg + Remotion renderer + cola en memoria).
- `src/remotion/PsychologyReel.jsx` — Composición principal (`HookCard`, `callout`, `tip_list`, `comparison`, `broll_image`, `broll_video`, `SubtitleBar`).
- `src/remotion/Root.jsx` — Registro de composiciones y duración dinámica.
- `Dockerfile` — Imagen Node 22 + FFmpeg + Chromium Headless Shell para Coolify.
