package app.pyre.relogio

import org.json.JSONArray
import org.json.JSONObject

// O contrato mora em src/engines/watch.ts, no app do celular.

data class Passo(
  val exerciseId: String, val setIndex: Int, val nome: String, val serie: Int, val series: Int,
  val kg: Double, val reps: Int, val unidade: String, val descanso: Int,
)

/** `parado`: segundos que faltam quando o descanso está pausado no celular. */
data class Descanso(val total: Int, val fim: Long, val parado: Int? = null) {
  fun falta(agora: Long) = parado ?: ((fim - agora + 999) / 1000).toInt().coerceAtLeast(0)
}

data class Sessao(
  val id: String, val titulo: String, val pausada: Boolean, val feitas: Int, val total: Int,
  val descanso: Descanso?, val fila: List<Passo>,
)

data class Estado(val feitos: Set<String> = emptySet(), val hoje: String? = null, val sessao: Sessao? = null)

data class Evento(
  val id: String, val tipo: String, val sessionId: String, val at: Long,
  val exerciseId: String? = null, val setIndex: Int? = null, val segundos: Int? = null,
) {
  fun json(): String = JSONObject().put("id", id).put("tipo", tipo).put("sessionId", sessionId).put("at", at)
    .putOpt("exerciseId", exerciseId).putOpt("setIndex", setIndex).putOpt("segundos", segundos).toString()
}

private fun <T> JSONArray.map(f: (JSONObject) -> T) = List(length()) { f(getJSONObject(it)) }

fun lerEstado(json: String): Estado {
  val o = JSONObject(json)
  val feitos = o.getJSONArray("feitos")
  return Estado(
    feitos = List(feitos.length()) { feitos.getString(it) }.toSet(),
    hoje = if (o.isNull("hoje")) null else o.getString("hoje"),
    sessao = o.optJSONObject("sessao")?.let { s ->
      Sessao(
        s.getString("id"), s.getString("titulo"), s.getBoolean("pausada"), s.getInt("feitas"), s.getInt("total"),
        s.optJSONObject("descanso")?.let { Descanso(it.getInt("total"), it.getLong("fim"), if (it.has("parado")) it.getInt("parado") else null) },
        s.getJSONArray("fila").map {
          Passo(
            it.getString("exerciseId"), it.getInt("setIndex"), it.getString("nome"), it.getInt("serie"), it.getInt("series"),
            it.getDouble("kg"), it.getInt("reps"), it.getString("unidade"), it.getInt("descanso"),
          )
        },
      )
    },
  )
}

fun lerEventos(json: String): List<Evento> = JSONArray(json).map {
  Evento(
    it.getString("id"), it.getString("tipo"), it.getString("sessionId"), it.getLong("at"),
    if (it.has("exerciseId")) it.getString("exerciseId") else null,
    if (it.has("setIndex")) it.getInt("setIndex") else null,
    if (it.has("segundos")) it.getInt("segundos") else null,
  )
}

/** O que o celular ainda não confirmou continua valendo por cima do último estado dele. */
fun Estado.com(pendentes: List<Evento>): Estado = copy(
  sessao = sessao?.let { s ->
    pendentes.filter { it.sessionId == s.id && it.id !in feitos }.sortedBy { it.at }.fold(s) { acc, e -> acc.com(e) }
  },
)

private fun Sessao.com(e: Evento): Sessao {
  if (e.tipo == "serie") {
    val passo = fila.find { it.exerciseId == e.exerciseId && it.setIndex == e.setIndex } ?: return this
    return copy(
      feitas = feitas + 1, fila = fila - passo,
      descanso = if (passo.descanso > 0) Descanso(passo.descanso, e.at + passo.descanso * 1000L) else null,
    )
  }
  val d = descanso ?: return this
  // Mesma guarda do celular: um toque antigo não mexe em descanso que começou depois.
  if (d.falta(e.at) == 0 || d.fim - d.total * 1000L > e.at + 5000) return this
  if (e.tipo == "pular") return copy(descanso = null)
  val falta = (d.falta(e.at) + (e.segundos ?: 0)).coerceAtLeast(1)
  return copy(
    descanso = d.copy(
      total = maxOf(d.total, falta),
      fim = if (d.parado == null) e.at + falta * 1000L else d.fim + (falta - d.parado) * 1000L,
      parado = d.parado?.let { falta },
    ),
  )
}
