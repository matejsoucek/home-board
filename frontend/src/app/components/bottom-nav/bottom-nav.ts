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

interface NavSlideItem {
  slot: 'prev' | 'current' | 'next';
  page: NavPageItem;
}

const SWIPE_START_THRESHOLD_PX = 8;
const SWIPE_COMMIT_THRESHOLD_PX = 28;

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
  host: {
    '(document:pointermove)': 'onDocumentPointerMove($event)',
    '(document:pointerup)': 'onDocumentPointerUp($event)',
    '(document:pointercancel)': 'onDocumentPointerCancel($event)',
  },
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

  protected readonly visibleSlides: Signal<readonly NavSlideItem[]> = computed<readonly NavSlideItem[]>(() => {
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

  protected readonly navPopoverState: WritableSignal<BrnOverlayState> = signal<BrnOverlayState>('closed');
  protected readonly userPopoverState: WritableSignal<BrnOverlayState> = signal<BrnOverlayState>('closed');
  protected readonly dragX: WritableSignal<number> = signal<number>(0);
  protected readonly snapStep: WritableSignal<-1 | 0 | 1> = signal<-1 | 0 | 1>(0);
  protected readonly isTrackAnimating: WritableSignal<boolean> = signal<boolean>(false);

  private activePointerId: number | null = null;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private isHorizontalSwipe = false;
  private suppressNextClick = false;
  private pendingTargetIndex: number | null = null;
  private pendingNavigationDone = true;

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

  protected onNavTriggerClick(event: MouseEvent): void {
    if (event.detail !== 0 && this.suppressNextClick) {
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

    if (this.isTrackAnimating()) {
      this.finalizeSnapAnimation();
    }

    this.activePointerId = event.pointerId;
    this.pointerStartX = event.clientX;
    this.pointerStartY = event.clientY;
    this.isHorizontalSwipe = false;
    this.suppressNextClick = false;
  }

  protected onDocumentPointerMove(event: PointerEvent): void {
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
    }

    if (this.isHorizontalSwipe) {
      this.dragX.set(dx);
    }
  }

  protected onDocumentPointerUp(event: PointerEvent): void {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    const dx: number = event.clientX - this.pointerStartX;
    const dy: number = event.clientY - this.pointerStartY;
    const wasSwiping: boolean = this.isHorizontalSwipe;
    const shouldSwitchPage: boolean = Math.abs(dx) >= SWIPE_COMMIT_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy);

    this.resetPointerState();

    if (wasSwiping || shouldSwitchPage) {
      this.suppressNextClick = true;
    }

    if (shouldSwitchPage) {
      this.commitSwipeNavigation(dx < 0 ? 1 : -1);
    } else if (wasSwiping) {
      this.reboundTrack();
    }
  }

  protected onDocumentPointerCancel(event: PointerEvent): void {
    if (event.pointerId !== this.activePointerId) {
      return;
    }

    const wasSwiping: boolean = this.isHorizontalSwipe;
    this.resetPointerState();

    if (wasSwiping) {
      this.reboundTrack();
    }
  }

  protected onTrackTransitionEnd(event: TransitionEvent): void {
    if (event.target !== event.currentTarget || event.propertyName !== 'transform') {
      return;
    }
    if (this.isTrackAnimating()) {
      this.finalizeSnapAnimation();
    }
  }

  protected navigateToPage(route: string): void {
    this.navPopoverState.set('closed');
    this.pendingTargetIndex = null;
    this.pendingNavigationDone = true;
    this.overridePageIndex.set(null);
    this.isTrackAnimating.set(false);
    this.dragX.set(0);
    this.snapStep.set(0);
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

  private commitSwipeNavigation(direction: -1 | 1): void {
    const startIndex: number = this.displayedPageIndex();
    const count: number = this.pages.length;
    const targetIndex: number = (startIndex + direction + count) % count;

    this.overridePageIndex.set(startIndex);
    this.pendingTargetIndex = targetIndex;
    this.pendingNavigationDone = false;

    this.isTrackAnimating.set(true);
    this.dragX.set(0);
    this.snapStep.set(direction > 0 ? -1 : 1);

    void this.router.navigateByUrl(this.pages[targetIndex].route).finally(() => {
      this.pendingNavigationDone = true;
      if (this.pendingTargetIndex === null && this.overridePageIndex() === targetIndex) {
        this.overridePageIndex.set(null);
      }
    });
  }

  private finalizeSnapAnimation(): void {
    this.isTrackAnimating.set(false);
    this.dragX.set(0);
    this.snapStep.set(0);

    if (this.pendingTargetIndex !== null && !this.pendingNavigationDone) {
      this.overridePageIndex.set(this.pendingTargetIndex);
    } else {
      this.overridePageIndex.set(null);
    }

    this.pendingTargetIndex = null;
  }

  private reboundTrack(): void {
    if (this.dragX() === 0) return;
    this.isTrackAnimating.set(true);
    this.dragX.set(0);
    this.snapStep.set(0);
  }

  private resetPointerState(): void {
    this.activePointerId = null;
    this.isHorizontalSwipe = false;
  }
}
