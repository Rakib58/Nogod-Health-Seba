import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../types';

interface FacilityMapPanelProps {
  language: Language;
  selectedCity: string;
}

interface PlaceItem {
  id: string;
  name: string;
  address: string;
  location: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  googleMapsURI?: string;
}

interface RouteSummary {
  distanceText: string;
  durationText: string;
}

interface MapsPolylineLike {
  setMap: (map: unknown | null) => void;
  getMap: () => unknown | null;
  setOptions: (options: {
    strokeColor?: string;
    strokeOpacity?: number;
    strokeWeight?: number;
  }) => void;
}

interface ComputedRouteLike {
  distanceMeters?: number;
  durationMillis?: number;
  viewport?: unknown;
  createPolylines: () => MapsPolylineLike[];
}

interface PlaceResultLike {
  id?: string;
  displayName?: string | null;
  formattedAddress?: string | null;
  location?: { lat: (() => number) | number; lng: (() => number) | number } | null;
  rating?: number | null;
  userRatingCount?: number | null;
  googleMapsURI?: string | null;
}

type CategoryKey = 'hospitals' | 'clinics' | 'diagnostics' | 'pharmacies';

const CITY_CENTERS: Record<string, { lat: number; lng: number; label: string }> = {
  Rangpur: { lat: 25.7439, lng: 89.2752, label: 'Rangpur' },
  Dhaka: { lat: 23.8103, lng: 90.4125, label: 'Dhaka' },
  Chattogram: { lat: 22.3569, lng: 91.7832, label: 'Chattogram' },
  Sylhet: { lat: 24.8949, lng: 91.8687, label: 'Sylhet' },
  Rajshahi: { lat: 24.3745, lng: 88.6042, label: 'Rajshahi' },
  Khulna: { lat: 22.8456, lng: 89.5403, label: 'Khulna' },
  Barishal: { lat: 22.701, lng: 90.3535, label: 'Barishal' },
  Mymensingh: { lat: 24.7471, lng: 90.4203, label: 'Mymensingh' },
};

const CATEGORY_OPTIONS: { id: CategoryKey; label: string; labelBn: string; query: string }[] = [
  { id: 'hospitals', label: 'Hospitals', labelBn: 'হাসপাতাল', query: 'hospital' },
  { id: 'clinics', label: 'Clinics', labelBn: 'ক্লিনিক', query: 'medical clinic' },
  { id: 'diagnostics', label: 'Diagnostics', labelBn: 'ডায়াগনস্টিক', query: 'diagnostic center lab' },
  { id: 'pharmacies', label: 'Pharmacies', labelBn: 'ফার্মেসি', query: 'pharmacy medicine store' },
];

function isQuotaError(err: unknown): boolean {
  if (!err) return false;
  const text = err instanceof Error ? err.message : String(err);
  return (
    text.includes('429') ||
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('OVER_QUERY_LIMIT') ||
    text.includes('OverQuotaMapError') ||
    text.includes('QuotaExceededError')
  );
}

function formatDistance(meters?: number): string {
  if (typeof meters !== 'number' || !Number.isFinite(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function formatDuration(durationMillis?: number): string {
  if (typeof durationMillis !== 'number' || !Number.isFinite(durationMillis)) return '—';
  const totalMins = Math.max(1, Math.round(durationMillis / 60000));
  if (totalMins < 60) return `${totalMins} min`;
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}

function PlaceMarker({
  place,
  selected,
  onSelect,
}: {
  place: PlaceItem;
  selected: boolean;
  onSelect: (place: PlaceItem | null) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={place.location}
        title={place.name}
        onClick={() => onSelect(place)}
      >
        <Pin
          background={selected ? '#B91C1C' : '#0B6E5B'}
          borderColor={selected ? '#7F1D1D' : '#064E40'}
          glyphColor="#FFFFFF"
          scale={selected ? 1.15 : 0.95}
        />
      </AdvancedMarker>

      {selected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={270}
          onCloseClick={() => onSelect(null)}
        >
          <div className="p-0.5 text-[#0E1F1B]">
            <p className="font-semibold text-sm leading-snug">{place.name}</p>
            <p className="mt-1 text-xs text-[#4A615B] leading-relaxed">{place.address}</p>
            {typeof place.rating === 'number' && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#0E1F1B] tabular-nums">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                {place.rating.toFixed(1)}
                {typeof place.userRatingCount === 'number' && (
                  <span className="text-[#5C716B]">({place.userRatingCount})</span>
                )}
              </p>
            )}
            {place.googleMapsURI && (
              <div className="mt-2">
                <a
                  href={place.googleMapsURI}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E5B] hover:underline"
                >
                  Open in Google Maps
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function RoutePolylineController({
  originLat,
  originLng,
  destLat,
  destLng,
  enabled,
  onRouteSummary,
  onRouteError,
}: {
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  enabled: boolean;
  onRouteSummary: (summary: RouteSummary | null) => void;
  onRouteError: (msg: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<MapsPolylineLike[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<{ routes?: ComputedRouteLike[] }>;
  } | null>(null);
  const onSummaryRef = useRef(onRouteSummary);
  const onErrorRef = useRef(onRouteError);
  onSummaryRef.current = onRouteSummary;
  onErrorRef.current = onRouteError;

  useEffect(() => {
    if (!enabled || !routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      if (!enabled) {
        onSummaryRef.current(null);
        onErrorRef.current(null);
        lastFetchedKeyRef.current = null;
      }
      return;
    }

    const requestKey = `${originLat},${originLng}->${destLat},${destLng}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: Promise<{ routes?: ComputedRouteLike[] }>;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      onErrorRef.current(null);
      const computeRoutesFn = routesLib.Route.computeRoutes as unknown as (
        req: Record<string, unknown>
      ) => Promise<{ routes?: ComputedRouteLike[] }>;
      activePromise = computeRoutesFn({
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        const route = routes?.[0];
        if (!route) {
          onSummaryRef.current(null);
          onErrorRef.current('No driving route found for this destination.');
          return;
        }

        const newPolylines = route.createPolylines();
        newPolylines.forEach((polyline: MapsPolylineLike) => {
          polyline.setOptions({
            strokeColor: '#0B6E5B',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (route.viewport) {
          (map as unknown as { fitBounds: (bounds: unknown, padding?: number) => void }).fitBounds(
            route.viewport,
            60
          );
        }

        onSummaryRef.current({
          distanceText: formatDistance(route.distanceMeters),
          durationText: formatDuration(route.durationMillis),
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onSummaryRef.current(null);
        onErrorRef.current('Unable to compute driving directions right now.');
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, routesLib, map, originLat, originLng, destLat, destLng]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapWorkspace({
  language,
  cityKey,
  category,
  searchTerm,
  searchTrigger,
}: {
  language: Language;
  cityKey: string;
  category: CategoryKey;
  searchTerm: string;
  searchTrigger: number;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [places, setPlaces] = useState<PlaceItem[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceItem | null>(null);
  const [showRoute, setShowRoute] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const lastSearchKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: Promise<unknown> } | null>(null);

  const center = CITY_CENTERS[cityKey] ?? CITY_CENTERS.Rangpur;
  const activeCat = CATEGORY_OPTIONS.find((c) => c.id === category) ?? CATEGORY_OPTIONS[0];
  const effectiveQuery =
    searchTerm.trim().length > 0
      ? `${searchTerm.trim()} ${cityKey} Bangladesh`
      : `${activeCat.query} in ${cityKey}, Bangladesh`;

  const searchKey = `${cityKey}|${category}|${effectiveQuery}|${searchTrigger}`;

  useEffect(() => {
    if (!placesLib || !map) return;
    if (lastSearchKeyRef.current === searchKey) return;

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);
    setShowRoute(false);
    setRouteSummary(null);
    setRouteError(null);

    const request = {
      textQuery: effectiveQuery,
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount', 'googleMapsURI'],
      locationBias: {
        center: { lat: center.lat, lng: center.lng },
        radius: 15000,
      },
      maxResultCount: 14,
      language: language === 'bn' ? 'bn' : 'en',
      region: 'BD',
    };

    let promise: Promise<unknown>;
    if (inFlightRef.current?.key === searchKey) {
      promise = inFlightRef.current.promise;
    } else {
      promise = placesLib.Place.searchByText(request);
      inFlightRef.current = { key: searchKey, promise };
    }

    promise
      .then((res) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === searchKey) inFlightRef.current = null;
        lastSearchKeyRef.current = searchKey;

        const typedRes = res as { places?: PlaceResultLike[] };
        const mapped: PlaceItem[] = (typedRes.places ?? [])
          .filter((p) => p.location != null)
          .map((p, idx) => ({
            id: p.id || `place-${idx}`,
            name: p.displayName || 'Medical Facility',
            address: p.formattedAddress || cityKey,
            location: {
              lat: typeof p.location!.lat === 'function' ? p.location!.lat() : Number(p.location!.lat),
              lng: typeof p.location!.lng === 'function' ? p.location!.lng() : Number(p.location!.lng),
            },
            rating: p.rating ?? undefined,
            userRatingCount: p.userRatingCount ?? undefined,
            googleMapsURI: p.googleMapsURI ?? undefined,
          }));

        setPlaces(mapped);
        setSelectedPlace(null);

        if (mapped.length > 0) {
          map.panTo(mapped[0].location);
          map.setZoom(13);
        } else {
          map.panTo({ lat: center.lat, lng: center.lng });
          map.setZoom(12);
        }
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === searchKey) inFlightRef.current = null;
        lastSearchKeyRef.current = searchKey;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setPlaces([]);
        setErrorMsg(
          err instanceof Error && err.message
            ? `Could not load places: ${err.message}`
            : 'Unable to load nearby facilities from Google Maps right now.'
        );
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, map, searchKey, effectiveQuery, cityKey, center.lat, center.lng, language]);

  const handleSelectPlace = useCallback((place: PlaceItem | null) => {
    setSelectedPlace(place);
    setShowRoute(false);
    setRouteSummary(null);
    setRouteError(null);
    if (place && map) {
      map.panTo(place.location);
    }
  }, [map]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-8 relative">
        <div className="h-[440px] w-full overflow-hidden rounded-xl border border-[#DDE5E2] bg-[#E9EFEC]">
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={{ lat: center.lat, lng: center.lng }}
            defaultZoom={12}
            gestureHandling="greedy"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            className="h-full w-full"
          >
            <AdvancedMarker
              position={{ lat: center.lat, lng: center.lng }}
              title={`${cityKey} Center`}
            >
              <div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#0E1F1B] shadow-md" />
            </AdvancedMarker>

            {places.map((p) => (
              <PlaceMarker
                key={p.id}
                place={p}
                selected={selectedPlace?.id === p.id}
                onSelect={handleSelectPlace}
              />
            ))}

            {selectedPlace && (
              <RoutePolylineController
                originLat={center.lat}
                originLng={center.lng}
                destLat={selectedPlace.location.lat}
                destLng={selectedPlace.location.lng}
                enabled={showRoute}
                onRouteSummary={setRouteSummary}
                onRouteError={setRouteError}
              />
            )}
          </GoogleMap>
        </div>

        {loading && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-lg bg-white/95 border border-[#DDE5E2] px-3 py-1.5 text-xs font-medium text-[#0E1F1B] shadow-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0B6E5B]" aria-hidden="true" />
            Searching Google Maps…
          </div>
        )}

        {selectedPlace && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DDE5E2] bg-white px-4 py-3">
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#0E1F1B] truncate">
                {selectedPlace.name}
              </p>
              <p className="text-xs text-[#5C716B] truncate">{selectedPlace.address}</p>
              {routeSummary && (
                <p className="mt-1 text-xs font-semibold text-[#0B6E5B] tabular-nums">
                  From {cityKey} center: {routeSummary.distanceText} · ~{routeSummary.durationText}
                </p>
              )}
              {routeError && (
                <p className="mt-1 text-xs text-[#B91C1C]">{routeError}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowRoute((prev) => !prev)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                  showRoute
                    ? 'bg-[#0E1F1B] text-white'
                    : 'bg-[#E6F4F0] text-[#0B6E5B] hover:bg-[#0B6E5B] hover:text-white'
                }`}
              >
                <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                {showRoute ? 'Hide route' : 'Show route'}
              </button>
              <button
                type="button"
                aria-label="Clear selection"
                onClick={() => handleSelectPlace(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DDE5E2] text-[#4A615B] hover:bg-[#F3F6F4]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results sidebar */}
      <div className="lg:col-span-4 flex flex-col h-[440px] rounded-xl border border-[#DDE5E2] bg-white overflow-hidden">
        <div className="border-b border-[#EEF2F0] px-4 py-3 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#0E1F1B]">
            {language === 'bn'
              ? `${cityKey}-এ ফলাফল`
              : `Live results in ${cityKey}`}
          </p>
          <span className="text-xs text-[#5C716B] tabular-nums">{places.length}</span>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#EEF2F0]">
          {errorMsg ? (
            <div className="p-4 text-xs text-[#B91C1C] flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          ) : loading && places.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5C716B]">
              Loading facilities from Google Maps…
            </div>
          ) : places.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5C716B]">
              No matching places found in {cityKey}. Try another category or search term.
            </div>
          ) : (
            places.map((p) => {
              const isSelected = selectedPlace?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectPlace(p)}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    isSelected ? 'bg-[#E6F4F0]/70' : 'hover:bg-[#F8FAF9]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <MapPin
                      className={`h-4 w-4 shrink-0 mt-0.5 ${
                        isSelected ? 'text-[#B91C1C]' : 'text-[#0B6E5B]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0E1F1B] leading-snug">
                        {p.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5C716B] line-clamp-2">{p.address}</p>
                      {typeof p.rating === 'number' && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#4A615B] tabular-nums">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" aria-hidden="true" />
                          {p.rating.toFixed(1)}
                          {typeof p.userRatingCount === 'number' && ` (${p.userRatingCount})`}
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function FacilityMapPanel({ language, selectedCity }: FacilityMapPanelProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const normalizedCity =
    selectedCity && selectedCity !== 'All Cities' && CITY_CENTERS[selectedCity]
      ? selectedCity
      : 'Rangpur';

  const [cityKey, setCityKey] = useState(normalizedCity);
  const [category, setCategory] = useState<CategoryKey>('hospitals');
  const [draftQuery, setDraftQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [searchTrigger, setSearchTrigger] = useState(0);

  useEffect(() => {
    if (selectedCity !== 'All Cities' && CITY_CENTERS[selectedCity]) {
      setCityKey(selectedCity);
    }
  }, [selectedCity]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedQuery(draftQuery);
    setSearchTrigger((t) => t + 1);
  };

  if (!apiKey) {
    return (
      <div className="mt-4 rounded-xl border border-[#DDE5E2] bg-white p-8 text-center">
        <MapPin className="mx-auto h-7 w-7 text-[#5C716B]" aria-hidden="true" />
        <p className="mt-2 font-display text-base font-semibold text-[#0E1F1B]">
          Google Maps key not configured
        </p>
        <p className="mt-1 text-sm text-[#5C716B]">
          Enable Google Maps in your app environment to view live hospital and pharmacy locations.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <div className="rounded-xl border border-[#DDE5E2] bg-white p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_OPTIONS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id);
                  setAppliedQuery('');
                  setDraftQuery('');
                }}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat.id && !appliedQuery
                    ? 'bg-[#0B6E5B] text-white'
                    : 'bg-[#F3F6F4] text-[#4A615B] hover:text-[#0E1F1B]'
                }`}
              >
                {language === 'bn' ? cat.labelBn : cat.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-auto">
            <select
              aria-label="Map city"
              value={cityKey}
              onChange={(e) => setCityKey(e.target.value)}
              className="min-h-[38px] rounded-lg border border-[#CED9D5] bg-white px-2.5 text-xs font-medium text-[#0E1F1B] focus:border-[#0B6E5B]"
            >
              {Object.keys(CITY_CENTERS).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="relative flex-1 md:w-56">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B8079]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={draftQuery}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder={language === 'bn' ? 'ম্যাপে খুঁজুন…' : 'Search on map…'}
                className="w-full min-h-[38px] rounded-lg border border-[#CED9D5] bg-white pl-8 pr-3 text-xs text-[#0E1F1B] placeholder:text-[#8A9D97] focus:border-[#0B6E5B]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[38px] rounded-lg bg-[#0E1F1B] px-3.5 text-xs font-semibold text-white hover:bg-[#19332D] whitespace-nowrap"
            >
              {language === 'bn' ? 'খুঁজুন' : 'Find'}
            </button>
          </form>
        </div>

        <p className="text-[11px] text-[#5C716B]">
          {language === 'bn'
            ? 'মানচিত্রের অবস্থান ও রুট শুধুমাত্র সাধারণ দিকনির্দেশনার জন্য। জরুরি সেবায় 16789 বা 999 নম্বরে কল করুন।'
            : 'Map results and driving routes are for general navigation only — not emergency dispatch. For medical emergencies, call 16789 or 999.'}
        </p>
      </div>

      <APIProvider
        apiKey={apiKey}
        libraries={['marker', 'places', 'routes']}
        language={language === 'bn' ? 'bn' : 'en'}
        region="BD"
      >
        <MapWorkspace
          language={language}
          cityKey={cityKey}
          category={category}
          searchTerm={appliedQuery}
          searchTrigger={searchTrigger}
        />
      </APIProvider>
    </div>
  );
}
