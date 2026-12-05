// Author: Filip Vondrák (xvondr00)

import {
  Component,
  inject,
  input,
  InputSignal,
  model,
  ModelSignal,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { UserBalanceResponse } from '../../models/finances.model';
import { AuthService } from '../../services/auth-service';

@Component({
  imports: [NgIcon],
  providers: [
    provideIcons({
      lucideCheck,
    }),
  ],
  selector: 'app-user-selection-list',
  templateUrl: './user-selection-list.html',
  styleUrl: './user-selection-list.scss',
})
export class UserSelectionList implements FormValueControl<string[]> {
  /* Inputs & Model */
  readonly users: InputSignal<UserBalanceResponse[]> = input.required<UserBalanceResponse[]>();
  readonly label: InputSignal<string> = input<string>('Rozdělit mezi uživatele');
  readonly value: ModelSignal<string[]> = model<string[]>([]);
  readonly showSelectAll: InputSignal<boolean> = input<boolean>(true);
  readonly disabled: InputSignal<boolean> = input<boolean>(false);

  /* DI imports */
  protected readonly authService: AuthService = inject(AuthService);

  protected isUserSelected(userId: string): boolean {
    return this.value().includes(userId);
  }

  protected toggleUserSelection(userId: string): void {
    if (this.disabled()) return;

    const current: string[] = this.value();
    const exists: boolean = current.includes(userId);
    const next: string[] = exists
      ? current.filter((id: string): boolean => id !== userId)
      : [...current, userId];

    this.value.set(next);
  }

  protected isAllSelected(): boolean {
    const usersList: UserBalanceResponse[] = this.users();
    return usersList.length > 0 && this.value().length === usersList.length;
  }

  protected toggleSelectAllUsers(): void {
    if (this.disabled()) return;

    const usersList: UserBalanceResponse[] = this.users();
    const currentCount: number = this.value().length;
    const next: string[] =
      currentCount === usersList.length
        ? []
        : usersList.map((u: UserBalanceResponse): string => u.id);

    this.value.set(next);
  }
}
