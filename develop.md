# develop.md — Bitácora de Desarrollo

## Reglas para agentes

1. **develop** es la rama de desarrollo activo. Todo el trabajo se hace aquí.
2. Cada agente (humano o IA) **debe agregar una entrada** en este archivo al completar una tarea o cambio significativo.
3. Las entradas describen **cambios atómicos**: una feature, un fix, una refactorización. No se acumulan cambios sin documentar.
4. Antes de empezar una tarea, leer las últimas entradas para entender el estado actual.
5. No borrar ni modificar entradas anteriores.

## Formato obligatorio de cada entrada

```
### YYYY-MM-DD HH:MM — Título breve

- **Qué:** [descripción concreta del cambio]
- **Archivos modificados:** [rutas de archivos relevantes]
- **Motivo:** [por qué se hizo]
- **Agente:** [nombre o ID del agente]
- **Instrucciones para otros agentes:** [si hay pasos necesarios después de este cambio, ej: "ejecutar npm install", "correr migración", etc.]
```

Cada entrada **debe incluir estos 5 campos**. Sin excepción.

---

## Bitácora

### 2026-06-27 13:50 — Creación de ramas main y develop en GitHub

- **Qué:** Se creó la rama `develop` desde `main` y se subió a GitHub. Se añadió `main.md` en `main` y `develop.md` en `develop` como bitácoras de cambios. Se commitearon todos los archivos del proyecto MELD a `develop` (backend, frontend, docker, prisma, etc.).
- **Archivos modificados:** `develop.md`, `AGENT.md`, y todos los archivos del proyecto en el commit inicial a develop.
- **Motivo:** El usuario solicitó separar producción (main) de desarrollo (develop) con bitácoras específicas para cada rama, y que el proyecto completo esté versionado en develop.
- **Agente:** opencode (deepseek-v4-flash-free)
- **Instrucciones:** Trabajar siempre en `develop`. Hacer merge a `main` solo cuando un checkpoint gate esté validado.

### 2026-06-27 16:50 — Corrección de bugs de infraestructura y wiring de módulos Fase 1

- **Qué:** Se corrigieron múltiples bugs que impedían el funcionamiento de la app en localhost:
  - **Bug 1:** `auth.guard.ts` redirigía a `/auth/login` (ruta inexistente) → cambiado a `/auth`.
  - **Bug 2:** `Caddyfile` con `try_files {path} /index.html` reescribía todas las requests de JS/CSS a `/index.html` antes de proxy al Angular dev server → eliminado `try_files` del handle block.
  - **Bug 3:** Módulos de NestJS vacíos (ProjectsModule, TasksModule, SyncEngineModule, AuditModule, GitModule) sin controllers/providers/exports → se wirearon todos con sus dependencias.
  - **Bug 4:** Git no instalado en container API (`spawn git ENOENT`) → agregado `git openssh` al `Dockerfile.api`.
  - **Bug 5:** Creación de proyecto fallaba por unique constraint en roles → cambiado a `createMany` con `skipDuplicates: true`.
  - Se eliminó `?? []` innecesario en template board (NG8102 warning).
  - Se aumentó budget de CSS en `angular.json` para evitar warnings de build.
- **Archivos modificados:** `frontend/src/app/core/auth.guard.ts`, `docker/Caddyfile`, `backend/src/projects/projects.module.ts`, `backend/src/tasks/tasks.module.ts`, `backend/src/sync-engine/sync-engine.module.ts`, `backend/src/audit/audit.module.ts`, `backend/src/git/git.module.ts`, `docker/Dockerfile.api`, `backend/src/projects/projects.service.ts`, `frontend/src/app/pages/board/board.component.html`, `frontend/angular.json`
- **Motivo:** La app no cargaba en localhost (pantalla en blanco) y los módulos no estaban correctamente configurados.
- **Agente:** opencode (deepseek-v4-flash-free)
- **Instrucciones:** Se requiere `docker compose build api` y `docker compose up -d api` para aplicar cambios al Dockerfile.

### 2026-06-27 17:00 — Validación Gate 1 completada y actualización del roadmap

- **Qué:** Se validó end-to-end el MVP File-Native:
  - Registro/login → creación de org → creación de proyecto → creación de tarea → verificación de `.md` en git → transición de estado → verificación de audit log.
  - Se verificó que cada operación crea un commit en el repositorio Git del proyecto.
  - Se actualizó `PROJECT_ROADMAP.md` a v2.0.0 reflejando el estado real (Fase 0 y Fase 1 completas ~95%).
  - Se agregaron entradas en `develop.md` y `AGENT.md`.
- **Archivos modificados:** `PROJECT_ROADMAP.md`, `develop.md`, `AGENT.md`
- **Motivo:** Cierre de Gate 1 para avanzar a Fase 2 (Integración de IA).
- **Agente:** opencode (deepseek-v4-flash-free)
- **Instrucciones:** Roadmap actualizado para reflejar estado real. Fase 2 es la próxima etapa.
