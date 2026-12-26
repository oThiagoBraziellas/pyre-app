import Foundation

// O contrato mora em src/engines/watch.ts, no app do celular.

struct Passo: Codable, Equatable {
  var exerciseId: String
  var setIndex: Int
  var nome: String
  var serie: Int
  var series: Int
  var kg: Double
  var reps: Int
  var unidade: String
  var descanso: Int
}

/// `fim` e `at` em ms desde 1970, como no celular. `parado`: segundos que faltam com o descanso pausado.
struct Descanso: Codable, Equatable {
  var total: Int
  var fim: Double
  var parado: Int?

  func falta(_ agora: Double) -> Int { parado ?? max(0, Int(((fim - agora) / 1000).rounded(.up))) }
}

struct Sessao: Codable, Equatable {
  var id: String
  var titulo: String
  var pausada: Bool
  var feitas: Int
  var total: Int
  var descanso: Descanso?
  var fila: [Passo]
}

struct Estado: Codable, Equatable {
  var feitos: [String] = []
  var hoje: String?
  var sessao: Sessao?
}

struct Evento: Codable, Equatable {
  var id = UUID().uuidString
  var tipo: String
  var sessionId: String
  var at = Int(Date.now.timeIntervalSince1970 * 1000)
  var exerciseId: String?
  var setIndex: Int?
  var segundos: Int?
}

extension Estado {
  /// O que o celular ainda não confirmou continua valendo por cima do último estado dele.
  func com(_ pendentes: [Evento]) -> Estado {
    guard let sessao else { return self }
    var novo = self
    novo.sessao = pendentes.filter { $0.sessionId == sessao.id && !feitos.contains($0.id) }
      .sorted { $0.at < $1.at }.reduce(sessao) { $0.com($1) }
    return novo
  }
}

private extension Sessao {
  func com(_ e: Evento) -> Sessao {
    var s = self
    let at = Double(e.at)
    if e.tipo == "serie" {
      guard let i = fila.firstIndex(where: { $0.exerciseId == e.exerciseId && $0.setIndex == e.setIndex }) else { return self }
      let passo = s.fila.remove(at: i)
      s.feitas += 1
      s.descanso = passo.descanso > 0 ? Descanso(total: passo.descanso, fim: at + Double(passo.descanso) * 1000) : nil
      return s
    }
    // Mesma guarda do celular: um toque antigo não mexe em descanso que começou depois.
    guard var d = descanso, d.falta(at) > 0, d.fim - Double(d.total) * 1000 <= at + 5000 else { return self }
    if e.tipo == "pular" { s.descanso = nil; return s }
    let falta = max(1, d.falta(at) + (e.segundos ?? 0))
    d.total = max(d.total, falta)
    if let parado = d.parado {
      d.fim += Double(falta - parado) * 1000
      d.parado = falta
    } else {
      d.fim = at + Double(falta) * 1000
    }
    s.descanso = d
    return s
  }
}
