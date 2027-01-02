import { ExploreComponent } from './social/explore.component';
import { SharedCollectionComponent } from './social/shared-collection.component';
import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { RegisterComponent } from './register/register.component';
import { LoginComponent } from './login/login.component';
import { EmailConfirmComponent } from './email-confirm/email-confirm.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { CollectionsComponent } from './collections/collections.component';
import { authGuard } from './shared/services/auth.guard';
import { CollectionComponent } from './collection/collection.component';
import { ReviewComponent } from './review/review.component';

// A fresh document keeps an existing Webvisor session out of these forms,
// including navigation via login returnUrl. Never forward query strings.
const privateDocument: CanActivateFn = route => {
    if (!inject(Router).navigated) return true;
    location.replace('/' + route.routeConfig!.path);
    return false;
};

export const routes: Routes = [
    { path: 'profile', loadComponent: () => import('./account/profile.component').then(m => m.ProfileComponent), canActivate: [privateDocument, authGuard] },
    { path: 'restore', loadComponent: () => import('./account/restore.component').then(m => m.RestoreComponent), canActivate: [privateDocument] },
    { path: '', component: HomeComponent },
    { path: 'register', component: RegisterComponent },
    { path: 'login', component: LoginComponent },
    { path: 'confirm', component: EmailConfirmComponent },
    { path: 'forgot-password', component: ForgotPasswordComponent },
    { path: 'reset-password', component: ResetPasswordComponent },
    { path: 'explore', component: ExploreComponent, canActivate: [authGuard] },
    { path: 'shared/collections/:publicId', component: SharedCollectionComponent, canActivate: [authGuard] },
    { path: 'collections', component: CollectionsComponent, canActivate: [authGuard] },
    { path: 'collections/:id', component: CollectionComponent, canActivate: [authGuard] },
    { path: 'review/:collectionId', component: ReviewComponent, canActivate: [authGuard] },
    { path: 'coach-diagnostics/:sessionId', loadComponent: () => import('./coach/coach-diagnostics.component').then(module => module.CoachDiagnosticsComponent), canActivate: [authGuard] },
    { path: 'about', component: HomeComponent },
    { path: 'ru', component: HomeComponent },
    { path: 'ru/english-flashcards', component: HomeComponent },
    { path: 'ru/spaced-repetition', component: HomeComponent },
    { path: 'ru/about', component: HomeComponent }
];
