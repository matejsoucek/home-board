// Author: team

import { Routes } from '@angular/router';
import {IndexPage} from './pages/index-page/index-page';
import {NotFoundPage} from './pages/not-found/not-found';
import {Layout} from './components/layout/layout';
import {FinancesPage} from './pages/finances-page/finances-page';
import {AuthGuard} from './guards/auth-guard';
import {LoginPage} from './pages/login-page/login-page';
import {ListPage} from './pages/list-page/list-page';
import { CalendarPage } from './pages/calendar-page/calendar-page';

export const routes: Routes = [
  {
    path: "",
    component: IndexPage
  },
  {
    path: "login",
    component: LoginPage
  },
  {
    path: "user",
    component: Layout,
    canActivate: [AuthGuard],
    children: [
      {
        path: "finances",
        component: FinancesPage,
      },
      {
        path: "list",
        component: ListPage,
      },
      {
        path: "kanban",
        loadComponent: () => import('./pages/kanban-page/kanban-page').then((m) => m.KanbanPage),
      },
      {
        path: 'calendar',
        component: CalendarPage,
      }
    ]
  },
  {
    path: "**",
    component: NotFoundPage
  }
];
