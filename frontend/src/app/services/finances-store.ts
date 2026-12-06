// Author: Filip Vondrák (xvondr00)

import {HttpResourceRef} from '@angular/common/http';
import {computed, inject, Service, Signal} from '@angular/core';
import {catchError, Observable, tap, throwError} from 'rxjs';
import {PaymentDetailResponse, PaymentResponse, UserBalanceDetailResponse, UserBalanceResponse,} from '../models/finances.model';
import {AuthService} from './auth-service';
import {CreatePaymentRequest, FinancesService, UpdatePaymentRequest} from './finances-service';
import {ResourceView, toResourceView} from '../utils/data-state.util';

@Service({autoProvided: false})
export class FinancesStore {
  /* Imports */
  private readonly financesService: FinancesService = inject(FinancesService);
  private readonly authService: AuthService = inject(AuthService);

  /* Logged-in user ID */
  public readonly currentUserId: Signal<string> = computed<string>(() => this.authService.user().id);

  /* HTTP resources */
  private readonly paymentsResource: HttpResourceRef<PaymentResponse[]> = this.financesService.createPaymentsResource(this.currentUserId);
  private readonly usersBalancesResource: HttpResourceRef<UserBalanceResponse[]> = this.financesService.createUsersBalancesResource();
  private readonly currentUserBalanceResource: HttpResourceRef<UserBalanceDetailResponse | null> = this.financesService.createUserDetailedBalanceResource(this.currentUserId);

  /* Processed data */
  public readonly payments: ResourceView<PaymentResponse[]> = toResourceView(this.paymentsResource, []);
  public readonly usersBalances: ResourceView<UserBalanceResponse[]> = toResourceView(this.usersBalancesResource, []);
  public readonly currentUserBalance: ResourceView<UserBalanceDetailResponse | null> = toResourceView(this.currentUserBalanceResource, null,);

  public reload(): void {
    this.paymentsResource.reload();
    this.usersBalancesResource.reload();
    this.currentUserBalanceResource.reload();
  }

  public reloadIfErrored(): void {
    if (this.paymentsResource.error()) this.paymentsResource.reload();
    if (this.usersBalancesResource.error()) this.usersBalancesResource.reload();
    if (this.currentUserBalanceResource.error()) this.currentUserBalanceResource.reload();
  }

  public createPayment(request: CreatePaymentRequest): Observable<PaymentDetailResponse> {
    return this.financesService.createPayment(request, this.currentUserId()).pipe(
      tap((createdDetail: PaymentDetailResponse): void => {
        this.applyCreatedPayment(createdDetail);
        this.reloadBalances();
      }),
    );
  }

  public updatePayment(request: UpdatePaymentRequest): Observable<PaymentDetailResponse> {
    return this.financesService.updatePayment(request, this.currentUserId()).pipe(
      tap((updatedDetail: PaymentDetailResponse): void => {
        this.applyUpdatedPayment(updatedDetail);
        this.reloadBalances();
      }),
    );
  }

  public cancelPayment(paymentId: string): Observable<void> {
    return this.setPaymentRemoved(paymentId, true);
  }

  public restorePayment(paymentId: string): Observable<void> {
    return this.setPaymentRemoved(paymentId, false);
  }

  /* --- helper methods --- */
  private setPaymentRemoved(paymentId: string, removed: boolean): Observable<void> {
    const previousRemovedAtDate: string | null = this.getPaymentRemovedAtDate(paymentId);
    this.applyPaymentRemovedAtDate(paymentId, removed ? new Date().toISOString() : null);

    const request$: Observable<void> = removed
      ? this.financesService.cancelPayment(paymentId)
      : this.financesService.restorePayment(paymentId);

    return request$.pipe(
      tap((): void => this.reloadBalances()),
      catchError((err: unknown) => {
        this.applyPaymentRemovedAtDate(paymentId, previousRemovedAtDate);
        this.paymentsResource.reload();
        return throwError(() => err);
      }),
    );
  }

  private reloadBalances(): void {
    this.usersBalancesResource.reload();
    this.currentUserBalanceResource.reload();
  }

  private toPaymentSummary(detail: PaymentDetailResponse): PaymentResponse {
    return {
      id: detail.id,
      name: detail.name,
      category: detail.category,
      totalAmount: detail.totalAmount,
      userBalance: detail.userBalance,
      paidBy: detail.paidBy,
      createdAt: detail.createdAt,
      removedAtDate: detail.removedAtDate,
    };
  }

  private applyCreatedPayment(createdDetail: PaymentDetailResponse): void {
    if (!this.paymentsResource.hasValue()) {
      this.paymentsResource.reload();
      return;
    }

    this.paymentsResource.update((payments: PaymentResponse[]): PaymentResponse[] => [
      this.toPaymentSummary(createdDetail),
      ...payments,
    ]);
  }

  private applyUpdatedPayment(updatedDetail: PaymentDetailResponse): void {
    if (!this.paymentsResource.hasValue()) {
      this.paymentsResource.reload();
      return;
    }

    const summary: PaymentResponse = this.toPaymentSummary(updatedDetail);
    this.paymentsResource.update((payments: PaymentResponse[]): PaymentResponse[] =>
      payments.map((p: PaymentResponse): PaymentResponse => (p.id === updatedDetail.id ? summary : p)),
    );
  }

  private getPaymentRemovedAtDate(paymentId: string): string | null {
    if (!this.paymentsResource.hasValue()) return null;
    return (
      this.paymentsResource
        .value()
        .find((p: PaymentResponse): boolean => p.id === paymentId)?.removedAtDate ?? null
    );
  }

  private applyPaymentRemovedAtDate(paymentId: string, removedAtDate: string | null): void {
    if (!this.paymentsResource.hasValue()) return;

    this.paymentsResource.update((payments: PaymentResponse[]): PaymentResponse[] =>
      payments.map((p: PaymentResponse): PaymentResponse => (p.id === paymentId ? { ...p, removedAtDate } : p)),
    );
  }
}
