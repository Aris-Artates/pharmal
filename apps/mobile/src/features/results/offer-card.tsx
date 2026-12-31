import {
  ageInDays,
  formatAge,
  formatMoney,
  formatPack,
  formatUnitPrice,
  STALE_AFTER_DAYS,
  type Offer,
} from '@pharmal/contracts';
import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { formatDistance } from '@/lib/format';
import { Text } from '@/ui/text';
import { colors } from '@/ui/theme';

interface OfferCardProps {
  offer: Offer;
  isLowest: boolean;
  /** On the map as well, and picked out there. */
  selected?: boolean;
}

/** Set out like a shelf label: what it is on the left, what it costs on the right. */
export function OfferCard({ offer, isLowest, selected = false }: OfferCardProps) {
  const stale = ageInDays(offer.confirmedAt) > STALE_AFTER_DAYS;
  return (
    <View style={[styles.card, selected && styles.selected]}>
      <View style={styles.row}>
        <View style={styles.fill}>
          <Text variant="heading">{offer.pharmacy}</Text>
          <Text variant="soft">
            {offer.branch}, {formatDistance(offer.metres)}
          </Text>
        </View>
        <View style={styles.cost}>
          <Text variant="price">{formatMoney(offer.price, offer.currency)}</Text>
          <Text variant="small">{formatUnitPrice(offer.unitPrice, offer.currency, offer.unit)}</Text>
        </View>
      </View>
      <View style={[styles.row, styles.details]}>
        <Text style={styles.fill}>
          {offer.brandName ?? 'Generic'}, {formatPack(offer.units, offer.unit)}
        </Text>
        {offer.stock === 'low' && <Tag label="Low stock" tone="amber" />}
        {isLowest && <Tag label="Lowest price" tone="green" />}
      </View>
      <View style={[styles.row, styles.last]}>
        <Text variant="small" style={[styles.fill, stale && styles.stale]}>
          Price checked {formatAge(offer.confirmedAt)}
          {stale ? ', so it may have changed' : ''}
        </Text>
        <Directions offer={offer} />
      </View>
    </View>
  );
}

/** Opens the phone's map app, or Google Maps in a browser. */
function Directions({ offer: { lat, lng, pharmacy, branch } }: { offer: Offer }) {
  return (
    <Link
      href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
      target="_blank"
      rel="noreferrer"
      aria-label={`Directions to ${pharmacy}, ${branch}`}
      style={styles.directions}
    >
      <Text variant="strong" style={styles.directionsText}>
        Directions
      </Text>
    </Link>
  );
}

function Tag({ label, tone }: { label: string; tone: 'green' | 'amber' }) {
  return (
    <View style={[styles.tag, { backgroundColor: tone === 'green' ? colors.greenTint : colors.amberTint }]}>
      <Text variant="small" style={{ color: tone === 'green' ? colors.greenDark : colors.amber }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  selected: { borderColor: colors.green, boxShadow: `0 0 0 1px ${colors.green}` },
  row: { flexDirection: 'row', gap: 12 },
  details: { alignItems: 'center', gap: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
  last: { alignItems: 'center', marginTop: -10 },
  fill: { flex: 1 },
  cost: { alignItems: 'flex-end' },
  tag: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  stale: { color: colors.amber },
  directions: { paddingVertical: 10, paddingLeft: 10 },
  directionsText: { color: colors.green },
});
