import SwiftUI

private let azul = Color(red: 0x20 / 255, green: 0x6C / 255, blue: 1)
private let cinza = Color(white: 0.7)
private let trilho = Color(white: 0.17)

@main
struct PyreWatchApp: App {
  @StateObject private var relogio = Relogio.shared

  var body: some Scene {
    WindowGroup { Tela(estado: relogio.estado) }
  }
}

struct Tela: View {
  let estado: Estado
  @Environment(\.isLuminanceReduced) private var apagada

  var body: some View {
    // Com a tela sempre ligada o sistema atualiza devagar; o fim do descanso avisa por notificação.
    TimelineView(.periodic(from: .now, by: 1)) { linha in
      conteudo(agora: linha.date.timeIntervalSince1970 * 1000)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity)
    .background(Color.black)
  }

  @ViewBuilder
  private func conteudo(agora: Double) -> some View {
    if let s = estado.sessao {
      if s.pausada {
        Aviso(titulo: "Treino pausado", detalhe: "Retoma no celular")
      } else if let passo = s.fila.first {
        if let d = s.descanso, d.falta(agora) > 0 {
          if apagada {
            Aviso(
              titulo: d.parado == nil
                ? "Descanso até \(Date(timeIntervalSince1970: d.fim / 1000).formatted(date: .omitted, time: .shortened))" : "Descanso pausado",
              detalhe: passo.nome)
          } else {
            TelaDescanso(descanso: d, falta: d.falta(agora), proximo: passo)
          }
        } else {
          TelaSerie(passo: passo, apagada: apagada)
        }
      } else {
        Aviso(titulo: "Acabou", detalhe: "Finaliza no celular")
      }
    } else {
      Aviso(titulo: "Começa o treino no celular", detalhe: estado.hoje)
    }
  }
}

private struct Aviso: View {
  let titulo: String
  let detalhe: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 8) {
        Text(titulo).font(.title3.weight(.semibold))
        if let detalhe { Text(detalhe).foregroundStyle(cinza) }
      }
      .multilineTextAlignment(.center)
      .frame(maxWidth: .infinity)
      .padding()
    }
    .defaultScrollAnchor(.center)
  }
}

private struct TelaSerie: View {
  let passo: Passo
  let apagada: Bool

  private var carga: String {
    let quanto = passo.unidade.isEmpty ? "\(passo.reps)" : "\(passo.reps) \(passo.unidade)"
    if passo.kg > 0 { return "\(passo.kg.formatted(.number.locale(Locale(identifier: "pt_BR")))) kg × \(quanto)" }
    return passo.unidade.isEmpty ? "\(quanto) repetições" : quanto
  }

  var body: some View {
    VStack(spacing: 4) {
      Spacer(minLength: 0)
      Text(passo.nome).font(.headline).lineLimit(3).minimumScaleFactor(0.8)
      Text(carga).font(.title2.bold()).lineLimit(2).minimumScaleFactor(0.7)
      Text("\(passo.serie) de \(passo.series)").foregroundStyle(cinza)
      Spacer(minLength: 0)
      if !apagada {
        Button { Relogio.shared.fiz(passo) } label: {
          Text("Fiz").font(.title3.bold()).foregroundStyle(.white).frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
        .tint(azul)
        .accessibilityLabel("Fiz a série \(passo.serie) de \(passo.series)")
      }
    }
    .multilineTextAlignment(.center)
    .padding(.horizontal, 4)
  }
}

private struct TelaDescanso: View {
  let descanso: Descanso
  let falta: Int
  let proximo: Passo

  var body: some View {
    ZStack {
      Circle().stroke(trilho, lineWidth: 6)
      Circle().trim(from: 0, to: min(1, Double(falta) / Double(max(1, descanso.total))))
        .stroke(azul, style: StrokeStyle(lineWidth: 6, lineCap: .round)).rotationEffect(.degrees(-90))
      VStack(spacing: 4) {
        Text(descanso.parado == nil ? proximo.nome : "Descanso pausado")
          .font(.caption2).foregroundStyle(cinza).lineLimit(2).multilineTextAlignment(.center).padding(.horizontal, 24)
        Text(String(format: "%d:%02d", falta / 60, falta % 60)).font(.title.bold().monospacedDigit())
          .accessibilityLabel("Faltam \(falta) segundos de descanso")
        HStack(spacing: 6) {
          ajuste("−15", -15, "Tirar 15 segundos")
          ajuste("+15", 15, "Somar 15 segundos")
        }
        Button("Pular") { Relogio.shared.pular() }
          .buttonStyle(.plain).font(.body.weight(.semibold)).frame(minWidth: 80, minHeight: 36).contentShape(Rectangle())
      }
    }
    .padding(4)
    .ignoresSafeArea(edges: .bottom)
  }

  private func ajuste(_ texto: String, _ segundos: Int, _ descricao: String) -> some View {
    Button { Relogio.shared.ajustar(segundos) } label: {
      Text(texto).font(.body.weight(.semibold)).frame(width: 52, height: 40).background(trilho, in: Capsule())
    }
    .buttonStyle(.plain)
    .accessibilityLabel(descricao)
  }
}
