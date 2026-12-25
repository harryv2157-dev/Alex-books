// The browser build is only for testing screens; it has no phone sign-in.
export const googleAvailable = false;
export const googleIdToken = async (): Promise<string | null> => null;
export const googleSignOut = async () => null;
