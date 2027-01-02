import { captureRestoreLink } from './app/account/restore-link';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';

import { AppComponent } from './app/app.component';

captureRestoreLink();
bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
