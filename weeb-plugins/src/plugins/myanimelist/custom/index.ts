import type { CustomSource } from "../../shared/custom/source"
import type { MyAnimeListConfig, MyAnimeListData } from "../types"
import { clothesline } from "./clothesline"
import { train } from "./train"
import { myAnimeListFetchConfig, myAnimeListItems, myAnimeListValues } from "./variables"

export const myAnimeListCustom: CustomSource<MyAnimeListConfig, MyAnimeListData> = {
  values: myAnimeListValues,
  items: myAnimeListItems,
  fetchConfig: myAnimeListFetchConfig,
  designs: [clothesline, train],
}
