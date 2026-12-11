// Suivi Mondial Relay d'une commande : dernière étape, historique dépliable, actualisation.
// Affiché dans Historique › Mes Achats / Mes Ventes et dans la conversation avec l'autre membre.
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { Order } from '../data/mock';
import { syncOrderTracking } from '../lib/tracking';
import { colors, radius } from '../theme';

export function TrackingPanel({ o }: { o: Order }) {
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const t = o.tracking;
  // Suivi pas encore chargé (ex. commande déjà livrée) : on le récupère une fois, sans notification.
  useEffect(() => {
    if (!o.tracking && o.trackingNumber) void syncOrderTracking(o, { notify: false });
  }, [o]);
  const refresh = async () => {
    setRefreshing(true);
    await syncOrderTracking(o);
    setRefreshing(false);
  };
  return (
    <View style={{ marginTop: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.cream, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="cube-outline" size={18} color={colors.red} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 14 }}>{t?.label || 'Suivi Mondial Relay'}</Text>
          <Text style={{ color: colors.grey, fontSize: 11 }}>
            N° {o.trackingNumber}{t?.events.length ? ` · ${t.events[t.events.length - 1].location ?? ''}` : ''}
          </Text>
        </View>
        <Pressable onPress={refresh} disabled={refreshing} hitSlop={8} accessibilityRole="button" accessibilityLabel="Actualiser le suivi">
          {refreshing ? <ActivityIndicator size="small" color={colors.red} /> : <Ionicons name="refresh" size={18} color={colors.dark} />}
        </Pressable>
      </View>
      {t && t.events.length > 1 && (
        <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }}>
          <Text style={{ color: colors.red, fontWeight: '700', fontSize: 12 }}>{open ? 'Masquer l’historique' : `Voir l’historique (${t.events.length} étapes)`}</Text>
        </Pressable>
      )}
      {open && t?.events.slice().reverse().map((e, i) => (
        <View key={`${e.label}-${i}`} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <Ionicons name={i === 0 ? 'ellipse' : 'ellipse-outline'} size={10} color={colors.red} style={{ marginTop: 4 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontWeight: i === 0 ? '800' : '400' }}>{e.label}</Text>
            <Text style={{ color: colors.grey, fontSize: 11 }}>{[e.at, e.location].filter(Boolean).join(' · ')}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}
