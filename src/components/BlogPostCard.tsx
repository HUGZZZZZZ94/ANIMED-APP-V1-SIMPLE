import { Text, View } from 'react-native';
import { Pressable } from './Pressable';
import { Ionicons } from '@expo/vector-icons';
import { Badge } from './ui';
import { PhotoStrip } from './PhotoPicker';
import { BlogPost, postDate } from '../lib/blog';
import { colors, radius } from '../theme';

// Un article de blog : titre, date, mention « Commande ANIMED », photos, texte.
export function BlogPostCard({ post, onDelete }: { post: BlogPost; onDelete?: () => void }) {
  return (
    <View style={{ padding: 14, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', fontSize: 16 }}>{post.title}</Text>
          <Text style={{ color: colors.grey, fontSize: 12 }}>{postDate(post.at)}</Text>
        </View>
        {onDelete && (
          <Pressable onPress={onDelete} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Supprimer ${post.title}`}>
            <Ionicons name="trash-outline" size={20} color={colors.red} />
          </Pressable>
        )}
      </View>
      {post.viaAnimed && <Badge label="COMMANDE ANIMED" tone="red" />}
      {post.photos.length > 0 && <PhotoStrip photos={post.photos} size={140} />}
      {post.text ? <Text style={{ lineHeight: 20 }}>{post.text}</Text> : null}
    </View>
  );
}
