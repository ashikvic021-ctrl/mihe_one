export const EVENT_TYPES = ["Assessment reminders", "Announcements", "Tasks and actions", "Fees and payments", "Events", "Community posts"];
export const CHANNELS = ["In-app", "Email", "Push"];
export const PRIVACY = {
  profile: ["Everyone in my course", "Communities I join", "Only me"],
  messages: ["Anyone at MIHE", "People in my communities", "Nobody"],
} as const;

export type PortalSettings = {
  privacy: { profile: string; messages: string };
  notifications: Record<string, Record<string, boolean>>;
  digest: boolean;
  quiet: boolean;
};

export function defaultSettings(): PortalSettings {
  return {
    privacy: { profile: PRIVACY.profile[0], messages: PRIVACY.messages[0] },
    notifications: Object.fromEntries(EVENT_TYPES.map((type) => [type, { "In-app": true, Email: type !== "Community posts", Push: type === "Assessment reminders" }])),
    digest: true,
    quiet: false,
  };
}
