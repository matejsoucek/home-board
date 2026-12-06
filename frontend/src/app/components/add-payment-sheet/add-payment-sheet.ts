// Author: Filip Vondrák (xvondr00)

import {
  Component,
  computed,
  effect,
  inject,
  input,
  InputSignal,
  linkedSignal,
  signal,
  Signal,
  WritableSignal,
} from '@angular/core';
import { FieldTree, form, FormField, FormRoot, min, minLength, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight, lucidePlus } from '@ng-icons/lucide';
import { BrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { AddPaymentFormModel, UserBalanceResponse } from '../../models/finances.model';
import {
  getPaymentCategoryMeta,
  PAYMENT_CATEGORY_ICONS,
  PAYMENT_CATEGORY_MAP,
  PaymentCategoryValue,
  PaymentCategoryMeta,
} from '../../models/payment-category.model';
import { AuthService } from '../../services/auth-service';
import { CreatePaymentRequest } from '../../services/finances-service';
import { FinancesStore } from '../../services/finances-store';
import { PaymentCategoryPicker } from '../payment-category-picker/payment-category-picker';
import { UserSelectionList } from '../user-selection-list/user-selection-list';

type AddPaymentSheetStep = 'form' | 'category';

const ADD_PAYMENT_DRAFT_STORAGE_KEY = 'ITU-AddPaymentDraft';

@Component({
  imports: [
    HlmButtonImports,
    HlmSheetImports,
    HlmInputImports,
    HlmLabelImports,
    FormField,
    FormRoot,
    PaymentCategoryPicker,
    UserSelectionList,
    NgIcon,
  ],
  providers: [
    provideIcons({
      ...PAYMENT_CATEGORY_ICONS,
      lucideChevronRight,
      lucidePlus,
    }),
  ],
  selector: 'app-add-payment-sheet',
  styleUrl: './add-payment-sheet.scss',
  templateUrl: './add-payment-sheet.html',
})
export class AddPaymentSheet {

  /* Inputs & Outputs */
  readonly usersBalances: InputSignal<UserBalanceResponse[]> = input.required<UserBalanceResponse[]>();

  /* DI imports */
  protected readonly authService: AuthService = inject(AuthService);
  private readonly store: FinancesStore = inject(FinancesStore);

  /* Form & state */
  protected readonly activeStep: WritableSignal<AddPaymentSheetStep> = signal<AddPaymentSheetStep>('form');
  protected readonly isSubmitting: WritableSignal<boolean> = signal<boolean>(false);

  private readonly initialDraft: AddPaymentFormModel | null = this.loadDraftFromStorage();
  private hasSavedDraft = this.initialDraft !== null;

  protected readonly paymentModel: WritableSignal<AddPaymentFormModel> = linkedSignal<
    UserBalanceResponse[],
    AddPaymentFormModel
  >({
    source: this.usersBalances,
    computation: (users: UserBalanceResponse[], previous): AddPaymentFormModel => {
      if (previous) {
        if (this.hasSavedDraft) return previous.value;
        return {
          ...previous.value,
          userIds: users.map((u: UserBalanceResponse): string => u.id),
        };
      }
      return this.initialDraft ?? this.createDefaultState(users);
    },
  });

  protected readonly paymentForm: FieldTree<AddPaymentFormModel> = form(this.paymentModel, (schema) => {
    required(schema.name);
    required(schema.amount);
    min(schema.amount, 0.01);
    minLength(schema.userIds, 1);
    required(schema.category);
  });

  protected readonly selectedCategoryMeta: Signal<PaymentCategoryMeta> = computed<PaymentCategoryMeta>(
    () => getPaymentCategoryMeta(this.paymentModel().category),
  );

  protected readonly canSubmitPayment: Signal<boolean> = computed<boolean>(() => {
    return this.paymentForm().valid() && !this.isSubmitting();
  });

  constructor() {
    effect(() => {
      const model: AddPaymentFormModel = this.paymentModel();
      if (!this.hasSavedDraft && !this.paymentForm().dirty()) return;

      this.hasSavedDraft = true;
      this.saveDraftToStorage(model);
    });
  }

  protected openCategoryPicker(): void {
    this.activeStep.set('category');
  }

  protected closeCategoryPicker(): void {
    this.activeStep.set('form');
  }

  protected onSheetClosed(): void {
    this.activeStep.set('form');
  }

  private createDefaultState(users: UserBalanceResponse[] = this.usersBalances()): AddPaymentFormModel {
    return {
      name: '',
      amount: null,
      userIds: users.map((u: UserBalanceResponse): string => u.id),
      category: PaymentCategoryValue.Food,
    };
  }

  protected submitPayment(event?: Event, ctx?: BrnDialogContext<Record<string, unknown>>): void {
    if (event) {
      event.preventDefault();
    }

    if (!this.canSubmitPayment()) return;

    const model: AddPaymentFormModel = this.paymentModel();
    if (model.amount === null) return;

    const request: CreatePaymentRequest = {
      name: model.name,
      totalAmount: model.amount,
      paidById: this.authService.user()?.id ?? '',
      userIds: model.userIds,
      category: model.category,
    };

    this.isSubmitting.set(true);

    this.store.createPayment(request).subscribe({
      next: (): void => {
        this.clearDraftFromStorage();
        this.paymentForm().reset(this.createDefaultState());
        this.activeStep.set('form');
        this.isSubmitting.set(false);

        if (ctx && typeof ctx.close === 'function') {
          ctx.close();
        }
      },
      error: (err: unknown): void => {
        console.error('Failed to create payment:', err);
        this.isSubmitting.set(false);
      },
    });
  }

  private loadDraftFromStorage(): AddPaymentFormModel | null {
    try {
      const raw: string | null = localStorage.getItem(ADD_PAYMENT_DRAFT_STORAGE_KEY);
      if (!raw) return null;

      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        localStorage.removeItem(ADD_PAYMENT_DRAFT_STORAGE_KEY);
        return null;
      }

      const candidate = parsed as Partial<Record<keyof AddPaymentFormModel, unknown>>;
      const category: PaymentCategoryValue =
        typeof candidate.category === 'string' && candidate.category in PAYMENT_CATEGORY_MAP
          ? (candidate.category as PaymentCategoryValue)
          : PaymentCategoryValue.Food;

      return {
        name: typeof candidate.name === 'string' ? candidate.name : '',
        amount: typeof candidate.amount === 'number' && Number.isFinite(candidate.amount) ? candidate.amount : null,
        userIds: Array.isArray(candidate.userIds)
          ? candidate.userIds.filter((id: unknown): id is string => typeof id === 'string')
          : [],
        category,
      };
    } catch {
      localStorage.removeItem(ADD_PAYMENT_DRAFT_STORAGE_KEY);
      return null;
    }
  }

  private saveDraftToStorage(model: AddPaymentFormModel): void {
    try {
      localStorage.setItem(ADD_PAYMENT_DRAFT_STORAGE_KEY, JSON.stringify(model));
    } catch (err: unknown) {
      console.error('Failed to save payment draft to localStorage:', err);
    }
  }

  private clearDraftFromStorage(): void {
    this.hasSavedDraft = false;
    try {
      localStorage.removeItem(ADD_PAYMENT_DRAFT_STORAGE_KEY);
    } catch (err: unknown) {
      console.error('Failed to clear payment draft from localStorage:', err);
    }
  }
}
