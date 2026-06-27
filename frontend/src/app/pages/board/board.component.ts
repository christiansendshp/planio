import {
  Component,
  inject,
  signal,
  OnInit,
  OnDestroy,
  computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ProjectsService } from '../../services/projects.service';
import { TasksService, CreateTaskInput } from '../../services/tasks.service';
import { RealtimeService } from '../../services/realtime.service';
import { BoardColumn, Project, Task } from '../../models/models';

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './board.component.html',
  styleUrl: './board.component.scss',
})
export class BoardComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private projectsSvc = inject(ProjectsService);
  private tasksSvc = inject(TasksService);
  private realtime = inject(RealtimeService);

  private destroy$ = new Subject<void>();

  project = signal<Project | null>(null);
  columns = signal<BoardColumn[]>([]);
  tasks = signal<Task[]>([]);
  loading = signal(true);

  draggedKey: string | null = null;

  // modal de edición
  editing = signal(false);
  editingTask = signal<Task | null>(null);
  editTitle = '';
  editBody = '';
  editPriority = '';
  editTags = '';

  // modal de creación
  creating = signal(false);
  createStatus = '';
  createTitle = '';

  tasksByColumn = computed(() => {
    const map: Record<string, Task[]> = {};
    for (const col of this.columns()) {
      map[col.key] = [];
    }
    for (const task of this.tasks()) {
      if (map[task.status]) {
        map[task.status].push(task);
      }
    }
    return map;
  });

  ngOnInit(): void {
    const projectId = this.route.snapshot.paramMap.get('id')!;
    this.load(projectId);
    this.realtime.connect();
    this.realtime.on('task:created', (p) => this.handleRealtime('created', p as Task));
    this.realtime.on('task:updated', (p) => this.handleRealtime('updated', p as Task));
    this.realtime.on('task:moved', (p) => this.handleRealtime('moved', p as Task));
    this.realtime.on('task:deleted', (p) => this.handleRealtime('deleted', p as { id: string }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.realtime.disconnect();
  }

  load(projectId: string): void {
    this.projectsSvc.get(projectId).subscribe((project) => {
      this.project.set(project);
      this.columns.set(project.columns ?? []);
      this.realtime.joinProject(projectId);
      this.tasksSvc.list(projectId).subscribe((tasks) => {
        this.tasks.set(tasks);
        this.loading.set(false);
      });
    });
  }

  handleRealtime(event: string, payload: Task | { id: string }): void {
    if (event === 'deleted') {
      this.tasks.update((list) => list.filter((t) => t.id !== (payload as { id: string }).id));
      return;
    }
    const task = payload as Task;
    this.tasks.update((list) => {
      const idx = list.findIndex((t) => t.id === task.id);
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = task;
        return copy;
      }
      return [...list, task];
    });
  }

  onDragStart(key: string): void {
    this.draggedKey = key;
  }

  onDragEnd(): void {
    this.draggedKey = null;
  }

  onDrop(status: string): void {
    const key = this.draggedKey;
    this.draggedKey = null;
    if (!key) return;
    const task = this.tasks().find((t) => t.key === key);
    if (!task || task.status === status) return;

    const projectId = this.project()!.id;
    this.tasksSvc.transition(projectId, key, status).subscribe({
      error: () => this.load(projectId),
    });
  }

  openCreate(status: string): void {
    this.createStatus = status;
    this.createTitle = '';
    this.creating.set(true);
  }

  confirmCreate(): void {
    const projectId = this.project()!.id;
    const input: CreateTaskInput = {
      title: this.createTitle,
      status: this.createStatus,
    };
    this.tasksSvc.create(projectId, input).subscribe(() => {
      this.creating.set(false);
    });
  }

  openEdit(task: Task): void {
    this.editingTask.set(task);
    this.editTitle = task.title;
    this.editBody = '';
    this.editPriority = task.priority ?? '';
    this.editTags = task.tags.join(', ');
    this.editing.set(true);

    const projectId = this.project()!.id;
    this.tasksSvc.get(projectId, task.key).subscribe((full) => {
      this.editBody = full.body ?? '';
    });
  }

  confirmEdit(): void {
    const task = this.editingTask();
    if (!task) return;
    const projectId = this.project()!.id;
    this.tasksSvc
      .update(projectId, task.key, {
        title: this.editTitle,
        body: this.editBody,
        priority: this.editPriority || undefined,
        tags: this.editTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      })
      .subscribe(() => {
        this.editing.set(false);
        this.editingTask.set(null);
      });
  }

  deleteTask(): void {
    const task = this.editingTask();
    if (!task) return;
    const projectId = this.project()!.id;
    this.tasksSvc.remove(projectId, task.key).subscribe(() => {
      this.editing.set(false);
      this.editingTask.set(null);
    });
  }

  back(): void {
    this.router.navigate(['/app']);
  }

  priorityLabel(p?: string): string {
    if (!p) return '';
    const map: Record<string, string> = {
      MUST: 'Must',
      SHOULD: 'Should',
      COULD: 'Could',
      WONT: "Won't",
    };
    return map[p] ?? p;
  }
}
