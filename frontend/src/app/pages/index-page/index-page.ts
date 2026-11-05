// Author: Filip Vondrák (xvondr00)

import { Component } from '@angular/core';
import {RouterLink} from '@angular/router';
import {HlmButtonImports} from '@spartan-ng/helm/button';

@Component({
  imports: [
    RouterLink,
    HlmButtonImports
  ],
  selector: 'app-index-page',
  styleUrl: './index-page.scss',
  templateUrl: './index-page.html',
})
export class IndexPage {}
