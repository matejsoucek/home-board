// Author: Matěj Souček (xsoucem00)

import { computed, inject, Service, signal } from '@angular/core';
import { catchError, EMPTY, finalize, forkJoin, Observable, of, switchMap, tap } from 'rxjs';
import {
  CreateShoppingItemRequest,
  ShoppingCategory,
  ShoppingItem,
  ShoppingList,
  ShoppingPurchasePayment,
  UpdateShoppingItemRequest,
} from '../models/shopping.model';
import { User } from '../models/user.model';
import { ShoppingApiService } from './shopping-api-service';

export interface ShoppingCategoryGroup {
  category: ShoppingCategory;
  items: ShoppingItem[];
}

@Service()
export class ShoppingListStore {
  private api = inject(ShoppingApiService);

  readonly list = signal<ShoppingList | null>(null);
  readonly categories = signal<ShoppingCategory[]>([]);
  readonly items = signal<ShoppingItem[]>([]);
  readonly users = signal<User[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);
  readonly purchasing = signal(false);
  private readonly selectedIds = signal<ReadonlySet<string>>(new Set());

  readonly itemCount = computed(() => this.items().length);

  readonly selectedItems = computed(() =>
    this.items().filter((item) => this.selectedIds().has(item.id)),
  );

  readonly selectedCount = computed(() => this.selectedItems().length);

  readonly allSelected = computed(
    () => this.itemCount() > 0 && this.selectedCount() === this.itemCount(),
  );

  readonly groupedItems = computed<ShoppingCategoryGroup[]>(() => {
    const items = this.items();

    return this.categories()
      .map((category) => ({
        category,
        items: items.filter((item) => item.shoppingCategoryId === category.id),
      }))
      .filter((group) => group.items.length > 0);
  });

  load(): void {
    this.loading.set(true);
    this.error.set(null);

    forkJoin({
      lists: this.api.getLists(),
      categories: this.api.getCategories(),
      users: this.api.getUsers(),
    })
      .pipe(
        switchMap(({ lists, categories, users }) => {
          const list = lists[0] ?? null;
          this.list.set(list);
          this.categories.set(categories);
          this.users.set(users);
          return list ? this.api.getItems(list.id) : of([]);
        }),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (items) => this.items.set(items),
        error: () => this.error.set('Nákupní seznam se nepodařilo načíst.'),
      });
  }

  addItem(request: CreateShoppingItemRequest): Observable<ShoppingItem> {
    const list = this.list();
    if (!list) return EMPTY;

    this.actionError.set(null);

    return this.api.createItem(list.id, request).pipe(
      tap((item) => this.items.update((items) => [...items, item])),
      catchError(() => {
        this.actionError.set('Položku se nepodařilo přidat.');
        return EMPTY;
      }),
    );
  }

  addCategory(name: string): Observable<ShoppingCategory> {
    this.actionError.set(null);

    return this.api.createCategory(name).pipe(
      tap((category) => this.categories.update((categories) => [...categories, category])),
      catchError(() => {
        this.actionError.set('Kategorii se nepodařilo vytvořit.');
        return EMPTY;
      }),
    );
  }

  updateItem(itemId: string, changes: Partial<UpdateShoppingItemRequest>): Observable<ShoppingItem> {
    const list = this.list();
    const existing = this.items().find((item) => item.id === itemId);
    if (!list || !existing) return EMPTY;

    const request: UpdateShoppingItemRequest = {
      shoppingCategoryId: existing.shoppingCategoryId,
      name: existing.name,
      quantity: existing.quantity,
      unit: existing.unit,
      ...changes,
    };

    this.actionError.set(null);

    return this.api.updateItem(list.id, itemId, request).pipe(
      tap((updated) => this.items.update((items) => items.map((item) => (item.id === itemId ? updated : item)))),
      catchError(() => {
        this.actionError.set('Položku se nepodařilo upravit.');
        this.refreshItems(list.id);
        return EMPTY;
      }),
    );
  }

  deleteItem(itemId: string): Observable<void> {
    const list = this.list();
    if (!list) return EMPTY;

    this.actionError.set(null);

    return this.api.deleteItem(list.id, itemId).pipe(
      tap(() => this.items.update((items) => items.filter((item) => item.id !== itemId))),
      catchError(() => {
        this.actionError.set('Položku se nepodařilo smazat.');
        this.refreshItems(list.id);
        return EMPTY;
      }),
    );
  }

  isSelected(itemId: string): boolean {
    return this.selectedIds().has(itemId);
  }

  toggleSelection(itemId: string): void {
    this.selectedIds.update((selectedIds) => {
      const next = new Set(selectedIds);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  }

  toggleSelectAll(): void {
    this.selectedIds.set(
      this.allSelected() ? new Set() : new Set(this.items().map((item) => item.id)),
    );
  }

  completePurchase(payment?: ShoppingPurchasePayment): Observable<void> {
    const list = this.list();
    const purchasedIds = this.selectedItems().map((item) => item.id);
    if (!list || purchasedIds.length === 0) return EMPTY;

    this.purchasing.set(true);
    this.actionError.set(null);

    return this.api.completePurchase(list.id, purchasedIds, payment).pipe(
      tap(() => {
        this.items.update((items) => items.filter((item) => !purchasedIds.includes(item.id)));
        this.selectedIds.set(new Set());
      }),
      catchError(() => {
        this.actionError.set('Nákup se nepodařilo dokončit. Seznam byl aktualizován, zkontroluj vybrané položky.');
        this.refreshItems(list.id);
        return EMPTY;
      }),
      finalize(() => this.purchasing.set(false)),
    );
  }

  private refreshItems(listId: string): void {
    this.api
      .getItems(listId)
      .pipe(catchError(() => EMPTY))
      .subscribe((items) => this.items.set(items));
  }
}
