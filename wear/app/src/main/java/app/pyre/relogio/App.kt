package app.pyre.relogio

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.AmbientMode
import androidx.wear.compose.foundation.rememberAmbientModeManager
import androidx.wear.compose.material3.AppScaffold
import androidx.wear.compose.material3.Button
import androidx.wear.compose.material3.ButtonDefaults
import androidx.wear.compose.material3.ColorScheme
import androidx.wear.compose.material3.EdgeButton
import androidx.wear.compose.material3.EdgeButtonSize
import androidx.wear.compose.material3.MaterialTheme
import androidx.wear.compose.material3.ScreenScaffold
import androidx.wear.compose.material3.Text
import kotlinx.coroutines.delay

private val Azul = Color(0xFF206CFF)
private val Cinza = Color(0xFFB4B4B4)
private val Trilho = Color(0xFF2A2A2A)

@Composable
fun App(hora: (Long) -> String) {
  val estado by Relogio.estado.collectAsState()
  val ambiente = rememberAmbientModeManager()
  val apagada = ambiente.currentAmbientMode is AmbientMode.Ambient
  var agora by remember { mutableLongStateOf(System.currentTimeMillis()) }
  LaunchedEffect(apagada) { while (apagada) ambiente.withAmbientTick { agora = System.currentTimeMillis() } }

  MaterialTheme(ColorScheme(primary = Azul, onPrimary = Color.White, background = Color.Black, onBackground = Color.White)) {
    AppScaffold {
      val e = estado ?: return@AppScaffold
      val s = e.sessao
      val descanso = s?.descanso
      LaunchedEffect(descanso) {
        do {
          agora = System.currentTimeMillis()
          delay(descanso?.let { ((it.fim - agora) % 1000).takeIf { ms -> ms > 0 } } ?: 1000)
        } while (descanso != null && descanso.parado == null && descanso.falta(agora) > 0)
        agora = System.currentTimeMillis()
      }
      val passo = s?.fila?.firstOrNull()
      when {
        s == null -> Aviso("Começa o treino no celular", e.hoje)
        s.pausada -> Aviso("Treino pausado", "Retoma no celular")
        passo == null -> Aviso("Acabou", "Finaliza no celular")
        descanso != null && descanso.falta(agora) > 0 ->
          if (apagada) Aviso(if (descanso.parado != null) "Descanso pausado" else "Descanso até ${hora(descanso.fim)}", passo.nome)
          else TelaDescanso(descanso, descanso.falta(agora), passo)
        else -> TelaSerie(passo, apagada)
      }
    }
  }
}

private fun carga(p: Passo): String {
  val quanto = if (p.unidade.isEmpty()) "${p.reps}" else "${p.reps} ${p.unidade}"
  return if (p.kg > 0) "${numero(p.kg)} kg × $quanto" else if (p.unidade.isEmpty()) "$quanto repetições" else quanto
}

private fun numero(kg: Double) = (if (kg % 1 == 0.0) kg.toInt().toString() else kg.toString()).replace('.', ',')

@Composable
private fun Linha(texto: String, tamanho: TextUnit, cor: Color = Color.White, peso: FontWeight = FontWeight.Normal, linhas: Int = 3) =
  Text(
    texto, fontSize = tamanho, lineHeight = tamanho * 1.15f, color = cor, fontWeight = peso,
    textAlign = TextAlign.Center, maxLines = linhas, overflow = TextOverflow.Ellipsis,
  )

/** 14,6% de cada lado é o quadrado que cabe inteiro numa tela redonda. */
@Composable
private fun margem() = (LocalConfiguration.current.screenWidthDp * 0.1f).dp

@Composable
private fun Aviso(titulo: String, detalhe: String?) = ScreenScaffold {
  Column(
    Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(horizontal = margem() * 1.46f, vertical = 32.dp),
    verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally,
  ) {
    Linha(titulo, 20.sp, peso = FontWeight.SemiBold, linhas = 4)
    if (detalhe != null) {
      Spacer(Modifier.height(8.dp))
      Linha(detalhe, 15.sp, Cinza)
    }
  }
}

@Composable
private fun TelaSerie(p: Passo, apagada: Boolean) = ScreenScaffold {
  val toque = LocalHapticFeedback.current
  Column(Modifier.fillMaxSize().padding(top = 26.dp), horizontalAlignment = Alignment.CenterHorizontally) {
    Column(
      Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = margem()),
      verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally,
    ) {
      Linha(p.nome, 16.sp, peso = FontWeight.SemiBold)
      Spacer(Modifier.height(2.dp))
      Linha(carga(p), 22.sp, peso = FontWeight.Bold, linhas = 2)
      Spacer(Modifier.height(2.dp))
      Linha("${p.serie} de ${p.series}", 15.sp, Cinza)
    }
    // Na tela sempre ligada fica só o texto: nada para tocar e nenhuma área cheia acesa.
    if (!apagada) EdgeButton(
      onClick = { toque.performHapticFeedback(HapticFeedbackType.Confirm); Relogio.fiz(p) },
      buttonSize = EdgeButtonSize.Medium,
      modifier = Modifier.semantics { contentDescription = "Fiz a série ${p.serie} de ${p.series}" },
    ) { Text("Fiz", fontSize = 20.sp, fontWeight = FontWeight.Bold) }
  }
}

@Composable
private fun TelaDescanso(d: Descanso, falta: Int, proximo: Passo) = ScreenScaffold(timeText = {}) {
  Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
    Canvas(Modifier.fillMaxSize().padding(6.dp)) {
      val traco = Stroke(8.dp.toPx(), cap = StrokeCap.Round)
      drawCircle(Trilho, style = traco)
      drawArc(Azul, -90f, 360f * falta / d.total, useCenter = false, style = traco)
    }
    Column(Modifier.padding(14.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
      Box(Modifier.padding(horizontal = margem()).height(34.dp), contentAlignment = Alignment.BottomCenter) {
        Linha(if (d.parado == null) proximo.nome else "Descanso pausado", 13.sp, Cinza, linhas = 2)
      }
      Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
        Ajuste("−15", "Tirar 15 segundos") { Relogio.ajustar(-15) }
        Text(
          "%d:%02d".format(falta / 60, falta % 60), fontSize = 30.sp, fontWeight = FontWeight.Bold, maxLines = 1, softWrap = false,
          modifier = Modifier.semantics { contentDescription = "Faltam $falta segundos de descanso" },
        )
        Ajuste("+15", "Somar 15 segundos") { Relogio.ajustar(15) }
      }
      Button(onClick = { Relogio.pular() }, colors = ButtonDefaults.buttonColors(containerColor = Trilho, contentColor = Color.White)) {
        Text("Pular", fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
      }
    }
  }
}

@Composable
private fun Ajuste(texto: String, descricao: String, aoTocar: () -> Unit) = Button(
  onClick = aoTocar,
  modifier = Modifier.size(48.dp).semantics { contentDescription = descricao },
  contentPadding = PaddingValues(0.dp),
  colors = ButtonDefaults.buttonColors(containerColor = Trilho, contentColor = Color.White),
) { Text(texto, Modifier.fillMaxWidth(), fontSize = 15.sp, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center, maxLines = 1, softWrap = false) }
