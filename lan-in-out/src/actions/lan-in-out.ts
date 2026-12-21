import {
  action,
  SingletonAction,
  streamDeck,
  type DidReceiveSettingsEvent,
  type KeyAction,
  type WillAppearEvent,
  type WillDisappearEvent,
} from "@elgato/streamdeck";
import { NetSampler } from "../net-sampler.ts";
import { normalizeSettings, type LanInOutSettings } from "../settings.ts";
import { renderSvg } from "../svg-renderer.ts";
import { formatSpeed, unitLabel } from "../traffic.ts";

/** Состояние одного экземпляра действия (клавиши). */
interface Instance {
  timer: ReturnType<typeof setInterval> | null;
  settings: LanInOutSettings;
}

/**
 * Действие «LanInOut»: показывает входящую и исходящую скорость трафика LAN,
 * а при отсутствии трафика LAN — трафик Wi-Fi. Все клавиши используют один
 * общий сборщик статистики (NetSampler).
 */
@action({ UUID: "com.bubuka.laninout.traffic" })
export class LanInOutAction extends SingletonAction<LanInOutSettings> {
  /** Состояние по каждой клавише: у каждого экземпляра свой таймер. */
  private readonly instances = new Map<string, Instance>();
  /** Общий сборщик статистики адаптеров. */
  private readonly sampler = new NetSampler();

  constructor() {
    super();
    // При завершении процесса плагина останавливаем PowerShell-сборщик
    process.once("exit", () => this.sampler.stop());
  }

  /** Клавиша появилась на холсте — начинаем обновление. */
  override onWillAppear(ev: WillAppearEvent<LanInOutSettings>): void {
    this.start(ev.action as KeyAction<LanInOutSettings>, ev.payload.settings);
  }

  /** Клавиша исчезла — останавливаем её таймер; без клавиш останавливаем сборщик. */
  override onWillDisappear(ev: WillDisappearEvent<LanInOutSettings>): void {
    this.clearInstance(ev.action.id);
    if (this.instances.size === 0) {
      this.sampler.stop();
    }
  }

  /** Настройки изменены в панели свойств — применяем и перезапускаем таймер. */
  override onDidReceiveSettings(ev: DidReceiveSettingsEvent<LanInOutSettings>): void {
    this.start(ev.action as KeyAction<LanInOutSettings>, ev.payload.settings);
  }

  /** Запускает (или перезапускает) обновление для конкретной клавиши. */
  private start(action: KeyAction<LanInOutSettings>, rawSettings: unknown): void {
    const id = action.id;
    const previous = this.instances.get(id);
    if (previous?.timer) {
      clearInterval(previous.timer);
    }

    const settings = normalizeSettings(rawSettings);
    const timer = setInterval(() => {
      void this.refresh(action, settings);
    }, settings.updateInterval * 1000);

    this.instances.set(id, { timer, settings });
    this.sampler.ensureStarted();
    void this.refresh(action, settings);
  }

  /** Останавливает таймер конкретной клавиши и удаляет её состояние. */
  private clearInstance(id: string): void {
    const instance = this.instances.get(id);
    if (instance?.timer) {
      clearInterval(instance.timer);
    }
    this.instances.delete(id);
  }

  /** Берёт текущее показание и перерисовывает клавишу. */
  private async refresh(action: KeyAction<LanInOutSettings>, settings: LanInOutSettings): Promise<void> {
    const reading = this.sampler.getReading(settings.thresholdKbps);

    try {
      const svg = renderSvg(reading, settings);
      // data URI с base64 — максимально совместимый формат для Stream Deck
      const image = `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
      await action.setImage(image);
    } catch (error) {
      streamDeck.logger.error(`Не удалось установить изображение: ${String(error)}`);
    }

    if (reading) {
      const unit = unitLabel(settings.speedMB);
      streamDeck.logger.info(
        `LanInOut: ${reading.mode === "lan" ? "Lan" : "WiFi"} in=${formatSpeed(reading.rxBps, settings.speedMB)} out=${formatSpeed(reading.txBps, settings.speedMB)} ${unit} (LAN ${Math.round(reading.lanTotalBps / 1024)} KB/s, threshold ${settings.thresholdKbps} KB/s)`,
      );
    } else {
      streamDeck.logger.debug("LanInOut: waiting for traffic statistics");
    }
  }
}
