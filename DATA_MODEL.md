# DATA_MODEL.md

> **Producto:** MELD — Plataforma SaaS de Planificación Colaborativa *File-Native*
> **Documento:** Modelo de Datos (Contrato de Frontmatter + Esquema PostgreSQL/Prisma)
> **Versión:** 1.0.0
> **Documentos relacionados:** `PRODUCT_DEFINITION.md`, `TECH_STACK.md`, `PROJECT_ROADMAP.md`

---

## 1. Principio rector del modelo

MELD tiene **dos representaciones del mismo dato**, con jerarquía estricta:

1. **Verdad canónica → el frontmatter YAML del archivo `.md`**, versionado en Git.
2. **Índice derivado → PostgreSQL** (vía Prisma), reconstruible en cualquier momento desde Git.

> **Regla de oro:** ante cualquier divergencia, **Git gana** y PostgreSQL se re-indexa. La base de datos nunca contiene información que no exista en (o no derive de) los `.md`, **excepto** datos puramente operativos del SaaS que no pertenecen al proyecto: identidades, RBAC, conexiones de IA cifradas, presupuestos de tokens, audit log y metadata de plataforma.

Esto define dos zonas del modelo:

| Zona | Fuente de verdad | Ejemplos |
|---|---|---|
| **Contenido de proyecto** | Git / `.md` | tareas, estado, prioridad, dependencias, jerarquía |
| **Plano operativo del SaaS** | PostgreSQL | usuarios, roles, tenants, claves LLM, tokens, auditoría |

---

## 2. Contrato del frontmatter (canónico)

Cada tarjeta es un `.md`. El frontmatter YAML es la interfaz que humanos y agentes comparten. **Este contrato es el que valida el backend y el que el Skill le enseña al agente.**

### 2.1 Ejemplo de referencia
```markdown
---
id: TASK-1042                 # estable, único por proyecto
title: "Implementar login con MFA"
status: desarrollo            # slug de una columna configurable del tablero
priority: must                # must | should | could | wont  (MoSCoW)
assignee: andres@org.tech     # email de un usuario del proyecto (opcional)
start_date: 2026-07-01        # ISO 8601 (YYYY-MM-DD)
due_date: 2026-07-10          # ISO 8601
estimate: 5                   # esfuerzo (puntos u horas, según convención del proyecto)
dependencies: [TASK-1039]     # ids de tareas prerequisito  → Gantt / PERT
parent: FEAT-014              # id de la tarea/feature padre → WBS / EDT
tags: [auth, seguridad]
created_by: andres@org.tech
created_at: 2026-06-20T14:03:00Z
updated_at: 2026-06-27T09:10:00Z
token_budget_used: 12400      # tokens consumidos por IA en esta tarjeta
---

## Descripción
Cuerpo Markdown libre, editable por humanos y agentes.
La historia de cambios vive en `git log`; este cuerpo es solo el estado actual.
```

### 2.2 Especificación de campos

| Campo | Tipo | Requerido | Reglas | Alimenta |
|---|---|---|---|---|
| `id` | string | ✅ | `^[A-Z]+-\d+$`, único por proyecto, inmutable | clave de índice |
| `title` | string | ✅ | 1–200 chars | tarjeta / todas las vistas |
| `status` | string (slug) | ✅ | debe existir en las columnas del tablero | Canvas (columna) |
| `priority` | enum | ❌ | `must` `should` `could` `wont` | MoSCoW |
| `assignee` | string (email) | ❌ | debe ser miembro del proyecto | Canvas / Gantt |
| `start_date` | date | ❌ | ISO 8601, `<= due_date` | Gantt |
| `due_date` | date | ❌ | ISO 8601 | Gantt / risk scoring |
| `estimate` | number | ❌ | `>= 0` | WBS / velocidad |
| `dependencies` | string[] | ❌ | ids existentes, sin ciclos | PERT / Gantt |
| `parent` | string | ❌ | id existente, sin ciclos | WBS / EDT |
| `tags` | string[] | ❌ | slugs | filtros / búsqueda |
| `created_by` | string (email) | ❌ | informativo | auditoría |
| `created_at` | datetime | ❌ | ISO 8601 UTC | orden / auditoría |
| `updated_at` | datetime | ❌ | ISO 8601 UTC | sync / orden |
| `token_budget_used` | int | ❌ | `>= 0` | presupuesto de tokens |

**Validación:** se aplica con `class-validator` (backend) y un esquema equivalente compartido con el cliente. El cuerpo Markdown se **sanitiza** (lista blanca) antes de renderizar en el Canvas. Reglas de integridad cruzada (dependencias inexistentes, ciclos en `dependencies`/`parent`, `start_date > due_date`, `status` inexistente) se rechazan en el commit y se reportan como conflicto.

### 2.3 Mapeo frontmatter ↔ índice

| Frontmatter | Columna en `Task` (Prisma) |
|---|---|
| `id` | `key` |
| `title` | `title` |
| `status` | `status` + `statusColumnId` |
| `priority` | `priority` |
| `assignee` | `assigneeEmail` + `assigneeId` |
| `start_date` / `due_date` | `startDate` / `dueDate` |
| `estimate` | `estimate` |
| `dependencies` | tabla `TaskDependency` |
| `parent` | `parentId` |
| `tags` | `tags` (String[]) |
| `token_budget_used` | `tokenBudgetUsed` |
| *(path real del `.md`)* | `filePath` |
| *(commit actual)* | `currentCommitHash` |

---

## 3. Esquema PostgreSQL/Prisma (índice + plano operativo)

> Convenciones: IDs `cuid()`; timestamps `createdAt`/`updatedAt`; **soft delete** vía `deletedAt` (filtrado por middleware de Prisma); el tenant key es `organizationId` (el mismo `organizacionId` referido en los otros docs y usado en LEGUS).

### 3.1 Datasource, generator y enums
```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

enum RoleScope        { PLATFORM ORGANIZATION PROJECT }
enum ActorType        { HUMAN AGENT_MCP AGENT_API SYSTEM }
enum MembershipStatus { ACTIVE INVITED SUSPENDED }
enum MoscowPriority   { MUST SHOULD COULD WONT }
enum LlmProvider      { OPENAI ANTHROPIC GOOGLE AZURE_OPENAI OTHER }
enum ConflictStrategy { TAKE_HUMAN TAKE_AI MANUAL_MERGE TAKE_BASE }
enum ConflictStatus   { OPEN RESOLVED }
enum RiskType         { SCHEDULE_SLIP DEPENDENCY_BLOCK SCOPE_CREEP VELOCITY_DROP }
enum RiskSeverity     { LOW MEDIUM HIGH CRITICAL }
enum IngestType       { VOICE IMAGE TEXT }
enum IngestStatus     { PENDING PROCESSING DONE FAILED }
enum BudgetPeriod     { MONTHLY PROJECT_TOTAL }

enum Permission {
  ORG_MANAGE
  MEMBER_MANAGE
  BILLING_MANAGE
  PROJECT_VIEW
  PROJECT_MANAGE
  BOARD_CONFIGURE
  TASK_CREATE
  TASK_EDIT
  TASK_DELETE
  TASK_TRANSITION
  CONFLICT_RESOLVE
  AI_CONFIGURE
  AI_RUN
  TOKEN_BUDGET_MANAGE
  RISK_VIEW
  AUDIT_VIEW
}
```

### 3.2 Tenancy, identidad y equipos
```prisma
model Organization {
  id            String   @id @default(cuid())
  name          String
  slug          String   @unique          // empresa.legus-style subdomain
  plan          String   @default("free")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  deletedAt     DateTime?

  memberships   Membership[]
  teams         Team[]
  projects      Project[]
  roles         Role[]
  aiConnections AiProviderConnection[]
  auditLogs     AuditLog[]
  tasks         Task[]
  tokenUsages   TokenUsage[]
  ingestJobs    IngestJob[]
}

model User {
  id              String   @id @default(cuid())
  email           String   @unique
  passwordHash    String                      // Argon2
  mfaEnabled      Boolean  @default(false)
  mfaSecretEnc    String?                      // cifrado en reposo
  displayName     String
  isSuperadmin    Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime?

  memberships     Membership[]
  roleAssignments RoleAssignment[]
  teamMembers     TeamMember[]
  assignedTasks   Task[]               @relation("TaskAssignee")
  auditLogs       AuditLog[]           @relation("AuditActorUser")
  resolvedConflicts ConflictResolution[] @relation("ConflictResolver")
  ingestJobs      IngestJob[]          @relation("IngestCreator")
}

model Membership {
  id             String           @id @default(cuid())
  userId         String
  organizationId String
  status         MembershipStatus @default(ACTIVE)
  createdAt      DateTime         @default(now())

  user           User         @relation(fields: [userId], references: [id])
  organization   Organization @relation(fields: [organizationId], references: [id])

  @@unique([userId, organizationId])
  @@index([organizationId])
}

model Team {
  id             String   @id @default(cuid())
  organizationId String
  name           String
  createdAt      DateTime @default(now())
  deletedAt      DateTime?

  organization   Organization  @relation(fields: [organizationId], references: [id])
  members        TeamMember[]
  projects       ProjectTeam[]

  @@index([organizationId])
}

model TeamMember {
  id        String   @id @default(cuid())
  teamId    String
  userId    String
  createdAt DateTime @default(now())

  team      Team @relation(fields: [teamId], references: [id])
  user      User @relation(fields: [userId], references: [id])

  @@unique([teamId, userId])
}
```

### 3.3 Proyecto, repositorio Git y tablero
```prisma
model Project {
  id             String   @id @default(cuid())
  organizationId String
  name           String
  slug           String
  description     String?
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt
  deletedAt      DateTime?

  organization   Organization @relation(fields: [organizationId], references: [id])
  repository     GitRepository?
  columns        BoardColumn[]
  tasks          Task[]
  teams          ProjectTeam[]
  skill          AgentSkill?
  tokenBudget    TokenBudget?
  aiConnections  AiProviderConnection[]
  auditLogs      AuditLog[]
  tokenUsages    TokenUsage[]
  riskFlags      RiskFlag[]
  conflicts      ConflictResolution[]
  ingestJobs     IngestJob[]

  @@unique([organizationId, slug])
  @@index([organizationId])
}

model ProjectTeam {
  id        String @id @default(cuid())
  projectId String
  teamId    String

  project   Project @relation(fields: [projectId], references: [id])
  team      Team    @relation(fields: [teamId], references: [id])

  @@unique([projectId, teamId])
}

model GitRepository {
  id                String   @id @default(cuid())
  projectId         String   @unique
  repoPath          String                 // ubicación física del repo
  defaultBranch     String   @default("main")
  lastIndexedCommit String?
  lastIndexedAt     DateTime?

  project           Project @relation(fields: [projectId], references: [id])
}

model BoardColumn {                         // estados configurables del Canvas
  id         String   @id @default(cuid())
  projectId  String
  key        String                          // slug: "analisis", "desarrollo"...
  label      String                          // "Análisis", "Desarrollo"...
  order      Int
  isInitial  Boolean  @default(false)
  isTerminal Boolean  @default(false)
  createdAt  DateTime @default(now())

  project    Project @relation(fields: [projectId], references: [id])
  tasks      Task[]

  @@unique([projectId, key])
  @@index([projectId, order])
}
```

### 3.4 Task: el índice del `.md`
```prisma
model Task {
  id               String   @id @default(cuid())
  key              String                       // frontmatter `id`: "TASK-1042"
  organizationId   String                       // denormalizado para RLS
  projectId        String
  filePath         String                       // ruta del .md en el repo
  currentCommitHash String?

  title            String
  status           String                       // slug; espeja BoardColumn.key
  statusColumnId   String?
  priority         MoscowPriority?
  assigneeEmail    String?
  assigneeId       String?
  startDate        DateTime?
  dueDate          DateTime?
  estimate         Float?
  parentId         String?
  tags             String[]                     @default([])
  tokenBudgetUsed  Int      @default(0)
  bodyText         String?                       // espejo del cuerpo para FTS
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt
  deletedAt        DateTime?

  organization     Organization @relation(fields: [organizationId], references: [id])
  project          Project      @relation(fields: [projectId], references: [id])
  statusColumn     BoardColumn? @relation(fields: [statusColumnId], references: [id])
  assignee         User?        @relation("TaskAssignee", fields: [assigneeId], references: [id])
  parent           Task?        @relation("Subtasks", fields: [parentId], references: [id])
  children         Task[]       @relation("Subtasks")
  dependencies     TaskDependency[] @relation("TaskDeps")
  dependents       TaskDependency[] @relation("TaskDependedOn")
  auditLogs        AuditLog[]
  riskFlags        RiskFlag[]
  conflicts        ConflictResolution[]
  tokenUsages      TokenUsage[]

  @@unique([projectId, key])
  @@index([organizationId, projectId, status])
  @@index([projectId, parentId])
  @@index([assigneeId])
  @@index([dueDate])
}

model TaskDependency {                       // grafo para Gantt / PERT
  id          String @id @default(cuid())
  taskId      String                          // tarea dependiente
  dependsOnId String                          // prerequisito
  createdAt   DateTime @default(now())

  task        Task @relation("TaskDeps",       fields: [taskId],      references: [id])
  dependsOn   Task @relation("TaskDependedOn", fields: [dependsOnId], references: [id])

  @@unique([taskId, dependsOnId])
  @@index([dependsOnId])
}
```

### 3.5 RBAC granular
```prisma
model Role {
  id             String      @id @default(cuid())
  organizationId String?                       // null = rol de sistema
  scope          RoleScope
  key            String                         // "project_manager", "qa_tester"...
  name           String
  permissions    Permission[]
  isSystem       Boolean     @default(false)
  createdAt      DateTime    @default(now())

  organization   Organization?    @relation(fields: [organizationId], references: [id])
  assignments    RoleAssignment[]

  @@unique([organizationId, scope, key])
}

model RoleAssignment {
  id        String    @id @default(cuid())
  userId    String
  roleId    String
  scopeType RoleScope                          // ORGANIZATION | PROJECT
  scopeId   String                             // id de la org o del proyecto
  createdAt DateTime  @default(now())

  user      User @relation(fields: [userId], references: [id])
  role      Role @relation(fields: [roleId], references: [id])

  @@unique([userId, roleId, scopeType, scopeId])
  @@index([scopeType, scopeId])
}
```

### 3.6 Auditoría inmutable
```prisma
model AuditLog {                             // append-only: sin updatedAt ni deletedAt
  id              String    @id @default(cuid())
  organizationId  String
  projectId       String?
  taskId          String?
  actorType       ActorType
  actorUserId     String?                      // si HUMAN
  actorAgentId    String?                      // identificador del agente (MCP/API)
  action          String                        // "TASK_STATUS_CHANGE", "MERGE_RESOLVE"...
  entityType      String
  entityId        String
  gitCommitHash   String?
  diff            Json?
  metadata        Json?
  createdAt       DateTime  @default(now())

  organization    Organization @relation(fields: [organizationId], references: [id])
  project         Project?     @relation(fields: [projectId], references: [id])
  task            Task?        @relation(fields: [taskId], references: [id])
  actorUser       User?        @relation("AuditActorUser", fields: [actorUserId], references: [id])

  @@index([organizationId, createdAt])
  @@index([taskId, createdAt])
}
```

### 3.7 IA: conexiones, skill, presupuesto y consumo
```prisma
model AiProviderConnection {
  id             String      @id @default(cuid())
  organizationId String
  projectId      String?                       // null = disponible para toda la org
  provider       LlmProvider
  label          String
  encryptedApiKey String                        // cifrada en reposo; nunca al cliente
  keyVersion     Int         @default(1)
  rotatedAt      DateTime?
  createdAt      DateTime    @default(now())
  deletedAt      DateTime?

  organization   Organization @relation(fields: [organizationId], references: [id])
  project        Project?     @relation(fields: [projectId], references: [id])

  @@index([organizationId])
}

model AgentSkill {                           // Skill autogenerado por proyecto
  id             String   @id @default(cuid())
  projectId      String   @unique
  content        String                         // texto del Skill
  version        Int      @default(1)
  sourceRulesHash String                        // hash de las reglas que lo originaron
  generatedAt    DateTime @default(now())

  project        Project @relation(fields: [projectId], references: [id])
}

model TokenBudget {
  id             String      @id @default(cuid())
  projectId      String      @unique
  period         BudgetPeriod @default(PROJECT_TOTAL)
  limitTokens    BigInt
  consumedTokens BigInt      @default(0)
  hardStop       Boolean     @default(true)    // frena al agente al límite
  resetAt        DateTime?
  createdAt      DateTime    @default(now())

  project        Project @relation(fields: [projectId], references: [id])
}

model TokenUsage {
  id                String    @id @default(cuid())
  organizationId    String
  projectId         String
  taskId            String?
  actorType         ActorType
  agentConnectionId String?
  tokensInput       Int       @default(0)
  tokensOutput      Int       @default(0)
  costEstimate      Decimal?  @db.Decimal(12, 6)
  createdAt         DateTime  @default(now())

  organization      Organization @relation(fields: [organizationId], references: [id])
  project           Project      @relation(fields: [projectId], references: [id])
  task              Task?        @relation(fields: [taskId], references: [id])

  @@index([projectId, createdAt])
}
```

### 3.8 Conflictos, riesgo y entradas multimodales
```prisma
model ConflictResolution {                   // merge de 3 vías humano/IA
  id             String          @id @default(cuid())
  projectId      String
  taskId         String
  baseCommit     String
  humanCommit    String?
  aiCommit       String?
  resolvedCommit String?
  strategy       ConflictStrategy?
  status         ConflictStatus  @default(OPEN)
  resolvedById   String?
  createdAt      DateTime        @default(now())
  resolvedAt     DateTime?

  project        Project @relation(fields: [projectId], references: [id])
  task           Task    @relation(fields: [taskId], references: [id])
  resolvedBy     User?   @relation("ConflictResolver", fields: [resolvedById], references: [id])

  @@index([projectId, status])
}

model RiskFlag {                             // predictive risk scoring
  id              String       @id @default(cuid())
  projectId       String
  taskId          String
  type            RiskType
  severity        RiskSeverity
  message         String
  predictedSlipDays Int?
  isActive        Boolean      @default(true)
  detectedAt      DateTime     @default(now())
  resolvedAt      DateTime?

  project         Project @relation(fields: [projectId], references: [id])
  task            Task    @relation(fields: [taskId], references: [id])

  @@index([projectId, isActive])
}

model IngestJob {                            // voz / foto de pizarra → tareas
  id             String       @id @default(cuid())
  organizationId String
  projectId      String
  type           IngestType
  status         IngestStatus @default(PENDING)
  sourceRef      String                         // key en object storage
  resultTaskKeys String[]     @default([])
  createdById    String
  createdAt      DateTime     @default(now())
  completedAt    DateTime?

  organization   Organization @relation(fields: [organizationId], references: [id])
  project        Project      @relation(fields: [projectId], references: [id])
  createdBy      User         @relation("IngestCreator", fields: [createdById], references: [id])

  @@index([projectId, status])
}
```

---

## 4. Aislamiento multi-tenant (Row-Level Security)

Prisma no gestiona RLS por sí solo: se activa con SQL en una migración y se setea el tenant por transacción. Patrón:

```sql
-- 1) Activar RLS en cada tabla con organizationId
ALTER TABLE "Task" ENABLE ROW LEVEL SECURITY;

-- 2) Política de aislamiento por tenant
CREATE POLICY tenant_isolation ON "Task"
  USING ("organizationId" = current_setting('app.current_org', true));

-- 3) En cada request, dentro de la transacción del request:
--    SET LOCAL app.current_org = '<organizationId del JWT>';
```

Se repite para toda tabla tenant-scoped (`Project`, `BoardColumn`, `Task`, `AuditLog`, `AiProviderConnection`, `TokenUsage`, `RiskFlag`, `ConflictResolution`, `IngestJob`, etc.). El `organizationId` se denormaliza en `Task` justamente para que la política sea barata y directa.

---

## 5. Índices y rendimiento

- **Claves de tenant + consulta:** `@@index([organizationId, projectId, status])` en `Task` cubre el render del Canvas.
- **WBS:** `@@index([projectId, parentId])` para armar el árbol.
- **Gantt / vencimientos:** `@@index([dueDate])` y el grafo `TaskDependency`.
- **Auditoría:** índices por `(organizationId, createdAt)` y `(taskId, createdAt)`.
- **Full-text search:** `bodyText` indexado con `tsvector` (GIN) vía migración SQL para búsqueda dentro del cuerpo.
- **Connection pooling:** PgBouncer delante de PostgreSQL.
- **N+1:** selección explícita en Prisma (`select`/`include` acotados).

---

## 6. Re-indexado desde Git (verdad → índice)

Flujo del **Sync Engine** cuando un `.md` cambia (push de agente o edición externa):

1. Detectar commit nuevo en el repo del proyecto.
2. Parsear el frontmatter de los archivos afectados y **validar** contra el contrato (§2).
3. *Upsert* del `Task` correspondiente y reconstrucción de `TaskDependency`.
4. Resolver `assigneeEmail → assigneeId` y `status → statusColumnId`.
5. Si la validación falla o hay edición concurrente humano/IA → crear `ConflictResolution` (OPEN) en lugar de pisar.
6. Registrar todo en `AuditLog` con `actorType` y `gitCommitHash`.
7. *Push* por WebSocket a los clientes; si cambió `status`, la tarjeta se reubica sola.

**Reconstrucción total:** ante sospecha de drift, el índice de un proyecto puede borrarse y regenerarse íntegro recorriendo el repo desde el primer commit. PostgreSQL es desechable; los `.md` no.

---

## 7. Convenciones de migración

- **Prisma Migrate** versiona el esquema; cada cambio es una migración reversible.
- **Soft delete:** `deletedAt` + middleware que filtra por defecto; nunca `DELETE` físico de contenido auditable.
- **RLS y FTS** se agregan como migraciones SQL manuales (Prisma las respeta).
- **Disciplina de ramas:** las migraciones se generan y prueban en `develop`; `main` (VPS) solo recibe el merge manual validado.

---

*Fin de `DATA_MODEL.md`.*
