import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';

export interface MenuItemAdmin {
  id: number;
  name: string;
  description: string | null;
  price: number;
  category: string;
  isAvailable: boolean;
}

export interface MenuItemInput {
  name: string;
  description: string | null;
  price: number;
  category: string;
  isAvailable: boolean;
}

@Injectable({ providedIn: 'root' })
export class MenuAdminService {
  private http = inject(HttpClient);
  private url = 'http://localhost:5077/api/admin/menu';

  getAll() {
    return this.http.get<MenuItemAdmin[]>(this.url);
  }
  create(item: MenuItemInput) {
    return this.http.post<MenuItemAdmin>(this.url, item);
  }
  update(id: number, item: MenuItemInput) {
    return this.http.put<void>(`${this.url}/${id}`, item);
  }
  remove(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}