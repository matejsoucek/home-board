// Author: Matěj Souček (xsoucem00)

import { inject, Service } from '@angular/core';
import { HttpClient } from '@angular/common/http';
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

  getLists(): Observable<ShoppingList[]> {
    return this.http.get<ShoppingList[]>(`${this.apiUrl}/shopping-lists`);
  }

  getCategories(): Observable<ShoppingCategory[]> {
    return this.http.get<ShoppingCategory[]>(`${this.apiUrl}/shopping-categories`);
  }

  getItems(listId: string): Observable<ShoppingItem[]> {
    return this.http.get<ShoppingItem[]>(`${this.apiUrl}/shopping-lists/${listId}/items`);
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

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/users`);
  }
}
