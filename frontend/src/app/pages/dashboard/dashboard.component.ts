import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { OrganizationsService } from '../../services/organizations.service';
import { ProjectsService } from '../../services/projects.service';
import { Organization, Project } from '../../models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private orgsSvc = inject(OrganizationsService);
  private projectsSvc = inject(ProjectsService);
  private router = inject(Router);

  user = this.auth.currentUser();
  orgs = signal<Organization[]>([]);
  selectedOrg = signal<Organization | null>(null);
  projects = signal<Project[]>([]);
  loading = signal(false);

  showCreateOrg = signal(false);
  showCreateProject = signal(false);
  newOrgName = '';
  newOrgSlug = '';
  newProjectName = '';
  newProjectSlug = '';

  ngOnInit(): void {
    this.loadOrgs();
  }

  loadOrgs(): void {
    this.orgsSvc.list().subscribe((orgs) => {
      this.orgs.set(orgs);
      if (orgs.length > 0) {
        this.selectOrg(orgs[0]);
      }
    });
  }

  selectOrg(org: Organization): void {
    this.selectedOrg.set(org);
    this.projectsSvc.list(org.id).subscribe((projects) => this.projects.set(projects));
  }

  createOrg(): void {
    if (!this.newOrgName || !this.newOrgSlug) return;
    this.orgsSvc.create(this.newOrgName, this.newOrgSlug).subscribe((org) => {
      this.orgs.update((list) => [...list, org]);
      this.selectOrg(org);
      this.showCreateOrg.set(false);
      this.newOrgName = '';
      this.newOrgSlug = '';
    });
  }

  createProject(): void {
    const org = this.selectedOrg();
    if (!org || !this.newProjectName || !this.newProjectSlug) return;
    this.projectsSvc.create(org.id, this.newProjectName, this.newProjectSlug).subscribe((project) => {
      this.projects.update((list) => [...list, project]);
      this.showCreateProject.set(false);
      this.newProjectName = '';
      this.newProjectSlug = '';
    });
  }

  openProject(project: Project): void {
    this.router.navigate(['/board', project.id]);
  }

  logout(): void {
    this.auth.clearSession();
    this.router.navigate(['/auth/login']);
  }
}
