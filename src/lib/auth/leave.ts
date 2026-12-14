/**
 * Depois do signOut, navegação COMPLETA para /login (não client-side):
 * zera o estado em memória (provider) e o cache de rotas, sem sobrar dado da sessão antiga.
 * Fica em módulo próprio para os testes poderem substituí-lo.
 */
export function goToLogin() {
  window.location.assign("/login");
}
