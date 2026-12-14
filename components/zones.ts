import type { IPrimitivePaneRenderer, IPrimitivePaneView, ISeriesPrimitive, SeriesAttachedParameter, Time } from "lightweight-charts";
import type { Zone, ZoneKind } from "@/types/trading";

const FILL: Record<ZoneKind, string> = {
  support: "rgba(16,185,129,0.09)",
  resistance: "rgba(239,68,68,0.09)",
  ob_bull: "rgba(96,165,250,0.18)",
  ob_bear: "rgba(245,158,11,0.18)",
  fvg_bull: "rgba(16,185,129,0.20)",
  fvg_bear: "rgba(239,68,68,0.20)",
};

export const zoneLabel = (z: Zone) =>
  `${z.tf} ${z.kind.startsWith("ob") ? "OB" : z.kind.startsWith("fvg") ? "FVG" : z.kind === "support" ? "Support" : "Resistance"}`;

/** Shaded price bands drawn behind the candles. */
export class ZonesPrimitive implements ISeriesPrimitive<Time> {
  private p?: SeriesAttachedParameter<Time>;
  private zones: Zone[] = [];

  attached(p: SeriesAttachedParameter<Time>) {
    this.p = p;
  }

  detached() {
    this.p = undefined;
  }

  set(zones: Zone[]) {
    this.zones = zones;
    this.p?.requestUpdate();
  }

  paneViews(): readonly IPrimitivePaneView[] {
    const renderer: IPrimitivePaneRenderer = {
      draw: (target) =>
        target.useMediaCoordinateSpace(({ context: c, mediaSize }) => {
          if (!this.p) return;
          c.font = "10px sans-serif";
          for (const z of this.zones) {
            const top = this.p.series.priceToCoordinate(z.high);
            const bot = this.p.series.priceToCoordinate(z.low);
            if (top === null || bot === null) continue;
            c.fillStyle = FILL[z.kind];
            c.fillRect(0, top, mediaSize.width, Math.max(bot - top, 2));
            c.fillStyle = "#8b95a7";
            c.fillText(zoneLabel(z), z.tf === "H4" ? 90 : 6, top + 10);
          }
        }),
    };
    return [{ zOrder: () => "bottom", renderer: () => renderer }];
  }
}
