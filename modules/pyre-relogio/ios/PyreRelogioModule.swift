import ExpoModulesCore

public class PyreRelogioModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PyreRelogio")

    Events("onEvento")

    OnStartObserving {
      Relogio.shared.onEvento = { [weak self] in self?.sendEvent("onEvento") }
    }
    OnStopObserving { Relogio.shared.onEvento = nil }

    AsyncFunction("available") { Relogio.shared.available }
    AsyncFunction("setState") { (json: String) in Relogio.shared.setState(json) }
    AsyncFunction("drain") { Relogio.shared.drain() }
    AsyncFunction("ack") { (ids: [String]) in Relogio.shared.ack(ids) }
  }
}
