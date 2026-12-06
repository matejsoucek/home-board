// Author: Filip Vondrák (xvondr00)

import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, Signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideReceipt } from '@ng-icons/lucide';
import { HlmAccordionImports } from '@spartan-ng/helm/accordion';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmSeparatorImports } from '@spartan-ng/helm/separator';
import { AddPaymentSheet } from '../../components/add-payment-sheet/add-payment-sheet';
import { PaymentDetail } from '../../components/payment-detail/payment-detail';
import { DataState } from '../../enums/data-state.model';
import { PaymentResponse } from '../../models/finances.model';
import { CzkPipe } from '../../pipes/czk.pipe';
import { AuthService } from '../../services/auth-service';
import {getPaymentCategoryMeta, PAYMENT_CATEGORY_ICONS, PaymentCategoryMeta} from '../../models/payment-category.model';
import { CreatePaymentRequest } from '../../services/finances-service';
import { FinancesStore } from '../../services/finances-store';

export interface PaymentDayGroup {
  dateLabel: string;
  payments: PaymentResponse[];
}

@Component({
  imports: [
    HlmButtonImports,
    HlmBadgeImports,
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
export class FinancesPage implements OnInit {
  /* DI imports */
  protected readonly store: FinancesStore = inject(FinancesStore);
  protected readonly authService: AuthService = inject(AuthService);

  /* Enums for template */
  protected readonly DataState: typeof DataState = DataState;

  ngOnInit(): void {
    this.store.reloadIfErrored();
  }

  protected readonly groupedPayments: Signal<PaymentDayGroup[]> = computed<PaymentDayGroup[]>(() => {
    const list: PaymentResponse[] = this.store.payments.value();
    if (list.length === 0) return [];

    const groupsMap: Map<string, PaymentResponse[]> = new Map<string, PaymentResponse[]>();

    for (const payment of list) {
      const dateKey: string = payment.createdAt;
      const existing: PaymentResponse[] | undefined = groupsMap.get(dateKey);

      if (existing) existing.push(payment);
      else groupsMap.set(dateKey, [payment]);
    }

    return Array.from(
      groupsMap,
      ([dateLabel, payments]: [string, PaymentResponse[]]): PaymentDayGroup => ({
        dateLabel,
        payments,
      }),
    );
  });

  public getPaymentCategoryMeta(category: string): PaymentCategoryMeta {
    return getPaymentCategoryMeta(category);
  }

  protected onPaymentAdded(request: CreatePaymentRequest): void {
    this.store.createPayment(request).subscribe({
      error: (err: unknown): void => {
        console.error('Failed to create payment:', err);
      },
    });
  }
}
