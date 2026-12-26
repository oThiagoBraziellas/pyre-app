# PYRE no Wear OS

App do relógio em Kotlin e Compose. O celular manda no treino; o relógio mostra a série atual, marca "Fiz", conta o descanso e vibra no fim.

## Rodar

Precisa de JDK 17 e do Android SDK 37.

```bash
./gradlew :app:testDebugUnitTest :app:assembleDebug
adb install app/build/outputs/apk/debug/app-debug.apk
```

## Assinatura

A Data Layer só conecta celular e relógio quando os dois apps têm o mesmo `applicationId` (`app.pyre.mobile`) **e a mesma chave de assinatura**.

- Debug: assinado com a chave de debug da máquina. O app do celular também precisa ser de debug e da mesma chave.
- Release: use a mesma chave de assinatura do app do celular. O release daqui sai sem assinatura de propósito; a chave não fica no repositório.

## Conversa com o celular

O contrato está em `src/engines/watch.ts`, na raiz do projeto.

| DataItem | Quem escreve | O que é |
| --- | --- | --- |
| `/pyre/estado` | celular | treino aberto, fila de séries, descanso e ids já aplicados |
| `/pyre/evento/<id>` | relógio | `serie`, `pular` ou `descanso`; o celular apaga depois de aplicar |

## Testar sem celular

O build de debug tem um receptor que grava o mesmo DataItem que o celular gravaria:

```bash
adb shell am broadcast -n app.pyre.mobile/app.pyre.relogio.DebugReceiver --es estado "$(base64 -w0 estado.json)"
```
