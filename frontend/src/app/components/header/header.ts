// Author: Filip Vondrák (xvondr00)

import { Component, inject, input, InputSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHouse, lucideLogIn, lucideLogOut } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { AuthService } from '../../services/auth-service';

@Component({
  host: {
    '[class.desktop-only]': 'desktopOnly()',
  },
  imports: [RouterLink, NgIcon, HlmButtonImports],
  providers: [
    provideIcons({
      lucideHouse,
      lucideLogIn,
      lucideLogOut,
    }),
  ],
  selector: 'app-header',
  styleUrl: './header.scss',
  templateUrl: './header.html',
})
export class Header {
  readonly desktopOnly: InputSignal<boolean> = input<boolean>(false);

  private readonly router: Router = inject(Router);
  protected readonly authService: AuthService = inject(AuthService);

  protected onLogout(): void {
    if (this.router.url === '/') {
      this.authService.logout();
      return;
    }

    void this.router.navigateByUrl('/').then((navigated: boolean) => {
      if (navigated) {
        this.authService.logout();
      }
    });
  }
}
