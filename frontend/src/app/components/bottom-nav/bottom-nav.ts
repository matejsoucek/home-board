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

type PopoverKind = 'nav' | 'user';

interface PointerDrag {
  pointerId: number;
  startX: number;
  startY: number;
  swiping: boolean;
}

type TrackState =
  | { phase: 'idle' }
  | { phase: 'dragging'; dx: number }
  | { phase: 'rebounding' }
  | { phase: 'snapping'; startIndex: number; targetIndex: number; step: -1 | 1; navigated: boolean }
  | { phase: 'navigating'; targetIndex: number };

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

  protected readonly openPopover: WritableSignal<PopoverKind | null> = signal<PopoverKind | null>(
    null,
  );
  private readonly track: WritableSignal<TrackState> = signal<TrackState>({ phase: 'idle' });
  private drag: PointerDrag | null = null;
  private suppressNextClick = false;

  protected readonly displayedPageIndex: Signal<number> = computed<number>(() => {
    const state: TrackState = this.track();
    if (state.phase === 'snapping') return state.startIndex;
    if (state.phase === 'navigating') return state.targetIndex;
    return this.currentPageIndex();
  });

  protected readonly dragX: Signal<number> = computed<number>(() => {
    const state: TrackState = this.track();
    return state.phase === 'dragging' ? state.dx : 0;
  });

  protected readonly snapStep: Signal<-1 | 0 | 1> = computed<-1 | 0 | 1>(() => {
    const state: TrackState = this.track();
    return state.phase === 'snapping' ? state.step : 0;
  });

  protected readonly isTrackAnimating: Signal<boolean> = computed<boolean>(() => {
    const phase: TrackState['phase'] = this.track().phase;
    return phase === 'rebounding' || phase === 'snapping';
  });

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

  protected onPopoverStateChange(popover: PopoverKind, state: BrnOverlayState): void {
    if (state === 'open') {
      this.openPopover.set(popover);
    } else if (this.openPopover() === popover) {
      this.openPopover.set(null);
    }
  }

  protected onNavTriggerClick(event: MouseEvent): void {
    if (event.detail !== 0 && this.suppressNextClick) {
      this.suppressNextClick = false;
      return;
    }

    this.openPopover.update((open: PopoverKind | null): PopoverKind | null =>
      open === 'nav' ? null : 'nav',
    );
  }

  protected onNavPointerDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    if (this.isTrackAnimating()) {
      this.finalizeSnapAnimation();
    }

    this.drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      swiping: false,
    };
    this.suppressNextClick = false;
  }

  protected onDocumentPointerMove(event: PointerEvent): void {
    if (!this.drag || event.pointerId !== this.drag.pointerId) {
      return;
    }

    const dx: number = event.clientX - this.drag.startX;
    const dy: number = event.clientY - this.drag.startY;

    if (
      !this.drag.swiping &&
      Math.abs(dx) > SWIPE_START_THRESHOLD_PX &&
      Math.abs(dx) > Math.abs(dy)
    ) {
      this.drag.swiping = true;
      this.openPopover.set(null);
    }

    if (this.drag.swiping) {
      this.track.set({ phase: 'dragging', dx });
    }
  }

  protected onDocumentPointerUp(event: PointerEvent): void {
    if (!this.drag || event.pointerId !== this.drag.pointerId) {
      return;
    }

    const dx: number = event.clientX - this.drag.startX;
    const dy: number = event.clientY - this.drag.startY;
    const wasSwiping: boolean = this.drag.swiping;
    const shouldSwitchPage: boolean = Math.abs(dx) >= SWIPE_COMMIT_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy);

    this.drag = null;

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
    if (!this.drag || event.pointerId !== this.drag.pointerId) {
      return;
    }

    const wasSwiping: boolean = this.drag.swiping;
    this.drag = null;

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
    this.openPopover.set(null);
    this.track.set({ phase: 'idle' });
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

  private commitSwipeNavigation(direction: -1 | 1): void {
    const startIndex: number = this.displayedPageIndex();
    const count: number = this.pages.length;
    const targetIndex: number = (startIndex + direction + count) % count;

    this.track.set({
      phase: 'snapping',
      startIndex,
      targetIndex,
      step: direction > 0 ? -1 : 1,
      navigated: false,
    });

    void this.router.navigateByUrl(this.pages[targetIndex].route).finally(() => {
      this.track.update((state: TrackState): TrackState => {
        if (state.phase === 'snapping' && state.targetIndex === targetIndex) {
          return { ...state, navigated: true };
        }
        if (state.phase === 'navigating' && state.targetIndex === targetIndex) {
          return { phase: 'idle' };
        }
        return state;
      });
    });
  }

  private finalizeSnapAnimation(): void {
    const state: TrackState = this.track();
    if (state.phase === 'snapping' && !state.navigated) {
      this.track.set({ phase: 'navigating', targetIndex: state.targetIndex });
    } else {
      this.track.set({ phase: 'idle' });
    }
  }

  private reboundTrack(): void {
    if (this.dragX() === 0) return;
    this.track.set({ phase: 'rebounding' });
  }
}
