// Photos d'une annonce (Vendre, Modifier l'annonce) : grille qu'on trie à la main.
// Maintenir le doigt sur une photo, puis la faire glisser à sa place ; la première est la photo principale.
// Geste natif (react-native-gesture-handler, inclus dans Expo Go) : il s'active après un appui long,
// ce qui laisse la page défiler normalement quand on balaie sans attendre.
// Lecteurs d'écran : actions « Déplacer avant / après » et « Photo principale » sur chaque photo.
import { useEffect, useRef, useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { Animated, LayoutAnimation, Text, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Pressable } from './Pressable';
import { pickPhotos, PicView } from './PhotoPicker';
import { RequiredHint, useRequiredField } from './FormValidation';
import { tapHaptic } from '../lib/haptics';
import type { Pic } from '../lib/commissions';
import { colors, radius } from '../theme';

export const MAX_LISTING_PHOTOS = 20;
const GAP = 8;

const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

// `onDragChange` : prévient l'écran pendant un glisser (pour bloquer son défilement).
export function ListingPhotos({ photos, onChange, onDragChange }: { photos: Pic[]; onChange: (p: Pic[]) => void; onDragChange?: (dragging: boolean) => void }) {
  const { ref, error } = useRequiredField('Photos*', photos.length === 0);
  return (
    <View ref={ref}>
      <Text style={{ fontWeight: '800', fontSize: 18, color: error ? colors.red : colors.dark }}>Photos* ({photos.length}/{MAX_LISTING_PHOTOS})</Text>
      {photos.length === 0 ? (
        <Pressable
          onPress={async () => onChange(await pickPhotos(MAX_LISTING_PHOTOS))}
          accessibilityRole="button"
          accessibilityLabel="Ajouter des photos de l’article"
          style={({ pressed }) => ({ height: 130, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.red, alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 8, backgroundColor: pressed ? colors.white : 'transparent' })}
        >
          <Ionicons name="camera-outline" size={30} color={colors.red} />
          <Text style={{ color: colors.red, fontWeight: '800' }}>+ Ajouter des photos</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>Jusqu’à {MAX_LISTING_PHOTOS} photos · la première sera la principale</Text>
        </Pressable>
      ) : (
        <View style={{ marginTop: 8 }}>
          <SortablePhotoGrid photos={photos} onChange={onChange} onDragChange={onDragChange} />
          <Text style={{ color: colors.grey, fontSize: 12, marginTop: 8 }}>
            Maintiens une photo puis fais-la glisser pour changer l’ordre. La première est la photo principale.
          </Text>
        </View>
      )}
      <RequiredHint show={error} />
    </View>
  );
}

type Drag = { from: number; to: number };

function SortablePhotoGrid({ photos, onChange, onDragChange }: { photos: Pic[]; onChange: (p: Pic[]) => void; onDragChange?: (dragging: boolean) => void }) {
  const [width, setWidth] = useState(0);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [pan] = useState(() => new Animated.ValueXY());
  // Dernières valeurs, lues par les callbacks du geste (qui ne sont pas recréés à chaque affichage).
  const live = useRef({ drag: null as Drag | null, cell: 0, cols: 3, count: 0, photos, onChange, onDragChange });

  const cols = width >= 520 ? 5 : 3;
  const cell = width ? (width - GAP * (cols - 1)) / cols : 0;
  const canAdd = photos.length < MAX_LISTING_PHOTOS;
  const rows = Math.ceil((photos.length + (canAdd ? 1 : 0)) / cols);
  useEffect(() => { Object.assign(live.current, { cell, cols, count: photos.length, photos, onChange, onDragChange }); });

  const pos = (i: number) => ({ left: (i % cols) * (cell + GAP), top: Math.floor(i / cols) * (cell + GAP) });
  const setDragState = (d: Drag | null) => { live.current.drag = d; setDrag(d); };

  // Appui long réussi : la photo se soulève et la page arrête de défiler.
  const startDrag = (i: number) => {
    tapHaptic();
    pan.setValue({ x: 0, y: 0 });
    setDragState({ from: i, to: i });
    live.current.onDragChange?.(true);
  };
  // Le doigt bouge : la photo suit, et la case visée est celle sous son centre.
  const moveDrag = (dx: number, dy: number) => {
    const { drag: d, cell: c, cols: n, count } = live.current;
    if (!d) return;
    pan.setValue({ x: dx, y: dy });
    const col = Math.min(n - 1, Math.max(0, Math.floor(((d.from % n) * (c + GAP) + dx + c / 2) / (c + GAP))));
    const row = Math.max(0, Math.floor((Math.floor(d.from / n) * (c + GAP) + dy + c / 2) / (c + GAP)));
    const to = Math.min(count - 1, row * n + col);
    if (to !== d.to) {
      LayoutAnimation.configureNext(LayoutAnimation.create(160, 'easeInEaseOut', 'opacity'));
      tapHaptic();
      setDragState({ from: d.from, to });
    }
  };
  // Doigt levé : la photo prend sa nouvelle place.
  const endDrag = () => {
    const { drag: d, photos: list, onChange: change, onDragChange: notify } = live.current;
    if (!d) return;
    if (d.from !== d.to) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      change(move(list, d.from, d.to));
    }
    pan.setValue({ x: 0, y: 0 });
    setDragState(null);
    notify?.(false);
  };

  // Ordre affiché pendant le glisser : les autres photos se décalent pour faire de la place.
  const order = drag ? move(photos.map((_, i) => i), drag.from, drag.to) : photos.map((_, i) => i);
  const reorder = (i: number, to: number) => {
    if (to < 0 || to >= photos.length || to === i) return;
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    onChange(move(photos, i, to));
  };

  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: width ? rows * cell + (rows - 1) * GAP : 100, width: '100%' }}>
      {width > 0 && photos.map((p, i) => {
        const dragging = drag?.from === i;
        const slot = order.indexOf(i);
        return (
          <SortableTile
            key={`${p.uri ?? p.tone}-${i}`}
            pic={p}
            index={i}
            total={photos.length}
            size={cell}
            position={pos(dragging ? i : slot)}
            isCover={slot === 0}
            dragging={dragging}
            anyDragging={!!drag}
            pan={pan}
            onStart={startDrag}
            onMove={moveDrag}
            onEnd={endDrag}
            onRemove={() => { LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut); onChange(photos.filter((_, j) => j !== i)); }}
            onReorder={(to) => reorder(i, to)}
          />
        );
      })}
      {width > 0 && canAdd && (
        <Pressable
          onPress={async () => onChange([...photos, ...(await pickPhotos(MAX_LISTING_PHOTOS - photos.length))])}
          accessibilityRole="button"
          accessibilityLabel="Ajouter des photos"
          style={{ position: 'absolute', ...pos(photos.length), width: cell, height: cell, borderRadius: radius.sm, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.red, alignItems: 'center', justifyContent: 'center', gap: 2 }}
        >
          <Ionicons name="add" size={28} color={colors.red} />
          <Text style={{ color: colors.red, fontSize: 12, fontWeight: '700' }}>Ajouter</Text>
        </Pressable>
      )}
    </View>
  );
}

// Une photo de la grille, avec son propre geste : appui long (250 ms) puis glisser.
function SortableTile({ pic, index, total, size, position, isCover, dragging, anyDragging, pan, onStart, onMove, onEnd, onRemove, onReorder }: {
  pic: Pic; index: number; total: number; size: number; position: { left: number; top: number };
  isCover: boolean; dragging: boolean; anyDragging: boolean; pan: Animated.ValueXY;
  onStart: (i: number) => void; onMove: (dx: number, dy: number) => void; onEnd: () => void;
  onRemove: () => void; onReorder: (to: number) => void;
}) {
  const gesture = usePanGesture({
    activateAfterLongPress: 250,
    runOnJS: true, // callbacks sur le fil JS : pas besoin de worklets
    disableReanimated: true,
    onActivate: () => onStart(index),
    onUpdate: (e) => onMove(e.translationX, e.translationY),
    onFinalize: () => onEnd(),
  });
  const n = index + 1;
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessible
        // Web : pas de rôle bouton (il contient déjà le bouton « Retirer », un bouton ne peut pas en contenir un autre).
        accessibilityRole={Platform.OS === 'web' ? undefined : 'button'}
        accessibilityLabel={`Photo ${n} sur ${total}${isCover ? ', photo principale' : ''}. Maintiens puis fais glisser pour la déplacer.`}
        accessibilityActions={[
          ...(index > 0 ? [{ name: 'cover', label: 'En faire la photo principale' }, { name: 'before', label: 'Déplacer avant' }] : []),
          ...(index < total - 1 ? [{ name: 'after', label: 'Déplacer après' }] : []),
        ]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'cover') onReorder(0);
          if (e.nativeEvent.actionName === 'before') onReorder(index - 1);
          if (e.nativeEvent.actionName === 'after') onReorder(index + 1);
        }}
        style={{
          position: 'absolute', ...position, width: size, height: size, zIndex: dragging ? 10 : 1,
          transform: dragging ? [...pan.getTranslateTransform(), { scale: 1.08 }] : [],
          shadowColor: '#000', shadowOpacity: dragging ? 0.25 : 0, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: dragging ? 8 : 0,
        }}
      >
        <PicView pic={pic} size={size} />
        {/* Étiquette sur la photo qui sera principale (celle qui occupe la 1re case) */}
        {isCover && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 6, bottom: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: colors.dark }}>
            <Text style={{ color: colors.white, fontSize: 11, fontWeight: '700' }}>Principale</Text>
          </View>
        )}
        {!anyDragging && (
          <Pressable
            onPress={onRemove}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Retirer la photo ${n}`}
            style={{ position: 'absolute', top: 4, right: 4, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12 }}
          >
            <Ionicons name="close-circle" size={22} color={colors.dark} />
          </Pressable>
        )}
      </Animated.View>
    </GestureDetector>
  );
}
