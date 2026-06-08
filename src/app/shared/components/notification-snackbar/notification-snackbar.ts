import { AsyncPipe, NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-notification-snackbar',
  standalone: true,
  imports: [AsyncPipe, NgClass],
  templateUrl: './notification-snackbar.html',
  styleUrl: './notification-snackbar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotificationSnackbar {
  readonly notificationService = inject(NotificationService);
  readonly notifications$ = this.notificationService.notifications$;
}
