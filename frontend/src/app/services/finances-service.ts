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

export interface GetUserRequest {
  user: Signal<User | undefined | null>;
}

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

  public getPayments(params: GetUserRequest): HttpResourceRef<PaymentResponse[]> {
    return httpResource<PaymentResponse[]>(
      () => {
        const user: User | null | undefined = params.user();
        if (!user) return undefined;

        return {
          url: `${this.apiUrl}/finances`,
          params: {
            userId: String(user.id),
          },
        };
      },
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

  public updatePayment(request: UpdatePaymentRequest): Observable<void> {
    const { paymentId, ...body } = request;
    return this.http.put<void>(`${this.apiUrl}/finances/${paymentId}`, body, {});
  }

  public getUsersBalances(): HttpResourceRef<UserBalanceResponse[]> {
    return httpResource<UserBalanceResponse[]>(
      () => `${this.apiUrl}/finances/users`,
      {
        defaultValue: [],
      },
    );
  }

  public getUserDetailedBalance(params: GetUserRequest): HttpResourceRef<UserBalanceDetailResponse | null> {
    return httpResource<UserBalanceDetailResponse | null>(
      () => {
        const user: User | null | undefined = params.user();
        if (!user) return undefined;

        return `${this.apiUrl}/finances/users/${user.id}`;
      },
      {
        defaultValue: null,
      },
    );
  }

  public createPayment(request: CreatePaymentRequest): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/finances`, request);
  }
}
