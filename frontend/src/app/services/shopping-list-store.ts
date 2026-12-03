// Author: Matěj Souček (xsoucem00)

import { computed, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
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

const DEFAULT_CATEGORY_NAME = 'Ostatní';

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

  readonly emptyCategories = computed(() => {
    const usedIds = new Set(this.items().map((item) => item.shoppingCategoryId));
    return this.categories().filter((category) => !usedIds.has(category.id));
  });

  readonly defaultCategoryId = computed(() => {
    const categories = this.categories();
    const defaultCategory =
      categories.find((category) => category.name === DEFAULT_CATEGORY_NAME) ?? categories[0];
    return defaultCategory?.id ?? null;
  });

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);

    try {
      const [lists, categories, users] = await Promise.all([
        firstValueFrom(this.api.getLists()),
        firstValueFrom(this.api.getCategories()),
        firstValueFrom(this.api.getUsers()),
      ]);

      const list = lists[0] ?? null;
      this.list.set(list);
      this.categories.set(categories);
      this.users.set(users);
      this.items.set(list ? await firstValueFrom(this.api.getItems(list.id)) : []);
    } catch {
      this.error.set('Nákupní seznam se nepodařilo načíst.');
    } finally {
      this.loading.set(false);
    }
  }

  async addItem(request: CreateShoppingItemRequest): Promise<boolean> {
    const list = this.list();
    if (!list) return false;

    this.actionError.set(null);

    try {
      const item = await firstValueFrom(this.api.createItem(list.id, request));
      this.items.update((items) => [...items, item]);
      return true;
    } catch {
      this.actionError.set('Položku se nepodařilo přidat.');
      return false;
    }
  }

  async addCategory(name: string): Promise<ShoppingCategory | null> {
    this.actionError.set(null);

    try {
      const category = await firstValueFrom(this.api.createCategory(name));
      this.categories.update((categories) => [...categories, category]);
      return category;
    } catch {
      this.actionError.set('Kategorii se nepodařilo vytvořit.');
      return null;
    }
  }

  async updateItem(itemId: string, changes: Partial<UpdateShoppingItemRequest>): Promise<boolean> {
    const list = this.list();
    const existing = this.items().find((item) => item.id === itemId);
    if (!list || !existing) return false;

    const request: UpdateShoppingItemRequest = {
      shoppingCategoryId: existing.shoppingCategoryId,
      name: existing.name,
      quantity: existing.quantity,
      unit: existing.unit,
      ...changes,
    };

    this.actionError.set(null);

    try {
      const updated = await firstValueFrom(this.api.updateItem(list.id, itemId, request));
      this.items.update((items) => items.map((item) => (item.id === itemId ? updated : item)));
      return true;
    } catch {
      this.actionError.set('Položku se nepodařilo upravit.');
      await this.refreshItems(list.id);
      return false;
    }
  }

  async deleteItem(itemId: string): Promise<boolean> {
    const list = this.list();
    if (!list) return false;

    this.actionError.set(null);

    try {
      await firstValueFrom(this.api.deleteItem(list.id, itemId));
      this.items.update((items) => items.filter((item) => item.id !== itemId));
      return true;
    } catch {
      this.actionError.set('Položku se nepodařilo smazat.');
      await this.refreshItems(list.id);
      return false;
    }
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

  async completePurchase(payment?: ShoppingPurchasePayment): Promise<boolean> {
    const list = this.list();
    const purchasedIds = this.selectedItems().map((item) => item.id);
    if (!list || purchasedIds.length === 0) return false;

    this.purchasing.set(true);
    this.actionError.set(null);

    try {
      await firstValueFrom(this.api.completePurchase(list.id, purchasedIds, payment));
      this.items.update((items) => items.filter((item) => !purchasedIds.includes(item.id)));
      this.selectedIds.set(new Set());
      return true;
    } catch {
      this.actionError.set('Nákup se nepodařilo dokončit. Seznam byl aktualizován, zkontroluj vybrané položky.');
      await this.refreshItems(list.id);
      return false;
    } finally {
      this.purchasing.set(false);
    }
  }

  private async refreshItems(listId: string): Promise<void> {
    const items = await firstValueFrom(this.api.getItems(listId)).catch(() => null);
    if (items) this.items.set(items);
  }
}
