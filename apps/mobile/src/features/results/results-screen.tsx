import { formatMoney, medicineSlug, type Medicine, type Offer, type OfferSearch } from '@pharmal/contracts';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useArea, type Area } from '@/features/area/area';
import { TopBar } from '@/features/area/top-bar';
import { api } from '@/lib/api';
import { useCatalogue } from '@/lib/queries';
import { Button } from '@/ui/button';
import { Choices } from '@/ui/choices';
import { Icon } from '@/ui/icons';
import { LoadError } from '@/ui/load-error';
import { Message } from '@/ui/message';
import { Frame, ScrollingPage } from '@/ui/screen';
import { headlineSize, Text } from '@/ui/text';
import { colors, GUTTER, useIsWide, useSideWidth } from '@/ui/theme';
import { FilterSheet } from './filter-sheet';
import { countFilters, NO_FILTERS, type Filters } from './filters';
import OfferMap from './offer-map';
import { OfferRow } from './offer-row';

export function ResultsScreen({ slug }: { slug: string }) {
  const catalogue = useCatalogue();
  const { area, cities } = useArea();
  const medicine = catalogue.data?.medicines.find((m) => medicineSlug(m) === slug);
  if (medicine && area) return <Results medicine={medicine} area={area} />;

  const failed = [catalogue, cities].find((query) => !query.data && query.isError);
  return (
    <Frame>
      <BackBar />
      {failed?.error ? (
        <LoadError error={failed.error} onRetry={() => void failed.refetch()} />
      ) : (
        <Message>
          {!catalogue.data && <Text>Loading</Text>}
          {catalogue.data && !medicine && <Text>This medicine is not in the list. Search for it again.</Text>}
          {medicine && cities.data && <Text>No pharmacies have joined PharmaL yet.</Text>}
        </Message>
      )}
    </Frame>
  );
}

function Results({ medicine, area }: { medicine: Medicine; area: Area }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [selected, setSelected] = useState<{ branchId: string; fromMap: boolean }>();
  const wide = useIsWide();
  const sideWidth = useSideWidth();
  const insets = useSafeAreaInsets();
  const { all, ofKind, offers } = useOffers(medicine, area, filters);

  const found = offers.data ?? [];
  const lowest = Math.min(...found.map((offer) => offer.unitPrice));
  const isLowest = (offer: Offer) => found.length > 1 && offer.unitPrice === lowest;
  // The map always has one offer picked out, so there is always one below it.
  const picked = found.find((offer) => offer.branchId === selected?.branchId) ?? (wide ? undefined : found[0]);

  const filterButton = <FilterButton count={countFilters(filters)} onPress={() => setFiltering(true)} />;
  const message = offers.data ? (
    offers.data.length === 0 && (
      <NothingFound area={area} filters={filters} onClear={() => setFilters({ ...NO_FILTERS, sort: filters.sort })} />
    )
  ) : offers.isError ? (
    <LoadError error={offers.error} onRetry={() => void offers.refetch()} />
  ) : (
    <Message>
      <Text>Looking for pharmacies</Text>
    </Message>
  );
  const map = (
    <OfferMapPane
      offers={found}
      area={area}
      selected={picked?.branchId}
      onSelect={(branchId) => setSelected({ branchId, fromMap: true })}
    />
  );
  const sheet = (
    <FilterSheet
      open={filtering}
      onClose={() => setFiltering(false)}
      filters={filters}
      onChange={setFilters}
      all={all.data ?? []}
      ofKind={ofKind.data ?? []}
      found={offers.isPlaceholderData ? undefined : offers.data?.length}
    />
  );

  if (view === 'map' && !wide) {
    return (
      <Frame>
        <BackBar />
        <View style={styles.controls}>
          <MedicineHeading medicine={medicine} short />
          {filterButton}
        </View>
        {map}
        {message || (picked && <OfferRow offer={picked} isLowest={isLowest(picked)} />)}
        <ViewSwitch view={view} onChange={setView} />
        {sheet}
      </Frame>
    );
  }

  const list = (
    <>
      <BackBar />
      <ScrollingPage>
        <View style={styles.top}>
          <MedicineHeading medicine={medicine} />
          <View style={styles.controls}>
            <Choices
              bar="dark"
              label="Sort by"
              value={filters.sort}
              onChange={(sort) => setFilters({ ...filters, sort })}
              options={[
                { value: 'nearest', label: 'Nearest' },
                { value: 'cheapest', label: 'Cheapest' },
              ]}
              style={styles.sort}
            />
            {filterButton}
          </View>
        </View>
        {message || (
          <View style={offers.isPlaceholderData && styles.refreshing}>
            <Text variant="strong" role="status" style={styles.count}>
              {found.length === 1 ? '1 pharmacy has it' : `${found.length} pharmacies have it`} near {area.name}
            </Text>
            {found.map((offer) => (
              <ListedOffer
                key={offer.branchId}
                offer={offer}
                isLowest={isLowest(offer)}
                selected={wide && offer.branchId === picked?.branchId}
                bringIntoView={selected?.fromMap ?? false}
                onPoint={() => setSelected({ branchId: offer.branchId, fromMap: false })}
              />
            ))}
          </View>
        )}
      </ScrollingPage>
    </>
  );
  return (
    <Frame>
      {wide ? (
        <View style={[styles.sideBySide, { paddingBottom: insets.bottom }]}>
          <View style={{ width: sideWidth }}>{list}</View>
          {map}
        </View>
      ) : (
        <>
          {list}
          <ViewSwitch view={view} onChange={setView} />
        </>
      )}
      {sheet}
    </Frame>
  );
}

/** The offers that pass the filters, plus the wider lists that the filters choose from. */
function useOffers(medicine: Medicine, area: Area, filters: Filters) {
  const all = useQuery(offersQuery(medicine, area, NO_FILTERS));
  const ofKind = useQuery(offersQuery(medicine, area, { ...NO_FILTERS, kind: filters.kind }));
  // A pharmacy chosen in one city may not exist in the next.
  const exists = all.data?.some((offer) => offer.pharmacyId === filters.pharmacyId) ?? true;
  const offers = useQuery({
    ...offersQuery(medicine, area, exists ? filters : { ...filters, pharmacyId: undefined }),
    // While a filter changes, keep the old list on screen. For another place or medicine it would be wrong.
    placeholderData: (previous: Offer[] | undefined, query) => {
      const before = query?.queryKey[1] as OfferSearch | undefined;
      const samePlace = before?.medicineId === medicine.id && before.lat === area.lat && before.lng === area.lng;
      return samePlace ? previous : undefined;
    },
  });
  return { all, ofKind, offers };
}

function offersQuery({ id: medicineId }: Medicine, { lat, lng }: Area, filters: Filters) {
  const search: OfferSearch = { medicineId, lat, lng, ...filters };
  return { queryKey: ['offers', search], queryFn: () => api.searchOffers(search) };
}

function BackBar() {
  return (
    <TopBar>
      <Pressable
        role="link"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Icon name="back" color={colors.white} size={24} />
        <Text variant="strong" style={styles.white}>
          Search
        </Text>
      </Pressable>
    </TopBar>
  );
}

/** Over the map it is one line high where it can be, to leave the map its room. */
function MedicineHeading({ medicine, short = false }: { medicine: Medicine; short?: boolean }) {
  const { name, strength, form, needsPrescription } = medicine;
  const long = name.length > 32;
  const size = short ? (long ? 22 : 27) : long ? 32 : name.length > 16 ? 40 : 52;
  return (
    <View style={[styles.heading, short && styles.headingShort]}>
      <Text variant="headline" role="heading" aria-level={1} style={[headlineSize(size), styles.white]}>
        {name}
      </Text>
      <Text variant={short ? 'body' : 'heading'} style={styles.white}>
        {strength} {form}
      </Text>
      {!short && (
        <Text style={styles.white}>{needsPrescription ? 'Prescription needed' : 'No prescription needed'}</Text>
      )}
    </View>
  );
}

function FilterButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      aria-label={count > 0 ? `Filters, ${count} on` : 'Filters'}
      onPress={onPress}
      style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]}
    >
      {count === 0 && <Icon name="filters" color={colors.white} size={22} />}
      <Text variant="strong" style={styles.white}>
        {count > 0 ? 'Filters ' : 'Filters' /* The space keeps the number from sticking to the word. */}
      </Text>
      {count > 0 && (
        <View style={styles.filterCount}>
          <Text variant="strong">{count}</Text>
        </View>
      )}
    </Pressable>
  );
}

function ViewSwitch({ view, onChange }: { view: 'list' | 'map'; onChange: (view: 'list' | 'map') => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Choices
      bar="light"
      label="Show pharmacies as"
      value={view}
      onChange={onChange}
      options={[
        { value: 'list', label: 'List', icon: 'list' },
        { value: 'map', label: 'Map', icon: 'map' },
      ]}
      style={[styles.viewSwitch, { marginBottom: insets.bottom }]}
    />
  );
}

function NothingFound({ area, filters, onClear }: { area: Area; filters: Filters; onClear: () => void }) {
  if (countFilters(filters) > 0) {
    return (
      <View>
        <Message>
          <Text>No pharmacy near {area.name} matches these filters.</Text>
        </Message>
        <Button label="Clear filters" onPress={onClear} />
      </View>
    );
  }
  return (
    <View>
      <Message>
        <Text>
          No pharmacy within {NO_FILTERS.radiusKm} km of {area.name} has this in stock.
        </Text>
      </Message>
      <Button label="Search another medicine" onPress={() => router.replace('/')} />
    </View>
  );
}

/** Pointing at a row picks out its pin, and picking a pin brings its row into view. */
function ListedOffer({
  offer,
  isLowest,
  selected,
  bringIntoView,
  onPoint,
}: {
  offer: Offer;
  isLowest: boolean;
  selected: boolean;
  bringIntoView: boolean;
  onPoint: () => void;
}) {
  const row = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    // Only browsers have scrollIntoView, and only wide screens select a listed row.
    if (!selected || !bringIntoView) return;
    (row.current as Partial<Element> | null)?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [selected, bringIntoView]);
  return (
    <View ref={row} onPointerEnter={onPoint}>
      <OfferRow offer={offer} isLowest={isLowest} selected={selected} />
    </View>
  );
}

interface OfferMapPaneProps {
  offers: Offer[];
  area: Area;
  selected: string | undefined;
  onSelect: (branchId: string) => void;
}

function OfferMapPane({ offers, area, selected, onSelect }: OfferMapPaneProps) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <View style={[styles.map, styles.noMap]}>
        <Text>This device can’t show the map. The list has every pharmacy and its directions.</Text>
      </View>
    );
  }
  // Prices of different pack sizes don't compare, so then the pins show the price of one tablet.
  const samePack = new Set(offers.map((offer) => offer.units)).size <= 1;
  return (
    <View style={styles.map}>
      <OfferMap
        pins={offers.map(({ branchId, lat, lng, price, unitPrice, currency, pharmacy, branch }) => {
          const label = formatMoney(samePack ? price : unitPrice, currency);
          return { id: branchId, lat, lng, label, description: `${pharmacy}, ${branch}, ${label}` };
        })}
        centre={{ lat: area.lat, lng: area.lng }}
        isHere={area.isHere}
        selected={selected}
        onSelect={async (branchId) => onSelect(branchId)}
        onFail={async () => setFailed(true)}
        dom={{ scrollEnabled: false, style: styles.webView }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  white: { color: colors.white },
  pressed: { backgroundColor: colors.greenDark },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: 6,
    paddingLeft: GUTTER - 7,
    paddingRight: GUTTER,
    outlineOffset: -5,
  },
  top: { backgroundColor: colors.green },
  heading: { gap: 3, paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 18 },
  headingShort: { flex: 2, gap: 0, paddingTop: 2, paddingBottom: 12 },
  controls: { flexDirection: 'row', backgroundColor: colors.green },
  sort: { flex: 2 },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 58,
    maxWidth: 220,
    backgroundColor: colors.ink,
    outlineOffset: -5,
  },
  filterCount: { minWidth: 26, alignItems: 'center', borderRadius: 13, backgroundColor: colors.mango },
  count: { paddingHorizontal: GUTTER, paddingVertical: 14 },
  refreshing: { opacity: 0.6 },
  map: { flex: 1, minHeight: 160, backgroundColor: colors.line },
  noMap: { justifyContent: 'center', padding: GUTTER },
  webView: { flex: 1, backgroundColor: colors.line },
  sideBySide: { flex: 1, flexDirection: 'row' },
  viewSwitch: { borderTopWidth: 2, borderTopColor: colors.ink },
});
