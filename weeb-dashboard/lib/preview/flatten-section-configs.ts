/**
 * A plugin's config as the plugins read it, as the generator flattens it:
 * `sectionConfigs.exercises.exercises_max` becomes `exercises_max`, and `fields` go to the root.
 */
export function flattenSectionConfigs(pluginConfig: any): any {
  if (!pluginConfig?.sectionConfigs) {
    return pluginConfig
  }

  const { sectionConfigs, fields, ...rest } = pluginConfig
  const flattened: any = { ...rest }

  if (sectionConfigs && typeof sectionConfigs === "object") {
    Object.values(sectionConfigs).forEach((sectionConfig: any) => {
      if (sectionConfig && typeof sectionConfig === "object") {
        Object.assign(flattened, sectionConfig)
      }
    })
  }

  if (fields && typeof fields === "object") {
    Object.assign(flattened, fields)
  }

  return flattened
}
