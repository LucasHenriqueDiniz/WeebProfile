import { createRouter, createRoute, createRootRoute, Outlet, useRouterState } from "@tanstack/react-router"
import { lazy, Suspense } from "react"
import LoadingScreen from "@/components/loading/LoadingScreen"
import { useLandingAddress } from "@/hooks/useLandingAddress"
import { forwardTemplateToWizard } from "@/lib/templates/template-route"

function Lazy(factory: () => Promise<{ default: React.ComponentType<any> }>) {
  const Comp = lazy(factory)
  return function LazyRoute() {
    return (
      <Suspense fallback={<LoadingScreen />}>
        <Comp />
      </Suspense>
    )
  }
}

// Pages
const HomePage = Lazy(() => import("./routes/home"))
const LoginPage = Lazy(() => import("./routes/login"))
const SignupPage = Lazy(() => import("./routes/signup"))
const DashboardPage = Lazy(() => import("./routes/dashboard"))
const NewSvgPage = Lazy(() => import("./routes/dashboard.new"))
const NewProfileSvgPage = Lazy(() => import("./routes/dashboard.new.profile"))
const NewRepositorySvgPage = Lazy(() => import("./routes/dashboard.new.repository"))
const SvgViewPage = Lazy(() => import("./routes/dashboard.$id"))
const EditSvgPage = Lazy(() => import("./routes/dashboard.$id.edit"))
const SettingsPage = Lazy(() => import("./routes/dashboard.settings"))
const TemplatesPage = Lazy(() => import("./routes/templates"))
const PluginsGalleryPage = Lazy(() => import("./routes/plugins"))
const TemplateDetailPage = Lazy(() => import("./routes/templates.$id"))
const TermsPage = Lazy(() => import("./routes/terms"))
const PrivacyPage = Lazy(() => import("./routes/privacy"))
const NotFoundPage = Lazy(() => import("@/components/layout/NotFoundPage"))

// Root layout
function RootLayout() {
  useLandingAddress(useRouterState({ select: (state) => state.location.pathname }))
  return <Outlet />
}

const rootRoute = createRootRoute({
  component: RootLayout,
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: LoginPage,
})

// Clerk's <SignIn routing="path"> owns every nested segment under /login
// (factor-one, sso-callback, etc.) — without this splat route, a hard
// navigation back from the OAuth provider to /login/sso-callback has
// nothing to match and the router renders its own "Not Found".
const loginSplatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login/$",
  component: LoginPage,
})

const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signup",
  component: SignupPage,
})

// Same reasoning as loginSplatRoute above, for <SignUp routing="path">.
const signupSplatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signup/$",
  component: SignupPage,
})

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  component: DashboardPage,
})

const newSvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/new",
  beforeLoad: forwardTemplateToWizard,
  component: NewSvgPage,
})

const newProfileSvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/new/profile",
  component: NewProfileSvgPage,
})

const newRepositorySvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/new/repository",
  component: NewRepositorySvgPage,
})

const svgViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/$id",
  component: SvgViewPage,
})

const editSvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/$id/edit",
  component: EditSvgPage,
})

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/settings",
  component: SettingsPage,
})

const templatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/templates",
  component: TemplatesPage,
})

const pluginsGalleryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/plugins",
  component: PluginsGalleryPage,
})

const templateDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/templates/$id",
  component: TemplateDetailPage,
})

const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/terms",
  component: TermsPage,
})

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/privacy",
  component: PrivacyPage,
})

const routeTree = rootRoute.addChildren([
  homeRoute,
  loginRoute,
  loginSplatRoute,
  signupRoute,
  signupSplatRoute,
  dashboardRoute,
  newSvgRoute,
  newProfileSvgRoute,
  newRepositorySvgRoute,
  svgViewRoute,
  editSvgRoute,
  settingsRoute,
  templatesRoute,
  pluginsGalleryRoute,
  templateDetailRoute,
  termsRoute,
  privacyRoute,
])

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  // Any address no route matches. The default was a bare "Not Found" with no way back.
  defaultNotFoundComponent: NotFoundPage,
  scrollRestoration: true,
})

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
