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
import { Icon } from '@/ui/icons';
import { Text } from '@/ui/text';
import { colors, GUTTER } from '@/ui/theme';

interface OfferRowProps {
  offer: Offer;
  isLowest: boolean;
  /** On the map as well, and picked out there. */
  selected?: boolean;
}

/**
 * What one pharmacy asks. The product and its price are the two halves of a capsule, and as in the mat on the first
 * screen, a few are bright: those with the lowest price.
 */
export function OfferRow({ offer, isLowest, selected = false }: OfferRowProps) {
  const stale = ageInDays(offer.confirmedAt) > STALE_AFTER_DAYS;
  return (
    <View style={[styles.offer, selected && styles.selected]}>
      <Text variant="name">{offer.pharmacy}</Text>
      <View style={styles.line}>
        <Text style={styles.fill}>
          {offer.branch}, {formatDistance(offer.metres)}
        </Text>
        {offer.stock === 'low' && (
          <Text variant="strong" style={styles.warning}>
            Low stock
          </Text>
        )}
      </View>
      <View style={styles.capsule}>
        <View style={[styles.product, isLowest && styles.brightProduct]}>
          {isLowest && (
            <Text variant="small" style={styles.lowest}>
              Lowest price
            </Text>
          )}
          <Text variant="strong" style={styles.productText}>
            {offer.brandName ?? 'Generic'}, {formatPack(offer.units, offer.unit)}
          </Text>
        </View>
        <View style={[styles.price, isLowest && styles.brightPrice]}>
          <Text variant="price">{formatMoney(offer.price, offer.currency)}</Text>
        </View>
      </View>
      <View style={styles.line}>
        <View style={styles.fill}>
          <Text variant="small">{formatUnitPrice(offer.unitPrice, offer.currency, offer.unit)}</Text>
          <Text variant="small" style={stale && styles.warning}>
            Price checked {formatAge(offer.confirmedAt)}
            {stale ? ', so it may have changed' : ''}
          </Text>
        </View>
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
      <View style={styles.directionsLine}>
        <Text variant="strong" style={styles.directionsText}>
          Directions
        </Text>
        <Icon name="directions" color={colors.green} size={20} />
      </View>
    </Link>
  );
}

const styles = StyleSheet.create({
  offer: {
    paddingHorizontal: GUTTER,
    paddingTop: 16,
    paddingBottom: 8,
    borderTopWidth: 2,
    borderTopColor: colors.ink,
    backgroundColor: colors.white,
  },
  selected: { paddingLeft: GUTTER - 10, borderLeftWidth: 10, borderLeftColor: colors.mango },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fill: { flex: 1 },
  warning: { color: colors.amber },
  capsule: {
    flexDirection: 'row',
    minHeight: 58,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 29,
    overflow: 'hidden',
  },
  product: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 7,
    paddingLeft: 22,
    paddingRight: 8,
    backgroundColor: '#c6e2d5',
  },
  productText: { fontSize: 16, lineHeight: 19 },
  lowest: { lineHeight: 17 },
  price: { flex: 1, justifyContent: 'center', paddingLeft: 16, backgroundColor: colors.greenTint },
  brightProduct: { backgroundColor: colors.mango },
  brightPrice: { backgroundColor: colors.cream },
  directions: { paddingVertical: 12, paddingLeft: 10 },
  directionsLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  directionsText: { color: colors.green },
});
