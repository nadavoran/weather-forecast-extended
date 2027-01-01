import type { PropertyValues } from "lit";
import { LitElement, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import type { HomeAssistant } from "custom-card-helpers";
import {
  getKidsOutfitLabel,
  normalizeKidsOutfit,
  parseKidsOutfitRecommendation,
  recommendKidsOutfit,
} from "../utils/kids-outfit";
import type { KidsOutfitMetrics, KidsOutfitRecommendation } from "../utils/kids-outfit";

const OUTFIT_ICONS = {
  all_shorts: "mdi:tshirt-crew-outline",
  short_top_long_pants: "mdi:tshirt-crew",
  long_cover_short_pants: "mdi:coat",
  all_long: "mdi:human-male-boy",
} as const;

@customElement("wfe-kirrawee-kids-outfit")
export class WFEKirraweeKidsOutfit extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  @property({ attribute: false }) metrics: KidsOutfitMetrics = {};
  @property({ type: String }) sensorEntity?: string;
  @property({ type: String }) conversationAgent?: string;
  @state() private _expanded = false;
  @state() private _aiRecommendation?: KidsOutfitRecommendation;
  @state() private _aiStatus?: string;
  private _lastAiRequestKey?: string;
  private _aiRequestId = 0;

  protected createRenderRoot() {
    return this;
  }

  protected updated(changed: PropertyValues<this>): void {
    if (
      changed.has("hass") ||
      changed.has("metrics") ||
      changed.has("sensorEntity") ||
      changed.has("conversationAgent")
    ) {
      this._requestAiRecommendation();
    }
  }

  render() {
    const fallback = recommendKidsOutfit(this.metrics);
    const sensor = this._readSensorRecommendation();
    const recommendation = sensor ?? this._aiRecommendation ?? fallback;
    const reasoning = recommendation.reasoning || fallback.reasoning;
    const temperature = this._formatTemperature(this.metrics.temperature);
    const apparentTemperature = this._formatTemperature(this.metrics.apparentTemperature);
    const rainProbability = this._formatNumber(this.metrics.precipitationProbability, "%");
    const windSpeed = this._formatWind(this.metrics.windSpeedKmh);
    const uvIndex = this._formatNumber(this.metrics.uvIndex);
    const status = this._getFallbackStatus(sensor);

    return html`
      <section class="kids-outfit" aria-label="Kids' outfit recommendation">
        <button
          class="kids-outfit-toggle"
          type="button"
          aria-expanded=${String(this._expanded)}
          @click=${this._toggleExpanded}
        >
          <ha-icon class="kids-outfit-icon" .icon=${OUTFIT_ICONS[recommendation.outfit]}></ha-icon>
          <span class="kids-outfit-label">${getKidsOutfitLabel(recommendation.outfit)}</span>
          <span class="kids-outfit-summary">
            ${temperature} / feels ${apparentTemperature} / rain ${rainProbability} /
            wind ${windSpeed} / UV ${uvIndex}
          </span>
          <ha-icon class="kids-outfit-expand" .icon=${this._expanded ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon>
        </button>
        ${this._expanded
          ? html`
            <div class="kids-outfit-reasoning">
              <span>${reasoning}</span>
              ${status ? html`<span class="kids-outfit-status">${status}</span>` : nothing}
            </div>
          `
          : nothing}
      </section>
    `;
  }

  private _toggleExpanded(): void {
    this._expanded = !this._expanded;
  }

  private _readSensorRecommendation(): KidsOutfitRecommendation | undefined {
    if (!this.sensorEntity || !this.hass) return undefined;
    const entity = this.hass.states[this.sensorEntity];
    if (!entity || entity.state === "unknown" || entity.state === "unavailable") return undefined;

    const attributes = entity.attributes as Record<string, unknown>;
    const parsed = parseKidsOutfitRecommendation({
      outfit: attributes.outfit ?? attributes.recommendation ?? entity.state,
      reasoning: attributes.reasoning ?? attributes.reason ?? attributes.explanation,
    });
    if (parsed) return parsed;

    const fromState = normalizeKidsOutfit(entity.state);
    return fromState ? { outfit: fromState, reasoning: "" } : undefined;
  }

  private _getFallbackStatus(sensor?: KidsOutfitRecommendation): string | undefined {
    if (sensor) return undefined;
    if (this.conversationAgent) {
      return this._aiStatus;
    }
    if (this.sensorEntity) {
      return "Configured outfit sensor is unavailable or has an unrecognised value; using weather rules.";
    }
    return undefined;
  }

  private _requestAiRecommendation(): void {
    const agent = this.conversationAgent?.trim();
    if (this._readSensorRecommendation()) {
      this._aiRequestId += 1;
      this._lastAiRequestKey = undefined;
      this._aiRecommendation = undefined;
      this._aiStatus = undefined;
      return;
    }
    if (!agent || !this.hass) {
      this._aiRequestId += 1;
      this._lastAiRequestKey = undefined;
      this._aiRecommendation = undefined;
      this._aiStatus = undefined;
      return;
    }

    const requestKey = JSON.stringify([agent, this.metrics]);
    if (requestKey === this._lastAiRequestKey) return;
    this._lastAiRequestKey = requestKey;
    const requestId = ++this._aiRequestId;
    this._aiStatus = "Checking the configured conversation agent...";

    const prompt = [
      "Recommend exactly one children's outfit for the current weather in Kirrawee, NSW, Australia.",
      "Use Australian English and Celsius, and return JSON only with keys outfit and reasoning.",
      "The outfit must be one of all_shorts, short_top_long_pants, long_cover_short_pants, all_long.",
      `Temperature C: ${this.metrics.temperature ?? "unknown"}.`,
      `Apparent temperature C: ${this.metrics.apparentTemperature ?? "unknown"}.`,
      `Rain probability percent: ${this.metrics.precipitationProbability ?? "unknown"}.`,
      `Rain amount mm: ${this.metrics.precipitation ?? "unknown"}.`,
      `Wind km/h: ${this.metrics.windSpeedKmh ?? "unknown"}.`,
      `UV index: ${this.metrics.uvIndex ?? "unknown"}.`,
    ].join(" ");

    void this.hass.callWS({
      type: "call_service",
      domain: "conversation",
      service: "process",
      service_data: {
        agent_id: agent,
        text: prompt,
      },
      return_response: true,
    }).then(response => {
      if (requestId !== this._aiRequestId) return;
      const parsed = parseKidsOutfitRecommendation(response);
      if (!parsed) {
        this._aiRecommendation = undefined;
        this._aiStatus = "AI response was not a supported outfit recommendation; using weather rules.";
        return;
      }
      this._aiRecommendation = parsed;
      this._aiStatus = undefined;
    }).catch(error => {
      if (requestId !== this._aiRequestId) return;
      this._aiRecommendation = undefined;
      const message = error instanceof Error ? error.message : String(error);
      this._aiStatus = `AI recommendation failed (${message}); using weather rules.`;
    });
  }

  private _formatTemperature(value?: number): string {
    return this._formatNumber(value, "°C");
  }

  private _formatWind(value?: number): string {
    return this._formatNumber(value, " km/h");
  }

  private _formatNumber(value?: number, suffix = ""): string {
    return typeof value === "number" && Number.isFinite(value)
      ? `${Math.round(value)}${suffix}`
      : "--";
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "wfe-kirrawee-kids-outfit": WFEKirraweeKidsOutfit;
  }
}
