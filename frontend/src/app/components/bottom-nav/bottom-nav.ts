// Author: team

import {
  Component,
  computed,
  inject,
  Signal,
  signal,
  WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideCheck,
  lucideChevronsUpDown,
  lucideHouse,
  lucideLayoutDashboard,
  lucideLogOut,
  lucideShoppingCart,
  lucideWallet,
} from '@ng-icons/lucide';
import { BrnOverlayState } from '@spartan-ng/brain/overlay';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { filter, map } from 'rxjs';
import { AuthService } from '../../services/auth-service';

interface NavPageItem {
  title: string;
  shortTitle: string;
  route: string;
  icon: string;
}

type PopoverKind = 'nav' | 'user';

@Component({
  imports: [RouterLink, NgIcon, HlmButtonImports, HlmPopoverImports],
  providers: [
    provideIcons({
      lucideCalendar,
      lucideCheck,
      lucideChevronsUpDown,
      lucideHouse,
      lucideLayoutDashboard,
      lucideLogOut,
      lucideShoppingCart,
      lucideWallet,
    }),
  ],
  selector: 'app-bottom-nav',
  styleUrl: './bottom-nav.scss',
  templateUrl: './bottom-nav.html',
})
export class BottomNav {
  private readonly router: Router = inject(Router);
  protected readonly authService: AuthService = inject(AuthService);

  protected readonly pages: readonly NavPageItem[] = [
    {
      title: 'Nákupní seznam',
      shortTitle: 'Nákupy',
      route: '/user/list',
      icon: 'lucideShoppingCart',
    },
    {
      title: 'Finance a platby',
      shortTitle: 'Finance',
      route: '/user/finances',
      icon: 'lucideWallet',
    },
    {
      title: 'Kalendář událostí',
      shortTitle: 'Kalendář',
      route: '/user/calendar',
      icon: 'lucideCalendar',
    },
    {
      title: 'Nástěnka & Úkoly',
      shortTitle: 'Úkoly',
      route: '/user/kanban',
      icon: 'lucideLayoutDashboard',
    },
  ];

  private readonly currentUrl: Signal<string> = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event: NavigationEnd): string => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  protected readonly currentPage: Signal<NavPageItem> = computed<NavPageItem>(() => {
    const url: string = this.currentUrl();
    return (
      this.pages.find((page: NavPageItem): boolean => url.startsWith(page.route)) ?? this.pages[0]
    );
  });

  protected readonly openPopover: WritableSignal<PopoverKind | null> = signal<PopoverKind | null>(
    null,
  );

  protected onPopoverStateChange(popover: PopoverKind, state: BrnOverlayState): void {
    if (state === 'open') {
      this.openPopover.set(popover);
    } else if (this.openPopover() === popover) {
      this.openPopover.set(null);
    }
  }

  protected navigateToPage(route: string): void {
    this.openPopover.set(null);
    void this.router.navigateByUrl(route);
  }

  protected onLogout(): void {
    this.openPopover.set(null);
    void this.router.navigateByUrl('/').then((navigated: boolean) => {
      if (navigated) {
        this.authService.logout();
      }
    });
  }
}
