import {
  createRouter,
  createRoute,
  createRootRoute,
  lazyRouteComponent,
  Outlet,
  useRouterState,
} from "@tanstack/react-router"
import LoadFailed from "@/components/loading/LoadFailed"
import PageWaiting from "@/components/loading/PageWaiting"
import { useLandingAddress } from "@/hooks/useLandingAddress"
import { outOfSight, usePageLoader } from "@/lib/loading/page-loader"
import { cardListPage, cardPage, publicPage, signedInPage, templatePage, templatesPage } from "@/lib/loading/ready"
import { openEditor } from "@/lib/templates/template-route"

/*
 * The router keeps the page before on screen until the next one has its code and what its loader
 * asks for, so a page is drawn whole or not at all. Each loader only warms what the page reads by
 * itself (lib/loading/ready). What is seen meanwhile is components/loading/PageLoader.
 */

// Pages
const HomePage = lazyRouteComponent(() => import("./routes/home"))
const LoginPage = lazyRouteComponent(() => import("./routes/login"))
const SignupPage = lazyRouteComponent(() => import("./routes/signup"))
const DashboardPage = lazyRouteComponent(() => import("./routes/dashboard"))
const NewProfileSvgPage = lazyRouteComponent(() => import("./routes/dashboard.new.profile"))
const NewRepositorySvgPage = lazyRouteComponent(() => import("./routes/dashboard.new.repository"))
const SvgViewPage = lazyRouteComponent(() => import("./routes/dashboard.$id"))
const EditSvgPage = lazyRouteComponent(() => import("./routes/dashboard.$id.edit"))
const GithubPreviewPage = lazyRouteComponent(() => import("./routes/dashboard.preview"))
const SettingsPage = lazyRouteComponent(() => import("./routes/dashboard.settings"))
const TemplatesPage = lazyRouteComponent(() => import("./routes/templates"))
const PluginsGalleryPage = lazyRouteComponent(() => import("./routes/plugins"))
const TemplateDetailPage = lazyRouteComponent(() => import("./routes/templates.$id"))
const NotFoundPage = lazyRouteComponent(() => import("@/components/layout/NotFoundPage"))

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
  loader: publicPage,
  component: HomePage,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  loader: signedInPage,
  component: LoginPage,
})

// Clerk's <SignIn routing="path"> owns every nested segment under /login
// (factor-one, sso-callback, etc.) — without this splat route, a hard
// navigation back from the OAuth provider to /login/sso-callback has
// nothing to match and the router renders its own "Not Found".
const loginSplatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login/$",
  loader: signedInPage,
  component: LoginPage,
})

const signupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signup",
  loader: signedInPage,
  component: SignupPage,
})

// Same reasoning as loginSplatRoute above, for <SignUp routing="path">.
const signupSplatRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/signup/$",
  loader: signedInPage,
  component: SignupPage,
})

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard",
  loader: cardListPage,
  component: DashboardPage,
})

const newSvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/new",
  beforeLoad: openEditor,
})

const newProfileSvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/new/profile",
  loader: signedInPage,
  component: NewProfileSvgPage,
})

const newRepositorySvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/new/repository",
  loader: signedInPage,
  component: NewRepositorySvgPage,
})

const svgViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/$id",
  loader: ({ params }) => cardPage(params.id),
  component: SvgViewPage,
})

const editSvgRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/$id/edit",
  loader: ({ params }) => cardPage(params.id),
  component: EditSvgPage,
})

const githubPreviewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/preview",
  loader: signedInPage,
  component: GithubPreviewPage,
})

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/dashboard/settings",
  loader: cardListPage,
  component: SettingsPage,
})

const templatesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/templates",
  loader: templatesPage,
  component: TemplatesPage,
})

const pluginsGalleryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/plugins",
  loader: publicPage,
  component: PluginsGalleryPage,
})

const templateDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/templates/$id",
  loader: ({ params }) => templatePage(params.id),
  component: TemplateDetailPage,
})

/** The draft of the legal pages, to be looked at on a preview deploy. Compiled out of production. */
const demoRoutes = __DEMO__
  ? ["/terms", "/privacy"].map((path) =>
      createRoute({
        getParentRoute: () => rootRoute,
        path,
        loader: publicPage,
        component: lazyRouteComponent(() => import("@/components/demo/LegalSample")),
      })
    )
  : []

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
  githubPreviewRoute,
  settingsRoute,
  templatesRoute,
  pluginsGalleryRoute,
  templateDetailRoute,
  ...demoRoutes,
])

/** A page that opens at once melts into the next one, where the browser can. */
const melts =
  typeof window !== "undefined" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
  !!window.CSS?.supports("selector(:active-view-transition-type(page))")

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultPendingComponent: PageWaiting,
  defaultErrorComponent: LoadFailed,
  // The page before stays for as long as it takes: the loading screen comes in over it.
  defaultPendingMs: Infinity,
  // A page opened again asks again. The answers are kept by the stores, not by the router.
  defaultGcTime: 0,
  defaultPreloadGcTime: 30_000,
  defaultViewTransition: melts && {
    // With the loading screen in, the change happens under it.
    types: ({ fromLocation, pathChanged }) =>
      fromLocation && pathChanged && usePageLoader.getState().phase !== "shown" ? ["page"] : false,
  },
  // Any address no route matches. The default was a bare "Not Found" with no way back.
  defaultNotFoundComponent: NotFoundPage,
  scrollRestoration: true,
})

// The next page may be ready while the loading screen is still coming in over the one before.
const change = router.startViewTransition
router.startViewTransition = (commit) => {
  const load = router.latestLoadPromise
  outOfSight(() => {
    // Another address was asked for meanwhile, and it brings its own page.
    if (router.latestLoadPromise && router.latestLoadPromise !== load) return
    router.startTransition(() => change(commit))
  })
}

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router
  }
}
