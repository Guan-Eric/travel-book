/**
 * Map OS share intents into an in-app route.
 * @see https://docs.expo.dev/versions/v57.0.0/sdk/sharing/
 */
export function redirectSystemPath({
  path,
}: {
  path: string;
  initial: boolean;
}): string {
  try {
    if (new URL(path).hostname === "expo-sharing") {
      return "/share";
    }
    return path;
  } catch {
    return path;
  }
}
