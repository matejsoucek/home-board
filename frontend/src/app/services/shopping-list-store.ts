// Author: Matěj Souček (xsoucem00)

import { computed, inject, Service, signal } from '@angular/core';
import { EMPTY, finalize, Observable, tap } from 'rxjs';
import { DataState } from '../enums/data-state.model';
import {
  CreateShoppingItemRequest,
  ShoppingCategory,
  ShoppingItem,
  ShoppingPurchasePayment,
  UpdateShoppingItemRequest,
} from '../models/shopping.model';
import { ShoppingApiService } from './shopping-api-service';

export interface ShoppingCategoryGroup {
  category: ShoppingCategory;
  items: ShoppingItem[];
}

@Service({ autoProvided: false })
export class ShoppingListStore {
  private api = inject(ShoppingApiService);

  private readonly listsResource = this.api.getLists();
  private readonly categoriesResource = this.api.getCategories();
  private readonly usersResource = this.api.getUsers();

  readonly list = computed(() =>
    this.listsResource.hasValue() ? (this.listsResource.value()[0] ?? null) : null,
  );

  private readonly itemsResource = this.api.getItems(computed(() => this.list()?.id));

  readonly categories = computed(() => this.categoriesResource.value());
  readonly items = computed(() => this.itemsResource.value());
  readonly users = computed(() => this.usersResource.value());

  readonly state = computed<DataState>(() => {
    const resources = [
      this.listsResource,
      this.categoriesResource,
      this.usersResource,
      this.itemsResource,
    ];
    if (resources.some((resource) => resource.error())) return DataState.Error;
    if (resources.some((resource) => resource.status() === 'loading')) return DataState.Loading;
    return this.list() ? DataState.Success : DataState.Empty;
  });

  private readonly selectedIds = signal<ReadonlySet<string>>(new Set());

  private readonly pendingUpdates = new Map<string, UpdateShoppingItemRequest>();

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

  addItem(request: CreateShoppingItemRequest): Observable<ShoppingItem> {
    const list = this.list();
    if (!list) return EMPTY;

    return this.api
      .createItem(list.id, request)
      .pipe(tap((item) => this.itemsResource.update((items) => [...items, item])));
  }

  addCategory(name: string): Observable<ShoppingCategory> {
    return this.api.createCategory(name).pipe(
      tap((category) =>
        this.categoriesResource.update((categories) => [...categories, category]),
      ),
    );
  }

  updateItem(itemId: string, changes: Partial<UpdateShoppingItemRequest>): Observable<ShoppingItem> {
    const list = this.list();
    const existing = this.items().find((item) => item.id === itemId);
    if (!list || !existing) return EMPTY;

    const base = this.pendingUpdates.get(itemId) ?? {
      shoppingCategoryId: existing.shoppingCategoryId,
      name: existing.name,
      quantity: existing.quantity,
      unit: existing.unit,
    };
    const request: UpdateShoppingItemRequest = { ...base, ...changes };
    this.pendingUpdates.set(itemId, request);

    const isLatest = () => this.pendingUpdates.get(itemId) === request;

    return this.api.updateItem(list.id, itemId, request).pipe(
      tap({
        next: (updated) => {
          if (!isLatest()) return;
          this.itemsResource.update((items) => items.map((item) => (item.id === itemId ? updated : item)));
        },
        error: () => this.itemsResource.reload(),
      }),
      finalize(() => {
        if (isLatest()) this.pendingUpdates.delete(itemId);
      }),
    );
  }

  deleteItem(itemId: string): Observable<void> {
    const list = this.list();
    if (!list) return EMPTY;

    return this.api.deleteItem(list.id, itemId).pipe(
      tap({
        next: () => this.itemsResource.update((items) => items.filter((item) => item.id !== itemId)),
        error: () => this.itemsResource.reload(),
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

    return this.api.completePurchase(list.id, purchasedIds, payment).pipe(
      tap({
        next: () => {
          this.itemsResource.update((items) => items.filter((item) => !purchasedIds.includes(item.id)));
          this.selectedIds.set(new Set());
        },
        error: () => this.itemsResource.reload(),
      }),
    );
  }
}
