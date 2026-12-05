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
import { User } from '../models/user.model';
import { API_URL } from '../tokens/api-url.token';

export interface GetPaymentDetailRequest {
  paymentId: string;
  userId?: string;
}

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

  public getPaymentDetail(request: GetPaymentDetailRequest): Observable<PaymentDetailResponse> {
    return this.http.get<PaymentDetailResponse>(`${this.apiUrl}/finances/${request.paymentId}`, {
      params: request.userId ? { requestUserId: request.userId } : {},
    });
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
