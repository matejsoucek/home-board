// Author: Filip Vondrák (xvondr00)

import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideHouse, lucideLogIn, lucideLogOut } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { AuthService } from '../../services/auth-service';

interface NavigationCard {
  title: string;
  description: string;
  route: string;
}

@Component({
  imports: [
    RouterLink,
    NgIcon,
    HlmButtonImports,
    HlmCardImports,
  ],
  providers: [
    provideIcons({
      lucideHouse,
      lucideLogIn,
      lucideLogOut,
    }),
  ],
  selector: 'app-index-page',
  styleUrl: './index-page.scss',
  templateUrl: './index-page.html',
})
export class IndexPage {
  protected readonly authService = inject(AuthService);

  protected readonly navigationCards: NavigationCard[] = [
    {
      title: 'Nákupní seznam',
      description: 'Společný nákupní seznam pro domácnost s možností snadného doplňování a odškrtávání položek.',
      route: '/user/list',
    },
    {
      title: 'Finance a platby',
      description: 'Přehled společných výdajů a vzájemné finanční vyrovnání mezi spolubydlícími.',
      route: '/user/finances',
    },
    {
      title: 'Kalendář událostí',
      description: 'Sdílený rozvrh pro plánování společných akcí, návštěv a termínů v domácnosti.',
      route: '/user/calendar',
    },
    {
      title: 'Nástěnka & Úkoly',
      description: 'Přehledné rozdělení domácích úkolů a povinností mezi členy domácnosti.',
      route: '/user/kanban',
    },
  ];

  protected onLogout(): void {
    this.authService.logout();
  }
}
