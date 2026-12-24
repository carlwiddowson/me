export type Route =
  | { readonly kind: "home" }
  | { readonly kind: "about" }
  | { readonly kind: "articles" }
  | { readonly kind: "article"; readonly slug: string }
  | { readonly kind: "playground" }
  | { readonly kind: "experiment"; readonly slug: string }
  | { readonly kind: "contact" };

export const BASE_PATH = "/me";

export function parseRoute(pathname: string): Route {
  const withoutBase = pathname.startsWith(BASE_PATH)
    ? pathname.slice(BASE_PATH.length)
    : pathname;
  const normalized = withoutBase.replace(/\/+$/, "") || "/";

  if (normalized === "/" || normalized === "/index.html") {
    return { kind: "home" };
  }
  if (normalized === "/about") {
    return { kind: "about" };
  }
  if (normalized === "/articles") {
    return { kind: "articles" };
  }
  if (normalized.startsWith("/articles/")) {
    const slug = normalized.slice("/articles/".length);
    if (slug.length > 0 && !slug.includes("/")) {
      return { kind: "article", slug };
    }
  }
  if (normalized === "/playground") {
    return { kind: "playground" };
  }
  if (normalized.startsWith("/playground/")) {
    const slug = normalized.slice("/playground/".length);
    if (slug.length > 0 && !slug.includes("/")) {
      return { kind: "experiment", slug };
    }
  }
  if (normalized === "/contact") {
    return { kind: "contact" };
  }
  return { kind: "home" };
}

export function routeToHref(route: Route): string {
  switch (route.kind) {
    case "home":
      return `${BASE_PATH}/`;
    case "about":
      return `${BASE_PATH}/about`;
    case "articles":
      return `${BASE_PATH}/articles`;
    case "article":
      return `${BASE_PATH}/articles/${route.slug}`;
    case "playground":
      return `${BASE_PATH}/playground`;
    case "experiment":
      return `${BASE_PATH}/playground/${route.slug}`;
    case "contact":
      return `${BASE_PATH}/contact`;
    default: {
      const _exhaustive: never = route;
      return _exhaustive;
    }
  }
}
