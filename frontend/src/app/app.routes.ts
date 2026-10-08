import { Routes } from '@angular/router';
import {IndexPage} from './pages/index-page/index-page';
import {NotFoundPage} from './pages/not-found/not-found';

export const routes: Routes = [
  {
    path: "",
    component: IndexPage
  },
  {
    path: "**",
    component: NotFoundPage
  }
];
