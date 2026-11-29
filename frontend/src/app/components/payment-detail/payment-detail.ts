// Author: Filip Vondrák (xvondr00)

import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  InputSignal,
  linkedSignal,
  OnInit,
  output,
  OutputEmitterRef,
  signal,
  Signal,
  WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FieldTree, form, FormField, FormRoot, min, minLength, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideChevronRight, lucideLoaderCircle } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSelectImports } from '@spartan-ng/helm/select';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { debounceTime, filter, switchMap, tap } from 'rxjs';
import { DataState } from '../../enums/data-state.model';
import {
  EditPaymentFormModel,
  PaymentDetailResponse,
  PaymentResponse,
  PaymentShareResponse,
  UserBalanceResponse,
} from '../../models/finances.model';
import {
  getPaymentCategoryMeta,
  PAYMENT_CATEGORY_ICONS,
  PaymentCategoryMeta,
  PaymentCategoryValue,
} from '../../models/payment-category.model';
import { CzkPipe } from '../../pipes/czk.pipe';
import { AuthService } from '../../services/auth-service';
import { FinancesService, UpdatePaymentRequest } from '../../services/finances-service';
import { PaymentCategoryPicker } from '../payment-category-picker/payment-category-picker';
import { UserSelectionList } from '../user-selection-list/user-selection-list';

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
      ...PAYMENT_CATEGORY_ICONS,
      lucideLoaderCircle,
      lucideCheck,
      lucideChevronRight,
    }),
  ],
  templateUrl: './payment-detail.html',
  styleUrl: './payment-detail.scss',
})
export class PaymentDetail implements OnInit {
  /* Inputs & Outputs */
  readonly paymentId: InputSignal<string> = input.required<string>();
  readonly initialPayment: InputSignal<PaymentResponse | undefined> = input<PaymentResponse | undefined>(undefined);
  readonly usersBalances: InputSignal<UserBalanceResponse[]> = input<UserBalanceResponse[]>([]);
  readonly paymentUpdated: OutputEmitterRef<PaymentDetailResponse> = output<PaymentDetailResponse>();

  /* DI imports */
  protected readonly financesService: FinancesService = inject(FinancesService);
  protected readonly authService: AuthService = inject(AuthService);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);

  /* State */
  protected readonly DataState: typeof DataState = DataState;
  protected readonly state: WritableSignal<DataState> = signal<DataState>(DataState.Loading);
  protected readonly detail: WritableSignal<PaymentDetailResponse | null> = signal<PaymentDetailResponse | null>(null);

  /* Auto-save & form state */
  protected readonly isSaving: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly saveSuccess: WritableSignal<boolean> = signal<boolean>(false);

  protected readonly editModel: WritableSignal<EditPaymentFormModel> = linkedSignal<EditPaymentFormModel>(() => {
    const d: PaymentDetailResponse | null = this.detail();
    return {
      amount: d?.totalAmount ?? null,
      paidById: d?.paidBy.id ?? '',
      userIds: d?.shares.map((s: PaymentShareResponse): string => s.userId) ?? [],
      category: getPaymentCategoryMeta(d?.category).value,
    };
  });

  protected readonly editForm: FieldTree<EditPaymentFormModel> = form(this.editModel, (schema) => {
    required(schema.amount);
    min(schema.amount, 0.01);
    required(schema.paidById);
    minLength(schema.userIds, 1);
    required(schema.category);
  });

  protected readonly canSave: Signal<boolean> = computed<boolean>(() => {
    return this.editForm().valid();
  });

  /* Helper for Spartan UI select display label */
  protected readonly userLabelFn = (id: unknown): string => {
    if (typeof id !== 'string' || !id) return '';
    const u: UserBalanceResponse | undefined = this.usersBalances().find((x: UserBalanceResponse): boolean => x.id === id);
    if (!u) return '';
    return u.id === this.authService.user()?.id ? `Vy (${u.username})` : u.username;
  };

  /* Computed */
  protected readonly displayCategoryMeta: Signal<PaymentCategoryMeta> = computed<PaymentCategoryMeta>(() => {
    return getPaymentCategoryMeta(this.editModel().category);
  });

  protected readonly displayTotalAmount: Signal<number> = computed<number>(() => {
    return this.editModel().amount ?? 0;
  });

  protected readonly displayUserIds: Signal<string[]> = computed<string[]>(() => {
    return this.editModel().userIds;
  });

  protected readonly displayPaidById: Signal<string> = computed<string>(() => {
    return this.editModel().paidById;
  });

  protected readonly displayPaidByUsername: Signal<string> = computed<string>(() => {
    const paidId: string = this.displayPaidById();
    if (!paidId) return '';
    const user: UserBalanceResponse | undefined = this.usersBalances().find(
      (u: UserBalanceResponse): boolean => u.id === paidId,
    );
    if (user) {
      return user.id === this.authService.user()?.id ? `Vy (${user.username})` : user.username;
    }
    return this.detail()?.paidBy.username ?? '';
  });

  protected readonly displaySharePerPerson: Signal<number> = computed<number>(() => {
    const count: number = this.displayUserIds().length;
    if (count === 0) return 0;
    return Math.round((this.displayTotalAmount() / count) * 100) / 100;
  });

  protected readonly displayUsersDetails: Signal<UserBalanceResponse[]> = computed<UserBalanceResponse[]>(() => {
    const ids: Set<string> = new Set<string>(this.displayUserIds());
    return this.usersBalances().filter((u: UserBalanceResponse): boolean => ids.has(u.id));
  });

  constructor() {
    toObservable(this.editModel)
      .pipe(
        debounceTime(600),
        filter(() => this.canSave()),
        filter((model: EditPaymentFormModel) => this.hasChanges(model)),
        switchMap((model: EditPaymentFormModel) => {
          this.isSaving.set(true);
          this.saveSuccess.set(false);

          const request: UpdatePaymentRequest = {
            paymentId: this.paymentId(),
            totalAmount: model.amount!,
            paidById: model.paidById,
            userIds: model.userIds,
            name: this.detail()?.name,
            category: model.category,
          };

          return this.financesService.updatePayment(request).pipe(
            tap({
              next: (): void => {
                this.isSaving.set(false);
                this.saveSuccess.set(true);
                const updated = this.updateDetailBaseline(model);
                if (updated) {
                  this.paymentUpdated.emit(updated);
                }

                setTimeout(() => {
                  this.saveSuccess.set(false);
                }, 3000);
              },
              error: (err: unknown): void => {
                console.error('Failed to auto-save payment:', err);
                this.isSaving.set(false);
              },
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();
  }

  ngOnInit(): void {
    this.loadDetail();
  }

  protected loadDetail(): void {
    this.state.set(DataState.Loading);
    this.financesService
      .getPaymentDetail({
        paymentId: this.paymentId(),
        userId: this.authService.user()?.id,
      })
      .subscribe({
        next: (data: PaymentDetailResponse): void => {
          this.detail.set(data);
          this.state.set(DataState.Success);
        },
        error: (err: unknown): void => {
          console.error('Failed to load payment detail:', err);
          this.state.set(DataState.Error);
        },
      });
  }

  protected hasChanges(model: EditPaymentFormModel): boolean {
    const d: PaymentDetailResponse | null = this.detail();
    if (!d || model.amount === null) return false;

    if (model.amount !== d.totalAmount) return true;
    if (model.paidById !== d.paidBy.id) return true;
    if (model.category !== getPaymentCategoryMeta(d.category).value) return true;

    const currentSharesUserIds = d.shares.map((s: PaymentShareResponse): string => s.userId);
    if (model.userIds.length !== currentSharesUserIds.length) return true;

    const currentSet = new Set<string>(currentSharesUserIds);
    for (const id of model.userIds) {
      if (!currentSet.has(id)) return true;
    }

    return false;
  }

  private updateDetailBaseline(model: EditPaymentFormModel): PaymentDetailResponse | null {
    const d: PaymentDetailResponse | null = this.detail();
    if (!d || model.amount === null) return null;

    const paidUser: UserBalanceResponse | undefined = this.usersBalances().find(
      (u: UserBalanceResponse): boolean => u.id === model.paidById,
    );
    const shareAmount: number = Math.round((model.amount / model.userIds.length) * 100) / 100;

    const updatedShares: PaymentShareResponse[] = model.userIds.map((uid: string): PaymentShareResponse => {
      const existing: PaymentShareResponse | undefined = d.shares.find(
        (s: PaymentShareResponse): boolean => s.userId === uid,
      );
      const u: UserBalanceResponse | undefined = this.usersBalances().find((x: UserBalanceResponse): boolean => x.id === uid);
      return {
        id: existing?.id ?? '',
        userId: uid,
        username: u?.username ?? existing?.username ?? '',
        displayName: u?.displayName ?? existing?.displayName ?? null,
        profilePictureUrl: u?.profilePictureUrl ?? existing?.profilePictureUrl ?? null,
        amount: shareAmount,
      };
    });

    const currentUserId: string | undefined = this.authService.user()?.id;
    let newUserBalance: number | null = null;
    if (currentUserId) {
      const isPaidByMe: boolean = model.paidById === currentUserId;
      const myShare: number = model.userIds.includes(currentUserId) ? shareAmount : 0;
      newUserBalance = isPaidByMe ? Math.round((model.amount - myShare) * 100) / 100 : myShare;
    }

    const updated: PaymentDetailResponse = {
      ...d,
      category: model.category,
      totalAmount: model.amount,
      paidBy: paidUser ?? d.paidBy,
      shares: updatedShares,
      userBalance: newUserBalance ?? d.userBalance,
    };

    this.detail.set(updated);
    return updated;
  }

  protected onPaidByChange(value: string | null | undefined): void {
    if (value) {
      this.editModel.update((m: EditPaymentFormModel): EditPaymentFormModel => ({
        ...m,
        paidById: value,
      }));
    }
  }

  protected onUserIdsChange(userIds: string[]): void {
    this.editModel.update((m: EditPaymentFormModel): EditPaymentFormModel => ({
      ...m,
      userIds,
    }));
  }

  protected onCategoryChange(category: PaymentCategoryValue): void {
    this.editModel.update((m: EditPaymentFormModel): EditPaymentFormModel => ({
      ...m,
      category,
    }));
  }
}
