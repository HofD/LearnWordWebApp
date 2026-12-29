import { ApplicationConfig } from '@angular/core';
import { HttpClientModule } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { DefaultUrlSerializer, provideRouter, UrlSerializer, UrlTree, withEnabledBlockingInitialNavigation } from '@angular/router';

import { routes } from './app.routes';
import { httpInterceptorProviders } from './http-interceptors';

// Angular normalizes trailing slashes internally. Emit the public canonical
// form in links, browser history and NavigationEnd (including query URLs).
class PublicUrlSerializer extends DefaultUrlSerializer {
  override parse(url: string): UrlTree {
    return super.parse(url.replace(/^\/ru\/(?=[?#]|$)/, '/ru'));
  }

  override serialize(tree: UrlTree): string {
    return super.serialize(tree).replace(/^\/ru(?=[?#]|$)/, '/ru/');
  }
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes, withEnabledBlockingInitialNavigation()),
    { provide: UrlSerializer, useClass: PublicUrlSerializer },
    importProvidersFrom(HttpClientModule),
    httpInterceptorProviders
  ]
};
