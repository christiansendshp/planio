export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  isSuperadmin: boolean;
}

export interface AuthResult extends AuthTokens {
  user: AuthUser;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: string;
}

export interface BoardColumn {
  id: string;
  key: string;
  label: string;
  order: number;
  isInitial: boolean;
  isTerminal: boolean;
}

export interface Project {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description?: string;
  columns?: BoardColumn[];
}

export type MoscowPriority = 'MUST' | 'SHOULD' | 'COULD' | 'WONT';

export interface Task {
  id: string;
  key: string;
  organizationId: string;
  projectId: string;
  filePath: string;
  title: string;
  status: string;
  statusColumnId?: string;
  priority?: MoscowPriority;
  assigneeEmail?: string;
  startDate?: string;
  dueDate?: string;
  estimate?: number;
  parentId?: string;
  tags: string[];
  tokenBudgetUsed: number;
  bodyText?: string;
  body?: string;
  createdAt: string;
  updatedAt: string;
}
