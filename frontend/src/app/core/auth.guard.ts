import { Injectable, inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const authGuard: CanActivateFn = (route, state) => {
  const token = localStorage.getItem('meld_access_token');
  if (token) return true;
  inject(Router).navigate(['/auth'], {
    queryParams: { redirect: state.url },
  });
  return false;
};
