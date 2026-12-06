// Author: Filip Vondrák (xvondr00)

import { HttpClient, HttpResourceRef, httpResource } from '@angular/common/http';
import { inject, Service, Signal } from '@angular/core';
import { Observable } from 'rxjs';
import {
  PaymentDetailResponse,
  PaymentResponse,
  UserBalanceDetailResponse,
  UserBalanceResponse,
} from '../models/finances.model';
import { PaymentCategoryValue } from '../models/payment-category.model';
import { API_URL } from '../tokens/api-url.token';

export interface CreatePaymentRequest {
  name: string;
  totalAmount: number;
  paidById: string;
  userIds: string[];
  category: PaymentCategoryValue;
}

export interface UpdatePaymentRequest {
  paymentId: string;
  totalAmount: number;
  paidById: string;
  userIds: string[];
  name?: string;
  category?: PaymentCategoryValue;
}

@Service()
export class FinancesService {
  private readonly http: HttpClient = inject(HttpClient);
  private readonly apiUrl: string = inject(API_URL);

  public createPaymentsResource(userId: Signal<string>): HttpResourceRef<PaymentResponse[]> {
    return httpResource<PaymentResponse[]>(
      () => ({
        url: `${this.apiUrl}/finances`,
        params: {
          userId: userId(),
        },
      }),
      {
        defaultValue: [],
      },
    );
  }

  public createPaymentDetailResource(
    paymentId: Signal<string>,
    requestUserId: Signal<string>,
    enabled?: Signal<boolean>,
  ): HttpResourceRef<PaymentDetailResponse | null> {
    return httpResource<PaymentDetailResponse | null>(
      () => {
        if (enabled && !enabled()) return undefined;
        return {
          url: `${this.apiUrl}/finances/${paymentId()}`,
          params: {
            requestUserId: requestUserId(),
          },
        };
      },
      {
        defaultValue: null,
      },
    );
  }

  public createPayment(request: CreatePaymentRequest, requestUserId?: string): Observable<PaymentDetailResponse> {
    return this.http.post<PaymentDetailResponse>(`${this.apiUrl}/finances`, request, {
      params: requestUserId ? { requestUserId } : {},
    });
  }

  public updatePayment(request: UpdatePaymentRequest, requestUserId?: string): Observable<PaymentDetailResponse> {
    const { paymentId, ...body } = request;
    return this.http.put<PaymentDetailResponse>(`${this.apiUrl}/finances/${paymentId}`, body, {
      params: requestUserId ? { requestUserId } : {},
    });
  }

  public cancelPayment(paymentId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/finances/${paymentId}/cancel`, null);
  }

  public restorePayment(paymentId: string): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/finances/${paymentId}/restore`, null);
  }

  public createUsersBalancesResource(): HttpResourceRef<UserBalanceResponse[]> {
    return httpResource<UserBalanceResponse[]>(
      () => `${this.apiUrl}/finances/users`,
      {
        defaultValue: [],
      },
    );
  }

  public createUserDetailedBalanceResource(userId: Signal<string>): HttpResourceRef<UserBalanceDetailResponse | null> {
    return httpResource<UserBalanceDetailResponse | null>(
      () => `${this.apiUrl}/finances/users/${userId()}`,
      {
        defaultValue: null,
      },
    );
  }
}
