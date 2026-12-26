import ExpoModulesCore

/// O iOS pode abrir o app em segundo plano só para entregar eventos: a sessão precisa de dono já na abertura.
public class PyreRelogioAppDelegate: ExpoAppDelegateSubscriber {
  public func application(
    _ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    Relogio.shared.start()
    return true
  }
}
