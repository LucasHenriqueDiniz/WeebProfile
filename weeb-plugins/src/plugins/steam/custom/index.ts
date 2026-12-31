import type { CustomSource } from "../../shared/custom/source"
import type { SteamConfig, SteamData } from "../types"
import { arcade } from "./arcade"
import { podium } from "./podium"
import { steamFetchConfig, steamItems, steamValues } from "./variables"

export const steamCustom: CustomSource<SteamConfig, SteamData> = {
  values: steamValues,
  items: steamItems,
  fetchConfig: steamFetchConfig,
  designs: [podium, arcade],
}
