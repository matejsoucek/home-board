// Author: Matěj Souček (xsoucem00)

import { inject, Service, Signal } from '@angular/core';
import { HttpClient, HttpResourceRef, httpResource } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../tokens/api-url.token';
import {
  CreateShoppingItemRequest,
  ShoppingCategory,
  ShoppingItem,
  ShoppingList,
  ShoppingPurchasePayment,
  UpdateShoppingItemRequest,
} from '../models/shopping.model';
import { User } from '../models/user.model';

@Service()
export class ShoppingApiService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

  getLists(): HttpResourceRef<ShoppingList[]> {
    return httpResource<ShoppingList[]>(() => `${this.apiUrl}/shopping-lists`, { defaultValue: [] });
  }

  getCategories(): HttpResourceRef<ShoppingCategory[]> {
    return httpResource<ShoppingCategory[]>(() => `${this.apiUrl}/shopping-categories`, {
      defaultValue: [],
    });
  }

  getItems(listId: Signal<string | undefined>): HttpResourceRef<ShoppingItem[]> {
    return httpResource<ShoppingItem[]>(
      () => {
        const id = listId();
        return id ? `${this.apiUrl}/shopping-lists/${id}/items` : undefined;
      },
      { defaultValue: [] },
    );
  }

  getUsers(): HttpResourceRef<User[]> {
    return httpResource<User[]>(() => `${this.apiUrl}/users`, { defaultValue: [] });
  }

  createCategory(name: string): Observable<ShoppingCategory> {
    return this.http.post<ShoppingCategory>(`${this.apiUrl}/shopping-categories`, { name });
  }

  createItem(listId: string, request: CreateShoppingItemRequest): Observable<ShoppingItem> {
    return this.http.post<ShoppingItem>(
      `${this.apiUrl}/shopping-lists/${listId}/items`,
      request,
    );
  }

  updateItem(
    listId: string,
    itemId: string,
    request: UpdateShoppingItemRequest,
  ): Observable<ShoppingItem> {
    return this.http.put<ShoppingItem>(
      `${this.apiUrl}/shopping-lists/${listId}/items/${itemId}`,
      request,
    );
  }

  deleteItem(listId: string, itemId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/shopping-lists/${listId}/items/${itemId}`);
  }

  completePurchase(
    listId: string,
    itemIds: string[],
    payment?: ShoppingPurchasePayment,
  ): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/shopping-lists/${listId}/items/purchase`, {
      itemIds,
      payment,
    });
  }
}
