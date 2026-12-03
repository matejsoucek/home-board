// Author: Matěj Souček (xsoucem00)

export type ShoppingUnit =
  | 'Piece'
  | 'Gram'
  | 'Kilogram'
  | 'Milliliter'
  | 'Liter'
  | 'Package'
  | 'Roll';

export const SHOPPING_UNIT_LABELS: Record<ShoppingUnit, string> = {
  Piece: 'ks',
  Gram: 'g',
  Kilogram: 'kg',
  Milliliter: 'ml',
  Liter: 'l',
  Package: 'balení',
  Roll: 'role',
};

export interface ShoppingList {
  id: string;
  name: string;
}

export interface ShoppingCategory {
  id: string;
  name: string;
}

export interface ShoppingItem {
  id: string;
  shoppingListId: string;
  shoppingCategoryId: string;
  name: string;
  quantity: number;
  unit: ShoppingUnit;
}

export interface CreateShoppingItemRequest {
  shoppingCategoryId: string;
  name: string;
  quantity: number;
  unit: ShoppingUnit;
}

export type UpdateShoppingItemRequest = CreateShoppingItemRequest;

export interface ShoppingPurchasePayment {
  totalAmount: number;
  paidById: string;
  userIds: string[];
}
