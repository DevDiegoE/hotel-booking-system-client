import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface AppNotification {
  id: string;
  message: string;
  type: NotificationType;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  readonly notifications$ = this.notificationsSubject.asObservable();

  success(message: string): void {
    this.show(message, 'success');
  }

  error(message: string): void {
    this.show(message, 'error');
  }

  warning(message: string): void {
    this.show(message, 'warning');
  }

  info(message: string): void {
    this.show(message, 'info');
  }

  dismiss(id: string): void {
    this.notificationsSubject.next(
      this.notificationsSubject.value.filter((notification) => notification.id !== id)
    );
  }

  private show(message: string, type: NotificationType): void {
    const id = `notification_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const notification: AppNotification = { id, message, type };

    this.notificationsSubject.next([
      notification,
      ...this.notificationsSubject.value.slice(0, 2),
    ]);

    setTimeout(() => this.dismiss(id), type === 'error' ? 6000 : 4200);
  }
}
