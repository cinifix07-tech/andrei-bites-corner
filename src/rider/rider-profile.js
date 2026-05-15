const DEFAULT_RIDER_PROFILE_IMAGE_URL =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCeHCZm_KizVue3RX40-S5Jr0jhiKSr4TfHyyiAT5n-Yay6Pk9XEr5b1DVkqOdVIx3zlovrVmhJhI7h8pC8LRkZcJLECMnwXu7BCs7W6v8NEk1WpP_UrGl5zMvzwOTHid6WffLAwu3ZmOfN-cHoRER4m5AYjFb_q2OHClQ74lAvjvLGV36SJZUWJBxM4tJUrVIBdDjFmq5sevQqlCv2U7b9F35J9_cVUvhSy0IuIj9WoDb6puJ1tMZOzy8cRAK5LSFrrqbEVPvHjvU";

const INVALID_TEXT_PATTERN = /^(?:undefined|null|nan|n\/a|na)$/i;

function pickFirstText(...candidates) {
  for (const candidate of candidates) {
    const text = String(candidate ?? "").trim();
    if (!text) {
      continue;
    }
    if (INVALID_TEXT_PATTERN.test(text)) {
      continue;
    }
    return text;
  }

  return "";
}

export function resolveRiderProfileImageUrl(user) {
  return (
    pickFirstText(
      user?.profile_image_url,
      user?.profileImageUrl,
      user?.profile_photo_url,
      user?.avatar_url,
      user?.image_url,
      user?.profile_image,
      user?.photo_url,
    ) || DEFAULT_RIDER_PROFILE_IMAGE_URL
  );
}
