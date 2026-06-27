# AGENT.md — Registro de Cambios

## Reglas para agentes

1. **Al iniciar una tarea**, leé este archivo para conocer el historial de cambios recientes, y también leé `develop.md` (o `main.md` si estás en producción).
2. **Al finalizar una tarea**, agregá una entrada al final de **este archivo** Y otra entrada en `develop.md` (o `main.md` según la rama).
3. **Formato obligatorio** de cada entrada (mismos campos en ambos archivos):
   - **Qué:** descripción clara y concreta del cambio
   - **Archivos modificados:** rutas de archivos relevantes
   - **Motivo:** por qué se hizo el cambio
   - **Fecha y hora:** formato ISO 8601
   - **Agente:** nombre o ID del agente que ejecutó el cambio
4. No modifiques ni borres entradas anteriores.
5. Si el cambio es parte de una conversación con un humano, indicá brevemente el contexto.

---

## Registro

### 2026-06-27 10:00 — Configuración inicial del proyecto

- **Qué:** Se creó el monorepo con `backend/` (NestJS 11) y `frontend/` (Angular 18 standalone).
  - Dockerfile.api, Dockerfile.frontend, docker-compose.yml con 6 servicios (api, frontend, postgres, redis, caddy, worker).
  - Prisma schema con 18 modelos y 13 enums, migración inicial aplicada.
  - Caddyfile con proxy reverso, security headers, TLS automático.
  - .env.example con variables de entorno.
  - AppModule con 10 feature modules scaffolded.
  - Health endpoints (/health, /readiness, /liveness).
- **Motivo:** Fundaciones del proyecto MELD — plataforma SaaS de planificación colaborativa file-native.
- **Agente:** Humano (configuración inicial)

### 2026-06-27 13:00 — Corrección de Caddyfile: `try_files` fuera de los handle blocks impedía ruteo al API

- **Qué:** Se movió `root` y `try_files` dentro del bloque `handle` por defecto, y se cambió el path matcher de `path /api/*` a `path_regexp ^/api/` en el Caddyfile.
- **Motivo:** `try_files` se ejecutaba a nivel del site block, antes que los handle blocks, por lo que `/api/v1/health` se reescribía a `/index.html` y la petición nunca llegaba al proxy del API. Además, `path /api/*` solo coincide con un segmento (ej. `/api/health`), no con `/api/v1/health`.
- **Agente:** opencode (deepseek-v4-flash-free)

### 2026-06-27 13:00 — Corrección de versión de Prisma en Docker

- **Qué:** Se cambió `"prisma": "^6.19.3"` y `"@prisma/client": "^6.19.3"` a versiones exactas `"6.19.3"` (sin caret). Se regeneró `package-lock.json` con `npm install`. Se cambió `npm ci` a `npm install --frozen-lockfile` en `Dockerfile.api` para forzar adherencia estricta al lockfile.
- **Motivo:** npm resolvía Prisma v7.8.0 a pesar del rango `^6.19.3` en package.json. La CLI v7 rechaza la sintaxis `url = env("DATABASE_URL")` en el datasource block (requiere `prisma.config.ts`), y el cliente generado es un stub de 2076 bytes que lanza `"@prisma/client did not initialize yet"`. Pin exacto + lockfile resuelve el problema.
- **Agente:** opencode (deepseek-v4-flash-free)

### 2026-06-27 13:30 — Actualización de PROJECT_ROADMAP.md con estado detallado

- **Qué:** Se actualizó `PROJECT_ROADMAP.md` a v1.1.0 agregando marcadores ✅/❌/◐ a cada entregable en todas las fases (0–6), tabla de detalle por componente (backend/frontend/infra), y resumen de avance por fase.
- **Motivo:** El roadmap existente solo listaba entregables sin indicar qué estaba desarrollado y qué no. Se requiere visibilidad clara del progreso para que cualquier agente o humano sepa exactamente el estado actual.
- **Agente:** opencode (deepseek-v4-flash-free)

### 2026-06-27 13:35 — Creación de AGENT.md

- **Qué:** Se creó este archivo `AGENT.md` con reglas de uso y registro de cambios inicial.
- **Motivo:** Solicitud explícita del usuario para que los agentes dejen trazabilidad de cada cambio realizado, con qué, motivo, fecha/hora y agente.
- **Agente:** opencode (deepseek-v4-flash-free)

### 2026-06-27 13:50 — Creación de ramas main y develop en GitHub

- **Qué:** Se creó la rama `develop` desde `main` y se subió a GitHub. Se añadió `main.md` en `main` y `develop.md` en `develop` como bitácoras de cambios. Se commitearon todos los archivos del proyecto MELD a `develop` (backend, frontend, docker, prisma, etc.). Se actualizó `AGENT.md` para referenciar `develop.md`/`main.md`.
- **Archivos modificados:** `main.md` (nuevo en main), `develop.md` (nuevo en develop), `AGENT.md` (actualizado), todos los archivos del proyecto commitados a develop.
- **Motivo:** El usuario solicitó separar producción (main) de desarrollo (develop) con bitácoras específicas para cada rama, y que el proyecto completo esté versionado en develop.
- **Agente:** opencode (deepseek-v4-flash-free)
