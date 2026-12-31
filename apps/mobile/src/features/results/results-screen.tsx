import { formatMoney, medicineSlug, type Medicine, type Offer, type OfferSearch } from '@pharmal/contracts';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useArea, type Area } from '@/features/area/area';
import { AreaButton } from '@/features/area/area-button';
import { api } from '@/lib/api';
import { useCatalogue } from '@/lib/queries';
import { Button } from '@/ui/button';
import { Choices } from '@/ui/choices';
import { Icon } from '@/ui/icons';
import { LoadError } from '@/ui/load-error';
import { contentWidth, Frame, Screen, ScrollingPage } from '@/ui/screen';
import { Text } from '@/ui/text';
import { colors, GUTTER, useIsWide } from '@/ui/theme';
import { FilterSheet } from './filter-sheet';
import { countFilters, NO_FILTERS, type Filters } from './filters';
import { OfferCard } from './offer-card';
import OfferMap from './offer-map';

export function ResultsScreen({ slug }: { slug: string }) {
  const catalogue = useCatalogue();
  const { area, cities } = useArea();
  const medicine = catalogue.data?.medicines.find((m) => medicineSlug(m) === slug);
  if (medicine && area) return <Results medicine={medicine} area={area} />;

  const failed = [catalogue, cities].find((query) => !query.data && query.isError);
  return (
    <Screen>
      <TopBar />
      {failed?.error && <LoadError error={failed.error} onRetry={() => void failed.refetch()} />}
      {!catalogue.data && !failed && <Text variant="soft">Loading</Text>}
      {catalogue.data && !medicine && <Text>This medicine is not in the list. Search for it again.</Text>}
      {medicine && cities.data && <Text>No pharmacies have joined PharmaL yet.</Text>}
    </Screen>
  );
}

function Results({ medicine, area }: { medicine: Medicine; area: Area }) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const [selected, setSelected] = useState<{ branchId: string; fromMap: boolean }>();
  const wide = useIsWide();
  const insets = useSafeAreaInsets();
  const { all, ofKind, offers } = useOffers(medicine, area, filters);

  const found = offers.data ?? [];
  const lowest = Math.min(...found.map((offer) => offer.unitPrice));
  const isLowest = (offer: Offer) => found.length > 1 && offer.unitPrice === lowest;
  // The map always has one offer picked out, so its card is never empty.
  const picked = found.find((offer) => offer.branchId === selected?.branchId) ?? (wide ? undefined : found[0]);

  const filterButton = <FilterButton count={countFilters(filters)} onPress={() => setFiltering(true)} />;
  const message = offers.data ? (
    offers.data.length === 0 && (
      <NothingFound area={area} filters={filters} onClear={() => setFilters({ ...NO_FILTERS, sort: filters.sort })} />
    )
  ) : offers.isError ? (
    <LoadError error={offers.error} onRetry={() => void offers.refetch()} />
  ) : (
    <Text variant="soft">Looking for pharmacies</Text>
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
        <View style={[contentWidth, styles.mapTop]}>
          <TopBar />
          <View style={styles.controls}>
            <View style={styles.fill}>
              <Text variant="heading" role="heading" aria-level={1}>
                {medicine.name}
              </Text>
              <Text variant="soft">
                {medicine.strength} {medicine.form}
              </Text>
            </View>
            {filterButton}
          </View>
        </View>
        {map}
        <View style={[contentWidth, styles.mapCard]}>
          {message || (picked && <OfferCard offer={picked} isLowest={isLowest(picked)} />)}
        </View>
        <ViewSwitch view={view} onChange={setView} />
        {sheet}
      </Frame>
    );
  }

  const list = (
    <ScrollingPage>
      <TopBar />
      <MedicineHeading medicine={medicine} />
      <View style={styles.controls}>
        <Choices
          joined
          label="Sort by"
          value={filters.sort}
          onChange={(sort) => setFilters({ ...filters, sort })}
          options={[
            { value: 'nearest', label: 'Nearest' },
            { value: 'cheapest', label: 'Cheapest' },
          ]}
        />
        {filterButton}
      </View>
      {message || (
        <View style={[styles.offers, offers.isPlaceholderData && styles.refreshing]}>
          <Text variant="soft" role="status">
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
  );
  return (
    <Frame>
      {wide ? (
        <View style={[styles.sideBySide, { paddingBottom: insets.bottom }]}>
          <View style={styles.side}>{list}</View>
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

function TopBar() {
  return (
    <View style={styles.topBar}>
      <Pressable
        role="link"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <Icon name="back" color={colors.green} size={22} />
        <Text variant="strong" style={styles.greenText}>
          Search
        </Text>
      </Pressable>
      <AreaButton />
    </View>
  );
}

function MedicineHeading({ medicine }: { medicine: Medicine }) {
  return (
    <View style={styles.heading}>
      <Text variant="title" role="heading" aria-level={1}>
        {medicine.name}
      </Text>
      <Text variant="heading">
        {medicine.strength} {medicine.form}
      </Text>
      <Text variant="soft">{medicine.needsPrescription ? 'Prescription needed' : 'No prescription needed'}</Text>
    </View>
  );
}

function FilterButton({ count, onPress }: { count: number; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      aria-label={count > 0 ? `Filters, ${count} on` : 'Filters'}
      onPress={onPress}
      style={({ pressed }) => [styles.filterButton, count > 0 && styles.filterButtonOn, pressed && styles.pressed]}
    >
      <Icon name="filters" color={colors.greenDark} size={20} />
      <Text variant="strong" style={styles.greenText}>
        {count > 0 ? `Filters (${count})` : 'Filters'}
      </Text>
    </Pressable>
  );
}

function ViewSwitch({ view, onChange }: { view: 'list' | 'map'; onChange: (view: 'list' | 'map') => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.viewSwitch, { paddingBottom: insets.bottom + 8 }]}>
      <Choices
        joined
        label="Show pharmacies as"
        value={view}
        onChange={onChange}
        options={[
          { value: 'list', label: 'List', icon: 'list' },
          { value: 'map', label: 'Map', icon: 'map' },
        ]}
        style={styles.viewSwitchChoices}
      />
    </View>
  );
}

function NothingFound({ area, filters, onClear }: { area: Area; filters: Filters; onClear: () => void }) {
  if (countFilters(filters) > 0) {
    return (
      <View style={styles.message}>
        <Text>No pharmacy near {area.name} matches these filters.</Text>
        <Button label="Clear filters" onPress={onClear} />
      </View>
    );
  }
  return (
    <View style={styles.message}>
      <Text>
        No pharmacy within {NO_FILTERS.radiusKm} km of {area.name} has this in stock.
      </Text>
      <Button label="Search another medicine" onPress={() => router.replace('/')} />
    </View>
  );
}

/** Pointing at a card picks out its pin, and picking a pin brings its card into view. */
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
  const card = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    // Only browsers have scrollIntoView, and only wide screens select a listed card.
    if (!selected || !bringIntoView) return;
    (card.current as Partial<Element> | null)?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [selected, bringIntoView]);
  return (
    <View ref={card} onPointerEnter={onPoint}>
      <OfferCard offer={offer} isLowest={isLowest} selected={selected} />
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
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginLeft: -6, paddingRight: 10 },
  greenText: { color: colors.greenDark },
  pressed: { opacity: 0.6 },
  heading: { marginTop: 10, marginBottom: 18, gap: 2 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  fill: { flex: 1 },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
  },
  filterButtonOn: { borderColor: colors.green, backgroundColor: colors.greenTint },
  offers: { gap: 12, marginTop: 18 },
  refreshing: { opacity: 0.6 },
  message: { gap: 16, paddingTop: 20 },
  mapTop: { paddingTop: 12, paddingBottom: 12, gap: 6 },
  map: { flex: 1, minHeight: 160, backgroundColor: colors.line },
  noMap: { justifyContent: 'center', padding: GUTTER },
  webView: { flex: 1, backgroundColor: colors.line },
  mapCard: { paddingTop: 12, paddingBottom: 12 },
  sideBySide: { flex: 1, flexDirection: 'row' },
  side: { width: 480 },
  viewSwitch: { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white },
  viewSwitchChoices: { width: 240, alignSelf: 'center' },
});
