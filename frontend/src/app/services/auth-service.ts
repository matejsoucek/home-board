// Author: Filip Vondrák (xvondr00)

import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, Signal, signal, WritableSignal } from '@angular/core';
import { catchError, Observable, of, tap } from 'rxjs';
import { User } from '../models/user.model';
import { API_URL } from '../tokens/api-url.token';

@Service()
export class AuthService {
  private readonly http: HttpClient = inject(HttpClient);
  private readonly apiUrl: string = inject(API_URL);

  private readonly _currentUser: WritableSignal<User | null> = signal<User | null>(null);

  public readonly isUserLoggedIn: Signal<boolean> = computed(() => this._currentUser() !== null);

  public readonly user: Signal<User> = computed<User>(() => {
    const user: User | null = this._currentUser();
    if (!user) {
      throw new Error('User is not authenticated');
    }
    return user;
  });

  public loadUserFromStorage(): Observable<User | null> {
    const userId: string | null = localStorage.getItem('ITU-UserId');

    if (!userId) {
      return of(null);
    }

    return this.http.get<User>(`${this.apiUrl}/users/${userId}`).pipe(
      tap((user: User) => this._currentUser.set(user)),
      catchError((err: unknown) => {
        console.error('Failed to load user data', err);
        localStorage.removeItem('ITU-UserId');
        return of(null);
      }),
    );
  }

  public login(username: string): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/users/${username}`, {}).pipe(
      tap((user: User) => {
        localStorage.setItem('ITU-UserId', user.id);
        this._currentUser.set(user);
      }),
    );
  }

  public logout(): void {
    localStorage.removeItem('ITU-UserId');
    this._currentUser.set(null);
  }
}
