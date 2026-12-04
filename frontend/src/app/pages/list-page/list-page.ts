// Author: Matěj Souček (xsoucem00)

import { CdkDrag, CdkDragDrop, CdkDragEnd, CdkDragHandle, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, effect, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { form, FormField, FormRoot, min } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideGripVertical, lucideMinus, lucidePlus, lucideTrash2, lucideX } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputImports } from '@spartan-ng/helm/input';
import {
  SHOPPING_UNIT_LABELS,
  ShoppingItem,
  ShoppingUnit,
} from '../../models/shopping.model';
import { AuthService } from '../../services/auth-service';
import { ShoppingListStore } from '../../services/shopping-list-store';

const UNDO_TIMEOUT_MS = 5000;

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
    NgTemplateOutlet,
  ],
  providers: [provideIcons({ lucideGripVertical, lucideMinus, lucidePlus, lucideTrash2, lucideX })],
  selector: 'app-list-page',
  styleUrl: './list-page.scss',
  templateUrl: './list-page.html',
})
export class ListPage implements OnInit {
  protected readonly store = inject(ShoppingListStore);
  private readonly authService = inject(AuthService);

  protected readonly unitLabels = SHOPPING_UNIT_LABELS;
  protected readonly units = Object.keys(SHOPPING_UNIT_LABELS) as ShoppingUnit[];

  protected readonly itemModel = signal({
    name: '',
    quantity: 1,
    unit: 'Piece' as ShoppingUnit,
  });

  protected readonly itemForm = form(this.itemModel, (schema) => {
    min(schema.quantity, 0.01);
  });

  protected readonly addingToCategoryId = signal<string | null>(null);

  private readonly addInput = viewChild<ElementRef<HTMLInputElement>>('addInput');

  protected readonly canAddItem = computed(
    () =>
      this.itemModel().name.trim() !== '' &&
      this.itemForm().valid() &&
      (this.addingToCategoryId() ?? this.store.defaultCategoryId()) !== null,
  );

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

  protected readonly editingItemId = signal<string | null>(null);

  protected readonly nameModel = signal({ name: '' });

  protected readonly nameForm = form(this.nameModel);

  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly editingQuantityId = signal<string | null>(null);

  protected readonly quantityModel = signal({ quantity: 1 });

  protected readonly quantityForm = form(this.quantityModel);

  private readonly quantityInput = viewChild<ElementRef<HTMLInputElement>>('quantityInput');

  protected readonly isDragging = signal(false);

  protected readonly deletedItem = signal<ShoppingItem | null>(null);

  private undoTimer?: ReturnType<typeof setTimeout>;

  private droppedOnTray = false;

  protected readonly categoryModel = signal({ name: '' });

  protected readonly categoryForm = form(this.categoryModel);

  protected readonly canCreateCategory = computed(() => this.categoryModel().name.trim() !== '');

  private readonly categoryInput = viewChild<ElementRef<HTMLInputElement>>('categoryInput');

  protected readonly newEmptyCategory = computed(() => {
    const categoryId = this.addingToCategoryId();
    return this.store.emptyCategories().find((category) => category.id === categoryId) ?? null;
  });

  constructor() {
    effect(() => this.nameInput()?.nativeElement.focus());
    effect(() => this.quantityInput()?.nativeElement.select());
    effect(() => this.categoryInput()?.nativeElement.focus());
    effect(() => {
      if (this.addingToCategoryId()) this.addInput()?.nativeElement.focus();
    });
  }

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  protected async onAddItem(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canAddItem()) return;

    const model = this.itemModel();
    const categoryId = this.addingToCategoryId() ?? this.store.defaultCategoryId();
    if (!categoryId) return;

    const added = await this.store.addItem({
      shoppingCategoryId: categoryId,
      name: model.name.trim(),
      quantity: model.quantity,
      unit: model.unit,
    });

    if (added) {
      this.resetNewItem();
      this.addInput()?.nativeElement.focus();
    }
  }

  protected openAddRow(categoryId: string): void {
    this.resetNewItem();
    this.addingToCategoryId.set(categoryId);
  }

  protected closeAddRow(): void {
    this.resetNewItem();
    this.addingToCategoryId.set(null);
  }

  protected changeNewQuantity(direction: 1 | -1): void {
    this.itemModel.update((current) => {
      const step = this.quantityStep(current.unit);
      const quantity = Math.round((current.quantity + direction * step) * 100) / 100;
      return quantity > 0 ? { ...current, quantity } : current;
    });
  }

  protected selectUnit(unit: ShoppingUnit): void {
    this.itemModel.update((current) => ({ ...current, unit, quantity: DEFAULT_QUANTITIES[unit] }));
  }

  protected async onCreateCategory(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.canCreateCategory()) return;

    const category = await this.store.addCategory(this.categoryModel().name.trim());

    if (category) {
      this.closeCategoryForm();
      this.openAddRow(category.id);
    }
  }

  protected startRename(item: ShoppingItem): void {
    this.nameModel.set({ name: item.name });
    this.editingItemId.set(item.id);
  }

  protected cancelRename(): void {
    this.editingItemId.set(null);
  }

  protected startQuantityEdit(item: ShoppingItem): void {
    this.quantityModel.set({ quantity: item.quantity });
    this.editingQuantityId.set(item.id);
  }

  protected async saveQuantity(item: ShoppingItem): Promise<void> {
    if (this.editingQuantityId() !== item.id) return;
    this.editingQuantityId.set(null);

    const quantity = Math.round(this.quantityModel().quantity * 100) / 100;
    if (!(quantity > 0) || quantity === item.quantity) return;

    await this.store.updateItem(item.id, { quantity });
  }

  protected quantityStep(unit: ShoppingUnit): number {
    return QUANTITY_STEPS[unit];
  }

  protected async changeQuantity(item: ShoppingItem, direction: 1 | -1): Promise<void> {
    const step = this.quantityStep(item.unit);
    const quantity = Math.round((item.quantity + direction * step) * 100) / 100;
    if (quantity <= 0) return;

    await this.store.updateItem(item.id, { quantity });
  }

  protected async saveName(item: ShoppingItem): Promise<void> {
    if (this.editingItemId() !== item.id) return;
    this.editingItemId.set(null);

    const name = this.nameModel().name.trim();
    if (name === '' || name === item.name) return;

    await this.store.updateItem(item.id, { name });
  }

  protected async onDrop(event: CdkDragDrop<string, string, ShoppingItem>): Promise<void> {
    if (this.droppedOnTray || event.previousContainer === event.container) return;
    await this.store.updateItem(event.item.data.id, { shoppingCategoryId: event.container.data });
  }

  protected async onDragEnded(event: CdkDragEnd<ShoppingItem>): Promise<void> {
    this.isDragging.set(false);

    const target = document
      .elementFromPoint(event.dropPoint.x, event.dropPoint.y)
      ?.closest<HTMLElement>('[data-drop-target]');
    this.droppedOnTray = !!target;
    if (!target) return;

    const item = event.source.data;
    const dropTarget = target.dataset['dropTarget'];

    if (dropTarget) {
      await this.store.updateItem(item.id, { shoppingCategoryId: dropTarget });
    }
  }

  protected async deleteItem(item: ShoppingItem): Promise<void> {
    const deleted = await this.store.deleteItem(item.id);
    if (!deleted) return;

    clearTimeout(this.undoTimer);
    this.deletedItem.set(item);
    this.undoTimer = setTimeout(() => this.deletedItem.set(null), UNDO_TIMEOUT_MS);
  }

  protected async undoDelete(): Promise<void> {
    const item = this.deletedItem();
    if (!item) return;

    clearTimeout(this.undoTimer);
    this.deletedItem.set(null);

    await this.store.addItem({
      shoppingCategoryId: item.shoppingCategoryId,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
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

  protected async onCompletePurchase(): Promise<void> {
    if (!this.canCompletePurchase()) return;

    const model = this.paymentModel();
    const payment = this.recordPayment()
      ? {
          totalAmount: model.totalAmount,
          paidById: model.paidById,
          userIds: model.userIds,
        }
      : undefined;

    const completed = await this.store.completePurchase(payment);

    if (completed) {
      this.isPurchaseConfirmOpen.set(false);
    }
  }

  protected closeCategoryForm(): void {
    this.categoryModel.set({ name: '' });
    this.categoryForm().reset();
    this.isCategoryFormOpen.set(false);
  }

  private resetNewItem(): void {
    this.itemModel.set({ name: '', quantity: 1, unit: 'Piece' });
    this.itemForm().reset();
  }
}
