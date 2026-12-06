// Author: Filip Vondrák (xvondr00)

import { PaymentCategoryValue } from './payment-category.model';
import { User } from './user.model';

export interface PaymentResponse {
  id: string;
  name: string;
  category: string;
  totalAmount: number;
  userBalance: number | null;
  paidBy: User;
  createdAt: string;
  removedAtDate: string | null;
}

export interface PaymentShareResponse {
  id: string;
  userId: string;
  username: string;
  displayName?: string | null;
  profilePictureUrl?: string | null;
  amount: number;
}

export interface PaymentDetailResponse extends PaymentResponse {
  shares: PaymentShareResponse[];
}

export interface UserBalanceResponse {
  id: string;
  username: string;
  displayName: string;
  name: string;
  surname: string;
  email: string;
  profilePictureUrl?: string | null;
  balance: number;
}

export interface UserDebtResponse {
  userId: string;
  username: string;
  displayName: string;
  profilePictureUrl?: string | null;
  amount: number;
  balance: number;
}

export interface UserBalanceDetailResponse extends UserBalanceResponse {
  relatedDebts: UserDebtResponse[];
}

export interface AddPaymentFormModel {
  name: string;
  amount: number | null;
  userIds: string[];
  category: PaymentCategoryValue;
}

export interface EditPaymentFormModel {
  amount: number | null;
  paidById: string;
  userIds: string[];
  category: PaymentCategoryValue;
}
