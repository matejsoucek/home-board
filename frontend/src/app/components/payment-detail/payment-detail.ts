// Author: Filip Vondrák (xvondr00)

import { HttpResourceRef } from '@angular/common/http';
import {
  Component,
  computed,
  inject,
  input,
  InputSignal,
  linkedSignal,
  signal,
  Signal,
  WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { disabled, FieldTree, form, FormField, FormRoot, min, minLength, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBan, lucideCheck, lucideLoaderCircle, lucideRotateCcw } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { catchError, debounceTime, EMPTY, filter, Observable, Subject, switchMap, tap, timer } from 'rxjs';
import { DataState } from '../../enums/data-state.model';
import {
  EditPaymentFormModel,
  PaymentDetailResponse,
  PaymentResponse,
  PaymentShareResponse,
  UserBalanceResponse,
} from '../../models/finances.model';
import { getPaymentCategoryMeta, PaymentCategoryMeta } from '../../models/payment-category.model';
import { CzkPipe } from '../../pipes/czk.pipe';
import { FinancesService, UpdatePaymentRequest } from '../../services/finances-service';
import { FinancesStore } from '../../services/finances-store';
import { ResourceView, toResourceView } from '../../utils/data-state.util';
import { PaymentCategoryPicker } from '../payment-category-picker/payment-category-picker';
import { UserSelectionList } from '../user-selection-list/user-selection-list';

type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface OpenLatchSource {
  id: string;
  opened: boolean;
}

interface EditModelSource {
  id: string;
  initial: EditPaymentFormModel;
  loaded: boolean;
}

@Component({
  selector: 'app-payment-detail',
  imports: [
    CzkPipe,
    HlmButtonImports,
    HlmInputImports,
    HlmSelectImports,
    HlmSheetImports,
    FormField,
    FormRoot,
    PaymentCategoryPicker,
    UserSelectionList,
    NgIcon,
  ],
  providers: [
    provideIcons({
      lucideLoaderCircle,
      lucideCheck,
      lucideBan,
      lucideRotateCcw,
    }),
  ],
  templateUrl: './payment-detail.html',
  styleUrl: './payment-detail.scss',
})
export class PaymentDetail {
  /* Inputs */
  readonly paymentId: InputSignal<string> = input.required<string>();
  readonly opened: InputSignal<boolean> = input<boolean>(true);

  /* DI imports */
  protected readonly store: FinancesStore = inject(FinancesStore);
  private readonly financesService: FinancesService = inject(FinancesService);

  /* Enums for template */
  protected readonly DataState: typeof DataState = DataState;

  /* Detail HTTP resource */
  private readonly hasOpened: Signal<boolean> = linkedSignal<OpenLatchSource, boolean>({
    source: (): OpenLatchSource => ({ id: this.paymentId(), opened: this.opened() }),
    computation: (current: OpenLatchSource, previous): boolean => {
      if (previous && previous.source.id === current.id) {
        return previous.value || current.opened;
      }
      return current.opened;
    },
  });

  private readonly detailResource: HttpResourceRef<PaymentDetailResponse | null> = this.financesService.createPaymentDetailResource(this.paymentId, this.store.currentUserId, this.hasOpened);
  protected readonly detail: ResourceView<PaymentDetailResponse | null> = toResourceView(this.detailResource, null);
  protected readonly isLoading: Signal<boolean> = computed<boolean>(() => this.detail.state() === DataState.Loading);
  protected readonly isRemoved: Signal<boolean> = computed<boolean>(() => {
    const listPayment: PaymentResponse | undefined = this.store.payments
      .value()
      .find((p: PaymentResponse): boolean => p.id === this.paymentId());
    if (listPayment) return listPayment.removedAtDate !== null;
    return this.detail.value()?.removedAtDate != null;
  });

  /* Auto-save & form state */
  protected readonly saveStatus: WritableSignal<AutoSaveStatus> = signal<AutoSaveStatus>('idle');
  private readonly toggleRemoved$: Subject<boolean> = new Subject<boolean>();

  private readonly initialModel: Signal<EditPaymentFormModel> = computed<EditPaymentFormModel>(() => {
    const d: PaymentDetailResponse | null = this.detail.value();
    return {
      amount: d?.totalAmount ?? null,
      paidById: d?.paidBy.id ?? '',
      userIds: d?.shares.map((s: PaymentShareResponse): string => s.userId) ?? [],
      category: getPaymentCategoryMeta(d?.category).value,
    };
  });

  protected readonly editModel: WritableSignal<EditPaymentFormModel> = linkedSignal<EditModelSource, EditPaymentFormModel>({
    source: (): EditModelSource => ({
      id: this.paymentId(),
      initial: this.initialModel(),
      loaded: this.detail.value() !== null,
    }),
    computation: (current: EditModelSource, previous): EditPaymentFormModel => {
      if (!previous || previous.source.id !== current.id || (!previous.source.loaded && current.loaded)) {
        return current.initial;
      }
      return previous.value;
    },
  });

  protected readonly editForm: FieldTree<EditPaymentFormModel> = form(this.editModel, (schema) => {
    disabled(schema, { when: () => this.isRemoved() });
    required(schema.amount);
    min(schema.amount, 0.01);
    required(schema.paidById);
    minLength(schema.userIds, 1);
    required(schema.category);
  });

  /* Computed view values */
  protected readonly displayCategoryMeta: Signal<PaymentCategoryMeta> = computed<PaymentCategoryMeta>(() => {
    return getPaymentCategoryMeta(this.editModel().category);
  });

  protected readonly displaySharePerPerson: Signal<number> = computed<number>(() => {
    const { amount, userIds }: EditPaymentFormModel = this.editModel();
    if (!amount || userIds.length === 0) return 0;
    return Math.round((amount / userIds.length) * 100) / 100;
  });

  protected readonly displayUsersDetails: Signal<UserBalanceResponse[]> = computed<UserBalanceResponse[]>(() => {
    const ids: Set<string> = new Set<string>(this.editModel().userIds);
    return this.store.usersBalances.value().filter((u: UserBalanceResponse): boolean => ids.has(u.id));
  });

  protected readonly shareCountLabel: Signal<string> = computed<string>(() => {
    const count: number = this.editModel().userIds.length;
    if (count === 1) return '1 osoba';
    if (count >= 2 && count <= 4) return `${count} osoby`;
    return `${count} osob`;
  });

  protected readonly hasChanges: Signal<boolean> = computed<boolean>(() => {
    if (!this.detail.value()) return false;
    return !this.modelsEqual(this.editModel(), this.initialModel());
  });

  /* Helper for Spartan UI select display label */
  protected readonly userLabelFn = (id: unknown): string => {
    if (typeof id !== 'string' || !id) return '';
    const u: UserBalanceResponse | undefined = this.store.usersBalances
      .value()
      .find((x: UserBalanceResponse): boolean => x.id === id);
    if (!u) return '';
    return u.id === this.store.currentUserId() ? `Vy (${u.username})` : u.username;
  };

  constructor() {
    toObservable(this.editModel)
      .pipe(
        debounceTime(600),
        filter(() => !this.isRemoved() && this.editForm().valid() && this.hasChanges()),
        switchMap((model: EditPaymentFormModel) => this.autoSave(model)),
        takeUntilDestroyed(),
      )
      .subscribe();

    this.toggleRemoved$
      .pipe(
        switchMap((removing: boolean) => {
          const request$: Observable<void> = removing
            ? this.store.cancelPayment(this.paymentId())
            : this.store.restorePayment(this.paymentId());

          return request$.pipe(
            catchError((err: unknown) => {
              console.error(`Failed to ${removing ? 'cancel' : 'restore'} payment:`, err);
              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected reloadDetail(): void {
    this.detailResource.reload();
  }

  protected togglePaymentRemoved(): void {
    this.toggleRemoved$.next(!this.isRemoved());
  }

  /* --- helper methods --- */
  private autoSave(model: EditPaymentFormModel): Observable<unknown> {
    if (model.amount === null || this.isRemoved()) return EMPTY;

    this.saveStatus.set('saving');

    const request: UpdatePaymentRequest = {
      paymentId: this.paymentId(),
      totalAmount: model.amount,
      paidById: model.paidById,
      userIds: model.userIds,
      name: this.detail.value()?.name,
      category: model.category,
    };

    return this.store.updatePayment(request).pipe(
      switchMap((updated: PaymentDetailResponse) => {
        this.detailResource.set(updated);
        this.saveStatus.set('saved');
        return timer(3000).pipe(tap(() => this.saveStatus.set('idle')));
      }),
      catchError((err: unknown) => {
        console.error('Failed to auto-save payment:', err);
        this.saveStatus.set('error');
        return EMPTY;
      }),
    );
  }

  private modelsEqual(a: EditPaymentFormModel, b: EditPaymentFormModel): boolean {
    if (a.amount !== b.amount || a.paidById !== b.paidById || a.category !== b.category) return false;
    if (a.userIds.length !== b.userIds.length) return false;
    const bSet: Set<string> = new Set<string>(b.userIds);
    return a.userIds.every((id: string): boolean => bSet.has(id));
  }
}
