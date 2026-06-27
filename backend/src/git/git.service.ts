import { Injectable, Logger } from '@nestjs/common';
import { promises as fs } from 'fs';
import * as path from 'path';
import simpleGit, { SimpleGit } from 'simple-git';

@Injectable()
export class GitService {
  private readonly logger = new Logger(GitService.name);
  private readonly baseDir: string;

  constructor() {
    this.baseDir = process.env.GIT_REPOS_DIR || path.join(process.cwd(), '.meld-repos');
  }

  private repoPath(projectId: string): string {
    return path.join(this.baseDir, projectId);
  }

  private async git(projectId: string): Promise<SimpleGit> {
    const repoPath = this.repoPath(projectId);
    await fs.mkdir(repoPath, { recursive: true });
    return simpleGit(repoPath);
  }

  async ensureRepo(projectId: string): Promise<string> {
    const repoPath = this.repoPath(projectId);
    await fs.mkdir(repoPath, { recursive: true });
    const git = simpleGit(repoPath);
    const isRepo = await git.checkIsRepo();
    if (!isRepo) {
      await git.init();
      await git.addConfig('commit.gpgsign', 'false');
      await git.addConfig('user.name', 'MELD Sync');
      await git.addConfig('user.email', 'sync@meld.local');
      // initial commit so HEAD exists
      const readmePath = path.join(repoPath, '.gitkeep');
      await fs.writeFile(readmePath, '');
      await git.add('.gitkeep');
      await git.commit('chore: init project repository');
    }
    return repoPath;
  }

  async writeFile(projectId: string, relPath: string, content: string): Promise<void> {
    const repoPath = await this.ensureRepo(projectId);
    const fullPath = path.join(repoPath, relPath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');
  }

  async readFile(projectId: string, relPath: string): Promise<string> {
    const repoPath = this.repoPath(projectId);
    const fullPath = path.join(repoPath, relPath);
    return fs.readFile(fullPath, 'utf-8');
  }

  async exists(projectId: string, relPath: string): Promise<boolean> {
    try {
      const repoPath = this.repoPath(projectId);
      await fs.access(path.join(repoPath, relPath));
      return true;
    } catch {
      return false;
    }
  }

  async deleteFile(projectId: string, relPath: string): Promise<void> {
    const repoPath = this.repoPath(projectId);
    await fs.rm(path.join(repoPath, relPath), { force: true });
  }

  async commit(
    projectId: string,
    message: string,
    actor: { name: string; email: string },
  ): Promise<string | null> {
    const git = await this.git(projectId);
    await git.add('-A');
    const status = await git.status();
    if (!status.files.length) {
      const log = await git.log({ maxCount: 1 });
      return log.latest?.hash ?? null;
    }
    const author = `${actor.name} <${actor.email}>`;
    await git.commit(message, ['--author', author]);
    const log = await git.log({ maxCount: 1 });
    return log.latest?.hash ?? null;
  }

  async currentCommit(projectId: string): Promise<string | null> {
    const git = await this.git(projectId);
    const isRepo = await git.checkIsRepo();
    if (!isRepo) return null;
    try {
      const log = await git.log({ maxCount: 1 });
      return log.latest?.hash ?? null;
    } catch {
      return null;
    }
  }

  async listMarkdownFiles(projectId: string): Promise<string[]> {
    const repoPath = this.repoPath(projectId);
    const result: string[] = [];
    await this.walk(repoPath, repoPath, result);
    return result;
  }

  private async walk(root: string, current: string, acc: string[]): Promise<void> {
    const entries = await fs.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === '.git') continue;
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await this.walk(root, full, acc);
      } else if (entry.name.endsWith('.md')) {
        acc.push(path.relative(root, full).replace(/\\/g, '/'));
      }
    }
  }

  async getHistory(projectId: string, relPath?: string) {
    const git = await this.git(projectId);
    const isRepo = await git.checkIsRepo();
    if (!isRepo) return [];
    try {
      const log = relPath
        ? await git.log({ file: relPath, maxCount: 50 })
        : await git.log({ maxCount: 50 });
      return log.all.map((c) => ({
        hash: c.hash,
        date: c.date,
        message: c.message,
        author: c.author_name,
      }));
    } catch {
      return [];
    }
  }
}
