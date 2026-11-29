// Author: Filip Vondrák (xvondr00)

import {
  lucideCar,
  lucideGamepad2,
  lucideHeartPulse,
  lucideHouse,
  lucideTag,
  lucideUtensils,
  lucideWrench,
  lucideZap,
} from '@ng-icons/lucide';

export enum PaymentCategoryValue {
  Food = 'Food',
  Housing = 'Housing',
  Utilities = 'Utilities',
  Entertainment = 'Entertainment',
  Transport = 'Transport',
  Health = 'Health',
  Services = 'Services',
  Other = 'Other',
}

export const PAYMENT_CATEGORY_ICONS: Record<string, string> = {
  lucideCar,
  lucideGamepad2,
  lucideHeartPulse,
  lucideHouse,
  lucideTag,
  lucideUtensils,
  lucideWrench,
  lucideZap,
};

export const PAYMENT_CATEGORY_MAP: Record<PaymentCategoryValue, PaymentCategoryMeta> = {
  [PaymentCategoryValue.Food]: {
    value: PaymentCategoryValue.Food,
    label: 'Jídlo',
    icon: 'lucideUtensils',
    iconContainerClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  },
  [PaymentCategoryValue.Housing]: {
    value: PaymentCategoryValue.Housing,
    label: 'Bydlení',
    icon: 'lucideHouse',
    iconContainerClass: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  },
  [PaymentCategoryValue.Utilities]: {
    value: PaymentCategoryValue.Utilities,
    label: 'Energie',
    icon: 'lucideZap',
    iconContainerClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  [PaymentCategoryValue.Entertainment]: {
    value: PaymentCategoryValue.Entertainment,
    label: 'Zábava',
    icon: 'lucideGamepad2',
    iconContainerClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
  },
  [PaymentCategoryValue.Transport]: {
    value: PaymentCategoryValue.Transport,
    label: 'Doprava',
    icon: 'lucideCar',
    iconContainerClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  [PaymentCategoryValue.Health]: {
    value: PaymentCategoryValue.Health,
    label: 'Zdraví',
    icon: 'lucideHeartPulse',
    iconContainerClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  },
  [PaymentCategoryValue.Services]: {
    value: PaymentCategoryValue.Services,
    label: 'Služby',
    icon: 'lucideWrench',
    iconContainerClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
  },
  [PaymentCategoryValue.Other]: {
    value: PaymentCategoryValue.Other,
    label: 'Ostatní',
    icon: 'lucideTag',
    iconContainerClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
};

export interface PaymentCategoryMeta {
  value: PaymentCategoryValue;
  label: string;
  icon: string;
  iconContainerClass: string;
}

export const PAYMENT_CATEGORIES: readonly PaymentCategoryMeta[] = Object.values(PAYMENT_CATEGORY_MAP);

export function getPaymentCategoryMeta(
  category: string | PaymentCategoryValue | null | undefined,
): PaymentCategoryMeta {
  if (category && category in PAYMENT_CATEGORY_MAP) {
    return PAYMENT_CATEGORY_MAP[category as PaymentCategoryValue];
  }

  return PAYMENT_CATEGORY_MAP[PaymentCategoryValue.Other];
}
