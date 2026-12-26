import WatchConnectivity

/// Dono único da WCSession no iPhone. Guarda os eventos em UserDefaults até o JS confirmar.
final class Relogio: NSObject, WCSessionDelegate {
  static let shared = Relogio()

  var onEvento: (() -> Void)?
  private let key = "pyre.relogio.eventos"
  private let lock = NSLock()
  private var estado: String?

  func start() {
    guard WCSession.isSupported() else { return }
    WCSession.default.delegate = self
    WCSession.default.activate()
  }

  var available: Bool {
    guard WCSession.isSupported() else { return false }
    let session = WCSession.default
    return session.activationState == .activated && session.isPaired && session.isWatchAppInstalled
  }

  func setState(_ json: String) {
    lock.withLock { estado = json }
    push()
  }

  func drain() -> [String] {
    lock.withLock { eventos.map(\.value) }
  }

  func ack(_ ids: [String]) {
    lock.withLock { eventos = eventos.filter { !ids.contains($0.key) } }
  }

  private var eventos: [String: String] {
    get { UserDefaults.standard.dictionary(forKey: key) as? [String: String] ?? [:] }
    set { UserDefaults.standard.set(newValue, forKey: key) }
  }

  /// Sem relógio ainda não é erro: o último estado vai quando ele aparecer.
  private func push() {
    guard available, let json = lock.withLock({ estado }) else { return }
    do { try WCSession.default.updateApplicationContext(["estado": json]) } catch { NSLog("PYRE relógio: \(error)") }
  }

  func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any]) {
    guard let id = userInfo["id"] as? String, let evento = userInfo["evento"] as? String else { return }
    lock.withLock { eventos[id] = evento }
    onEvento?()
  }

  func session(_ session: WCSession, activationDidCompleteWith state: WCSessionActivationState, error: Error?) { push() }
  func sessionWatchStateDidChange(_ session: WCSession) { push() }
  func sessionDidBecomeInactive(_ session: WCSession) {}
  func sessionDidDeactivate(_ session: WCSession) { session.activate() }
}
