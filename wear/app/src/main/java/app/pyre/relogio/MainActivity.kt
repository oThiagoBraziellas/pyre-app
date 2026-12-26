package app.pyre.relogio

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.text.format.DateFormat
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.filter
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
  private val pedir = registerForActivityResult(ActivityResultContracts.RequestPermission()) {}

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContent { App(hora = { DateFormat.getTimeFormat(this).format(it) }) }
    lifecycleScope.launch {
      // O Android só deixa abrir o serviço com o app na tela.
      repeatOnLifecycle(Lifecycle.State.STARTED) {
        Relogio.estado.map { it?.sessao?.fila?.isNotEmpty() == true }.distinctUntilChanged().filter { it }.collect { treinar() }
      }
    }
  }

  private fun treinar() {
    startForegroundService(Intent(this, TreinoService::class.java))
    // Sem ela o treino segue igual, só não aparece no mostrador.
    if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
      pedir.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
  }
}
