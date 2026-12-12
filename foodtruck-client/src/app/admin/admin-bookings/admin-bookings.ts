import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { RouterLink } from '@angular/router';
import { AdminService, Booking } from '../admin.spec';
import { AuthService } from '../../auth.service';
import { BookingNotificationsService } from '../booking-notifications.spec';
import { OnDestroy } from '@angular/core' ;
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-admin-bookings',
  imports: [DatePipe, RouterLink],
  templateUrl: './admin-bookings.html',
  styleUrl: './admin-bookings.css',
})
export class AdminBookings implements OnInit, OnDestroy {
  private admin = inject(AdminService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private notif = inject(BookingNotificationsService);
  private sub?: Subscription;

  bookings = signal<Booking[]>([]);
  loading = signal(true);
  error = signal('');

  private byPriority = (a: Booking, b: Booking): number => {
  const rank = (x: Booking) => (x.status === 'Pending' ? 0 : 1);
  return rank(a) - rank(b) || b.id - a.id;
};

  ngOnInit() {
    this.load();
    this.notif.start();
    this.sub = this.notif.bookingCreated$.subscribe((booking) => {
      this.load();
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    this.notif.stop();
  }
  
load() {
  this.admin.getBookings().subscribe({
    next: (list) => {
      this.bookings.set([...list].sort(this.byPriority));
      this.loading.set(false);
    },
    error: (err) => this.handleError(err),
  });
}

  setStatus(id: number, action: 'confirm' | 'decline') {
    const call = action === 'confirm' ? this.admin.confirm(id) : this.admin.decline(id);
    call.subscribe({
      next: () => this.load(),
      error: (err) => this.handleError(err),
    });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }

  private handleError(err: { status?: number }) {
    this.loading.set(false);
    if (err.status === 401) {
      this.logout();
      return;
    }
    this.error.set('Something went wrong. Try again.');
  }
}