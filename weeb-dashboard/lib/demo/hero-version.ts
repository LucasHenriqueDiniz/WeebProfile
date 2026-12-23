const KEY = "weeb:topo"

/** Which of the two heroes this tab shows, while the owner chooses: `?topo=a` or `?topo=b`. */
export function heroVersion(): "a" | "b" {
  try {
    const asked = new URLSearchParams(window.location.search).get("topo")
    if (asked === "a" || asked === "b") sessionStorage.setItem(KEY, asked)
    return sessionStorage.getItem(KEY) === "b" ? "b" : "a"
  } catch {
    return "a"
  }
}
