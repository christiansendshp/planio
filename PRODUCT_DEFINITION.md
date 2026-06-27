# PRODUCT_DEFINITION.md

> **Producto:** MELD — Plataforma SaaS de Planificación Colaborativa *File-Native*
> **Documento:** Definición de Producto (Visión, Objetivos y Experiencia de Usuario)
> **Versión:** 1.0.0
> **Estado:** Vivo (se actualiza por checkpoint gate del roadmap)
> **Documentos relacionados:** `TECH_STACK.md`, `PROJECT_ROADMAP.md`

---

## 1. Visión

MELD es una plataforma de planificación colaborativa donde **el archivo es la fuente de verdad**. Cada tarea es un archivo Markdown (`.md`) con frontmatter YAML, versionado con Git, e indexado en PostgreSQL para consultas rápidas. Sobre esa base, humanos y agentes de IA colaboran en igualdad de condiciones: lo que un humano arrastra en un tablero Kanban y lo que un agente escribe en un archivo `.md` son **la misma operación vista desde dos interfaces distintas**.

La promesa central: **una sola realidad, editable por personas y por máquinas, sin que ninguna pierda contexto ni confianza en el dato.**

---

## 2. Problema que resolvemos

Las herramientas de gestión actuales (Jira, Trello, Asana, Linear) guardan el estado del proyecto dentro de bases de datos propietarias y cerradas. Esto genera tres fricciones que MELD ataca de raíz:

1. **Los agentes de IA son ciudadanos de segunda.** Para que un LLM lea o modifique una tarea hay que pasar por APIs frágiles, scrapeo o integraciones a medida. No hay un formato nativo, legible y diffeable que el agente pueda manipular con naturalidad.
2. **No hay trazabilidad real a nivel de cambio.** Saber *quién* cambió *qué* y *por qué* suele depender de logs parciales. No existe un historial inmutable equivalente a un `git log` del proyecto entero.
3. **El conocimiento queda preso.** Si querés exportar, versionar, auditar o migrar tu planificación, dependés del vendor. El estado no es portable.

MELD resuelve esto haciendo que el estado del proyecto sea **texto plano, versionado y portable**, sin sacrificar la experiencia visual de un tablero moderno.

---

## 3. Propuesta de valor

| Para… | MELD ofrece… |
|---|---|
| **Equipos humanos** | Un Canvas/Kanban visual, vistas Gantt/PERT/WBS/MoSCoW sincronizadas y colaboración en tiempo real. |
| **Agentes de IA** | Archivos `.md` legibles y editables, un *Skill* autogenerado y un servidor **MCP** para conexión estandarizada. |
| **Organizaciones** | Multi-tenant, control de roles granular, presupuesto de tokens por proyecto y auditoría completa. |
| **Líderes técnicos** | Estado portable (Git), risk scoring predictivo y resolución de conflictos estilo merge. |

**Diferenciador de una frase:** *MELD es el primer gestor de proyectos donde el agente de IA no "integra con" la herramienta — el agente y el humano editan literalmente el mismo archivo.*

---

## 4. Modelo de dominio

La jerarquía organizacional define a quién pertenece cada dato y qué puede hacer cada actor.

```
SUPERADMIN (plano de administración de la plataforma)
   │  crea y gestiona organizaciones, planes y límites globales
   ▼
ORGANIZACIÓN  (tenant)
   │  contiene equipos, proyectos, usuarios y configuración de IA
   ├── EQUIPOS DE TRABAJO
   │       └── miembros con roles
   └── PROYECTOS
           ├── TABLEROS (Canvas)
           │       └── TARJETAS = archivos .md
           │               └── SUBTAREAS = archivos .md hijos
           └── repositorio Git + índice PostgreSQL
```

### 4.1 Entidades clave

- **Superadmin:** administra la plataforma. Crea organizaciones, define planes, cuotas y límites globales. **No** accede al contenido de los proyectos de los clientes salvo soporte explícito y auditado.
- **Organización (tenant):** unidad de aislamiento. Toda la data vive lógicamente separada por `organizacionId`.
- **Equipo:** agrupación de usuarios dentro de una organización; se asignan a proyectos.
- **Proyecto:** contenedor de tableros, archivos `.md`, repositorio Git e índice. Tiene su propio presupuesto de tokens y configuración de IA.
- **Tablero (Canvas):** vista Kanban con columnas = estados.
- **Tarjeta:** **un archivo `.md`**. Es la unidad atómica de trabajo.
- **Subtarea:** archivo `.md` hijo que descompone una funcionalidad; impacta de inmediato en los archivos accesibles por los agentes.

---

## 5. Roles

### 5.1 Roles de plataforma
- **Superadmin** — gobierna la app, crea organizaciones, gestiona planes y límites.

### 5.2 Roles de organización
- **Admin de Organización** — gestiona equipos, proyectos, usuarios, facturación y configuración de IA del tenant.

### 5.3 Roles de proyecto
Modelados sobre roles reales de gestión de proyectos, mapeables a permisos RBAC:

| Rol | Foco | Permisos típicos |
|---|---|---|
| **Patrocinador (Sponsor)** | Estratégico | Lectura global, aprobación de hitos. |
| **Comité Directivo (Steering Committee)** | Gobernanza | Lectura, comentarios, aprobación de gates. |
| **Gerente de Proyecto (PM)** | Coordinación | Gestión total del proyecto, asignaciones, estados. |
| **Gestor del Cambio** | Adopción | Edición de tareas de cambio, comunicación. |
| **Líder Técnico / Arquitecto** | Diseño técnico | Edición técnica, configuración de IA del proyecto. |
| **Desarrollador / Ing. de Datos** | Ejecución | Edición de tarjetas asignadas, transición de estados. |
| **Especialista en Seguridad** | Riesgo | Lectura de auditoría, revisión, flags de seguridad. |
| **Analista Funcional (BA)** | Requerimientos | Creación/edición de tarjetas de análisis. |
| **Usuarios Clave (Key Users)** | Validación | Comentarios, validación, lectura. |
| **Analista de QA (Tester)** | Calidad | Transición a/desde Testing, reportes. |

> **Principio rector:** cada rol se materializa como un conjunto de permisos RBAC granulares, no como un atajo monolítico. Aplica el **principio de mínimo privilegio (PoLP)** por defecto.

---

## 6. Experiencia de usuario

### 6.1 El Canvas (Kanban) como hogar
La pantalla principal es un tablero visual con columnas configurables. Cada tarjeta es la representación renderizada de un archivo `.md`: título desde el frontmatter, etiquetas, responsable, fecha y un preview del cuerpo Markdown.

**Estados predeterminados (configurables por proyecto):**

```
Análisis → Roadmap → Desarrollo → Testing → Productivo
```

Cada organización/proyecto puede renombrar, reordenar, agregar o quitar estados. El estado vive en el campo `status` del frontmatter del archivo.

### 6.2 Persistencia y sincronización bidireccional
Esta es la mecánica central del producto:

- **Editás la tarjeta en la UI →** se reescribe el archivo `.md` y se commitea en Git.
- **Un agente edita el `.md` →** la UI refleja el cambio en tiempo real.
- **Un agente cambia `status` en el frontmatter →** la tarjeta **se mueve sola** de columna en el Canvas.

El usuario nunca tiene que pensar en "sincronizar". El archivo y la tarjeta son la misma cosa.

### 6.3 Vistas avanzadas sincronizadas
Todas las vistas leen del mismo conjunto de archivos `.md` y se sincronizan **bidireccionalmente**. Mover, reprogramar o reordenar en cualquiera de ellas reescribe el frontmatter correspondiente:

- **Canvas (Kanban)** — flujo de trabajo por estado.
- **Gantt** — cronograma a partir de `start_date`, `due_date`, `dependencies`.
- **PERT** — red de dependencias y ruta crítica.
- **WBS / EDT** — estructura de descomposición jerárquica (tarea → subtareas).
- **Matriz MoSCoW** — priorización (`Must`, `Should`, `Could`, `Won't`) desde el campo `priority`.

### 6.4 Colaboración granular
Una funcionalidad grande se descompone en subtareas; al crear una subtarea se genera un archivo `.md` hijo que **queda inmediatamente accesible para los agentes**. La descomposición no es cosmética: cambia el universo de archivos sobre el que la IA puede operar.

### 6.5 Entrada multimodal
- **Dictado por voz** de una tarea → la IA crea la estructura de archivos `.md` y las tarjetas.
- **Foto de una pizarra** → la IA interpreta el contenido y genera el árbol de tareas y tarjetas correspondiente.

---

## 7. Integración de IA

### 7.1 Agent Skill (autogenerado)
MELD genera automáticamente un archivo de instrucciones (*Skill*) para los agentes, **basado en las reglas de negocio que los humanos definan** en el panel de configuración del proyecto. Si el equipo cambia los estados, las convenciones o las reglas, el Skill se regenera. El agente siempre opera con instrucciones actualizadas y específicas del proyecto.

### 7.2 Servidor MCP (Model Context Protocol)
MELD expone un servidor **MCP** que estandariza cómo cualquier agente compatible se conecta, lista tableros, lee tarjetas, crea subtareas y transiciona estados. Esto evita integraciones a medida: cualquier cliente MCP (Claude, IDEs, agentes propios) habla el mismo protocolo.

### 7.3 Conexión directa por API
Opción de conectar proveedores (OpenAI, Anthropic, etc.) vía API, con **capas de seguridad y cifrado**: las claves se guardan cifradas en reposo, nunca se exponen al frontend y el tráfico va siempre por TLS.

### 7.4 Trazabilidad de identidad (Audit Log obligatorio)
**Todo cambio registra identidad**, sea de humano o de agente. Cada commit/evento incluye actor, timestamp, archivo afectado, diff y origen (UI, agente vía MCP, agente vía API). El historial es inmutable y consultable.

---

## 8. Funcionalidades diferenciales

1. **Resolución de conflictos Humano-IA (estilo Git-Merge).** Cuando un humano y un agente editan el mismo `.md` en simultáneo, MELD detecta el conflicto y ofrece una resolución de tres vías (versión base, versión humana, versión IA) en una UI clara, sin perder ningún cambio.
2. **Predictive Risk Scoring.** La IA analiza el historial de los archivos `.md` y, comparando la velocidad actual contra lo planificado, **levanta una bandera** si una tarea en *Desarrollo* no llegará a *Testing* a tiempo.
3. **Presupuesto de tokens por proyecto.** La organización limita cuánto puede "gastar" un agente en un panel. Al acercarse al límite se alerta; al alcanzarlo se frena la actividad del agente y se notifica.
4. **Auto-Skill Generation.** Detallada en 7.1: la app produce y mantiene el Skill del agente desde las reglas de negocio.
5. **Multi-Modal Inputs.** Voz y foto de pizarra como entradas para generar estructura de tareas (ver 6.5).

---

## 9. Métricas de éxito

| Dimensión | Métrica |
|---|---|
| **Adopción** | Proyectos activos por organización; % de tarjetas tocadas por agentes. |
| **Colaboración H-IA** | Ratio de ediciones humano/agente; tasa de conflictos resueltos sin pérdida. |
| **Confiabilidad** | Latencia de sincronización `.md` ↔ UI; integridad índice vs. Git. |
| **Eficiencia IA** | Tokens consumidos por tarea completada; precisión del risk scoring. |
| **Retención** | Organizaciones activas mensuales; proyectos que llegan a *Productivo*. |

---

## 10. Alcance del MVP vs. fuera de alcance

**Dentro del MVP (ver `PROJECT_ROADMAP.md`, Fases 1–2):**
- Multi-tenant básico (Superadmin → Organización → Proyecto → Usuarios).
- Canvas/Kanban con estados configurables.
- Tarjeta = archivo `.md` con sincronización bidireccional y versionado Git.
- Audit log con identidad.
- Servidor MCP + Skill autogenerado.

**Fuera del MVP (fases posteriores):**
- Vistas Gantt/PERT/WBS/MoSCoW completas y sincronizadas.
- Resolución de conflictos estilo merge en UI.
- Risk scoring predictivo y presupuesto de tokens.
- Entradas multimodales (voz, foto de pizarra).

---

*Fin de `PRODUCT_DEFINITION.md`.*
