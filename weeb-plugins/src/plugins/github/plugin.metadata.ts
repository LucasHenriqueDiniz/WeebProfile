/**
 * Metadata do Plugin GitHub
 *
 * Este arquivo define todas as seções, configurações e opções do plugin GitHub.
 * É usado para gerar automaticamente o metadata.ts centralizado.
 *
 * NÃO edite metadata.ts manualmente - ele é gerado automaticamente a partir deste arquivo.
 *
 * Para adicionar novas seções:
 * 1. Adicione a seção aqui em sections[]
 * 2. Execute: pnpm generate-metadata
 * 3. O metadata.ts será atualizado automaticamente
 */

export const githubPluginMetadata = {
  displayName: "GitHub",
  description: "Show your GitHub statistics",
  category: "coding" as const,
  icon: "Github",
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
      id: "profile",
      name: "Profile",
      description: "User profile with avatar and basic statistics",
      configOptions: [],
    },
    {
      id: "activity",
      name: "Activity",
      description: "Activity statistics (commits, PRs, issues)",
      configOptions: [
        {
          key: "activity_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "activity_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Activity",
        },
      ],
    },
    {
      id: "followup",
      name: "Issues & Pull Requests",
      description: "Issues and pull requests by state: open, closed, merged and drafts",
      configOptions: [
        {
          key: "followup_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "followup_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Issues & Pull Requests",
        },
        {
          key: "followup_scope",
          label: "Count",
          type: "select" as const,
          defaultValue: "created",
          options: [
            { value: "created", label: "Opened by me" },
            { value: "repositories", label: "On my repositories" },
          ],
          tooltip:
            "'Opened by me' counts the issues and pull requests you opened on any repository. 'On my repositories' counts the ones anyone opened on repositories you own.",
        },
        {
          key: "followup_include_archived",
          label: "Include archived repositories",
          type: "boolean" as const,
          defaultValue: true,
          tooltip: "Turn off to leave out issues and pull requests of archived repositories.",
        },
      ],
    },
    {
      id: "repositories",
      name: "Repositories",
      description: "List of repositories",
      configOptions: [
        {
          key: "repositories_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "repositories_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Repositories",
        },
        {
          key: "repositories_use_private",
          label: "Include private repositories",
          type: "boolean" as const,
          defaultValue: false,
          tooltip:
            "Shows private repositories, names included, in every GitHub section of this public card. Needs a token with the 'repo' scope; the token from the setup link has none, so with it this does nothing.",
        },
      ],
    },
    {
      id: "favorite_languages",
      name: "Favorite Languages",
      description: "Most used programming languages",
      configOptions: [
        {
          key: "favorite_languages_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "favorite_languages_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Favorite Languages",
        },
        {
          key: "favorite_languages_max_languages",
          label: "Maximum languages",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 languages",
          tooltip:
            "Maximum number of programming languages to display. Languages are ordered by total bytes of code (most used first).",
        },
        {
          key: "favorite_languages_ignore_languages",
          label: "Ignore languages",
          type: "string" as const,
          defaultValue: "",
          description: "Comma-separated list of languages to ignore",
        },
      ],
    },
    {
      id: "favorite_license",
      name: "Favorite License",
      description: "Most used license in repositories",
      configOptions: [
        {
          key: "favorite_license_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "favorite_license_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Favorite License",
        },
      ],
    },
    {
      id: "calendar",
      name: "Calendar",
      description: "Contribution calendar",
      configOptions: [
        {
          key: "calendar_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "calendar_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Calendar",
        },
        {
          key: "calendar_year_mode",
          label: "Year Mode",
          type: "select" as const,
          defaultValue: "current_year",
          options: [
            { value: "last_year", label: "Last Year" },
            { value: "current_year", label: "Current Year" },
            { value: "last_6_months", label: "Last 6 Months" },
            { value: "full", label: "Full (Multiple Years)" },
          ],
          description: "Which year(s) to display in the contribution calendar",
          tooltip:
            "Select which year(s) to display: Last Year (previous year), Current Year (this year), or Full (multiple years up to max).",
        },
        {
          key: "calendar_full_max_years",
          label: "Max Years (Full Mode)",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 10,
          description: "Maximum number of years to fetch when using 'full' mode",
          tooltip:
            "When calendar_year_mode is 'full', this sets the maximum number of years to fetch (starting from current year going back).",
        },
        {
          key: "calendar_hide_legends",
          label: "Hide Contribution Legend",
          type: "boolean" as const,
          defaultValue: false,
          description: "Hide the contribution level legend (Less, No contributions, etc.)",
        },
        {
          key: "calendar_hide_weeks",
          label: "Hide Weekday Labels",
          type: "boolean" as const,
          defaultValue: false,
          description: "Hide weekday labels (Sun, Mon, Tue, etc.) on the left side",
        },
        {
          key: "calendar_hide_months",
          label: "Hide Month Labels",
          type: "boolean" as const,
          defaultValue: false,
          description: "Hide month labels (Jan, Feb, Mar, etc.) on the top",
        },
      ],
    },
    {
      id: "isocalendar",
      name: "Isometric Calendar",
      description: "Contribution calendar in 3D, with streaks, best day and average per day",
      configOptions: [
        {
          key: "isocalendar_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "isocalendar_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Isometric Calendar",
        },
        {
          key: "isocalendar_duration",
          label: "Duration",
          type: "select" as const,
          defaultValue: "half_year",
          options: [
            { value: "half_year", label: "Half a year" },
            { value: "full_year", label: "Full year" },
          ],
          description: "How far back the calendar goes, ending today",
          tooltip: "Half a year draws the last 26 weeks, a full year the last 53.",
        },
        {
          key: "isocalendar_hide_stats",
          label: "Hide statistics",
          type: "boolean" as const,
          defaultValue: false,
          description: "Hide the current and best streaks, the best day and the average per day",
        },
      ],
    },
    {
      id: "code_habits",
      name: "Code Habits",
      description: "Code habits (hours, days of the week)",
      configOptions: [
        {
          key: "code_habits_variant",
          label: "Layout",
          type: "select" as const,
          defaultValue: "bars",
          description: "How the commits are drawn",
          tooltip:
            "Bars: commits per hour and per weekday. Punch card: a dot per weekday and hour, bigger where you commit most. Summary: peak hour, busiest day and rhythm over an hour-by-hour strip. The punch card and the summary leave the hour, weekday and language charts out.",
          options: [
            { value: "bars", label: "Bars (hours and weekdays)" },
            { value: "punchcard", label: "Punch card (weekday × hour)" },
            { value: "summary", label: "Summary (highlights and an hour strip)" },
          ],
        },
        {
          key: "code_habits_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "code_habits_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Code Habits",
        },
        {
          key: "code_habits_hide_languages",
          label: "Hide languages",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "code_habits_hide_stats",
          label: "Hide statistics",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "code_habits_hide_weekdays",
          label: "Hide weekdays",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "code_habits_hide_hours",
          label: "Hide hours",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "code_habits_hide_footer",
          label: "Hide footer",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "code_habits_timezone",
          label: "Time zone",
          type: "string" as const,
          defaultValue: "UTC",
          description: "IANA time zone for the hours and weekdays, e.g. America/Sao_Paulo",
          tooltip:
            "Commits are counted at the hour and day they were pushed, on this clock. The card shows its offset next to the hours. An unknown zone falls back to UTC.",
        },
      ],
    },
    {
      id: "lines",
      name: "Lines of Code",
      description: "Lines added and deleted in your repositories, per week and per repository",
      configOptions: [
        {
          key: "lines_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "lines_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Lines of Code",
        },
        {
          key: "lines_hide_history",
          label: "Hide weekly chart",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "lines_chart_type",
          label: "Chart type",
          type: "select" as const,
          defaultValue: "area",
          options: [
            { value: "area", label: "Area" },
            { value: "bars", label: "Bars" },
          ],
          tooltip: "Additions are drawn above the line, deletions below it.",
        },
        {
          key: "lines_history_period",
          label: "Chart period",
          type: "select" as const,
          defaultValue: "1_year",
          options: [
            { value: "6_months", label: "Last 6 months" },
            { value: "1_year", label: "Last 12 months" },
            { value: "2_years", label: "Last 2 years" },
          ],
        },
        {
          key: "lines_repositories_shown",
          label: "Repositories listed",
          type: "number" as const,
          defaultValue: 4,
          min: 0,
          max: 10,
          step: 1,
          description: "0 hides the list",
          tooltip: "The repositories where you changed the most lines, all time.",
        },
        {
          key: "lines_repositories_max",
          label: "Repositories counted",
          type: "number" as const,
          defaultValue: 20,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 repositories",
          tooltip:
            "Your own repositories (not forks) pushed to most recently. GitHub computes each one's statistics on the first request and does not count lines in repositories with 10,000 commits or more.",
        },
      ],
    },
    {
      id: "starred_repositories",
      name: "Starred Repositories",
      description: "Starred repositories",
      configOptions: [
        {
          key: "starred_repositories_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "starred_repositories_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Starred Repositories",
        },
        {
          key: "starred_repositories_max",
          label: "Maximum repositories",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 repositories",
          tooltip:
            "Maximum number of starred repositories to display. Repositories are ordered by most recently starred.",
        },
      ],
    },
    {
      id: "gists",
      name: "Gists",
      description: "User's public gists",
      configOptions: [
        {
          key: "gists_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "gists_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Gists",
        },
        {
          key: "gists_max",
          label: "Maximum gists",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 gists",
          tooltip: "Maximum number of gists to display. Gists are ordered by most recently created.",
        },
      ],
    },
    {
      id: "stargazers",
      name: "Stargazers",
      description: "Total stars received on repositories",
      configOptions: [
        {
          key: "stargazers_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "stargazers_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Stargazers",
        },
      ],
    },
    {
      id: "top_repositories",
      name: "Top Repositories",
      description: "Repositories with most stars",
      configOptions: [
        {
          key: "top_repositories_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "top_repositories_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Top Repositories",
        },
      ],
    },
    {
      id: "star_lists",
      name: "Star Lists",
      description: "Organized lists of starred repositories",
      configOptions: [
        {
          key: "star_lists_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "star_lists_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Star Lists",
        },
        {
          key: "star_lists_max",
          label: "Maximum lists",
          type: "number" as const,
          defaultValue: 5,
          min: 1,
          max: 20,
          step: 1,
          description: "Maximum 20 lists",
          tooltip:
            "Maximum number of star lists to display, in GitHub's order: the list a repository was last added to first. Private lists are never shown.",
        },
      ],
    },
    {
      id: "notable_contributions",
      name: "Notable Contributions",
      description: "Notable contributions to repositories",
      configOptions: [
        {
          key: "notable_contributions_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "notable_contributions_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Notable Contributions",
        },
        {
          key: "notable_contributions_max",
          label: "Maximum contributions",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 contributions",
          tooltip: "Maximum number of notable contributions to display. Contributions are ordered by most recent.",
        },
      ],
    },
    {
      id: "recent_activity",
      name: "Recent Activity",
      description: "User's recent activity",
      configOptions: [
        {
          key: "recent_activity_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "recent_activity_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Recent Activity",
        },
        {
          key: "recent_activity_max",
          label: "Maximum activities",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 activities",
          tooltip: "Maximum number of recent activities to display. Activities are ordered by most recent.",
        },
      ],
    },
    {
      id: "introduction",
      name: "Introduction",
      description: "User profile introduction",
      configOptions: [
        {
          key: "introduction_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "introduction_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Introduction",
        },
        {
          key: "introduction_custom_text",
          label: "Custom text",
          type: "string" as const,
          defaultValue: "",
          description: "Custom text to display before the bio",
          tooltip:
            "Optional custom text that will be displayed before the user's bio. Leave empty to only show the bio.",
        },
      ],
    },
    {
      id: "featured_repositories",
      name: "Featured Repositories",
      description: "Featured repositories (requires repository URL)",
      configOptions: [
        {
          key: "featured_repositories_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "featured_repositories_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Featured Repositories",
        },
        {
          key: "featured_repositories_urls",
          label: "Repository URLs",
          type: "string" as const,
          defaultValue: "",
          description: "Comma-separated repository URLs (e.g., 'owner/repo1,owner/repo2'). Maximum 20 repositories.",
          tooltip:
            "Enter repository URLs in the format 'owner/repo'. Separate multiple repositories with commas. Maximum 20 repositories can be featured.",
        },
      ],
    },
    {
      id: "sponsorships",
      name: "GitHub Sponsorships",
      description: "Sponsorships do GitHub",
      configOptions: [
        {
          key: "sponsorships_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "sponsorships_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Sponsorships",
        },
        {
          key: "sponsorships_max",
          label: "Maximum sponsorships",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 sponsorships",
          tooltip: "Maximum number of sponsorships to display. Sponsorships are ordered by most recent.",
        },
      ],
    },
    {
      id: "sponsors",
      name: "GitHub Sponsors",
      description: "Sponsors do GitHub",
      configOptions: [
        {
          key: "sponsors_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "sponsors_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Sponsors",
        },
        {
          key: "sponsors_max",
          label: "Maximum sponsors",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 sponsors",
          tooltip: "Maximum number of sponsors to display. Sponsors are ordered by most recent.",
        },
      ],
    },
    {
      id: "people",
      name: "People",
      description: "Your followers, or who starred a repository you administer",
      configOptions: [
        {
          key: "people_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "people_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "People",
        },
        {
          key: "people_type",
          label: "Type",
          type: "select" as const,
          defaultValue: "profile",
          options: [
            { value: "profile", label: "Profile (followers)" },
            { value: "repository", label: "Repository (stargazers, only if you administer it)" },
          ],
          tooltip:
            "Select 'Profile' to show user followers, or 'Repository' to show who starred a repository. The account of your token has to administer that repository: GitHub gives the list to no one else.",
        },
        {
          key: "people_repository",
          label: "Repository you administer (only for repository type)",
          type: "string" as const,
          defaultValue: "",
          description: "Format: owner/repo (e.g., 'octocat/Hello-World')",
          tooltip:
            "Required when type is 'repository'. Enter the repository in the format 'owner/repo'. The account of your token has to administer it.",
        },
        {
          key: "people_max",
          label: "Maximum people",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 people",
          tooltip: "Maximum number of people to display. People are ordered by most recent interaction.",
        },
      ],
    },
    {
      id: "repository_contributors",
      name: "Repository Contributors",
      description: "Contributors to a repository",
      configOptions: [
        {
          key: "repository_contributors_hide_title",
          label: "Hide title",
          type: "boolean" as const,
          defaultValue: false,
        },
        {
          key: "repository_contributors_title",
          label: "Title",
          type: "string" as const,
          defaultValue: "Contributors",
        },
        {
          key: "repository_contributors_repository",
          label: "Repository",
          type: "string" as const,
          defaultValue: "",
          description: "Format: owner/repo (e.g., 'octocat/Hello-World')",
          tooltip: "Enter the repository in the format 'owner/repo'. This field is required.",
        },
        {
          key: "repository_contributors_max",
          label: "Maximum contributors",
          type: "number" as const,
          defaultValue: 10,
          min: 1,
          max: 50,
          step: 1,
          description: "Maximum 50 contributors",
          tooltip:
            "Maximum number of contributors to display. Contributors are ordered by total contributions (most contributions first).",
        },
      ],
    },
    {
      id: "custom",
      name: "Custom",
      description: "Your own drawing, filled with your data on every update",
      configOptions: [
        {
          key: "custom_design",
          label: "Drawing",
          type: "select" as const,
          defaultValue: "city",
          options: [
            { value: "city", label: "City" },
            { value: "aquarium", label: "Aquarium" },
            { value: "garden", label: "Garden" },
            { value: "own", label: "My own drawing" },
          ],
        },
        {
          key: "custom_svg",
          label: "Your drawing",
          type: "drawing" as const,
          description: "An SVG where the names of your data, in double braces, become your numbers.",
        },
        {
          key: "custom_svg_narrow",
          label: "Your drawing for phones",
          type: "drawing" as const,
          description: "Shown in a README on a narrow screen",
        },
        {
          key: "custom_fields",
          label: "Settings of the drawing",
          type: "drawing-fields" as const,
        },
      ],
    },
  ],
  exampleConfig: {
    enabled: true,
    username: "octocat",
    sections: ["profile", "activity"],
  },
}
