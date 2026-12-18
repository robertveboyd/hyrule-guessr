export const AVATAR_IDS = [
  "link",
  "zelda",
  "mipha",
  "daruk",
  "revali",
  "urbosa",
] as const;

export type AvatarId = (typeof AVATAR_IDS)[number];

export const DEFAULT_AVATAR_ID: AvatarId = "link";

const AVATAR_LABELS: Record<AvatarId, string> = {
  link: "Link",
  zelda: "Zelda",
  mipha: "Mipha",
  daruk: "Daruk",
  revali: "Revali",
  urbosa: "Urbosa",
};

export function isAvatarId(value: string | null | undefined): value is AvatarId {
  return AVATAR_IDS.some((id) => id === value);
}

export function resolveAvatarId(value: string | null | undefined): AvatarId {
  return isAvatarId(value) ? value : DEFAULT_AVATAR_ID;
}

export function avatarLabel(id: AvatarId) {
  return AVATAR_LABELS[id];
}

export function avatarIconSrc(value: string | null | undefined) {
  return `/avatars/icons/${resolveAvatarId(value)}.png`;
}

export function avatarPortraitSrc(value: string | null | undefined) {
  return `/avatars/portraits/${resolveAvatarId(value)}.png`;
}
