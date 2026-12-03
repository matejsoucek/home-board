import { Component } from '@angular/core';
import { FinancesStore } from '../../services/finances-store';
import {RouterOutlet} from "@angular/router";

@Component({
  imports: [
    RouterOutlet
  ],
  providers: [
    FinancesStore
  ],
  selector: 'app-layout',
  styleUrl: './layout.scss',
  templateUrl: './layout.html',
})
export class Layout {}
