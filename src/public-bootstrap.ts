export function isPublicRoute(pathname: string) {
  return pathname === "/" || pathname === "/motos" || pathname.startsWith("/motos/") || ["/financiamento", "/troca", "/sobre", "/privacidade"].includes(pathname);
}
