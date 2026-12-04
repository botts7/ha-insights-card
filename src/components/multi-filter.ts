/**
 * <hai-multi-filter> — a dropdown with a checkbox list, for the panel's
 * Domain / Area / Floor / Integration / Label / Device class / Detector
 * filters.
 *
 * Replaces `<select multiple size="1">` (Discussion #113): Chrome draws
 * that like a dropdown, but Safari and Firefox draw a one-row list box
 * with a tiny scrollbar, and picking several values needs Ctrl/Cmd-click
 * everywhere. This renders the same in every browser and is plain
 * click-to-toggle.
 *
 * Emits `selection-changed` with `detail.values` (string[]; empty = All).
 */
import { LitElement, html, css, nothing, type TemplateResult } from "lit";
import { property, state } from "lit/decorators.js";

export interface MultiFilterOption {
  value: string;
  label: string;
}

export class HaiMultiFilter extends LitElement {
  @property() label = "";
  @property({ attribute: false }) options: MultiFilterOption[] = [];
  @property({ attribute: false }) selected: string[] = [];
  @state() private _open = false;

  private _onDocPointerDown = (e: Event): void => {
    if (!e.composedPath().includes(this)) this._open = false;
  };

  private _onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === "Escape" && this._open) {
      this._open = false;
      (this.renderRoot.querySelector("button.trigger") as HTMLElement | null)?.focus();
    }
  };

  connectedCallback(): void {
    super.connectedCallback();
    document.addEventListener("pointerdown", this._onDocPointerDown, true);
    // On document, not the host: after "Clear" disables itself, focus
    // drops to <body> and a host listener would never see Escape.
    document.addEventListener("keydown", this._onKeyDown);
  }

  disconnectedCallback(): void {
    document.removeEventListener("pointerdown", this._onDocPointerDown, true);
    document.removeEventListener("keydown", this._onKeyDown);
    super.disconnectedCallback();
  }

  private _summary(): string {
    const n = this.selected.length;
    if (n === 0) return `${this.label}: All`;
    if (n === 1) {
      const opt = this.options.find((o) => o.value === this.selected[0]);
      return `${this.label}: ${opt ? opt.label : this.selected[0]}`;
    }
    return `${this.label}: ${n} selected`;
  }

  private _emit(values: string[]): void {
    this.dispatchEvent(
      new CustomEvent("selection-changed", {
        detail: { values },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private _toggle(value: string, checked: boolean): void {
    const next = new Set(this.selected);
    if (checked) next.add(value);
    else next.delete(value);
    // Keep the option order stable rather than click order.
    this._emit(this.options.map((o) => o.value).filter((v) => next.has(v)));
  }

  protected render(): TemplateResult {
    const active = this.selected.length > 0;
    return html`
      <button
        class="trigger ${active ? "is-active" : ""}"
        aria-haspopup="listbox"
        aria-expanded=${this._open ? "true" : "false"}
        @click=${() => (this._open = !this._open)}
      >
        <span class="text">${this._summary()}</span>
        <span class="chev" aria-hidden="true">▾</span>
      </button>
      ${this._open
        ? html`<div class="panel" role="listbox" aria-multiselectable="true" aria-label=${this.label}>
            <button
              class="clear"
              ?disabled=${!active}
              @click=${() => this._emit([])}
            >Clear (show all)</button>
            ${this.options.map(
              (o) => html`<label class="opt">
                <input
                  type="checkbox"
                  .checked=${this.selected.includes(o.value)}
                  @change=${(e: Event) =>
                    this._toggle(o.value, (e.target as HTMLInputElement).checked)}
                />
                <span>${o.label}</span>
              </label>`,
            )}
          </div>`
        : nothing}
    `;
  }

  static styles = css`
    :host {
      position: relative;
      display: inline-block;
    }
    .trigger {
      display: inline-flex;
      align-items: center;
      min-width: 110px;
      max-width: 260px;
      padding: 6px 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.18));
      border-radius: 6px;
      font: inherit;
      background: var(--card-background-color, white);
      color: var(--primary-text-color);
      cursor: pointer;
      text-align: left;
    }
    .trigger:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
    }
    .trigger.is-active {
      border-color: var(--primary-color);
    }
    .text {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .chev {
      margin-left: 8px;
      opacity: 0.7;
    }
    .panel {
      position: absolute;
      top: calc(100% + 4px);
      left: 0;
      z-index: 10;
      min-width: 220px;
      max-width: 360px;
      max-height: 320px;
      overflow-y: auto;
      padding: 4px 0;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.18));
      border-radius: 8px;
      background: var(--card-background-color, white);
      color: var(--primary-text-color);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
    }
    .opt {
      display: flex;
      align-items: center;
      padding: 6px 12px;
      cursor: pointer;
      white-space: nowrap;
    }
    .opt:hover {
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    }
    .opt input {
      margin: 0 8px 0 0;
    }
    /* Always rendered (disabled when nothing is picked) so the option
       list doesn't jump down under the cursor after the first tick. */
    .clear:disabled {
      color: var(--secondary-text-color);
      opacity: 0.6;
      cursor: default;
    }
    .clear {
      display: block;
      width: 100%;
      padding: 6px 12px;
      border: none;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: none;
      color: var(--primary-color);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
  `;
}

if (!customElements.get("hai-multi-filter")) {
  customElements.define("hai-multi-filter", HaiMultiFilter);
}
