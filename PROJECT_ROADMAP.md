# PROJECT_ROADMAP.md

> **Producto:** MELD — Plataforma SaaS de Planificación Colaborativa *File-Native*
> **Documento:** Roadmap de Proyecto (de MVP a Escala)
> **Versión:** 1.1.0
> **Documentos relacionados:** `PRODUCT_DEFINITION.md`, `TECH_STACK.md`, `DATA_MODEL.md`

---

## Cómo leer este roadmap

El desarrollo avanza por **fases secuenciales**, cada una cerrada por un **Checkpoint Gate (CG)**. La regla de oro:

> **Ningún agente ni desarrollador avanza a la fase siguiente sin OK explícito en el gate.**
> Primero se entrega el plan completo de la fase; recién con el OK se ejecuta; al cerrar, se valida contra el gate antes de continuar.

Disciplina de ramas: todo se desarrolla en `develop`; `main` solo recibe *merges manuales* tras validación completa.

| Símbolo | Significado |
|---|---|
| 🟢 | Entregable de la fase |
| 🚦 | Checkpoint Gate (requiere OK explícito para continuar) |
| 🔒 | Criterio de seguridad obligatorio antes del gate |
| ✅ | Completado |
| ◐ | Parcial / En progreso |
| ❌ | Pendiente |

---

## Fase 0 — Fundaciones

**Objetivo:** dejar el terreno listo para construir sin deuda técnica desde el día uno.

🟢 Entregables
- ✅ **Monorepo** con carpetas `backend/` y `frontend/`, TypeScript estricto en ambos.
  - ✅ Backend: `tsconfig.json` con `strict: true`, `module: commonjs`, paths absolutos.
  - ✅ Frontend: Angular 18 standalone generado con CLI.
- ◐ **Esqueleto NestJS modular** (Clean Architecture) + **Angular** (standalone + Signals).
  - ✅ Backend: 10 módulos funcionales (`auth/`, `organizations/`, `projects/`, `tasks/`, `sync-engine/`, `git/`, `ai/`, `audit/`, `billing/`, `shared/`) + `prisma/` + `app.module.ts` con todos importados.
  - ✅ Backend: `main.ts` con prefijo global `/api`, versionado URI (`v1`), ValidationPipe, CORS.
  - ✅ Backend: Controlador raíz con endpoints `/api/v1/health`, `/api/v1/health/readiness`, `/api/v1/health/liveness`.
  - ❌ Frontend: solo scaffold de Angular CLI — sin componentes, servicios, rutas, Signals, HTTP client ni NgRx.
- ✅ **Docker Compose** completo: `api`, `frontend`, `postgres`, `redis`, `caddy`, `worker`.
  - ✅ Red interna `meld-net`; solo puertos 80/443 expuestos al host (Caddy).
  - ✅ Contenedores verificados funcionales (API sirve health checks, frontend sirve HTML).
- ✅ **Prisma** + primera migración; **Caddy** con TLS automático.
  - ✅ Schema Prisma con 18 modelos, 13 enums, relaciones, índices, unique constraints.
  - ✅ Migración inicial `20260627124758_init` aplicada (550 líneas SQL).
  - ✅ Tipos Prisma generados en `src/generated/prisma/`.
  - ✅ Caddyfile con compresión gzip, security headers, ruteo `/api/**` y `/ws/**` a `api:3000`.
  - ✅ `.env.example` con todas las variables requeridas (DB, JWT, IA, Git, rate limit).
- ❌ **Pipeline CI** base: lint → test → build.
- ◐ **Convenciones:** commits, ramas (`develop`/`main`), `.env.example`, manejo de secretos.
  - ✅ `.env.example` documentado.
  - ✅ Disciplina de ramas definida en este documento.
  - ❌ Sin GitHub Actions ni otro CI configurado.
  - ❌ Sin convención de commits formalizada (Conventional Commits / etc.).

🔒 Seguridad
- ✅ Secretos fuera del repo (`.env.example` sin valores reales, `.gitignore` excluye `.env`).
  - ✅ Variables de entorno cargadas vía `ConfigModule.forRoot()` desde `../.env`.
- ✅ TLS automático con Caddy (puerto 443, certs Let's Encrypt en prod).
  - ◐ En desarrollo solo HTTP (puerto 80).
- ✅ Headers de seguridad base en Caddy (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`, `Permissions-Policy`).

🚦 **Checkpoint Gate 0**
- ✅ ¿El entorno levanta entero con `docker compose up`? — Sí, todos los contenedores saludables.
- ❌ ¿CI verde? — No hay CI configurado.
- ✅ ¿Estructura modular aprobada? — 10 feature modules + Prisma module scaffolded.
- **→ Esperar OK para avanzar a Fase 1.**

---

## Fase 1 — MVP File-Native (núcleo)

**Objetivo:** demostrar la tesis central — *la tarjeta y el archivo `.md` son la misma cosa*.

🟢 Entregables
- ❌ **Multi-tenant básico:** Superadmin → Organización → Proyecto → Usuarios.
  - ◐ Módulo `OrganizationsModule`, `ProjectsModule` scaffolded — sin controllers ni servicios.
  - ◐ Modelos Prisma: `Organization`, `User`, `Membership`, `Team`, `TeamMember`, `Project`, `ProjectTeam` definidos.
  - ❌ Sin lógica de creación de tenants, sin seed de organización por defecto.
- ◐ **Auth con MFA**, JWT + refresh, **RBAC** inicial (roles de proyecto), **PoLP**.
  - ◐ Módulo `AuthModule` scaffolded.
  - ◐ Modelos Prisma: `Role`, `RoleAssignment`, `Permission` enum definidos.
  - ❌ Sin JWT, sin MFA, sin guards, sin estrategias Passport.
- ❌ **Canvas/Kanban** con estados configurables (`Análisis → Roadmap → Desarrollo → Testing → Productivo`).
  - ◐ Modelo `BoardColumn` definido en Prisma.
  - ❌ Sin frontend de tablero, sin drag-and-drop, sin columnas configurables vía UI.
- ❌ **Tarjeta = archivo `.md`** con frontmatter YAML.
  - ◐ Módulo `TasksModule` scaffolded.
  - ◐ Modelo `Task` definido con campos: `key`, `title`, `status`, `priority`, `assignee`, `startDate`, `dueDate`, `estimate`, `parentId`, `tags`, `bodyText`.
  - ❌ Sin creación/lectura/escritura de archivos `.md` en disco.
  - ❌ Sin parsing de frontmatter YAML.
- ❌ **Sync Engine v1:** UI → `.md` → commit Git → índice PostgreSQL (y vuelta).
  - ◐ Módulo `SyncEngineModule` scaffolded.
  - ❌ Sin lógica de sincronización bidireccional implementada.
- ❌ Mover tarjeta = cambiar `status` en el frontmatter (y viceversa).
- ◐ **Audit Log** con identidad por cada cambio.
  - ◐ Módulo `AuditModule` scaffolded.
  - ◐ Modelo `AuditLog` definido en Prisma (append-only, sin `updatedAt`/`deletedAt`).
  - ❌ Sin middleware de auditoría, sin registro de cambios.
- ❌ Tiempo real básico por WebSocket.
  - ❌ Sin gateway WebSocket, sin Socket.io ni ws nativo.

🔒 Seguridad
- ❌ Argon2 para contraseñas — sin implementar.
- ❌ Validación/sanitización del `.md` — body almacenado pero sin sanitizar.
- ❌ RLS por `organizacionId` — sin migración SQL de Row-Level Security.

🚦 **Checkpoint Gate 1 (MVP funcional)**
- ❌ ¿Editar la tarjeta reescribe el `.md` y commitea?
- ❌ ¿Editar el `.md` mueve la tarjeta?
- ❌ ¿El audit log registra identidad humana?
- ❌ ¿Aislamiento entre tenants verificado?
- **→ Esperar OK para avanzar a Fase 2.**

---

## Fase 2 — Integración de IA (MVP+)

**Objetivo:** que los agentes sean ciudadanos de primera clase sobre los mismos `.md`.

🟢 Entregables
- ❌ **Servidor MCP** funcional: listar tableros, leer/crear/editar tarjetas, transicionar estados.
  - ◐ Módulo `AiModule` scaffolded.
- ❌ **Skill autogenerado** desde las reglas de negocio del proyecto.
  - ◐ Modelo `AgentSkill` definido en Prisma.
- ❌ **Conexión directa por API** a proveedores (OpenAI/Anthropic) con claves cifradas en reposo.
  - ◐ Modelo `AiProviderConnection` definido en Prisma (`encryptedApiKey`, `provider` enum).
- ❌ **Automatización de estado por IA:** un agente cambia `status` → la tarjeta se mueve sola.
- ❌ **Audit Log** distingue origen: humano / agente-MCP / agente-API.
  - ◐ Enum `ActorType` define `HUMAN`, `AGENT_MCP`, `AGENT_API`, `SYSTEM`.
- ❌ **Colaboración granular:** subtareas como `.md` hijos accesibles de inmediato por los agentes.
  - ◐ Relación `Task.parentId` → `Task.children` definida en Prisma.

🔒 Seguridad
- ❌ Aislamiento de credenciales LLM.
- ❌ El agente nunca excede su scope RBAC.
- ❌ Rate limiting por agente.

🚦 **Checkpoint Gate 2 (IA colaborando)**
- ❌ ¿Un cliente MCP opera tarjetas end-to-end?
- ❌ ¿El Skill refleja las reglas actuales?
- ❌ ¿Las acciones del agente quedan auditadas con identidad?
- **→ Esperar OK para avanzar a Fase 3.**

---

## Fase 3 — Vistas avanzadas sincronizadas

**Objetivo:** múltiples lentes sobre la misma data, con sincronización bidireccional.

🟢 Entregables
- ❌ **Gantt** (desde `start_date`, `due_date`, `dependencies`).
- ❌ **PERT** (red de dependencias + ruta crítica).
- ❌ **WBS / EDT** (jerarquía tarea → subtareas).
- ❌ **Matriz MoSCoW** (desde `priority`).
- ❌ Edición en cualquier vista reescribe el frontmatter correspondiente.
- ❌ Lazy loading / code splitting por vista.

🔒 Seguridad
- ❌ Validación de consistencia: cambios cruzados no corrompen dependencias ni jerarquías.

🚦 **Checkpoint Gate 3 (vistas coherentes)**
- ❌ ¿Reprogramar en Gantt actualiza el `.md` y se refleja en Canvas/PERT/WBS?
- ❌ ¿Rendimiento aceptable con cientos de tarjetas?
- **→ Esperar OK para avanzar a Fase 4.**

---

## Fase 4 — Colaboración avanzada y resolución de conflictos

**Objetivo:** que humanos y agentes editen en simultáneo sin pérdida de datos.

🟢 Entregables
- ❌ **Resolución de conflictos estilo Git-Merge (3 vías):** base / humano / IA, con UI clara.
  - ◐ Modelo `ConflictResolution` definido en Prisma.
  - ◐ Enums `ConflictStrategy`, `ConflictStatus` definidos.
- ❌ Locks optimistas/pesimistas vía Redis; detección temprana de colisiones.
- ❌ Comentarios y menciones sobre tarjetas.
- ❌ Notificaciones en tiempo real de cambios y conflictos.
- ❌ Hardening multi-tenant (cuotas, límites por plan).

🔒 Seguridad
- ❌ Garantía de no-pérdida en merges; auditoría de cada resolución.

🚦 **Checkpoint Gate 4 (colaboración sin pérdida)**
- ❌ ¿Edición simultánea humano+IA se resuelve sin perder cambios?
- ❌ ¿Cada resolución queda trazada?
- **→ Esperar OK para avanzar a Fase 5.**

---

## Fase 5 — Inteligencia predictiva y control de costos

**Objetivo:** que la plataforma anticipe riesgos y gobierne el gasto de IA.

🟢 Entregables
- ❌ **Predictive Risk Scoring:** análisis del historial de `.md` + velocidad real vs. planificada; *banderas* de riesgo.
  - ◐ Modelo `RiskFlag` definido en Prisma (tipos: `SCHEDULE_SLIP`, `DEPENDENCY_BLOCK`, `SCOPE_CREEP`, `VELOCITY_DROP`).
  - ◐ Enums `RiskType`, `RiskSeverity` definidos.
- ❌ **Presupuesto de tokens por proyecto:** medición, alertas y freno automático del agente al límite.
  - ◐ Módulo `BillingModule` scaffolded.
  - ◐ Modelos `TokenBudget`, `TokenUsage` definidos en Prisma.
- ❌ Dashboards de salud del proyecto y consumo de IA.
- ❌ Workers asíncronos para scoring sin bloquear la API.

🔒 Seguridad
- ❌ Límites de gasto inviolables; alertas de anomalías de consumo.

🚦 **Checkpoint Gate 5 (predicción y costos)**
- ❌ ¿El risk scoring emite flags accionables y razonablemente precisos?
- ❌ ¿El presupuesto de tokens frena al agente al alcanzarse?
- **→ Esperar OK para avanzar a Fase 6.**

---

## Fase 6 — Multimodal y escala

**Objetivo:** ampliar las entradas y preparar la plataforma para volumen y enterprise.

🟢 Entregables
- ❌ **Entrada por voz:** dictar una tarea → la IA genera estructura de `.md` y tarjetas.
  - ◐ Modelo `IngestJob` definido en Prisma (tipos: `VOICE`, `IMAGE`, `TEXT`).
- ❌ **Foto de pizarra:** visión → árbol de tareas y tarjetas automático.
- ❌ **PWA / offline** robusto.
- ❌ **Escalado:** read replicas, particionamiento de tablas de eventos, caché agresiva, extracción de microservicios (`sync`, `ai`, `git`) con **database-per-service**.
- ❌ Optimización de costos LLM y de infraestructura.

🔒 Seguridad
- ❌ Auditoría completa de SAST/DAST; rotación de claves/certificados; revisión de penetración.

🚦 **Checkpoint Gate 6 (listo para escala)**
- ❌ ¿Multimodal produce estructuras correctas?
- ❌ ¿La plataforma sostiene carga objetivo?
- ❌ ¿Auditoría de seguridad superada?
- **→ Esperar OK para release de escala.**

---

## Resumen de fases

| Fase | Foco | Estado | Hito de cierre |
|---|---|---|---|
| **0** | Fundaciones | ◐ En progreso (90%) | Entorno Docker + CI verde |
| **1** | MVP file-native | ❌ No iniciado (10% scaffolds) | Tarjeta ⇄ `.md` ⇄ Git ⇄ índice |
| **2** | Integración de IA | ❌ No iniciado (5% scaffolds) | MCP + Skill + auditoría por agente |
| **3** | Vistas avanzadas | ❌ No iniciado | Gantt/PERT/WBS/MoSCoW sincronizadas |
| **4** | Colaboración avanzada | ❌ No iniciado | Merge humano-IA sin pérdida |
| **5** | Predicción y costos | ❌ No iniciado | Risk scoring + presupuesto de tokens |
| **6** | Multimodal y escala | ❌ No iniciado | Voz/foto + arquitectura a escala |

### Detalle por componente

| Componente | Backend (NestJS) | Frontend (Angular) | Infra/Docker |
|---|---|---|---|
| **Estructura del proyecto** | ✅ 10 módulos + Prisma + Shared | ✅ Scaffold CLI (esqueleto vacío) | ✅ Monorepo raíz |
| **Modelo de datos** | ✅ 18 modelos Prisma, 13 enums, migración inicial | ❌ Sin modelos ni servicios | ✅ PostgreSQL 16 migrado |
| **Health checks** | ✅ 3 endpoints (`/health`, `/readiness`, `/liveness`) | ❌ | ✅ Rutas expuestas vía Caddy |
| **Configuración** | ✅ `ConfigModule`, `.env.example` | ❌ | ✅ `.env.example` completo |
| **Docker** | ✅ Dockerfile multistage (dev/build/prod) | ✅ Dockerfile multistage (dev/build/prod) | ✅ Compose 6 servicios |
| **Caddy** | — | — | ✅ Proxy reverso, TLS, security headers |
| **Auth (JWT, MFA, RBAC)** | ◐ Module + models scaffolded | ❌ | ❌ |
| **Multi-tenant** | ◐ Module + models scaffolded | ❌ | ❌ |
| **Canvas/Kanban** | ❌ Solo modelo `BoardColumn` | ❌ | ❌ |
| **Sync Engine (.md ⇄ DB)** | ◐ Module scaffolded | ❌ | ❌ |
| **Git Service** | ◐ Module scaffolded | ❌ | ❌ |
| **Audit Log** | ◐ Module + model scaffolded | ❌ | ❌ |
| **WebSocket** | ❌ | ❌ | ❌ |
| **Servidor MCP** | ◐ Module scaffolded | — | ❌ |
| **Skill Generator** | ❌ Solo modelo `AgentSkill` | — | ❌ |
| **Billing / Tokens** | ◐ Module + models scaffolded | ❌ | ❌ |
| **Conflict Resolution** | ❌ Solo modelos | ❌ | ❌ |
| **Risk Scoring** | ❌ Solo modelos | ❌ | ❌ |
| **Vistas Gantt/PERT/WBS/MoSCoW** | ❌ | ❌ | ❌ |
| **Multimodal (voz/foto)** | ❌ Solo modelo `IngestJob` | ❌ | ❌ |
| **CI/CD** | ❌ | ❌ | ❌ |

---

## Principios operativos (válidos en todas las fases)

1. **Plan primero, ejecución después.** Cada fase arranca con un plan completo; se ejecuta recién con OK.
2. **Gates innegociables.** No se avanza sin validar el gate anterior.
3. **`develop` siempre; `main` por merge manual** tras validación completa.
4. **Seguridad por fase**, no al final: cada gate incluye criterios 🔒.
5. **El archivo manda.** Ante cualquier divergencia, Git es la verdad y PostgreSQL se re-indexa.

---

*Fin de `PROJECT_ROADMAP.md`.*
