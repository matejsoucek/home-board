// Author: Matěj Souček (xsoucem00)

import { AfterViewInit, Directive, ElementRef, inject } from '@angular/core';

@Directive({
  selector: 'input[appAutofocus]',
})
export class AutofocusDirective implements AfterViewInit {
  private readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef);

  ngAfterViewInit(): void {
    this.element.nativeElement.select();
  }
}
