// Author: Mykola Bondar (xbondam00)

import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const dateRangeValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const start = control.get('startTime')?.value;
  const end = control.get('endTime')?.value;

  if (start && end) {
    if (new Date(start) >= new Date(end)) {
      return { invalidRange: true };
    }
  }
  return null;
};
