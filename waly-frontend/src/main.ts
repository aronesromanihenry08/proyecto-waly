import 'zone.js';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

(globalThis as Record<string, unknown>)['__WALY_V__'] = '1.0.2';

bootstrapApplication(AppComponent, appConfig)
  .catch((err) => console.error(err));
