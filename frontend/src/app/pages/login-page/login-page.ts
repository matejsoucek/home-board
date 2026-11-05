// Author: Filip Vondrák (xvondr00)

import {Component, inject, signal} from '@angular/core';
import {form, FormField, FormRoot, required} from '@angular/forms/signals';
import {HlmButtonImports} from '@spartan-ng/helm/button';
import {HlmLabelImports} from '@spartan-ng/helm/label';
import {HlmInputImports} from '@spartan-ng/helm/input';
import {AuthService} from '../../services/auth-service';
import {ActivatedRoute, Router} from '@angular/router';

@Component({
  imports: [
    HlmInputImports,
    HlmButtonImports,
    HlmLabelImports,
    FormField,
    FormRoot,
  ],
  selector: 'app-login-page',
  styleUrl: './login-page.scss',
  templateUrl: './login-page.html',
})
export class LoginPage {
  authService = inject(AuthService);
  route = inject(ActivatedRoute);
  router = inject(Router);

  loginModel = signal({
    username: ''
  });

  loginForm = form(this.loginModel, (schema) => {
    required(schema.username);
  });

  onSubmit(event: Event): void {
    event.preventDefault();

    if (!this.loginForm().valid()) return;

    const username = this.loginModel().username;

    this.authService.login(username).subscribe({
      next: async () => {
        console.log('Login successful');
        const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/';
        await this.router.navigateByUrl(returnUrl, { replaceUrl: true });
      },
      error: (err) => {
        console.error('Login failed', err);
      }
    });
  }
}
