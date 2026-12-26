import { requireOptionalNativeModule } from 'expo';

export interface PyreRelogio {
  /** há um relógio pareado com o PYRE instalado */
  available(): Promise<boolean>;
  setState(json: string): Promise<void>;
  /** eventos que o relógio mandou e ainda não foram confirmados com `ack` */
  drain(): Promise<string[]>;
  ack(ids: string[]): Promise<void>;
  addListener(event: 'onEvento', listener: () => void): { remove(): void };
}

/** `null` na web e no Expo Go. */
export default requireOptionalNativeModule<PyreRelogio>('PyreRelogio');
