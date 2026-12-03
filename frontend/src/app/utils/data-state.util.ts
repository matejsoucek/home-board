// Author: Filip Vondrák (xvondr00)

import { computed, Resource, Signal } from '@angular/core';
import { DataState } from '../enums/data-state.model';

export interface ResourceView<T> {
  readonly value: Signal<T>;
  readonly state: Signal<DataState>;
  readonly error: Signal<Error | undefined>;
}

function defaultHasData<T>(value: T): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export function resolveDataState<T>(
  resource: Resource<T>,
  hasData: (value: T) => boolean = defaultHasData,
): DataState {
  if (resource.error()) {
    return DataState.Error;
  }
  if (resource.hasValue() && hasData(resource.value())) {
    return DataState.Success;
  }
  if (resource.status() === 'idle' || resource.isLoading()) {
    return DataState.Loading;
  }
  return DataState.Empty;
}

export function toDataState<T>(
  resource: Resource<T>,
  hasData: (value: T) => boolean = defaultHasData,
): Signal<DataState> {
  return computed<DataState>(() => resolveDataState(resource, hasData));
}

export function toResourceView<T>(
  resource: Resource<T>,
  fallback: T,
  hasData: (value: T) => boolean = defaultHasData,
): ResourceView<T> {
  return {
    value: computed<T>(() => (resource.hasValue() ? resource.value() : fallback)),
    state: toDataState(resource, hasData),
    error: resource.error,
  };
}
