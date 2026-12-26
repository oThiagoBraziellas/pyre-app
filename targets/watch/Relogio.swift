import SwiftUI
import UserNotifications
import WatchConnectivity
import WatchKit

/// Último estado do celular mais o que foi tocado aqui e ele ainda não confirmou.
@MainActor
final class Relogio: NSObject, ObservableObject {
  static let shared = Relogio()

  @Published private(set) var estado = Estado()
  private var base = Estado()
  private var pendentes: [Evento] = []
  /// -1 força a primeira conta a limpar um aviso que sobrou de antes.
  private var avisoEm: Double? = -1

  private override init() {
    super.init()
    if let dados = UserDefaults.standard.data(forKey: "pendentes") {
      pendentes = (try? JSONDecoder().decode([Evento].self, from: dados)) ?? []
    }
    UNUserNotificationCenter.current().delegate = self
    WCSession.default.delegate = self
    WCSession.default.activate()
  }

  func fiz(_ passo: Passo) {
    tocar { s in s.fila.contains(passo) ? Evento(tipo: "serie", sessionId: s.id, exerciseId: passo.exerciseId, setIndex: passo.setIndex) : nil }
  }
  func pular() { tocar { Evento(tipo: "pular", sessionId: $0.id) } }
  func ajustar(_ segundos: Int) { tocar { Evento(tipo: "descanso", sessionId: $0.id, segundos: segundos) } }

  private func tocar(_ evento: (Sessao) -> Evento?) {
    guard let sessao = estado.sessao, let e = evento(sessao),
      let json = try? JSONEncoder().encode(e) else { return }
    guardar(pendentes + [e])
    mostrar()
    WKInterfaceDevice.current().play(.click)
    // O sistema guarda a fila e entrega mesmo com o iPhone longe.
    WCSession.default.transferUserInfo(["id": e.id, "evento": String(decoding: json, as: UTF8.self)])
  }

  fileprivate func receber(_ json: String) {
    do { base = try JSONDecoder().decode(Estado.self, from: Data(json.utf8)) } catch { NSLog("PYRE estado inválido: \(error)"); return }
    guardar(pendentes.filter { !base.feitos.contains($0.id) && $0.sessionId == base.sessao?.id })
    mostrar()
  }

  private func guardar(_ lista: [Evento]) {
    pendentes = lista
    UserDefaults.standard.set(try? JSONEncoder().encode(lista), forKey: "pendentes")
  }

  private func mostrar() {
    estado = base.com(pendentes)
    avisar()
  }

  /// Notificação local: vibra no pulso mesmo com a tela apagada e o app suspenso.
  private func avisar() {
    var fim: Double?
    if let s = estado.sessao, !s.pausada, !s.fila.isEmpty, let d = s.descanso, d.parado == nil { fim = d.fim }
    guard fim != avisoEm else { return }
    avisoEm = fim
    let central = UNUserNotificationCenter.current()
    // Mesmo identificador do aviso do iPhone, para o sistema tratar os dois como um só.
    central.removePendingNotificationRequests(withIdentifiers: ["descanso"])
    guard let fim, let proximo = estado.sessao?.fila.first else { return }
    let falta = fim / 1000 - Date.now.timeIntervalSince1970
    guard falta > 0 else { return }
    let conteudo = UNMutableNotificationContent()
    conteudo.title = "Descanso terminou"
    conteudo.body = proximo.nome
    conteudo.sound = .default
    let pedido = UNNotificationRequest(
      identifier: "descanso", content: conteudo, trigger: UNTimeIntervalNotificationTrigger(timeInterval: falta, repeats: false))
    Task {
      guard (try? await central.requestAuthorization(options: [.alert, .sound])) == true else { return }
      // Enquanto a permissão era pedida o descanso pode ter mudado.
      guard avisoEm == fim, fim / 1000 > Date.now.timeIntervalSince1970 else { return }
      try? await central.add(pedido)
    }
  }
}

extension Relogio: WCSessionDelegate {
  nonisolated func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) {
    ler(session.receivedApplicationContext)
  }
  nonisolated func session(_ session: WCSession, didReceiveApplicationContext contexto: [String: Any]) { ler(contexto) }

  private nonisolated func ler(_ contexto: [String: Any]) {
    guard let json = contexto["estado"] as? String else { return }
    Task { @MainActor in self.receber(json) }
  }
}

extension Relogio: UNUserNotificationCenterDelegate {
  /// Com o app aberto basta vibrar: a tela já mostra a próxima série.
  nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification) async -> UNNotificationPresentationOptions {
    await MainActor.run { WKInterfaceDevice.current().play(.notification) }
    return []
  }
}
