import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TenantService } from '../services/tenant.service';

export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  const tenantService = inject(TenantService);
  const token = localStorage.getItem('auth_token');
  const ecoleId = tenantService.getEcoleId();

  const apiBaseUrl = 'http://localhost:8000/api/v1';
  let headers = req.headers;

  if (token) {
    headers = headers.set('Authorization', `Bearer ${token}`);
  }

  if (ecoleId) {
    headers = headers.set('X-Ecole-ID', ecoleId.toString());
  }

  let url = req.url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = `${apiBaseUrl}${url.startsWith('/') ? url : '/' + url}`;
  }

  const clonedRequest = req.clone({
    url,
    headers
  });

  return next(clonedRequest);
};
