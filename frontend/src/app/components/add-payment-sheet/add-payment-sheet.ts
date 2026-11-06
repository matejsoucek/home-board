// Author: Filip Vondrák (xvondr00)

import {
  Component,
  computed,
  inject,
  input,
  InputSignal,
  linkedSignal,
  output,
  OutputEmitterRef,
  Signal,
  WritableSignal,
} from '@angular/core';
import { FieldTree, form, FormField, FormRoot, min, minLength, required } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePlus } from '@ng-icons/lucide';
import { BrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { AddPaymentFormModel, UserBalanceResponse } from '../../models/finances.model';
import { AuthService } from '../../services/auth-service';
import { CreatePaymentRequest } from '../../services/finances-service';
import { UserSelectionList } from '../user-selection-list/user-selection-list';

@Component({
  imports: [
    HlmButtonImports,
    HlmSheetImports,
    HlmInputImports,
    HlmLabelImports,
    FormField,
    FormRoot,
    UserSelectionList,
    NgIcon,
  ],
  providers: [
    provideIcons({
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
  readonly paymentAdded: OutputEmitterRef<CreatePaymentRequest> = output<CreatePaymentRequest>();

  /* DI imports */
  protected readonly authService: AuthService = inject(AuthService);

  /* Form & state */
  protected readonly paymentModel: WritableSignal<AddPaymentFormModel> = linkedSignal<AddPaymentFormModel>(() => ({
    name: '',
    amount: null,
    userIds: this.usersBalances().map((u: UserBalanceResponse): string => u.id),
  }));

  protected readonly paymentForm: FieldTree<AddPaymentFormModel> = form(this.paymentModel, (schema) => {
    required(schema.name);
    required(schema.amount);
    min(schema.amount, 0.01);
    minLength(schema.userIds, 1);
  });

  protected readonly canSubmitPayment: Signal<boolean> = computed<boolean>(() => {
    return this.paymentForm().valid();
  });

  protected onUserIdsChange(userIds: string[]): void {
    this.paymentModel.update((m: AddPaymentFormModel): AddPaymentFormModel => ({
      ...m,
      userIds,
    }));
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
    };

    this.paymentAdded.emit(request);

    // Reset form and sheet fields
    this.paymentForm().reset({
      name: '',
      amount: null,
      userIds: this.usersBalances().map((u: UserBalanceResponse): string => u.id),
    });

    // Close the sheet
    if (ctx && typeof ctx.close === 'function') {
      ctx.close();
    }
  }
}
