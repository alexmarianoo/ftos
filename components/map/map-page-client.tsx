"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Button, Field, Input, Select } from "@/components/ui";
import {
  FACILITY_SOURCE_LABELS,
  FACILITY_SOURCES,
  LISTING_STATUS_LABELS,
  LISTING_STATUSES,
  US_STATES,
} from "@/lib/constants";
import { toNumber } from "@/lib/format";
import type { MapCity, MapFacility, MapListing } from "@/lib/types";

const MapCanvas = dynamic(() => import("@/components/map/map-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
      Carregando mapa…
    </div>
  ),
});

export function MapPageClient({
  facilities,
  listings,
  cities,
}: {
  facilities: MapFacility[];
  listings: MapListing[];
  cities: MapCity[];
}) {
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [minIncome, setMinIncome] = useState("");
  const [facilitySource, setFacilitySource] = useState("");
  const [maxMonthly, setMaxMonthly] = useState("");
  const [status, setStatus] = useState("");
  const [showFacilities, setShowFacilities] = useState(true);
  const [showListings, setShowListings] = useState(true);
  const [showCities, setShowCities] = useState(true);
  const [jumpTarget, setJumpTarget] = useState<"us" | "dfw" | "texas" | null>(
    null,
  );

  const filteredFacilities = useMemo(() => {
    return facilities.filter((item) => {
      if (state && item.state_code !== state) return false;
      if (city && !(item.city ?? "").toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (facilitySource && item.source !== facilitySource) return false;
      return true;
    });
  }, [facilities, state, city, facilitySource]);

  const filteredListings = useMemo(() => {
    const maxPrice = toNumber(maxMonthly);
    return listings.filter((item) => {
      if (state && item.state_code !== state) return false;
      if (city && !item.city.toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (status && item.status !== status) return false;
      if (maxPrice != null) {
        const price = toNumber(item.monthly_price_usd);
        if (price == null || price > maxPrice) return false;
      }
      return true;
    });
  }, [listings, state, city, status, maxMonthly]);

  const filteredCities = useMemo(() => {
    const min = toNumber(minIncome);
    return cities.filter((item) => {
      if (state && item.state_code !== state) return false;
      if (city && !item.name.toLowerCase().includes(city.toLowerCase())) {
        return false;
      }
      if (min != null) {
        const income = toNumber(item.per_capita_income);
        if (income == null || income < min) return false;
      }
      return true;
    });
  }, [cities, state, city, minIncome]);

  return (
    <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="space-y-4 rounded-2xl border border-[var(--line)] bg-white p-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--ink)]">Filtros</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Combine estado, renda e preço para achar o próximo site.
          </p>
        </div>
        <Field label="Estado">
          <Select value={state} onChange={(event) => setState(event.target.value)}>
            <option value="">Todos</option>
            {US_STATES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.code} — {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Cidade">
          <Input
            value={city}
            onChange={(event) => setCity(event.target.value)}
            placeholder="Dallas, Plano…"
          />
        </Field>
        <Field label="Renda per capita mínima (USD)">
          <Input
            type="number"
            min={0}
            value={minIncome}
            onChange={(event) => setMinIncome(event.target.value)}
            placeholder="35000"
          />
        </Field>
        <Field label="Fonte das quadras">
          <Select
            value={facilitySource}
            onChange={(event) => setFacilitySource(event.target.value)}
          >
            <option value="">Todas</option>
            {FACILITY_SOURCES.map((source) => (
              <option key={source} value={source}>
                {FACILITY_SOURCE_LABELS[source]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Preço máximo mensal do terreno (USD)">
          <Input
            type="number"
            min={0}
            value={maxMonthly}
            onChange={(event) => setMaxMonthly(event.target.value)}
            placeholder="15000"
          />
        </Field>
        <Field label="Status do terreno">
          <Select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos</option>
            {LISTING_STATUSES.map((item) => (
              <option key={item} value={item}>
                {LISTING_STATUS_LABELS[item]}
              </option>
            ))}
          </Select>
        </Field>

        <div className="space-y-2 border-t border-[var(--line)] pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
            Camadas
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showFacilities}
              onChange={(event) => setShowFacilities(event.target.checked)}
            />
            Quadras de Tênis
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showListings}
              onChange={(event) => setShowListings(event.target.checked)}
            />
            Terrenos Disponíveis
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showCities}
              onChange={(event) => setShowCities(event.target.checked)}
            />
            Cidades (Renda per capita)
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => setJumpTarget("dfw")}>
            Ir para DFW
          </Button>
          <Button type="button" variant="secondary" onClick={() => setJumpTarget("texas")}>
            Texas
          </Button>
          <Button type="button" variant="ghost" onClick={() => setJumpTarget("us")}>
            EUA
          </Button>
        </div>

        <div className="space-y-1 text-xs text-[var(--muted)]">
          <p>Quadras visíveis: {filteredFacilities.length}</p>
          <p>Terrenos visíveis: {filteredListings.length}</p>
          <p>Cidades visíveis: {filteredCities.length}</p>
          <p>USTA em verde · OSM/outros em azul</p>
        </div>
      </aside>

      <div className="h-[70vh] overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
        <MapCanvas
          facilities={filteredFacilities}
          listings={filteredListings}
          cities={filteredCities}
          showFacilities={showFacilities}
          showListings={showListings}
          showCities={showCities}
          jumpTarget={jumpTarget}
        />
      </div>
    </div>
  );
}
