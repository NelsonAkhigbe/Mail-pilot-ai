export const protectedRoutes = ["/dashboard", "/onboarding", "/gmail"];

export function getPostAuthPath(hasBusiness: boolean) {
  return hasBusiness ? "/dashboard" : "/onboarding";
}
