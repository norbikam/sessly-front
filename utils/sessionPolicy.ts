/** Remember-me off keeps the refresh token out of localStorage (session only). */
export function webRefreshStorage(rememberMe: boolean): 'local' | 'session' {
  return rememberMe ? 'local' : 'session';
}

export function storesRefreshInLocalStorage(rememberMe: boolean): boolean {
  return webRefreshStorage(rememberMe) === 'local';
}

/** A failed refresh logs the user out. Never replay the call without Authorization. */
export function actionAfterRefresh(refreshSucceeded: boolean): 'retry-authorized' | 'logout' {
  return refreshSucceeded ? 'retry-authorized' : 'logout';
}
