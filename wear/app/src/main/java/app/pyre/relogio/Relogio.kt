package app.pyre.relogio

import android.app.Application
import android.content.Context
import android.content.SharedPreferences
import android.net.Uri
import android.util.Log
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import java.util.UUID
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

const val ESTADO = "/pyre/estado"
private const val EVENTO = "/pyre/evento/"

class PyreRelogio : Application() {
  override fun onCreate() {
    super.onCreate()
    Relogio.iniciar(this)
  }
}

/** Último estado do celular mais o que foi tocado aqui e ele ainda não confirmou. Tudo na thread principal. */
object Relogio {
  private lateinit var prefs: SharedPreferences
  private lateinit var data: DataClient
  private var base = Estado()
  private var pendentes = emptyList<Evento>()
  private val _estado = MutableStateFlow<Estado?>(null)

  /** `null` só até a primeira leitura. */
  val estado: StateFlow<Estado?> = _estado

  fun iniciar(context: Context) {
    prefs = context.getSharedPreferences("relogio", Context.MODE_PRIVATE)
    data = Wearable.getDataClient(context)
    pendentes = lerEventos(prefs.getString("pendentes", "[]")!!)
    data.addListener { eventos ->
      eventos.filter { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path == ESTADO }
        .forEach { receber(it.dataItem.data) }
    }
    data.getDataItems(Uri.Builder().scheme(PutDataRequest.WEAR_URI_SCHEME).path(ESTADO).build())
      .addOnSuccessListener { itens ->
        itens.forEach { receber(it.data) }
        itens.release()
        mostrar()
        // Reenviar é seguro: o id é o mesmo e o celular aplica uma vez só.
        pendentes.forEach(::enviar)
      }
      .addOnFailureListener { Log.w("PYRE", "Sem a Data Layer", it); mostrar() }
  }

  private fun receber(bytes: ByteArray?) {
    base = try { lerEstado(bytes!!.decodeToString()) } catch (e: Exception) { Log.w("PYRE", "Estado inválido", e); return }
    guardar(pendentes.filter { it.id !in base.feitos && it.sessionId == base.sessao?.id })
    mostrar()
  }

  private fun mostrar() { _estado.value = base.com(pendentes) }

  private fun guardar(lista: List<Evento>) {
    pendentes = lista
    prefs.edit().putString("pendentes", lista.joinToString(",", "[", "]") { it.json() }).apply()
  }

  private fun enviar(e: Evento) {
    data.putDataItem(PutDataRequest.create(EVENTO + e.id).setData(e.json().toByteArray()).setUrgent())
      .addOnFailureListener { Log.w("PYRE", "Evento fica guardado para reenviar", it) }
  }

  private fun tocar(evento: (Sessao) -> Evento?) {
    val e = _estado.value?.sessao?.let(evento) ?: return
    guardar(pendentes + e)
    mostrar()
    enviar(e)
  }

  private fun novo(tipo: String, s: Sessao) = Evento(UUID.randomUUID().toString(), tipo, s.id, System.currentTimeMillis())

  fun fiz(passo: Passo) = tocar { s ->
    if (passo !in s.fila) null else novo("serie", s).copy(exerciseId = passo.exerciseId, setIndex = passo.setIndex)
  }
  fun pular() = tocar { novo("pular", it) }
  fun ajustar(segundos: Int) = tocar { novo("descanso", it).copy(segundos = segundos) }
}
