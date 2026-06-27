import { Injectable, BadRequestException } from '@nestjs/common';
import matter from 'gray-matter';
import { MoscowPriority } from '@prisma/client';

export interface TaskFrontmatter {
  id: string;
  title: string;
  status: string;
  priority?: MoscowPriority;
  assignee?: string;
  start_date?: string;
  due_date?: string;
  estimate?: number;
  dependencies?: string[];
  parent?: string;
  tags?: string[];
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  token_budget_used?: number;
}

export interface ParsedCard {
  data: TaskFrontmatter;
  body: string;
}

const KEY_REGEX = /^[A-Z]+-\d+$/;
const PRIORITY_MAP: Record<string, MoscowPriority> = {
  must: MoscowPriority.MUST,
  should: MoscowPriority.SHOULD,
  could: MoscowPriority.COULD,
  wont: MoscowPriority.WONT,
};

const PRIORITY_TO_FM: Record<MoscowPriority, string> = {
  MUST: 'must',
  SHOULD: 'should',
  COULD: 'could',
  WONT: 'wont',
};

@Injectable()
export class FrontmatterService {
  parse(raw: string): ParsedCard {
    let parsed;
    try {
      parsed = matter(raw);
    } catch (e) {
      throw new BadRequestException('Frontmatter YAML inválido');
    }
    const data = parsed.data as TaskFrontmatter;
    this.validate(data);
    return { data, body: parsed.content.trim() };
  }

  validate(data: TaskFrontmatter): void {
    if (!data.id || !KEY_REGEX.test(data.id)) {
      throw new BadRequestException(`id inválido (debe cumplir ${KEY_REGEX})`);
    }
    if (!data.title || typeof data.title !== 'string' || data.title.length === 0) {
      throw new BadRequestException('title es requerido');
    }
    if (!data.status || typeof data.status !== 'string') {
      throw new BadRequestException('status es requerido');
    }
    if (data.priority && !PRIORITY_MAP[data.priority.toLowerCase()]) {
      throw new BadRequestException('priority inválido (must|should|could|wont)');
    }
    if (
      data.start_date &&
      data.due_date &&
      new Date(data.start_date) > new Date(data.due_date)
    ) {
      throw new BadRequestException('start_date no puede ser posterior a due_date');
    }
  }

  normalizePriority(value?: string): MoscowPriority | undefined {
    if (!value) return undefined;
    return PRIORITY_MAP[value.toLowerCase()];
  }

  priorityToFrontmatter(value?: MoscowPriority | null): string | undefined {
    if (!value) return undefined;
    return PRIORITY_TO_FM[value];
  }

  serialize(data: TaskFrontmatter, body: string): string {
    const ordered: Record<string, unknown> = {
      id: data.id,
      title: data.title,
      status: data.status,
    };
    if (data.priority) ordered.priority = PRIORITY_TO_FM[this.normalizePriority(data.priority) ?? MoscowPriority.MUST] ?? data.priority;
    if (data.assignee) ordered.assignee = data.assignee;
    if (data.start_date) ordered.start_date = data.start_date;
    if (data.due_date) ordered.due_date = data.due_date;
    if (data.estimate !== undefined) ordered.estimate = data.estimate;
    if (data.dependencies && data.dependencies.length) ordered.dependencies = data.dependencies;
    if (data.parent) ordered.parent = data.parent;
    if (data.tags && data.tags.length) ordered.tags = data.tags;
    if (data.created_by) ordered.created_by = data.created_by;
    if (data.created_at) ordered.created_at = data.created_at;
    if (data.updated_at) ordered.updated_at = data.updated_at;
    if (data.token_budget_used !== undefined) ordered.token_budget_used = data.token_budget_used;

    return matter.stringify(body, ordered);
  }
}
