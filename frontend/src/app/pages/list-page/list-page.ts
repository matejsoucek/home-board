// Author: Matěj Souček (xsoucem00)

import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { afterNextRender, Component, computed, inject, Injector, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGripVertical, lucideMinus, lucidePlus, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { finalize } from 'rxjs';
import { DataState } from '../../enums/data-state.model';
import {
  CreateShoppingItemRequest,
  SHOPPING_UNIT_LABELS,
  ShoppingItem,
  ShoppingUnit,
  UpdateShoppingItemRequest,
} from '../../models/shopping.model';
import { AuthService } from '../../services/auth-service';
import { ShoppingListStore } from '../../services/shopping-list-store';

const DEFAULT_CATEGORY_NAME = 'Ostatní';

const NEW_ITEM_NAME = 'Nová položka';

const UNDO_TIMEOUT_MS = 5000;

type EditableField = 'name' | 'quantity';

interface NewCategoryModel {
  name: string;
}

function createNewItemRequest(categoryId: string): CreateShoppingItemRequest {
  return { shoppingCategoryId: categoryId, name: NEW_ITEM_NAME, quantity: 1, unit: 'Piece' };
}

function createNewCategoryModel(): NewCategoryModel {
  return { name: '' };
}

const QUANTITY_STEPS: Record<ShoppingUnit, number> = {
  Piece: 1,
  Package: 1,
  Roll: 1,
  Gram: 50,
  Milliliter: 50,
  Kilogram: 0.5,
  Liter: 0.5,
};

const DEFAULT_QUANTITIES: Record<ShoppingUnit, number> = {
  Piece: 1,
  Package: 1,
  Roll: 1,
  Gram: 100,
  Milliliter: 500,
  Kilogram: 1,
  Liter: 1,
};

@Component({
  imports: [
    HlmButtonImports,
    HlmInputImports,
    FormField,
    FormRoot,
    NgIcon,
    CdkDropListGroup,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
  providers: [
    ShoppingListStore,
    provideIcons({ lucideGripVertical, lucideMinus, lucidePlus, lucideTrash2, lucideX }),
  ],
  selector: 'app-list-page',
  styleUrl: './list-page.scss',
  templateUrl: './list-page.html',
})
export class ListPage {
  protected readonly store = inject(ShoppingListStore);
  private readonly authService = inject(AuthService);
  private readonly injector = inject(Injector);

  protected readonly DataState = DataState;

  protected readonly actionError = signal<string | null>(null);

  protected readonly purchasing = signal(false);

  protected readonly unitLabels = SHOPPING_UNIT_LABELS;
  protected readonly units = Object.keys(SHOPPING_UNIT_LABELS) as ShoppingUnit[];

  protected readonly newItemId = signal<string | null>(null);

  protected readonly creatingItem = signal(false);

  private readonly defaultCategoryId = computed(() => {
    const categories = this.store.categories();
    const defaultCategory =
      categories.find((category) => category.name === DEFAULT_CATEGORY_NAME) ?? categories[0];
    return defaultCategory?.id ?? null;
  });

  protected readonly isCategoryFormOpen = signal(false);

  protected readonly isPurchaseConfirmOpen = signal(false);

  protected readonly recordPayment = signal(true);

  protected readonly paymentModel = signal({ totalAmount: 0, paidById: '', userIds: [] as string[] });

  protected readonly paymentForm = form(this.paymentModel);

  protected readonly canCompletePurchase = computed(
    () =>
      !this.recordPayment() ||
      (this.paymentModel().totalAmount > 0 &&
        this.paymentModel().paidById !== '' &&
        this.paymentModel().userIds.length > 0),
  );

  protected readonly purchaseSummary = computed(() => {
    const names = this.store.selectedItems().map((item) => item.name);
    if (names.length <= 3) return names.join(', ');
    return `${names.slice(0, 3).join(', ')} a ${names.length - 3} další`;
  });

  protected readonly editing = signal<{ itemId: string; field: EditableField } | null>(null);

  protected readonly editModel = signal({ name: '', quantity: 1 });

  protected readonly editForm = form(this.editModel);

  protected readonly isDragging = signal(false);

  protected readonly deletedItem = signal<ShoppingItem | null>(null);

  private undoTimer?: ReturnType<typeof setTimeout>;

  protected readonly categoryModel = signal(createNewCategoryModel());

  protected readonly categoryForm = form(this.categoryModel);

  protected readonly canCreateCategory = computed(() => this.categoryModel().name.trim() !== '');

  protected readonly emptyCategories = computed(() => {
    const usedIds = new Set(this.store.items().map((item) => item.shoppingCategoryId));
    return this.store.categories().filter((category) => !usedIds.has(category.id));
  });

  protected createItem(categoryId = this.defaultCategoryId()): void {
    if (!categoryId || this.creatingItem()) return;

    this.actionError.set(null);
    this.creatingItem.set(true);
    this.store
      .addItem(createNewItemRequest(categoryId))
      .pipe(finalize(() => this.creatingItem.set(false)))
      .subscribe({
        next: (item) => {
          this.newItemId.set(item.id);
          this.startEdit(item, 'name');
        },
        error: () => this.actionError.set('Položku se nepodařilo přidat.'),
      });
  }

  protected onCreateCategory(event: Event): void {
    event.preventDefault();
    if (!this.canCreateCategory()) return;

    const name = this.categoryModel().name.trim();
    this.actionError.set(null);
    this.store.addCategory(name).subscribe({
      next: (category) => {
        this.closeCategoryForm();
        this.createItem(category.id);
      },
      error: () => this.actionError.set('Kategorii se nepodařilo vytvořit.'),
    });
  }

  protected isEditing(item: ShoppingItem, field: EditableField): boolean {
    const editing = this.editing();
    return editing?.itemId === item.id && editing.field === field;
  }

  protected startEdit(item: ShoppingItem, field: EditableField): void {
    const name = item.id === this.newItemId() ? '' : item.name;
    this.editModel.set({ name, quantity: item.quantity });
    this.editing.set({ itemId: item.id, field });
    afterNextRender(() => this.editForm[field]().focusBoundControl(), { injector: this.injector });
  }

  protected cancelEdit(item: ShoppingItem): void {
    this.editing.set(null);
    if (item.id !== this.newItemId()) return;

    this.newItemId.set(null);
    this.discardItem(item);
  }

  protected saveQuantity(item: ShoppingItem): void {
    if (!this.isEditing(item, 'quantity')) return;
    this.editing.set(null);

    const quantity = Math.round(this.editModel().quantity * 100) / 100;
    if (!(quantity > 0) || quantity === item.quantity) return;

    this.updateItem(item.id, { quantity });
  }

  protected quantityStep(unit: ShoppingUnit): number {
    return QUANTITY_STEPS[unit];
  }

  protected changeQuantity(item: ShoppingItem, direction: 1 | -1): void {
    const step = this.quantityStep(item.unit);
    const quantity = Math.round((item.quantity + direction * step) * 100) / 100;
    if (quantity <= 0) return;

    this.updateItem(item.id, { quantity });
  }

  protected saveName(item: ShoppingItem, addNext = false): void {
    if (!this.isEditing(item, 'name')) return;
    this.editing.set(null);

    const isNew = item.id === this.newItemId();
    this.newItemId.set(null);

    const name = this.editModel().name.trim();
    if (name === '') {
      if (isNew) this.discardItem(item);
      return;
    }

    if (name !== item.name) this.updateItem(item.id, { name });
    if (isNew && addNext) this.createItem(item.shoppingCategoryId);
  }

  protected selectUnit(item: ShoppingItem, unit: ShoppingUnit): void {
    this.updateItem(item.id, { unit, quantity: DEFAULT_QUANTITIES[unit] });
  }

  protected onDrop(event: CdkDragDrop<string, string, ShoppingItem>): void {
    if (event.previousContainer === event.container) return;
    this.updateItem(event.item.data.id, { shoppingCategoryId: event.container.data });
  }

  protected deleteItem(item: ShoppingItem): void {
    this.actionError.set(null);
    this.store.deleteItem(item.id).subscribe({
      next: () => {
        clearTimeout(this.undoTimer);
        this.deletedItem.set(item);
        this.undoTimer = setTimeout(() => this.deletedItem.set(null), UNDO_TIMEOUT_MS);
      },
      error: () => this.actionError.set('Položku se nepodařilo smazat.'),
    });
  }

  protected undoDelete(): void {
    const item = this.deletedItem();
    if (!item) return;

    clearTimeout(this.undoTimer);
    this.deletedItem.set(null);

    const request = {
      shoppingCategoryId: item.shoppingCategoryId,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
    };

    this.actionError.set(null);
    this.store.addItem(request).subscribe({
      error: () => this.actionError.set('Položku se nepodařilo vrátit.'),
    });
  }

  protected openPurchaseConfirm(): void {
    this.paymentModel.set({
      totalAmount: 0,
      paidById: this.authService.user().id,
      userIds: this.store.users().map((user) => user.id),
    });
    this.recordPayment.set(true);
    this.isPurchaseConfirmOpen.set(true);
  }

  protected selectPayer(userId: string): void {
    this.paymentModel.update((current) => ({ ...current, paidById: userId }));
  }

  protected toggleParticipant(userId: string): void {
    this.paymentModel.update((current) => ({
      ...current,
      userIds: current.userIds.includes(userId)
        ? current.userIds.filter((id) => id !== userId)
        : [...current.userIds, userId],
    }));
  }

  protected onCompletePurchase(): void {
    if (!this.canCompletePurchase()) return;

    const model = this.paymentModel();
    const payment = this.recordPayment()
      ? {
          totalAmount: model.totalAmount,
          paidById: model.paidById,
          userIds: model.userIds,
        }
      : undefined;

    this.actionError.set(null);
    this.purchasing.set(true);
    this.store
      .completePurchase(payment)
      .pipe(finalize(() => this.purchasing.set(false)))
      .subscribe({
        next: () => this.isPurchaseConfirmOpen.set(false),
        error: () =>
          this.actionError.set(
            'Nákup se nepodařilo dokončit. Seznam byl aktualizován, zkontroluj vybrané položky.',
          ),
      });
  }

  protected openCategoryForm(): void {
    this.isCategoryFormOpen.set(true);
    afterNextRender(() => this.categoryForm.name().focusBoundControl(), {
      injector: this.injector,
    });
  }

  protected closeCategoryForm(): void {
    this.categoryModel.set(createNewCategoryModel());
    this.categoryForm().reset();
    this.isCategoryFormOpen.set(false);
  }

  private updateItem(itemId: string, changes: Partial<UpdateShoppingItemRequest>): void {
    this.actionError.set(null);
    this.store.updateItem(itemId, changes).subscribe({
      error: () => this.actionError.set('Položku se nepodařilo upravit.'),
    });
  }

  private discardItem(item: ShoppingItem): void {
    this.store.deleteItem(item.id).subscribe({
      error: () => this.actionError.set('Prázdnou položku se nepodařilo odebrat.'),
    });
  }
}
