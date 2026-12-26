package app.pyre.relogio

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Base64
import com.google.android.gms.wearable.PutDataRequest
import com.google.android.gms.wearable.Wearable

/** Só no debug: faz o papel do celular no emulador, gravando o mesmo DataItem que ele gravaria. */
class DebugReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val estado = Base64.decode(intent.getStringExtra("estado") ?: return, Base64.DEFAULT)
    Wearable.getDataClient(context).putDataItem(PutDataRequest.create(ESTADO).setData(estado).setUrgent())
  }
}
