export function isPublicRoute(pathname: string) {
  return pathname === "/" || pathname === "/motos" || pathname.startsWith("/motos/") || ["/financiamento", "/troca", "/sobre", "/privacidade"].includes(pathname);
}

export function isAdminRoute(pathname: string) {
  return pathname === "/painel" || pathname.startsWith("/painel/");
}
