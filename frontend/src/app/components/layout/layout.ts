import { Component } from '@angular/core';
import { FinancesStore } from '../../services/finances-store';
import { RouterOutlet } from '@angular/router';
import { BottomNav } from '../bottom-nav/bottom-nav';
import { Header } from '../header/header';

@Component({
  imports: [
    RouterOutlet,
    Header,
    BottomNav
  ],
  providers: [
    FinancesStore
  ],
  selector: 'app-layout',
  styleUrl: './layout.scss',
  templateUrl: './layout.html',
})
export class Layout {}
