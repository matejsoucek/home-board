// Author: Filip Vondrák (xvondr00)

import { DecimalPipe, registerLocaleData } from '@angular/common';
import localeCs from '@angular/common/locales/cs';
import {inject, LOCALE_ID, Pipe, PipeTransform} from '@angular/core';

registerLocaleData(localeCs);

@Pipe({
  name: 'czk',
})
export class CzkPipe implements PipeTransform {
  private readonly locale: string = inject(LOCALE_ID);
  private readonly decimalPipe: DecimalPipe = new DecimalPipe(this.locale);

  private format(value: string): string {
    return `${value} Kč`;
  }

  public transform(
    value: number | string | null | undefined,
    digitsInfo = '1.2-2',
  ): string {
    if (value === null || value === undefined) {
      return this.format("0");
    }
    const formatted: string | null = this.decimalPipe.transform(value, digitsInfo);
    return formatted !== null ? this.format(formatted) : '';
  }
}
