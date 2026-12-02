// Author: Matěj Souček (xsoucem00)

import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { form, FormField, FormRoot, min, required } from '@angular/forms/signals';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmLabelImports } from '@spartan-ng/helm/label';
import {
  SHOPPING_UNIT_LABELS,
  ShoppingItem,
  ShoppingUnit,
} from '../../models/shopping.model';
import { ShoppingListStore } from '../../services/shopping-list-store';

const DEFAULT_CATEGORY_NAME = 'Ostatní';

@Component({
  imports: [HlmButtonImports, HlmInputImports, HlmLabelImports, FormField, FormRoot],
  selector: 'app-list-page',
  styleUrl: './list-page.scss',
  templateUrl: './list-page.html',
})
export class ListPage implements OnInit {
  protected readonly store = inject(ShoppingListStore);

  protected readonly unitLabels = SHOPPING_UNIT_LABELS;
  protected readonly units = Object.keys(SHOPPING_UNIT_LABELS) as ShoppingUnit[];

  protected readonly itemModel = signal({
    name: '',
    quantity: 1,
    unit: 'Piece' as ShoppingUnit,
    categoryId: '',
  });

  protected readonly itemForm = form(this.itemModel, (schema) => {
    required(schema.categoryId);
    min(schema.quantity, 0.01);
  });

  protected readonly canAddItem = computed(
    () => this.itemModel().name.trim() !== '' && this.itemForm().valid(),
  );

  protected readonly isCategoryFormOpen = signal(false);

  protected readonly isPurchaseConfirmOpen = signal(false);

  protected readonly purchaseSummary = computed(() => {
    const names = this.store.selectedItems().map((item) => item.name);
    if (names.length <= 3) return names.join(', ');
    return `${names.slice(0, 3).join(', ')} a ${names.length - 3} další`;
  });

  protected readonly editingItemId = signal<string | null>(null);

  protected readonly editModel = signal({
    name: '',
    quantity: 1,
    unit: 'Piece' as ShoppingUnit,
    categoryId: '',
  });

  protected readonly editForm = form(this.editModel, (schema) => {
    required(schema.categoryId);
    min(schema.quantity, 0.01);
  });

  protected readonly canSaveEdit = computed(
    () => this.editModel().name.trim() !== '' && this.editForm().valid(),
  );

  protected readonly categoryModel = signal({ name: '' });

  protected readonly categoryForm = form(this.categoryModel);

  protected readonly canCreateCategory = computed(() => this.categoryModel().name.trim() !== '');

  async ngOnInit(): Promise<void> {
    await this.store.load();
    this.selectDefaultCategory();
  }

  protected async onAddItem(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canAddItem()) return;

    const model = this.itemModel();
    const added = await this.store.addItem({
      shoppingCategoryId: model.categoryId,
      name: model.name.trim(),
      quantity: model.quantity,
      unit: model.unit,
    });

    if (added) {
      this.itemModel.update((current) => ({ ...current, name: '', quantity: 1, unit: 'Piece' }));
      this.itemForm().reset();
    }
  }

  protected async onCreateCategory(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canCreateCategory()) return;

    const category = await this.store.addCategory(this.categoryModel().name.trim());

    if (category) {
      this.itemModel.update((current) => ({ ...current, categoryId: category.id }));
      this.closeCategoryForm();
    }
  }

  protected startEdit(item: ShoppingItem): void {
    this.editModel.set({
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      categoryId: item.shoppingCategoryId,
    });
    this.editForm().reset();
    this.editingItemId.set(item.id);
  }

  protected cancelEdit(): void {
    this.editingItemId.set(null);
  }

  protected async onSaveEdit(event: Event): Promise<void> {
    event.preventDefault();
    const itemId = this.editingItemId();
    if (!itemId || !this.canSaveEdit()) return;

    const model = this.editModel();
    const saved = await this.store.updateItem(itemId, {
      shoppingCategoryId: model.categoryId,
      name: model.name.trim(),
      quantity: model.quantity,
      unit: model.unit,
    });

    if (saved) {
      this.editingItemId.set(null);
    }
  }

  protected async onDeleteItem(): Promise<void> {
    const itemId = this.editingItemId();
    if (!itemId) return;

    const deleted = await this.store.deleteItem(itemId);

    if (deleted) {
      this.editingItemId.set(null);
    }
  }

  protected async onCompletePurchase(): Promise<void> {
    const completed = await this.store.completePurchase();

    if (completed) {
      this.isPurchaseConfirmOpen.set(false);
    }
  }

  protected closeCategoryForm(): void {
    this.categoryModel.set({ name: '' });
    this.categoryForm().reset();
    this.isCategoryFormOpen.set(false);
  }

  private selectDefaultCategory(): void {
    const categories = this.store.categories();
    const defaultCategory =
      categories.find((category) => category.name === DEFAULT_CATEGORY_NAME) ?? categories[0];

    if (defaultCategory) {
      this.itemModel.update((current) => ({ ...current, categoryId: defaultCategory.id }));
    }
  }
}
