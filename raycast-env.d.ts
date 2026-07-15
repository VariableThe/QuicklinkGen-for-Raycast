/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** Frequency Weight - How much visit count contributes to ranking. */
  "frequencyWeight": string,
  /** Recency Weight - How much last visit date contributes to ranking. */
  "recencyWeight": string,
  /** Typed Visit Weight - How much typed count contributes to ranking. */
  "typedWeight": string,
  /** Repeat Usage Weight - How much cross-profile repeat usage contributes to ranking. */
  "repeatUsageWeight": string,
  /** Ignore Hosts - Comma-separated hosts to ignore, for example facebook.com,twitter.com. */
  "ignoreHosts"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `generate-quicklinks` command */
  export type GenerateQuicklinks = ExtensionPreferences & {}
}

declare namespace Arguments {
  /** Arguments passed to the `generate-quicklinks` command */
  export type GenerateQuicklinks = {}
}

