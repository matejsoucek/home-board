// Author: Filip Vondrák (xvondr00)

import { DatePipe } from '@angular/common';
import { HttpResourceRef } from '@angular/common/http';
import { Component, computed, inject, Signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideReceipt } from '@ng-icons/lucide';
import { HlmAccordionImports } from '@spartan-ng/helm/accordion';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { AddPaymentSheet } from '../../components/add-payment-sheet/add-payment-sheet';
import { PaymentDetail } from '../../components/payment-detail/payment-detail';
import { DataState } from '../../enums/data-state.model';
import {
  PaymentDetailResponse,
  PaymentResponse,
  UserBalanceDetailResponse,
  UserBalanceResponse,
} from '../../models/finances.model';
import { CzkPipe } from '../../pipes/czk.pipe';
import { AuthService } from '../../services/auth-service';
import { CreatePaymentRequest, FinancesService } from '../../services/finances-service';
import {getPaymentCategoryMeta, PAYMENT_CATEGORY_ICONS, PaymentCategoryMeta} from '../../models/payment-category.model';

export interface PaymentDayGroup {
  dateLabel: string;
  payments: PaymentResponse[];
}

@Component({
  imports: [
    HlmButtonImports,
    HlmCardImports,
    CzkPipe,
    DatePipe,
    HlmSeparatorImports,
    HlmAccordionImports,
    AddPaymentSheet,
    PaymentDetail,
    NgIcon,
  ],
  providers: [
    provideIcons({
      ...PAYMENT_CATEGORY_ICONS,
      lucideReceipt,
    }),
  ],
  selector: 'app-finances-page',
  styleUrl: './finances-page.scss',
  templateUrl: './finances-page.html',
})
export class FinancesPage {
  /* DI imports */
  private readonly financesService: FinancesService = inject(FinancesService);
  protected readonly authService: AuthService = inject(AuthService);

  /* Enums for template */
  protected readonly DataState: typeof DataState = DataState;

  /* Resources */
  protected readonly paymentsResource: HttpResourceRef<PaymentResponse[]> = this.financesService.getPayments({
    user: this.authService.user,
  });
  protected readonly usersBalancesResource: HttpResourceRef<UserBalanceResponse[]> =
    this.financesService.getUsersBalances();
  protected readonly currentUserBalanceResource: HttpResourceRef<UserBalanceDetailResponse | null> =
    this.financesService.getUserDetailedBalance({ user: this.authService.user });

  /* Properties */
  protected readonly payments: Signal<PaymentResponse[]> = computed<PaymentResponse[]>(() =>
    this.paymentsResource.value()
  );
  protected readonly paymentsState: Signal<DataState> = computed<DataState>(() => {
    if (this.payments().length > 0) {
      return DataState.Success;
    }
    if (this.paymentsResource.status() === 'idle' || this.paymentsResource.isLoading()) {
      return DataState.Loading;
    } else if (this.paymentsResource.error()) {
      return DataState.Error;
    }
    return DataState.Empty;
  });

  protected readonly groupedPayments: Signal<PaymentDayGroup[]> = computed<PaymentDayGroup[]>(() => {
    const list: PaymentResponse[] = this.payments();
    if (list.length === 0) return [];

    const groupsMap: Map<string, PaymentResponse[]> = new Map<string, PaymentResponse[]>();

    for (const payment of list) {
      const dateKey: string = payment.createdAt;
      const existing: PaymentResponse[] | undefined = groupsMap.get(dateKey);

      if (existing) existing.push(payment);
      else groupsMap.set(dateKey, [payment]);
    }

    return Array.from(groupsMap, ([dateLabel, payments]: [string, PaymentResponse[]]): PaymentDayGroup => ({
      dateLabel,
      payments,
    }));
  });

  protected readonly usersBalances: Signal<UserBalanceResponse[]> = computed<UserBalanceResponse[]>(() =>
    this.usersBalancesResource.value()
  );
  protected readonly usersBalancesState: Signal<DataState> = computed<DataState>(() => {
    if (this.usersBalances().length > 0) {
      return DataState.Success;
    }
    if (this.usersBalancesResource.status() === 'idle' || this.usersBalancesResource.isLoading()) {
      return DataState.Loading;
    } else if (this.usersBalancesResource.error()) {
      return DataState.Error;
    }
    return DataState.Empty;
  });

  protected readonly currentUserBalance: Signal<UserBalanceDetailResponse | null> =
    computed<UserBalanceDetailResponse | null>(() => this.currentUserBalanceResource.value());
  protected readonly currentUserBalanceState: Signal<DataState> = computed<DataState>(() => {
    if (this.currentUserBalance()) {
      return DataState.Success;
    }
    if (this.currentUserBalanceResource.status() === 'idle' || this.currentUserBalanceResource.isLoading()) {
      return DataState.Loading;
    } else if (this.currentUserBalanceResource.error()) {
      return DataState.Error;
    }
    return DataState.Empty;
  });

  public getPaymentCategoryMeta(category: string): PaymentCategoryMeta {
    return getPaymentCategoryMeta(category);
  }

  protected onPaymentAdded(request: CreatePaymentRequest): void {
    this.financesService.createPayment(request).subscribe({
      next: (): void => {
        this.reloadPayments();
      },
      error: (err: unknown): void => {
        console.error('Failed to create payment:', err);
      },
    });
  }

  protected onPaymentUpdated(updatedDetail: PaymentDetailResponse): void {
    this.paymentsResource.update((payments: PaymentResponse[]): PaymentResponse[] =>
      payments.map((p: PaymentResponse): PaymentResponse => {
        if (p.id !== updatedDetail.id) return p;
        return {
          ...p,
          category: updatedDetail.category,
          totalAmount: updatedDetail.totalAmount,
          paidBy: updatedDetail.paidBy,
          userBalance: updatedDetail.userBalance,
        };
      })
    );

    this.reloadPayments();
  }

  reloadPayments(): void {
    this.paymentsResource.reload();
    this.usersBalancesResource.reload();
    this.currentUserBalanceResource.reload();
  }
}
