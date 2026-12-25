import type { LegalTexts } from "./types"

export const en: LegalTexts = {
  terms: {
    title: "Terms of service",
    intro:
      "WeebProfile is a free, open-source project run by one person, Lucas Diniz (LucasHenriqueDiniz on GitHub). By creating an account, you agree to these terms.",
    sections: [
      {
        heading: "What the site does",
        body: [
          "You choose services such as GitHub, MyAnimeList or Steam, and the site makes image cards for your README. It reads those services again every night to keep the cards up to date.",
        ],
      },
      {
        heading: "Your account and your keys",
        body: [
          [
            "You need an account to save cards. Look after your sign-in: what is done with it is your responsibility.",
            "Only use keys and tokens that are yours, with no more permissions than the card needs.",
            "Each service has its own rules, and they still apply to you when a card reads your data there.",
            "You can remove a key or delete your account in Settings, at any time.",
          ],
        ],
      },
      {
        heading: "What you may not do",
        body: [
          [
            "Publish anything illegal, anything you have no right to use, or anything that attacks or exposes another person.",
            "Try to overload the site, get around its limits or get into someone else's account.",
          ],
          "A card, template or account that does this can be removed.",
        ],
      },
      {
        heading: "Cards are public",
        body: [
          "Anyone with a card's address can see the image, with or without an account. Leave out anything you would not put in a public README.",
        ],
      },
      {
        heading: "No guarantees",
        body: [
          "The site is free and offered as it is. It can go down, change or shut down. The services it reads can also fail, change their rules or start charging, and a card then stops updating.",
          "As far as the law allows, nobody is liable for losses that come from using the site.",
        ],
      },
      {
        heading: "Code and brands",
        body: [
          "The code is open under the Apache 2.0 license. The names, logos and images of the services belong to their owners, and WeebProfile is not affiliated with any of them.",
        ],
      },
      {
        heading: "Changes to these terms",
        body: ["When the terms change, the date at the top of this page changes with them."],
      },
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro:
      "What the site keeps about you, what for, who else receives it and how to delete it. The person responsible for this data is Lucas Diniz, who runs WeebProfile.",
    sections: [
      {
        heading: "What is kept",
        body: [
          [
            "Account: your email address and the sign-in data. If you sign in with GitHub or Google, also what that service sends, as described below.",
            "Usernames, IDs, keys and tokens of the services you connect. Keys and tokens are kept encrypted, and the site never shows them again.",
            "Your cards: options, texts, links, the images you upload, the dates and the last error.",
            "The templates you save and the ones you like.",
            "If your account is from before the sign-in changed, in December 2026: the number it had and the day it moved to the new one. Your old sign-in also stays at Clerk. Both go when you delete the account.",
            "The time you last generated a card by hand, to limit how often it can be done.",
            "Server errors: the address that was requested and the error message. Deleted after 30 days.",
            "A technical record of each card made: a code calculated from your account, the websites photographed and the services' error messages, which can quote your username. Deleted after 7 days.",
            "If you try a preview on the home page: a code calculated from your IP address, to limit use. Deleted within two days.",
          ],
          "It is all used to make your cards, keep the site working and prevent abuse. The site has no ads, puts no measuring or tracking tool in your browser and does not sell data.",
        ],
      },
      {
        heading: "Signing in with Google or GitHub",
        body: [
          [
            "Google sends only your name, your email address and your photo. The site does not ask for anything else, and cannot see your Gmail, your contacts, your files or the rest of your Google account.",
            "GitHub sends your profile and your email addresses. With that, the site cannot see private repositories or change anything on GitHub.",
          ],
          "This data serves to recognize your account and to show your name and photo to you in the panel. It is kept by Clerk, the sign-in service, is not used for ads and is not passed to anyone else.",
        ],
      },
      {
        heading: "What other people can see",
        body: [
          [
            "The image of every card, for anyone with its address, including the data you chose to show on it.",
            "Templates you make public: the name, the description, the sections, the look and an image of the card they were made from. Your username and texts are not in the settings that other people copy, but they do appear if they are in that image.",
          ],
        ],
      },
      {
        heading: "Who else receives data",
        body: [
          [
            "Clerk, which handles accounts and sign-in. It also records each sign-in, with the browser and the IP address.",
            "Cloudflare, which hosts the site, the database and the images. Like any host, it sees the IP address of visitors. It also checks, at sign-up, that you are not a robot.",
            "The services on your cards, such as GitHub or Steam: the site sends them your username and, when they need it, your key. A preview on the home page sends the username typed in it.",
            "GitHub, when you open a card's page: your browser asks it about your profile README, so GitHub sees your username and your IP address.",
            "The websites you add to a card: the server visits them to get an image.",
            "The sites that host the sample images of the editor, such as Last.fm, MyAnimeList and GitHub: your browser downloads them, so those sites see your IP address.",
            "Google, which supplies the icon of each website on a card, so it receives that website's domain.",
          ],
          "These companies may process data outside your country.",
        ],
      },
      {
        heading: "What stays in your browser",
        body: [
          "Clerk's cookies, which keep you signed in. The browser's storage also holds your language, your theme, how you left the panels, your list of cards, the card you are editing, with what you have not saved yet, and the image descriptions and GitHub username you typed to copy a card. Deleting the account clears what is about you.",
        ],
      },
      {
        heading: "How long, and how to delete",
        body: [
          [
            "Your data is kept while your account exists, even if you stop using it.",
            "Deleting a card deletes its images. Removing a key, in Settings, deletes the key.",
            "Deleting your account, in Settings, deletes your cards, images, templates, keys and sign-in. There is no undoing it.",
            "Cloudflare keeps restore points of the database for up to 30 days, so deleted data can still be in one until then.",
            "Screenshots of websites used on cards are kept by address, with nothing that links them to you, and are not deleted with the account.",
            "GitHub and other sites may keep a copy of an image they have already shown.",
          ],
        ],
      },
      {
        heading: "Your rights",
        body: [
          "You can see, correct and delete your data on the site itself. For anything else, use the contact below.",
        ],
      },
    ],
  },
}
