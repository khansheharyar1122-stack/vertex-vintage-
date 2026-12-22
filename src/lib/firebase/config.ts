/** True when the app is pointed at the local Firebase emulators. */
export const emulatorsEnabled = process.env.NEXT_PUBLIC_FIREBASE_EMULATORS === "1";
export const EMULATOR_HOST = "127.0.0.1";
