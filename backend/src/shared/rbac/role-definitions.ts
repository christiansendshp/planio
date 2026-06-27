import { Permission, RoleScope } from '@prisma/client';

export interface RoleDefinition {
  key: string;
  name: string;
  scope: RoleScope;
  permissions: Permission[];
  isSystem: boolean;
}

export const ORG_ADMIN_PERMISSIONS: Permission[] = [
  'ORG_MANAGE',
  'MEMBER_MANAGE',
  'BILLING_MANAGE',
  'PROJECT_VIEW',
  'PROJECT_MANAGE',
  'BOARD_CONFIGURE',
  'TASK_CREATE',
  'TASK_EDIT',
  'TASK_DELETE',
  'TASK_TRANSITION',
  'CONFLICT_RESOLVE',
  'AI_CONFIGURE',
  'AI_RUN',
  'TOKEN_BUDGET_MANAGE',
  'RISK_VIEW',
  'AUDIT_VIEW',
];

export const PROJECT_ROLES: RoleDefinition[] = [
  {
    key: 'sponsor',
    name: 'Patrocinador (Sponsor)',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW'],
    isSystem: true,
  },
  {
    key: 'steering_committee',
    name: 'Comité Directivo',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW'],
    isSystem: true,
  },
  {
    key: 'project_manager',
    name: 'Gerente de Proyecto',
    scope: RoleScope.PROJECT,
    permissions: [
      'PROJECT_VIEW',
      'PROJECT_MANAGE',
      'BOARD_CONFIGURE',
      'TASK_CREATE',
      'TASK_EDIT',
      'TASK_DELETE',
      'TASK_TRANSITION',
      'CONFLICT_RESOLVE',
      'AI_CONFIGURE',
      'AI_RUN',
      'RISK_VIEW',
      'AUDIT_VIEW',
    ],
    isSystem: true,
  },
  {
    key: 'change_manager',
    name: 'Gestor del Cambio',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW', 'TASK_EDIT', 'TASK_TRANSITION'],
    isSystem: true,
  },
  {
    key: 'tech_lead',
    name: 'Líder Técnico / Arquitecto',
    scope: RoleScope.PROJECT,
    permissions: [
      'PROJECT_VIEW',
      'TASK_CREATE',
      'TASK_EDIT',
      'TASK_TRANSITION',
      'AI_CONFIGURE',
      'AI_RUN',
    ],
    isSystem: true,
  },
  {
    key: 'developer',
    name: 'Desarrollador / Ing. de Datos',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW', 'TASK_EDIT', 'TASK_TRANSITION'],
    isSystem: true,
  },
  {
    key: 'security_specialist',
    name: 'Especialista en Seguridad',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW', 'RISK_VIEW', 'AUDIT_VIEW'],
    isSystem: true,
  },
  {
    key: 'business_analyst',
    name: 'Analista Funcional (BA)',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW', 'TASK_CREATE', 'TASK_EDIT'],
    isSystem: true,
  },
  {
    key: 'key_user',
    name: 'Usuario Clave',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW'],
    isSystem: true,
  },
  {
    key: 'qa_tester',
    name: 'Analista de QA (Tester)',
    scope: RoleScope.PROJECT,
    permissions: ['PROJECT_VIEW', 'TASK_EDIT', 'TASK_TRANSITION'],
    isSystem: true,
  },
];
