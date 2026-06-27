# TECH_STACK.md

> **Producto:** MELD — Plataforma SaaS de Planificación Colaborativa *File-Native*
> **Documento:** Stack Tecnológico (Arquitectura, Lenguajes, Frameworks y Seguridad)
> **Versión:** 1.0.0
> **Documentos relacionados:** `PRODUCT_DEFINITION.md`, `PROJECT_ROADMAP.md`
> **Regla no negociable:** **todo corre sobre Docker** (desarrollo, CI y producción).

---

## 1. Principios de arquitectura

1. **El archivo es la fuente de verdad.** El estado canónico de cada tarea es un `.md` con frontmatter YAML, versionado en Git. PostgreSQL es un **índice consultable derivado**, nunca la verdad primaria.
2. **Sincronización en tres capas:** `Git/.md` ⇄ `PostgreSQL (índice)` ⇄ `UI (Angular)`. Un solo motor mantiene la coherencia.
3. **Modular y limpia (Clean Architecture).** Backend organizado por dominios desacoplados; listo para extraerse a microservicios sin reescritura.
4. **Stateless donde se pueda.** La API es sin estado; el estado vive en Git/PostgreSQL/Redis.
5. **Zero Trust.** Cada request se autentica y autoriza; los servicios internos no confían entre sí por defecto.
6. **Todo en contenedores.** Paridad dev/prod garantizada por Docker.

---

## 2. Vista general de la arquitectura

```mermaid
flowchart TB
    subgraph Client["Cliente"]
        A["Angular SPA / PWA<br/>TypeScript + Design System"]
    end

    subgraph Edge["Borde"]
        CADDY["Caddy / API Gateway<br/>TLS automático · Rate limiting · CSP"]
    end

    subgraph Core["Backend - NestJS (TypeScript)"]
        API["REST + GraphQL API"]
        SYNC["Sync Engine<br/>.md ⇄ DB ⇄ UI"]
        GITSVC["Git Service<br/>commits · diffs · merge"]
        AI["AI Orchestration<br/>MCP Server · Skill Gen · Providers"]
        WS["WebSocket Gateway<br/>tiempo real"]
        AUTH["Auth & RBAC<br/>MFA · JWT · PoLP"]
    end

    subgraph Async["Procesamiento asíncrono"]
        QUEUE["BullMQ / RabbitMQ"]
        WORKER["Workers<br/>indexado · risk scoring · multimodal"]
    end

    subgraph Data["Persistencia"]
        PG[("PostgreSQL<br/>índice + metadata")]
        GITREPO[("Repos Git<br/>archivos .md")]
        REDIS[("Redis<br/>caché · sesiones · locks")]
        OBJ[("Object Storage<br/>adjuntos · audio · imágenes")]
    end

    subgraph External["Externos"]
        LLM["Proveedores LLM<br/>OpenAI · Anthropic"]
        MCPC["Clientes MCP"]
    end

    A <--> CADDY <--> API
    A <-. WebSocket .-> WS
    API --> SYNC --> GITSVC --> GITREPO
    SYNC --> PG
    API --> AUTH --> PG
    API --> QUEUE --> WORKER
    WORKER --> PG & GITREPO & OBJ
    AI <--> LLM
    MCPC <--> AI
    API --> REDIS
    WS --> REDIS
```

---

## 3. Frontend

**Lenguaje:** TypeScript · **Framework:** Angular (standalone components + Signals).

| Práctica | Implementación |
|---|---|
| **Diseño responsivo (Mobile-first)** | Layouts fluidos; el Canvas degrada con elegancia en pantallas chicas. |
| **Design System consistente** | Biblioteca de componentes propia (tokens de diseño, theming). Base sugerida: Angular Material extendido o componentes propios. |
| **Estado global inmutable y eficiente** | **NgRx** (con NgRx Signals) para flujo unidireccional e inmutable. |
| **PWA / offline** | Service Workers (Angular Service Worker) para caché y capacidades offline. |
| **Code splitting / Lazy loading** | Carga diferida por ruta y por vista (Gantt/PERT/WBS se cargan on-demand). |
| **Minificación y ofuscación** | Build de producción de Angular CLI (Terser, optimización de bundles). |
| **Accesibilidad (WCAG)** | Roles ARIA, navegación por teclado en el Canvas, contraste AA. |
| **Imágenes nueva generación** | WebP/AVIF, `srcset`, lazy loading nativo. |
| **Debouncing / Throttling** | En drag-and-drop del Canvas, búsqueda y autosave del editor `.md`. |
| **Validación en cliente** | Esquemas compartidos (Zod/class-validator) antes de enviar al backend. |
| **Manejo de errores y estados de carga** | Skeletons, toasts y *feedback* consistente; *error boundaries* por vista. |
| **Pruebas** | Unitarias y de componentes (Jest + Testing Library); E2E con Playwright/Cypress. |

**Tiempo real:** WebSockets (Socket.IO o WS nativo) para reflejar en vivo los cambios sobre `.md`.

---

## 4. Backend

**Lenguaje:** TypeScript · **Framework:** **NestJS** · **ORM:** **Prisma** sobre PostgreSQL.

### 4.1 Organización modular (Clean Architecture)
```
src/
 ├── auth/              # MFA, JWT, RBAC, PoLP
 ├── organizations/     # tenants, equipos, usuarios
 ├── projects/          # proyectos, tableros, config IA
 ├── tasks/             # tarjetas = .md (CRUD + transición de estado)
 ├── sync-engine/       # corazón: .md ⇄ DB ⇄ UI
 ├── git/               # commits, diffs, merge, historial
 ├── ai/                # MCP server, skill-gen, providers, risk-scoring
 ├── audit/             # log inmutable de identidad
 ├── billing/           # planes, presupuesto de tokens
 └── shared/            # validación, errores, utils, contratos
```

| Práctica | Implementación |
|---|---|
| **APIs RESTful + GraphQL** | REST para CRUD y acciones; GraphQL para vistas complejas (Gantt/PERT) que necesitan grafos de datos. |
| **Versionado explícito de API** | Prefijo `/api/v1`; deprecación documentada. |
| **Validación estricta de esquemas** | `class-validator` + DTOs; *schema validation* en cada request entrante. |
| **Paginación y filtrado** | Cursor-based pagination en listados de tarjetas/eventos. |
| **Caché** | **Redis** para sesiones, resultados de consultas calientes y *rate limit counters*. |
| **Procesamiento asíncrono** | **BullMQ** (sobre Redis) o **RabbitMQ** para indexado, risk scoring y multimodal. |
| **Manejo global de excepciones** | `ExceptionFilter` global; respuestas de error estandarizadas. |
| **Patrones de resiliencia** | Circuit Breaker y Retry hacia proveedores LLM y dependencias externas; **Timeouts** configurados. |
| **Endpoints idempotentes** | `Idempotency-Key` en operaciones de escritura sensibles. |
| **Pruebas** | Unitarias (Jest), integración y **E2E** sobre la API. |

---

## 5. Persistencia: el modelo file-native

### 5.1 Las tres capas
1. **Git + `.md` (verdad canónica).** Cada proyecto = un repositorio. Cada tarjeta = un `.md` con frontmatter YAML. El historial es el `git log`.
2. **PostgreSQL (índice consultable).** Réplica derivada y normalizada del frontmatter + metadata, para queries rápidas (filtros, vistas, búsqueda, joins). **Nunca** es la verdad: si difiere de Git, Git gana y se re-indexa.
3. **UI (proyección).** Render en tiempo real del estado indexado, con autosave hacia Git.

### 5.2 Anatomía de una tarjeta (`.md`)
```markdown
---
id: TASK-1042
title: "Implementar login con MFA"
status: Desarrollo          # mueve la tarjeta de columna sola
priority: Must              # alimenta la matriz MoSCoW
assignee: andres@org.tech
start_date: 2026-07-01
due_date: 2026-07-10
dependencies: [TASK-1039]   # alimenta Gantt y PERT
parent: FEAT-014            # alimenta WBS/EDT
tags: [auth, seguridad]
token_budget_used: 12400
---

## Descripción
Cuerpo Markdown libre, editable por humanos y agentes…
```

### 5.3 El Sync Engine (corazón del sistema)
- **UI → archivo:** un cambio en la tarjeta reescribe el `.md`, commitea en Git y actualiza el índice PostgreSQL en una transacción coherente.
- **Archivo → UI:** un `git push`/edición de agente dispara re-indexado y *push* por WebSocket a los clientes conectados; si cambió `status`, la tarjeta se reubica sola.
- **Locks optimistas/pesimistas:** Redis gestiona locks de corta duración para evitar carreras; los conflictos reales se derivan al **merge de tres vías**.
- **Resolución de conflictos:** el `Git Service` calcula base/humano/IA y expone el diff a la UI de resolución.

### 5.4 Buenas prácticas de base de datos
Normalización; **índices** estratégicos sobre `organizacionId`, `projectId`, `status`, `assignee`; **Connection Pooling** (PgBouncer); **transacciones ACID** en operaciones críticas; prevención de **N+1** (selección explícita en Prisma); **migraciones** versionadas (Prisma Migrate); **soft deletes**; **audit trails**; **constraints y foreign keys** estrictas; **read replicas** para separar lectura/escritura a escala; **particionamiento** de tablas de eventos de alto volumen; **slow query logs** y monitoreo continuo; **backups** automatizados y *probados*.

---

## 6. Capa de IA

| Componente | Descripción |
|---|---|
| **Servidor MCP** | Implementa Model Context Protocol; expone recursos (tableros, tarjetas) y herramientas (crear/editar/transicionar) a clientes MCP de forma estandarizada y autenticada. |
| **Skill Generator** | Genera y mantiene el archivo de *Skill* del agente a partir de las reglas de negocio del proyecto; se regenera ante cambios de configuración. |
| **Provider Abstraction** | Capa que normaliza OpenAI, Anthropic, etc. Claves cifradas en reposo; nunca expuestas al cliente; tráfico por TLS. |
| **Risk Scoring (worker async)** | Analiza el historial de `.md` y la velocidad real vs. planificada; emite *flags* de riesgo. |
| **Token Budgeting** | Mide consumo por proyecto; alerta y frena al agente cuando se alcanza el límite. |
| **Multimodal (worker async)** | Transcripción de voz y visión sobre fotos de pizarra → genera el árbol de `.md` y tarjetas. |

---

## 7. Seguridad (transversal, obligatoria)

| Categoría | Controles |
|---|---|
| **Identidad** | **MFA** obligatoria configurable por organización; JWT de vida corta + refresh rotado. |
| **Autorización** | **RBAC granular**; **PoLP** por defecto; aislamiento por `organizacionId` con Row-Level Security en PostgreSQL. |
| **Cifrado en tránsito** | **TLS/SSL** en todo el tráfico (Caddy con certificados automáticos). |
| **Cifrado en reposo** | Volúmenes y campos sensibles (claves de proveedores LLM) cifrados. |
| **Contraseñas** | Hashing con **Argon2** (o bcrypt) + salt. |
| **Cabeceras y navegador** | **CSP** estricta, protección **XSS** (sanitización del Markdown renderizado), **CSRF** tokens en flujos con cookies. |
| **Entrada** | **Validación y sanitización estricta** de todo input, incluido el contenido `.md`. |
| **Secretos** | Gestión segura de secretos y variables de entorno (Docker secrets / vault); nunca en el repo. |
| **Abuso** | **Rate limiting** y mitigación DDoS en el gateway. |
| **Rotación** | Rotación regular de claves, certificados y tokens. |
| **Verificación continua** | **SAST/DAST** en CI; escaneo de dependencias y de imágenes Docker. |

**Sanitización del Markdown:** como el `.md` lo pueden escribir agentes y humanos, todo render pasa por un sanitizador (lista blanca) para neutralizar inyección de scripts antes de mostrarse en el Canvas.

---

## 8. Observabilidad

- **Logging estructurado** (JSON) centralizado.
- **APM y trazabilidad distribuida** (OpenTelemetry) end-to-end, incluyendo llamadas a LLM y workers.
- **Rutas Health:** `liveness` y `readiness` por servicio.
- **Métricas** (Prometheus) y dashboards (Grafana) para latencia de sync, consumo de tokens y salud de colas.
- **Audit Log** inmutable con identidad por cada cambio (humano o agente).

---

## 9. Diseño de API y microservicios

- **API Gateway** como único punto de entrada (Caddy + capa NestJS).
- **Microservicios sin estado (Stateless)**, escalables horizontalmente.
- **Database-per-service** a medida que se extraigan dominios (el monolito modular del MVP comparte una DB con esquemas separados).
- **Comunicación asíncrona / orientada a eventos** entre servicios vía cola.
- **Circuit Breaker**, **endpoints idempotentes**, **versionado explícito** y **Zero Trust** entre servicios.
- **Observabilidad** (tracing + logging centralizado) obligatoria en cada servicio.

---

## 10. Infraestructura y despliegue (Docker-first)

| Capa | Tecnología |
|---|---|
| **Contenerización** | **Docker** + **Docker Compose** (dev y prod). Imágenes multi-stage y mínimas. |
| **Reverse proxy / TLS** | **Caddy** (TLS automático, HTTP/2-3, headers de seguridad). |
| **Orquestación (escala)** | Compose para empezar; Kubernetes cuando el volumen lo justifique. |
| **CI/CD** | **GitHub Actions**: lint → test → build → SAST/DAST → push de imagen → deploy. Despliegue automatizado con *deploy keys*. |
| **Disciplina de ramas** | Trabajo en `develop`; `main` recibe *merges manuales* solo tras validación completa. |
| **Entornos** | Variables por `.env` (nunca commiteadas); separación dev/staging/prod. |
| **Rollback** | Estrategia liviana: tag de imagen previa + re-deploy; migraciones reversibles. |

### Esqueleto `docker-compose` (orientativo)
```yaml
services:
  caddy:        # reverse proxy + TLS
  frontend:     # Angular (build estático servido por Caddy)
  api:          # NestJS
  worker:       # BullMQ/RabbitMQ workers
  postgres:     # índice + metadata
  redis:        # caché, sesiones, locks, colas
  mcp-server:   # servidor MCP (puede vivir dentro de api o aparte)
# Volúmenes: pgdata, gitrepos, objstorage
# Secrets: claves LLM, JWT, DB — vía Docker secrets / .env fuera del repo
```

---

*Fin de `TECH_STACK.md`.*
