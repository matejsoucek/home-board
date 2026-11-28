// Author: Filip Vondrák (xvondr00)

import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { Header } from '../../components/header/header';

interface NavigationCard {
  title: string;
  description: string;
  route: string;
}

@Component({
  imports: [RouterLink, HlmCardImports, Header],
  selector: 'app-index-page',
  styleUrl: './index-page.scss',
  templateUrl: './index-page.html',
})
export class IndexPage {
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
}
