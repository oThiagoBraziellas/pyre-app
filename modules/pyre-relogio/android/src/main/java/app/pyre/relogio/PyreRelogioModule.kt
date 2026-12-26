package app.pyre.relogio

import android.net.Uri
import com.google.android.gms.tasks.Task
import com.google.android.gms.tasks.Tasks
import com.google.android.gms.wearable.CapabilityClient
import com.google.android.gms.wearable.DataClient
import com.google.android.gms.wearable.DataEvent
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val ESTADO = "/pyre/estado"
private const val EVENTO = "/pyre/evento/"

class PyreRelogioModule : Module() {
  private val context get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val data get() = Wearable.getDataClient(context)

  private val listener = DataClient.OnDataChangedListener { events ->
    if (events.any { it.type == DataEvent.TYPE_CHANGED && it.dataItem.uri.path.orEmpty().startsWith(EVENTO) }) {
      sendEvent("onEvento")
    }
  }

  override fun definition() = ModuleDefinition {
    Name("PyreRelogio")

    Events("onEvento")

    OnStartObserving { data.addListener(listener) }
    OnStopObserving { data.removeListener(listener) }

    AsyncFunction("available") { promise: Promise ->
      Wearable.getCapabilityClient(context).getCapability("pyre_relogio", CapabilityClient.FILTER_ALL)
        .addOnSuccessListener { promise.resolve(it.nodes.isNotEmpty()) }
        // Celular sem Google Play Services: não há relógio para falar.
        .addOnFailureListener { promise.resolve(false) }
    }

    AsyncFunction("setState") { json: String, promise: Promise ->
      data.putDataItem(PutDataRequest.create(ESTADO).setData(json.toByteArray()).setUrgent()).settle(promise) { null }
    }

    AsyncFunction("drain") { promise: Promise ->
      data.getDataItems(uri(EVENTO), DataClient.FILTER_PREFIX).settle(promise) { items ->
        try { items.mapNotNull { it.data?.decodeToString() } } finally { items.release() }
      }
    }

    AsyncFunction("ack") { ids: List<String>, promise: Promise ->
      Tasks.whenAll(ids.map { data.deleteDataItems(uri(EVENTO + it)) }).settle(promise) { null }
    }
  }

  /** Sem host, vale para qualquer aparelho pareado. */
  private fun uri(path: String) = Uri.Builder().scheme(PutDataRequest.WEAR_URI_SCHEME).path(path).build()

  private fun <T> Task<T>.settle(promise: Promise, map: (T) -> Any?) {
    addOnSuccessListener { promise.resolve(map(it)) }
    addOnFailureListener { promise.reject("ERR_RELOGIO", it.message, it) }
  }
}
