import { formatMoney, type Offer } from '@pharmal/contracts';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '@/ui/button';
import { Choices } from '@/ui/choices';
import { Sheet } from '@/ui/sheet';
import { Text } from '@/ui/text';
import { GUTTER } from '@/ui/theme';
import { countFilters, DISTANCES, NO_FILTERS, pharmaciesIn, priceSteps, type Filters } from './filters';

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  filters: Filters;
  onChange: (filters: Filters) => void;
  /** The offers with no filter on, for the choice of pharmacies. */
  all: Offer[];
  /** The offers of the chosen type, for the choice of prices. */
  ofKind: Offer[];
  /** How many offers pass the filters, once known. */
  found: number | undefined;
}

export function FilterSheet({ open, onClose, filters, onChange, all, ofKind, found }: FilterSheetProps) {
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change });
  const pharmacies = pharmaciesIn(all);
  const steps = priceSteps(
    ofKind.map((offer) => offer.unitPrice),
    filters.maxUnitPrice,
  );

  return (
    <Sheet
      title="Filters"
      open={open}
      onClose={onClose}
      footer={
        <>
          {countFilters(filters) > 0 && (
            <Button
              quiet
              label="Clear"
              onPress={() => onChange({ ...NO_FILTERS, sort: filters.sort })}
              style={styles.clear}
            />
          )}
          {found === 0 ? (
            <Text variant="heading" style={[styles.show, styles.nothing]}>
              Nothing matches
            </Text>
          ) : (
            <Button label={show(found)} onPress={onClose} style={styles.show} />
          )}
        </>
      }
    >
      <Group label="Type">
        <Choices
          label="Type"
          value={filters.kind}
          onChange={(kind) => set({ kind })}
          options={[
            { value: undefined, label: 'Any' },
            { value: 'generic', label: 'Generic' },
            { value: 'branded', label: 'Branded' },
          ]}
        />
      </Group>
      <Group label="Distance">
        <Choices
          label="Distance"
          value={filters.radiusKm}
          onChange={(radiusKm) => set({ radiusKm })}
          options={DISTANCES.map((km) => ({ value: km, label: `${km} km` }))}
        />
      </Group>
      {steps.length > 0 && (
        <Group label={`Highest price per ${all[0]?.unit ?? 'tablet'}`}>
          <Choices
            label="Highest price"
            value={filters.maxUnitPrice}
            onChange={(maxUnitPrice) => set({ maxUnitPrice })}
            options={[
              { value: undefined, label: 'Any' },
              ...steps.map((step) => ({ value: step, label: formatMoney(step, all[0]?.currency ?? 'PHP') })),
            ]}
          />
        </Group>
      )}
      {pharmacies.length > 1 && (
        <Group label="Pharmacy">
          <Choices
            label="Pharmacy"
            value={filters.pharmacyId}
            onChange={(pharmacyId) => set({ pharmacyId })}
            options={[
              { value: undefined, label: 'Any' },
              ...pharmacies.map(({ id, name }) => ({ value: id, label: name })),
            ]}
          />
        </Group>
      )}
    </Sheet>
  );
}

function show(found: number | undefined): string {
  if (found === undefined) return 'Show pharmacies';
  return found === 1 ? 'Show 1 pharmacy' : `Show ${found} pharmacies`;
}

function Group({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="heading" style={styles.label}>
        {label}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { paddingBottom: 6 },
  label: { paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 8 },
  clear: { flex: 2 },
  show: { flex: 5 },
  nothing: { alignSelf: 'center', paddingHorizontal: GUTTER },
});
