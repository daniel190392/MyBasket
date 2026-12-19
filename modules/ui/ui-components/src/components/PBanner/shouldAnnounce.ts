interface BannerAnnouncementState {
  message: string;
  isActionLoading: boolean;
}

// The banner is read when it appears and when its message changes, not again
// while it stays the same. The exception is a retry that ends with the same
// message: the user is told once more that it finished.
export function shouldAnnounce(
  previous: BannerAnnouncementState | null,
  current: BannerAnnouncementState
): boolean {
  if (previous === null) return true;
  if (previous.message !== current.message) return true;
  return previous.isActionLoading && !current.isActionLoading;
}
