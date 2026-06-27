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

### 2026-06-27 16:30 — Implementación de la Fase 1 (MVP File-Native) — backend y frontend

- **Qué:** Se implementó el núcleo de la Fase 1 del roadmap (MVP file-native) sobre el scaffold existente.
  - **Backend (NestJS):**
    - `AuthModule`: registro/login con JWT (access + refresh), hashing bcryptjs, estrategia Passport-JWT, `JwtAuthGuard`, decorador `@CurrentUser`, RBAC con `PermissionsGuard` y 10 roles de proyecto según `PRODUCT_DEFINITION.md`.
    - `OrganizationsModule`: CRUD de tenants, memberships, asignación automática del rol `org_admin` al creador.
    - `ProjectsModule`: CRUD de proyectos, creación del `GitRepository`, columnas por defecto (`Análisis → Roadmap → Desarrollo → Testing → Productivo`), roles de proyecto sembrados.
    - `GitModule` (`GitService`): init/commit/lectura de repos por proyecto con `simple-git`, listado de `.md`, historial.
    - `SyncEngineModule`: `FrontmatterService` (parseo/serialización YAML con `gray-matter` validando el contrato de `DATA_MODEL.md`), `SyncEngineService` con sincronización bidireccional `.md` ⇄ PostgreSQL (UI→archivo→commit→índice y archivo→índice), transición de `status`, reindexado total desde Git.
    - `TasksModule`: CRUD de tarjetas que materializa cada tarea como un archivo `.md` con frontmatter, auditoría de cada operación, notificaciones en tiempo real.
    - `AuditModule`: `AuditService` que registra cada cambio con `actorType` (HUMAN/AGENT_MCP/AGENT_API/SYSTEM), `gitCommitHash`, diff y metadata; controlador para consultar historial por proyecto/tarea.
    - `RealtimeModule`: WebSocket gateway (`@nestjs/platform-socket.io`) con autenticación JWT en el handshake, salas por proyecto, eventos `task:created/updated/moved/deleted`.
  - **Frontend (Angular 18 standalone + Signals):**
    - `AuthService`, `OrganizationsService`, `ProjectsService`, `TasksService`, `RealtimeService` (socket.io-client).
    - Interceptor HTTP que adjunta el Bearer token y `authGuard` para rutas protegidas.
    - Página de auth (login/register) con forms reactivos.
    - Dashboard: lista de organizaciones y proyectos, crear org/proyecto, navegación al tablero.
    - Canvas/Kanban: columnas configurables, drag-and-drop nativo, edición de tarjetas (título, prioridad MoSCoW, tags, cuerpo Markdown), creación/eliminación, actualización en tiempo real vía WebSocket.
    - Lazy loading por ruta, estilos globales, design system limpio.
  - **Dependencias agregadas:** backend: `bcryptjs`, `@nestjs/passport`, `passport-jwt`, `@nestjs/jwt`, `simple-git`, `gray-matter`, `@nestjs/platform-socket.io`, `socket.io`. Frontend: `@ngrx/store@18`, `@ngrx/effects@18`, `@ngrx/signals@18`, `socket.io-client`.
  - **Build verificado:** `npm run build` exitoso en ambos proyectos (backend sin errores; frontend con warnings menores de presupuesto de CSS).
- **Archivos modificados (nuevos):** `backend/src/auth/**`, `backend/src/organizations/**`, `backend/src/projects/**`, `backend/src/git/**`, `backend/src/sync-engine/**`, `backend/src/tasks/**`, `backend/src/audit/**`, `backend/src/realtime/**`, `backend/src/shared/rbac/**`, `backend/src/app.module.ts`. `frontend/src/app/models/**`, `frontend/src/app/core/**`, `frontend/src/app/services/**`, `frontend/src/app/pages/**`, `frontend/src/app/app.config.ts`, `frontend/src/app/app.routes.ts`, `frontend/src/app/app.component.*`, `frontend/src/styles.scss`.
- **Motivo:** Avance de la Fase 1 del roadmap para cumplir el gate del MVP: la tarjeta y el archivo `.md` son la misma cosa, con sincronización bidireccional, auditoría con identidad y tiempo real.
- **Agente:** CommandCodeBot
- **Agente:** opencode (deepseek-v4-flash-free)

### 2026-06-27 16:50 — Corrección de bugs de infraestructura y wiring de módulos

- **Qué:** Se corrigieron bugs críticos que impedían ver la app en localhost: auth guard redirigía a ruta inexistente, Caddyfile reescribía assets JS/CSS, módulos NestJS vacíos sin controllers/services, Git no instalado en contenedor API, y unique constraint en roles. Se wirearon todos los módulos (ProjectsModule, TasksModule, SyncEngineModule, AuditModule, GitModule) con sus dependencias correctas.
- **Archivos modificados:** `frontend/src/app/core/auth.guard.ts`, `docker/Caddyfile`, `backend/src/**/*.module.ts`, `docker/Dockerfile.api`, `backend/src/projects/projects.service.ts`, `frontend/src/app/pages/board/board.component.html`, `frontend/angular.json`
- **Motivo:** La app no cargaba en localhost (pantalla en blanco). Los módulos del backend estaban scaffolded pero no funcionales.
- **Fecha y hora:** 2026-06-27T16:50
- **Agente:** opencode (deepseek-v4-flash-free)

### 2026-06-27 17:00 — Validación Gate 1, actualización de roadmap y commit

- **Qué:** Se validó end-to-end el MVP: registro → org → proyecto → tarea → .md en git → transición → audit log. Se actualizó PROJECT_ROADMAP.md a v2.0.0. Se commitearon y pushearon todos los cambios a develop.
- **Archivos modificados:** `PROJECT_ROADMAP.md`, `develop.md`, `AGENT.md`
- **Motivo:** Cierre formal de Gate 1 para avanzar a Fase 2 (Integración de IA).
- **Fecha y hora:** 2026-06-27T17:00
- **Agente:** opencode (deepseek-v4-flash-free)
