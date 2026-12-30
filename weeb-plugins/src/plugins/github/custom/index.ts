import type { CustomSource } from "../../shared/custom/source"
import type { GithubConfig, GithubData } from "../types"
import { aquarium } from "./aquarium"
import { city } from "./city"
import { garden } from "./garden"
import { githubFetchConfig, githubValues } from "./variables"

export const githubCustom: CustomSource<GithubConfig, GithubData> = {
  values: githubValues,
  fetchConfig: githubFetchConfig,
  designs: [city, aquarium, garden],
}
