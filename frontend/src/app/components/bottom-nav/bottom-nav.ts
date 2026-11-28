// Author: Filip Vondrák (xvondr00)

import {
  Component,
  computed,
  DestroyRef,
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

interface NavSlideItem {
  slot: 'prev' | 'current' | 'next';
  page: NavPageItem;
}

const VIEWPORT_WIDTH_PX = 128;
const SLIDE_WIDTH_PX = 104;
const BASE_TRACK_OFFSET_PX = (VIEWPORT_WIDTH_PX - SLIDE_WIDTH_PX) / 2 - SLIDE_WIDTH_PX;
const SWIPE_START_THRESHOLD_PX = 8;
const SWIPE_COMMIT_THRESHOLD_PX = 28;
const SNAP_DURATION_MS = 200;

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
  protected readonly trackOffsetX: WritableSignal<number> = signal<number>(0);
  protected readonly isTrackAnimating: WritableSignal<boolean> = signal<boolean>(false);

  protected readonly trackTransform: Signal<string> = computed<string>(
    () => `translateX(${BASE_TRACK_OFFSET_PX + this.trackOffsetX()}px)`,
  );

  private activePointerId: number | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private isHorizontalSwipe = false;
  private suppressNextClick = false;
  private snapTimer: ReturnType<typeof setTimeout> | null = null;
  private suppressClickTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingTargetIndex: number | null = null;
  private pendingNavigationDone = true;

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.snapTimer !== null) {
        clearTimeout(this.snapTimer);
      }
      if (this.suppressClickTimer !== null) {
        clearTimeout(this.suppressClickTimer);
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
    if (this.suppressNextClick) {
      this.suppressNextClick = false;
      return;
    }

    this.userPopoverState.set('closed');
    this.navPopoverState.update((state: BrnOverlayState): BrnOverlayState =>
      state === 'open' ? 'closed' : 'open',
    );
  }

  protected onNavPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    if (this.snapTimer !== null) {
      this.finalizeSnapAnimation();
    }

    this.activePointerId = event.pointerId;
    this.pointerStartX = event.clientX;
    this.pointerStartY = event.clientY;
    this.isHorizontalSwipe = false;
    this.suppressNextClick = false;
    this.isTrackAnimating.set(false);
  }

  protected onNavPointerMove(event: PointerEvent): void {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    const dx: number = event.clientX - this.pointerStartX;
    const dy: number = event.clientY - this.pointerStartY;

    if (
      !this.isHorizontalSwipe &&
      Math.abs(dx) > SWIPE_START_THRESHOLD_PX &&
      Math.abs(dx) > Math.abs(dy)
    ) {
      this.isHorizontalSwipe = true;
      this.navPopoverState.set('closed');
      const target = event.currentTarget as HTMLElement | null;
      target?.setPointerCapture?.(event.pointerId);
    }

    if (this.isHorizontalSwipe) {
      const clampedOffset: number = Math.max(-SLIDE_WIDTH_PX, Math.min(SLIDE_WIDTH_PX, dx));
      this.trackOffsetX.set(clampedOffset);
    }
  }

  protected onNavPointerUp(event: PointerEvent): void {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    const dx: number = event.clientX - this.pointerStartX;
    const dy: number = event.clientY - this.pointerStartY;
    const wasSwiping: boolean = this.isHorizontalSwipe;
    const shouldSwitchPage: boolean =
      (wasSwiping || Math.abs(dx) >= SWIPE_COMMIT_THRESHOLD_PX) &&
      Math.abs(dx) >= SWIPE_COMMIT_THRESHOLD_PX &&
      Math.abs(dx) > Math.abs(dy);

    this.releasePointer(event);

    if (wasSwiping || shouldSwitchPage) {
      this.blockNextClick();
    }

    if (shouldSwitchPage) {
      const direction: number = dx < 0 ? 1 : -1;
      this.commitSwipeNavigation(direction);
    } else if (wasSwiping) {
      this.reboundTrack();
    }
  }

  protected onNavPointerCancel(event: PointerEvent): void {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    const wasSwiping: boolean = this.isHorizontalSwipe;
    this.releasePointer(event);

    if (wasSwiping) {
      this.reboundTrack();
    }
  }

  protected navigateToPage(route: string): void {
    this.navPopoverState.set('closed');
    if (this.snapTimer !== null) {
      clearTimeout(this.snapTimer);
      this.snapTimer = null;
    }
    this.pendingTargetIndex = null;
    this.pendingNavigationDone = true;
    this.overridePageIndex.set(null);
    this.isTrackAnimating.set(false);
    this.trackOffsetX.set(0);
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

    this.overridePageIndex.set(startIndex);
    this.pendingTargetIndex = targetIndex;
    this.pendingNavigationDone = false;

    this.isTrackAnimating.set(true);
    this.trackOffsetX.set(direction > 0 ? -SLIDE_WIDTH_PX : SLIDE_WIDTH_PX);

    void this.router.navigateByUrl(this.pages[targetIndex].route).finally(() => {
      this.pendingNavigationDone = true;
      if (this.snapTimer === null) {
        this.overridePageIndex.set(null);
      }
    });

    this.snapTimer = setTimeout(() => {
      this.finalizeSnapAnimation();
    }, SNAP_DURATION_MS);
  }

  private finalizeSnapAnimation(): void {
    if (this.snapTimer !== null) {
      clearTimeout(this.snapTimer);
      this.snapTimer = null;
    }

    this.isTrackAnimating.set(false);
    this.trackOffsetX.set(0);

    if (this.pendingTargetIndex !== null && !this.pendingNavigationDone) {
      this.overridePageIndex.set(this.pendingTargetIndex);
    } else {
      this.overridePageIndex.set(null);
    }

    this.pendingTargetIndex = null;
  }

  private reboundTrack(): void {
    this.isTrackAnimating.set(true);
    this.trackOffsetX.set(0);

    this.snapTimer = setTimeout(() => {
      this.snapTimer = null;
      this.isTrackAnimating.set(false);
    }, SNAP_DURATION_MS);
  }

  private blockNextClick(): void {
    this.suppressNextClick = true;
    if (this.suppressClickTimer !== null) {
      clearTimeout(this.suppressClickTimer);
    }
    this.suppressClickTimer = setTimeout(() => {
      this.suppressNextClick = false;
      this.suppressClickTimer = null;
    }, 150);
  }

  private releasePointer(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    if (target?.hasPointerCapture?.(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }

    this.activePointerId = null;
    this.isHorizontalSwipe = false;
  }
}
