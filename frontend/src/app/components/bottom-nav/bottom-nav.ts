// Author: team

import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  Signal,
  signal,
  viewChild,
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

interface NavSlideItem {
  slot: 'prev' | 'current' | 'next';
  page: NavPageItem;
}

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
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly injector: Injector = inject(Injector);
  protected readonly authService: AuthService = inject(AuthService);

  private readonly pageTrack = viewChild<ElementRef<HTMLElement>>('pageTrack');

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

  protected readonly currentPageIndex: Signal<number> = computed<number>(() => {
    const url: string = this.currentUrl();
    const index: number = this.pages.findIndex((page: NavPageItem): boolean =>
      url.startsWith(page.route),
    );
    return index >= 0 ? index : 0;
  });

  private readonly overridePageIndex: WritableSignal<number | null> = signal<number | null>(null);

  protected readonly displayedPageIndex: Signal<number> = computed<number>(
    () => this.overridePageIndex() ?? this.currentPageIndex(),
  );

  protected readonly currentPage: Signal<NavPageItem> = computed<NavPageItem>(
    () => this.pages[this.displayedPageIndex()],
  );

  protected readonly visibleSlides: Signal<readonly NavSlideItem[]> = computed<
    readonly NavSlideItem[]
  >(() => {
    const count: number = this.pages.length;
    const index: number = this.displayedPageIndex();
    const prevIndex: number = (index - 1 + count) % count;
    const nextIndex: number = (index + 1) % count;

    return [
      { slot: 'prev', page: this.pages[prevIndex] },
      { slot: 'current', page: this.pages[index] },
      { slot: 'next', page: this.pages[nextIndex] },
    ];
  });

  protected readonly navPopoverState: WritableSignal<BrnOverlayState> =
    signal<BrnOverlayState>('closed');
  protected readonly userPopoverState: WritableSignal<BrnOverlayState> =
    signal<BrnOverlayState>('closed');

  private readonly supportsScrollEnd: boolean =
    typeof window !== 'undefined' && 'onscrollend' in window;
  private isRecentering = false;
  private scrollEndFallbackTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    afterNextRender(() => {
      const track = this.pageTrack()?.nativeElement;
      if (!track) return;

      this.recenterTrack();

      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => this.recenterTrack());
        observer.observe(track);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.scrollEndFallbackTimer !== null) {
        clearTimeout(this.scrollEndFallbackTimer);
      }
    });
  }

  protected onNavPopoverStateChange(state: BrnOverlayState): void {
    this.navPopoverState.set(state);
    if (state === 'open') {
      this.userPopoverState.set('closed');
    }
  }

  protected onUserPopoverStateChange(state: BrnOverlayState): void {
    this.userPopoverState.set(state);
    if (state === 'open') {
      this.navPopoverState.set('closed');
    }
  }

  protected onNavTriggerClick(): void {
    const track = this.pageTrack()?.nativeElement;
    if (track) {
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (maxScroll > 0 && Math.abs(track.scrollLeft - maxScroll / 2) > 2) {
        return;
      }
    }

    this.userPopoverState.set('closed');
    this.navPopoverState.update((state: BrnOverlayState): BrnOverlayState =>
      state === 'open' ? 'closed' : 'open',
    );
  }

  protected onTrackScroll(): void {
    if (this.isRecentering) return;

    const track = this.pageTrack()?.nativeElement;
    if (!track) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) return;

    if (this.navPopoverState() === 'open' && Math.abs(track.scrollLeft - maxScroll / 2) > 2) {
      this.navPopoverState.set('closed');
    }

    if (!this.supportsScrollEnd) {
      if (this.scrollEndFallbackTimer !== null) {
        clearTimeout(this.scrollEndFallbackTimer);
      }
      this.scrollEndFallbackTimer = setTimeout(() => {
        this.scrollEndFallbackTimer = null;
        this.onTrackScrollEnd();
      }, 120);
    }
  }

  protected onTrackScrollEnd(): void {
    if (this.scrollEndFallbackTimer !== null) {
      clearTimeout(this.scrollEndFallbackTimer);
      this.scrollEndFallbackTimer = null;
    }

    if (this.isRecentering) return;

    const track = this.pageTrack()?.nativeElement;
    if (!track) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) return;

    const delta = track.scrollLeft - maxScroll / 2;
    const direction = delta < -maxScroll / 4 ? -1 : delta > maxScroll / 4 ? 1 : 0;
    if (direction === 0) return;

    this.commitSwipeNavigation(direction);
  }

  protected navigateToPage(route: string): void {
    this.navPopoverState.set('closed');
    this.overridePageIndex.set(null);
    this.recenterTrack();
    void this.router.navigateByUrl(route);
  }

  protected onLogout(): void {
    this.userPopoverState.set('closed');
    this.navPopoverState.set('closed');
    void this.router.navigateByUrl('/').then((navigated: boolean) => {
      if (navigated) {
        this.authService.logout();
      }
    });
  }

  private commitSwipeNavigation(direction: number): void {
    const startIndex: number = this.displayedPageIndex();
    const count: number = this.pages.length;
    const targetIndex: number = (startIndex + direction + count) % count;

    this.overridePageIndex.set(targetIndex);
    afterNextRender({ write: () => this.recenterTrack() }, { injector: this.injector });

    void this.router.navigateByUrl(this.pages[targetIndex].route).finally(() => {
      if (this.overridePageIndex() === targetIndex) {
        this.overridePageIndex.set(null);
      }
    });
  }

  private recenterTrack(): void {
    const track = this.pageTrack()?.nativeElement;
    if (!track) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) return;

    const center = maxScroll / 2;
    if (Math.abs(track.scrollLeft - center) < 1) return;

    this.isRecentering = true;
    track.scrollTo({ left: center, behavior: 'instant' });
    requestAnimationFrame(() => {
      this.isRecentering = false;
    });
  }
}
