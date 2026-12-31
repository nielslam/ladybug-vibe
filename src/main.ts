import { enableProdMode, importProvidersFrom, provideZoneChangeDetection } from '@angular/core';

import { environment } from './environments/environment';
import { AppComponent } from './app/app.component';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { AngularSplitModule } from 'angular-split';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { AppRouteReuseStrategy, AppRoutingModule } from './app/app-routing.module';
import { bootstrapApplication, BrowserModule } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouteReuseStrategy } from '@angular/router';

if (environment.production) {
  enableProdMode();
}

function main(): void {
  bootstrapApplication(AppComponent, {
    providers: [
      provideZoneChangeDetection(),
      {
        provide: RouteReuseStrategy,
        useClass: AppRouteReuseStrategy,
      },
      importProvidersFrom(
        BrowserModule,
        AppRoutingModule,
        ReactiveFormsModule,
        FormsModule,
        AngularSplitModule,
        ClipboardModule,
        ActivatedRouteSnapshot,
      ),
      provideAnimations(),
      provideHttpClient(withXhr(), withInterceptorsFromDi()),
    ],
  }).catch((error) => console.error(error));
}

main();
