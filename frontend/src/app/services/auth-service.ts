import {inject, Service, signal } from '@angular/core';
import { User } from "../models/user.model";
import {HttpClient} from '@angular/common/http';
import {catchError, of, tap} from 'rxjs';
import {API_URL} from '../tokens/api-url.token';

@Service()
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

  currentUser = signal<User | null>(null);

  loadUserFromStorage() {
    const userId = localStorage.getItem('ITU-UserId');

    if (!userId) {
      return of(null);
    }

    return this.http.get<User>(`${this.apiUrl}/users/${userId}`)
      .pipe(
        tap(user => this.currentUser.set(user)),
        catchError((err) => {
          console.error('Failed to load user data', err);
          localStorage.removeItem('ITU-UserId');
          return of(null);
        })
      );
  }

  login(username: string) {
    return this.http.get<User>(`${this.apiUrl}/users/${username}`, { })
      .pipe(
        tap(user => {
          localStorage.setItem('ITU-UserId', user.id);
          this.currentUser.set(user);
        })
      );
  }

  logout() {
    localStorage.removeItem('ITU-UserId');
    this.currentUser.set(null);
  }
}
