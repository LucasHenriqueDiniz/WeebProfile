/**
 * Metadata of the Beach scene. metadata.ts is generated from it:
 * `pnpm --filter @weeb/weeb-plugins run generate-metadata`.
 */

export const MAX_SCENE_PROJECTS = 8
export const MAX_SCENE_LANGUAGES = 6

export const scenePluginMetadata = {
  displayName: "Beach",
  description: "A beach with your name, your GitHub year as the sea and a sign for each project",
  category: "profile" as const,
  icon: "Umbrella",
  requiredFields: ["username"],
  essentialConfigKeys: ["pat"],
  essentialConfigKeysMetadata: [
    {
      key: "pat",
      label: "GitHub Classic Token",
      type: "password",
      placeholder: "ghp_...",
      description: "A classic token with no scopes is enough: the card only reads public data.",
      helpUrl:
        "https://github.com/settings/tokens/new?description=WeebProfile%20GitHub%20Plugin&default_expires_at=none",
      docKey: "github.pat",
    },
  ],
  sections: [
    {
      id: "scene_top",
      name: "Sky and sea",
      description: "Your name and a sentence in the sky, over a sea with one wave per week of your GitHub year",
      configOptions: [
        {
          key: "scene_title",
          label: "Name",
          type: "string" as const,
          defaultValue: "",
          placeholder: "Hi, I'm Ana",
          description: "The big line in the sky. Empty uses your GitHub username.",
        },
        {
          key: "scene_text",
          label: "Sentence",
          type: "string" as const,
          defaultValue: "",
          placeholder: "I make websites and small games.",
          description: "One or two short lines about you, under the name.",
        },
        {
          key: "scene_link",
          label: "Link",
          type: "string" as const,
          defaultValue: "",
          placeholder: "https://my-portfolio.dev",
          description: "Where a click on the sky goes in your README.",
        },
        {
          key: "scene_year_text",
          label: "Text beside the number",
          type: "string" as const,
          defaultValue: "contributions in the last year",
        },
        {
          key: "scene_time",
          label: "Time of day",
          type: "select" as const,
          defaultValue: "auto",
          options: [
            { value: "auto", label: "Day on a light page, night on a dark one" },
            { value: "day", label: "Always day" },
            { value: "night", label: "Always night" },
          ],
        },
        {
          key: "scene_animate",
          label: "Moving sea and animals",
          type: "boolean" as const,
          defaultValue: true,
          tooltip: "Readers who ask their system for less motion always see it still.",
        },
      ],
    },
    {
      id: "scene_projects",
      name: "Projects",
      description: "A sign in the sand for each project, with its page, its name and a line about it",
      configOptions: [
        {
          key: "scene_items",
          label: "Projects",
          type: "object-array" as const,
          defaultValue: [],
          maxItems: MAX_SCENE_PROJECTS,
          description: "Only the URL is required. The rest is read from the page.",
          tooltip: "In your README each sign can be its own image, which opens the project with one click.",
          itemFields: [
            {
              key: "url",
              label: "URL",
              type: "string" as const,
              placeholder: "https://my-app.dev",
              required: true,
              description: "Must be an https:// address",
            },
            { key: "title", label: "Name", type: "string" as const, placeholder: "My App" },
            {
              key: "description",
              label: "Sentence",
              type: "string" as const,
              placeholder: "Split bills with friends",
              description: "A few words: the sign has one line for it",
            },
            {
              key: "image_source",
              label: "Picture",
              type: "select" as const,
              options: [
                { value: "auto", label: "The page's preview image (Open Graph)" },
                { value: "screenshot", label: "A screenshot of the page" },
                { value: "custom", label: "My own image (upload one or paste a URL)" },
              ],
              description:
                "The screenshot is 1200x630, taken without cookie banners or ads, and refreshed once a week. If it fails, the preview image is used.",
            },
            {
              key: "image",
              label: "Own image",
              type: "image" as const,
              description:
                "Upload a PNG, JPEG or WebP, or paste an https:// address. Used when the picture is 'My own image'.",
            },
          ],
        },
      ],
    },
    {
      id: "scene_languages",
      name: "Languages",
      description: "A surfboard for each language you use most: the taller, the more code",
      configOptions: [
        {
          key: "scene_languages_max",
          label: "Surfboards",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: MAX_SCENE_LANGUAGES,
          step: 1,
        },
      ],
    },
  ],
  exampleConfig: {
    enabled: true,
    sections: ["scene_top", "scene_projects", "scene_languages"],
    username: "octocat",
    scene_title: "Hi, I'm Ana",
    scene_text: "I make websites and small games.",
    scene_items: [{ url: "https://weebprofile.lucashdo.com" }],
  },
}
