package app.pyre.relogio

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.ServiceCompat
import androidx.wear.ongoing.OngoingActivity
import androidx.wear.ongoing.Status
import androidx.wear.phone.interactions.notifications.BridgingConfig
import androidx.wear.phone.interactions.notifications.BridgingManager
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

private const val CANAL = "treino"
private const val AVISO = 1

/** Mantém o app vivo durante o treino para o fim do descanso vibrar com a tela apagada. */
class TreinoService : Service() {
  private val scope = MainScope()
  private val alarmes by lazy { getSystemService(AlarmManager::class.java) }
  private var fim: Long? = null

  // Alarme exato com listener não pede permissão, mas só toca com o processo vivo: por isso o serviço.
  private val alarme = AlarmManager.OnAlarmListener { vibrar() }

  override fun onBind(intent: Intent?) = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int) = START_NOT_STICKY

  override fun onCreate() {
    super.onCreate()
    getSystemService(NotificationManager::class.java)
      .createNotificationChannel(NotificationChannel(CANAL, "Treino em andamento", NotificationManager.IMPORTANCE_LOW))
    val abrir = PendingIntent.getActivity(
      this, 0, Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE,
    )
    val aviso = NotificationCompat.Builder(this, CANAL).setSmallIcon(R.drawable.ic_mono).setContentTitle("Treino em andamento")
      .setContentIntent(abrir).setCategory(NotificationCompat.CATEGORY_WORKOUT).setOngoing(true)
    OngoingActivity.Builder(this, AVISO, aviso).setStaticIcon(R.drawable.ic_mono).setTouchIntent(abrir)
      .setStatus(Status.forPart(Status.TextPart("Treino"))).build().apply(this)
    ServiceCompat.startForeground(
      this, AVISO, aviso.build(),
      if (Build.VERSION.SDK_INT >= 34) ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH else ServiceInfo.FOREGROUND_SERVICE_TYPE_MANIFEST,
    )
    // Enquanto o relógio avisa sozinho, a notificação de descanso do celular não repete aqui.
    espelhar(false)
    scope.launch {
      Relogio.estado.collect { e ->
        val s = e?.sessao
        if (s == null || s.fila.isEmpty()) { agendar(null); stopSelf() } else agendar(s.descanso?.takeIf { it.parado == null && !s.pausada }?.fim)
      }
    }
  }

  override fun onDestroy() {
    scope.cancel()
    agendar(null)
    espelhar(true)
    super.onDestroy()
  }

  private fun agendar(novo: Long?) {
    if (novo == fim) return
    alarmes.cancel(alarme)
    fim = novo
    if (novo != null && novo > System.currentTimeMillis()) {
      alarmes.setExact(AlarmManager.RTC_WAKEUP, novo, "pyre:descanso", alarme, Handler(Looper.getMainLooper()))
    }
  }

  private fun vibrar() {
    Log.i("PYRE", "Descanso terminou")
    val efeito = VibrationEffect.createWaveform(longArrayOf(0, 400, 200, 400), -1)
    val vibrador = getSystemService(Vibrator::class.java)
    if (Build.VERSION.SDK_INT >= 33) vibrador.vibrate(efeito, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM))
    else @Suppress("DEPRECATION") vibrador.vibrate(efeito, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
  }

  private fun espelhar(sim: Boolean) {
    try { BridgingManager.fromContext(applicationContext).setConfig(BridgingConfig.Builder(applicationContext, sim).build()) } catch (e: Exception) { Log.w("PYRE", "Espelhamento", e) }
  }
}
