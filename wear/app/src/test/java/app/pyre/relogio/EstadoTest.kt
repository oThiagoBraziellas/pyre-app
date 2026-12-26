package app.pyre.relogio

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class EstadoTest {
  private fun passo(ex: String, i: Int, descanso: Int = 60) =
    """{"exerciseId":"$ex","setIndex":$i,"nome":"Supino","serie":${i + 1},"series":2,"kg":22.5,"reps":10,"unidade":"","descanso":$descanso}"""

  private fun estado(feitos: String = "", descanso: String = "null") = lerEstado(
    """{"feitos":[$feitos],"hoje":null,"sessao":{"id":"s","titulo":"A","pausada":false,"feitas":0,"total":3,
      "descanso":$descanso,"fila":[${passo("a", 0)},${passo("a", 1, 0)},${passo("b", 0)}]}}""",
  )

  private fun serie(ex: String, i: Int, at: Long, id: String = "$ex$i") = Evento(id, "serie", "s", at, ex, i)

  @Test fun `segue sozinho enquanto o celular não responde`() {
    val e = estado()
    val um = e.com(listOf(serie("a", 0, 1000))).sessao!!
    assertEquals(listOf("a1", "b0"), um.fila.map { it.exerciseId + it.setIndex })
    assertEquals(Descanso(60, 61000), um.descanso)
    assertEquals(1, um.feitas)
    assertNull(e.com(listOf(serie("a", 1, 2000), serie("a", 0, 1000))).sessao!!.descanso)
  }

  @Test fun `evento confirmado ou repetido não conta duas vezes`() {
    assertEquals(0, estado(feitos = "\"a0\"").com(listOf(serie("a", 0, 1000))).sessao!!.feitas)
    assertEquals(1, estado().com(listOf(serie("a", 0, 1000), serie("a", 0, 2000, "outro"))).sessao!!.feitas)
    assertEquals(0, estado().com(listOf(serie("a", 0, 1000).copy(sessionId = "velha"))).sessao!!.feitas)
  }

  @Test fun `ajusta e pula o descanso como o celular`() {
    val d = """{"total":60,"fim":100000}"""
    fun com(tipo: String, at: Long, s: Int? = null, json: String = d) =
      estado(descanso = json).com(listOf(Evento("x", tipo, "s", at, segundos = s))).sessao!!.descanso
    assertEquals(Descanso(65, 115000), com("descanso", 50000, 15))
    assertEquals(Descanso(60, 96000), com("descanso", 95000, -15))
    assertNull(com("pular", 50000))
    assertEquals(Descanso(60, 100000), com("pular", 30000))
    assertEquals(Descanso(60, 115000, 55), com("descanso", 90000, 15, """{"total":60,"fim":100000,"parado":40}"""))
  }

  @Test fun `o evento volta igual depois de gravado`() {
    val e = listOf(serie("a", 0, 1000), Evento("y", "descanso", "s", 5, segundos = -15))
    assertEquals(e, lerEventos("[${e.joinToString(",") { it.json() }}]"))
  }
}
