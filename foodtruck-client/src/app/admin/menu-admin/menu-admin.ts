import { Component, OnInit, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';
import {Observable} from 'rxjs';
import { MenuAdminService, MenuItemAdmin, MenuItemInput } from './menu-admin.service';

@Component({
  selector: 'app-menu-admin',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  templateUrl: './menu-admin.html',
  styleUrl: './menu-admin.css',
})
export class MenuAdmin implements OnInit {
  private api = inject(MenuAdminService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  items = signal<MenuItemAdmin[]>([]);
  loading = signal(true);
  error = signal('');
  saving = signal(false);
  editingId = signal<number | null>(null);

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    category: ['', Validators.required],
    description: [''],
    price: [0, [Validators.required, Validators.min(0), Validators.max(10000)]],
    isAvailable: [true],
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.api.getAll().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: (err) => this.handleError(err),
    });
  }

  edit(item: MenuItemAdmin) {
    this.editingId.set(item.id);
    this.form.setValue({
      name: item.name,
      category: item.category,
      description: item.description ?? '',
      price: item.price,
      isAvailable: item.isAvailable,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancel() {
    this.editingId.set(null);
    this.form.reset({ name: '', category: '', description: '', price: 0, isAvailable: true });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const body: MenuItemInput = {
      name: v.name.trim(),
      category: v.category.trim(),
      description: v.description.trim() || null,
      price: v.price,
      isAvailable: v.isAvailable,
    };
    this.saving.set(true);
    const id = this.editingId();
    const call: Observable<unknown> = id === null ? this.api.create(body) : this.api.update(id, body);
    call.subscribe({
      next: () => {
        this.saving.set(false);
        this.cancel();
        this.load();
      },
      error: (err) => {
        this.saving.set(false);
        this.handleError(err);
      },
    });
  }

  toggle(item: MenuItemAdmin) {
    const body: MenuItemInput = {
      name: item.name,
      category: item.category,
      description: item.description,
      price: item.price,
      isAvailable: !item.isAvailable,
    };
    this.api.update(item.id, body).subscribe({
      next: () => this.load(),
      error: (err) => this.handleError(err),
    });
  }

  remove(item: MenuItemAdmin) {
    if (!confirm(`Delete "${item.name}"?`)) return;
    this.api.remove(item.id).subscribe({
      next: () => this.load(),
      error: (err) => this.handleError(err),
    });
  }

  private handleError(err: { status?: number; error?: any }) {
    this.loading.set(false);
    if (err.status === 401) {
      this.auth.logout();
      this.router.navigate(['/login']);
      return;
    }
    if (err.status === 400 && err.error?.errors) {
      this.error.set((Object.values(err.error.errors).flat() as string[]).join(' '));
      return;
    }
    this.error.set('Something went wrong. Try again.');
  }
}