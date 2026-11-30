import type { ExpoConfig } from "expo/config";

/**
 * The https origin the OAuth flow returns to, and the domain that must serve
 * the universal-link association files. Single source of truth for both the
 * native link config below and `src/lib/oauth.ts`.
 */
const WEB_URL = process.env.EXPO_PUBLIC_WEB_URL ?? "https://karuna.app";
const WEB_HOST = new URL(WEB_URL).host;
const WEB_SCHEME = new URL(WEB_URL).protocol.replace(":", "");

const config: ExpoConfig = {
  name: "Karuna",
  slug: "karuna",
  version: "0.1.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: "karuna",
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "app.karuna.mobile",
    // Universal links: lets the app receive the https OAuth callback and the
    // emailed sign-in link instead of the browser swallowing them.
    associatedDomains: [`applinks:${WEB_HOST}`],
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Karuna uses your location to show animals reported near you and to place a report on the map.",
      NSCameraUsageDescription:
        "Karuna uses the camera so you can photograph an animal in distress.",
      NSPhotoLibraryUsageDescription:
        "Karuna accesses your photos so you can attach them to a report.",
    },
  },
  android: {
    package: "app.karuna.mobile",
    adaptiveIcon: {
      backgroundColor: "#1B4332",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
    permissions: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION", "CAMERA"],
    // App Links: the Android counterpart of the universal link above.
    intentFilters: [
      {
        action: "VIEW",
        autoVerify: true,
        data: [
          { scheme: WEB_SCHEME, host: WEB_HOST, pathPrefix: "/auth/callback" },
          { scheme: WEB_SCHEME, host: WEB_HOST, pathPrefix: "/auth/verify" },
        ],
        category: ["BROWSABLE", "DEFAULT"],
      },
    ],
  },
  web: {
    output: "server",
    favicon: "./assets/images/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Karuna uses your location to show animals reported near you.",
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission: "Karuna accesses your photos so you can attach them to a report.",
        cameraPermission:
          "Karuna uses the camera so you can photograph an animal in distress.",
      },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#1B4332",
        image: "./assets/images/splash-icon.png",
        imageWidth: 76,
      },
    ],
    "expo-web-browser",
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    router: {},
    eas: {
      projectId: "00000000-0000-0000-0000-000000000000",
    },
  },
};

export default config;
