// Author: Filip Vondrák (xvondr00)

import {
  Component,
  input,
  InputSignal,
  model,
  ModelSignal,
  output,
  OutputEmitterRef,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowLeft, lucideCheck } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import {
  PAYMENT_CATEGORIES,
  PAYMENT_CATEGORY_ICONS,
  PaymentCategoryMeta,
  PaymentCategoryValue,
} from '../../models/payment-category.model';

@Component({
  selector: 'app-payment-category-picker',
  imports: [HlmButtonImports, HlmSheetImports, NgIcon],
  providers: [
    provideIcons({
      ...PAYMENT_CATEGORY_ICONS,
      lucideArrowLeft,
      lucideCheck,
    }),
  ],
  templateUrl: './payment-category-picker.html',
  styleUrl: './payment-category-picker.scss',
})
export class PaymentCategoryPicker implements FormValueControl<PaymentCategoryValue> {
  /* Inputs & Outputs */
  readonly value: ModelSignal<PaymentCategoryValue> = model<PaymentCategoryValue>(PaymentCategoryValue.Other);
  readonly title: InputSignal<string> = input<string>('Vybrat kategorii');
  readonly confirmLabel: InputSignal<string> = input<string>('Potvrdit kategorii');
  readonly showBackButton: InputSignal<boolean> = input<boolean>(false);
  readonly backClick: OutputEmitterRef<void> = output<void>();
  readonly confirmClick: OutputEmitterRef<void> = output<void>();

  /* Constants for template */
  protected readonly categories: readonly PaymentCategoryMeta[] = PAYMENT_CATEGORIES;

  protected selectCategory(category: PaymentCategoryValue): void {
    this.value.set(category);
  }
}
