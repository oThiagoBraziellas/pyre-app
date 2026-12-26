// O Health Connect exige que o link de privacidade da janela de permissões abra a política do app.
// O plugin da biblioteca só declara a intenção na tela principal, que abriria em Hoje.
const fs = require('fs');
const path = require('path');
const { AndroidConfig, withDangerousMod, withFinalizedMod } = require('expo/config-plugins');

const NAME = '.HealthRationaleActivity';
const ACTION = 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE';
const { getMainActivityOrThrow, getMainApplicationOrThrow, readAndroidManifestAsync, writeAndroidManifestAsync } = AndroidConfig.Manifest;

const kotlin = (pkg, scheme) => `package ${pkg}

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle

class HealthRationaleActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("${scheme}:///privacidade")).setPackage(packageName))
    finish()
  }
}
`;

module.exports = function withHealthRationale(config) {
  config = withDangerousMod(config, ['android', (c) => {
    const pkg = c.android.package;
    const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/java', ...pkg.split('.'));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'HealthRationaleActivity.kt'), kotlin(pkg, [c.scheme].flat()[0]));
    return c;
  }]);
  // Roda por último: depende do que o plugin da biblioteca escreveu, seja qual for a ordem no app.json.
  return withFinalizedMod(config, ['android', async (c) => {
    const file = path.join(c.modRequest.platformProjectRoot, 'app/src/main/AndroidManifest.xml');
    const manifest = await readAndroidManifestAsync(file);
    const app = getMainApplicationOrThrow(manifest);
    const main = getMainActivityOrThrow(manifest);
    main['intent-filter'] = main['intent-filter'].filter((f) => !f.action?.some((a) => a.$['android:name'] === ACTION));
    if (!app.activity.some((a) => a.$['android:name'] === NAME)) {
      app.activity.push({
        $: { 'android:name': NAME, 'android:exported': 'true', 'android:theme': '@android:style/Theme.NoDisplay' },
        'intent-filter': [{ action: [{ $: { 'android:name': ACTION } }] }],
      });
    }
    const alias = app['activity-alias']?.find((a) => a.$['android:name'] === 'ViewPermissionUsageActivity');
    if (!alias) throw new Error('with-health-rationale: falta o plugin react-native-health-connect no app.json.');
    alias.$['android:targetActivity'] = NAME;
    await writeAndroidManifestAsync(file, manifest);
    return c;
  }]);
};
