# PROJECT_ROADMAP.md

> **Producto:** MELD — Plataforma SaaS de Planificación Colaborativa *File-Native*
> **Documento:** Roadmap de Proyecto (de MVP a Escala)
> **Versión:** 1.0.0
> **Documentos relacionados:** `PRODUCT_DEFINITION.md`, `TECH_STACK.md`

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

---

## Fase 0 — Fundaciones

**Objetivo:** dejar el terreno listo para construir sin deuda técnica desde el día uno.

🟢 Entregables
- Monorepo (o repos separados front/back) con TypeScript estricto.
- Esqueleto **NestJS** modular (Clean Architecture) + **Angular** (standalone + Signals).
- **Docker Compose** completo: `api`, `frontend`, `postgres`, `redis`, `caddy`.
- **Prisma** + primera migración; **Caddy** con TLS automático.
- Pipeline **CI** base: lint → test → build.
- Convenciones: commits, ramas (`develop`/`main`), `.env.example`, manejo de secretos.

🔒 Seguridad
- Secretos fuera del repo; TLS activo; headers de seguridad base.

🚦 **Checkpoint Gate 0**
- ¿El entorno levanta entero con `docker compose up`?
- ¿CI verde? ¿Estructura modular aprobada?
- **→ Esperar OK para avanzar a Fase 1.**

---

## Fase 1 — MVP File-Native (núcleo)

**Objetivo:** demostrar la tesis central — *la tarjeta y el archivo `.md` son la misma cosa*.

🟢 Entregables
- **Multi-tenant básico:** Superadmin → Organización → Proyecto → Usuarios.
- **Auth con MFA**, JWT + refresh, **RBAC** inicial (roles de proyecto), **PoLP**.
- **Canvas/Kanban** con estados configurables (`Análisis → Roadmap → Desarrollo → Testing → Productivo`).
- **Tarjeta = archivo `.md`** con frontmatter YAML.
- **Sync Engine v1:** UI → `.md` → commit Git → índice PostgreSQL (y vuelta).
- Mover tarjeta = cambiar `status` en el frontmatter (y viceversa).
- **Audit Log** con identidad por cada cambio.
- Tiempo real básico por WebSocket.

🔒 Seguridad
- Argon2 para contraseñas; validación/sanitización del `.md`; RLS por `organizacionId`.

🚦 **Checkpoint Gate 1 (MVP funcional)**
- ¿Editar la tarjeta reescribe el `.md` y commitea? ¿Editar el `.md` mueve la tarjeta?
- ¿El audit log registra identidad humana? ¿Aislamiento entre tenants verificado?
- **→ Esperar OK para avanzar a Fase 2.**

---

## Fase 2 — Integración de IA (MVP+)

**Objetivo:** que los agentes sean ciudadanos de primera clase sobre los mismos `.md`.

🟢 Entregables
- **Servidor MCP** funcional: listar tableros, leer/crear/editar tarjetas, transicionar estados.
- **Skill autogenerado** desde las reglas de negocio del proyecto.
- **Conexión directa por API** a proveedores (OpenAI/Anthropic) con claves cifradas en reposo.
- **Automatización de estado por IA:** un agente cambia `status` → la tarjeta se mueve sola.
- **Audit Log** distingue origen: humano / agente-MCP / agente-API.
- **Colaboración granular:** subtareas como `.md` hijos accesibles de inmediato por los agentes.

🔒 Seguridad
- Aislamiento de credenciales LLM; el agente nunca excede su scope RBAC; rate limiting por agente.

🚦 **Checkpoint Gate 2 (IA colaborando)**
- ¿Un cliente MCP opera tarjetas end-to-end? ¿El Skill refleja las reglas actuales?
- ¿Las acciones del agente quedan auditadas con identidad?
- **→ Esperar OK para avanzar a Fase 3.**

---

## Fase 3 — Vistas avanzadas sincronizadas

**Objetivo:** múltiples lentes sobre la misma data, con sincronización bidireccional.

🟢 Entregables
- **Gantt** (desde `start_date`, `due_date`, `dependencies`).
- **PERT** (red de dependencias + ruta crítica).
- **WBS / EDT** (jerarquía tarea → subtareas).
- **Matriz MoSCoW** (desde `priority`).
- Edición en cualquier vista reescribe el frontmatter correspondiente.
- Lazy loading / code splitting por vista.

🔒 Seguridad
- Validación de consistencia: cambios cruzados no corrompen dependencias ni jerarquías.

🚦 **Checkpoint Gate 3 (vistas coherentes)**
- ¿Reprogramar en Gantt actualiza el `.md` y se refleja en Canvas/PERT/WBS?
- ¿Rendimiento aceptable con cientos de tarjetas?
- **→ Esperar OK para avanzar a Fase 4.**

---

## Fase 4 — Colaboración avanzada y resolución de conflictos

**Objetivo:** que humanos y agentes editen en simultáneo sin pérdida de datos.

🟢 Entregables
- **Resolución de conflictos estilo Git-Merge (3 vías):** base / humano / IA, con UI clara.
- Locks optimistas/pesimistas vía Redis; detección temprana de colisiones.
- Comentarios y menciones sobre tarjetas.
- Notificaciones en tiempo real de cambios y conflictos.
- Hardening multi-tenant (cuotas, límites por plan).

🔒 Seguridad
- Garantía de no-pérdida en merges; auditoría de cada resolución.

🚦 **Checkpoint Gate 4 (colaboración sin pérdida)**
- ¿Edición simultánea humano+IA se resuelve sin perder cambios?
- ¿Cada resolución queda trazada?
- **→ Esperar OK para avanzar a Fase 5.**

---

## Fase 5 — Inteligencia predictiva y control de costos

**Objetivo:** que la plataforma anticipe riesgos y gobierne el gasto de IA.

🟢 Entregables
- **Predictive Risk Scoring:** análisis del historial de `.md` + velocidad real vs. planificada; *banderas* de riesgo (p. ej., una tarea en *Desarrollo* que no llegará a *Testing* a tiempo).
- **Presupuesto de tokens por proyecto:** medición, alertas y freno automático del agente al límite.
- Dashboards de salud del proyecto y consumo de IA.
- Workers asíncronos para scoring sin bloquear la API.

🔒 Seguridad
- Límites de gasto inviolables; alertas de anomalías de consumo.

🚦 **Checkpoint Gate 5 (predicción y costos)**
- ¿El risk scoring emite flags accionables y razonablemente precisos?
- ¿El presupuesto de tokens frena al agente al alcanzarse?
- **→ Esperar OK para avanzar a Fase 6.**

---

## Fase 6 — Multimodal y escala

**Objetivo:** ampliar las entradas y preparar la plataforma para volumen y enterprise.

🟢 Entregables
- **Entrada por voz:** dictar una tarea → la IA genera estructura de `.md` y tarjetas.
- **Foto de pizarra:** visión → árbol de tareas y tarjetas automático.
- **PWA / offline** robusto.
- **Escalado:** read replicas, particionamiento de tablas de eventos, caché agresiva, extracción de microservicios (`sync`, `ai`, `git`) con **database-per-service**.
- Optimización de costos LLM y de infraestructura.

🔒 Seguridad
- Auditoría completa de SAST/DAST; rotación de claves/certificados; revisión de penetración.

🚦 **Checkpoint Gate 6 (listo para escala)**
- ¿Multimodal produce estructuras correctas? ¿La plataforma sostiene carga objetivo?
- ¿Auditoría de seguridad superada?
- **→ Esperar OK para release de escala.**

---

## Resumen de fases

| Fase | Foco | Hito de cierre |
|---|---|---|
| **0** | Fundaciones | Entorno Docker + CI verde |
| **1** | MVP file-native | Tarjeta ⇄ `.md` ⇄ Git ⇄ índice |
| **2** | Integración de IA | MCP + Skill + auditoría por agente |
| **3** | Vistas avanzadas | Gantt/PERT/WBS/MoSCoW sincronizadas |
| **4** | Colaboración avanzada | Merge humano-IA sin pérdida |
| **5** | Predicción y costos | Risk scoring + presupuesto de tokens |
| **6** | Multimodal y escala | Voz/foto + arquitectura a escala |

---

## Principios operativos (válidos en todas las fases)

1. **Plan primero, ejecución después.** Cada fase arranca con un plan completo; se ejecuta recién con OK.
2. **Gates innegociables.** No se avanza sin validar el gate anterior.
3. **`develop` siempre; `main` por merge manual** tras validación completa.
4. **Seguridad por fase**, no al final: cada gate incluye criterios 🔒.
5. **El archivo manda.** Ante cualquier divergencia, Git es la verdad y PostgreSQL se re-indexa.

---

*Fin de `PROJECT_ROADMAP.md`.*
