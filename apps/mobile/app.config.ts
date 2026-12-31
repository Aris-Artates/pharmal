import type { ConfigContext, ExpoConfig } from 'expo/config';
import { AndroidConfig, withAndroidStyles } from 'expo/config-plugins';

const { SITE_BASE_PATH, RELEASE_TAG } = process.env;

/** Everything fixed is in app.json. This adds what depends on the build. */
export default ({ config }: ConfigContext): ExpoConfig =>
  withDarkNavigationButtons({
    ...(config as ExpoConfig),
    ...(RELEASE_TAG && {
      version: RELEASE_TAG.replace(/^v/, ''),
      android: { ...config.android, versionCode: versionCode(RELEASE_TAG) },
    }),
    experiments: {
      ...config.experiments,
      // The web version sits next to the landing page, in /app.
      ...(SITE_BASE_PATH !== undefined && { baseUrl: `${SITE_BASE_PATH}/app` }),
    },
  });

/**
 * The bottom of the app is white, so the phone's own buttons there are dark. That has to be in the Android theme,
 * because Android goes back to what the theme says when the splash screen closes. The top is dark, so the clock and
 * the battery are white: for those, the expo-status-bar plugin in app.json does it.
 */
function withDarkNavigationButtons(config: ExpoConfig): ExpoConfig {
  return withAndroidStyles(config, (android) => {
    android.modResults = AndroidConfig.Styles.assignStylesValue(android.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:windowLightNavigationBar',
      value: 'true',
    });
    return android;
  });
}

/** The number by which Android tells which version is newer: v1.2.3 becomes 10203. */
function versionCode(tag: string): number {
  const parts = /^v(\d+)\.(\d+)\.(\d+)$/.exec(tag)?.slice(1).map(Number);
  if (!parts) throw new Error(`${tag} is not a version such as v1.2.3`);
  const [major, minor, patch] = parts as [number, number, number];
  return major * 10_000 + minor * 100 + patch;
}
