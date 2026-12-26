plugins {
  id("com.android.application")
  id("org.jetbrains.kotlin.plugin.compose")
}

android {
  namespace = "app.pyre.relogio"
  compileSdk = 37

  defaultConfig {
    // Tem que ser igual ao do celular: a Data Layer só liga apps com o mesmo id e a mesma assinatura.
    applicationId = "app.pyre.mobile"
    minSdk = 30
    targetSdk = 36
    // A Play não aceita o mesmo código no celular e no relógio: aqui é 100000 + o do celular.
    versionCode = 100001
    versionName = "1.0.0"
  }
  buildFeatures { compose = true }
}

dependencies {
  implementation("androidx.activity:activity-compose:1.13.1")
  implementation("androidx.core:core-ktx:1.19.1")
  implementation("androidx.wear.compose:compose-material3:1.7.2")
  implementation("androidx.wear.compose:compose-foundation:1.7.2")
  implementation("androidx.wear:wear-ongoing:1.1.1")
  implementation("androidx.wear:wear-phone-interactions:1.1.1")
  implementation("com.google.android.gms:play-services-wearable:20.0.1")
  testImplementation("junit:junit:4.13.2")
  testImplementation("org.json:json:20250517")
}
