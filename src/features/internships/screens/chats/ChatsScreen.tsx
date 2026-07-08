import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internChatService } from '../../services/api/chat.service';
import { InternEmptyState, InternSkeletonOpportunityCard } from '../../components/ui';
import { InternScreenHeader } from '../../components/layout';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternChat } from '../../types/chat.types';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternChats'>;

export default function ChatsScreen({ navigation }: Props) {
  const [chats, setChats] = useState<InternChat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchChats = useCallback(async () => {
    try {
      const response = await internChatService.getChats(1, 50);
      setChats((response as any)?.data ?? []);
    } catch {
      setChats([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="Messages"
        subtitle="Stay in touch with hiring teams, mentors, and support"
      />

      {loading ? (
        <FlatList
          data={[1, 2, 3]}
          keyExtractor={item => String(item)}
          contentContainerStyle={styles.list}
          renderItem={() => <InternSkeletonOpportunityCard />}
        />
      ) : (
        <FlatList
          data={chats}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => {
              setRefreshing(true);
              fetchChats();
            }} tintColor={INTERN_SEMANTIC.primary} />
          }
          ListEmptyComponent={(
            <InternEmptyState
              icon="chatbubble-ellipses-outline"
              title="No conversations yet"
              description="When companies or support teams start a conversation, it will appear here."
            />
          )}
          renderItem={({ item }) => {
            const participantUsers = Array.isArray((item as any)?.participants)
              ? (item as any).participants.map((participant: any) => participant?.user).filter(Boolean)
              : [];
            const fallbackParticipant = participantUsers[0];
            const companyName =
              (item as any)?.companyName ??
              (item as any)?.name ??
              fallbackParticipant?.organizationName ??
              fallbackParticipant?.displayName ??
              'Conversation';
            const previewMessage = typeof (item as any)?.lastMessage === 'string'
              ? (item as any).lastMessage
              : (item as any)?.lastMessage?.content;
            return (
              <TouchableOpacity
                style={styles.card}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('InternChatDetail', { chatId: item.id, companyName })}>
                <View style={styles.iconWrap}>
                  <Ionicons name="chatbubble-ellipses-outline" size={18} color={INTERN_SEMANTIC.primary} />
                </View>
                <View style={styles.textWrap}>
                  <Text style={styles.title} numberOfLines={1}>{companyName}</Text>
                  <Text style={styles.message} numberOfLines={2}>
                    {previewMessage ?? 'Open this thread to view messages'}
                  </Text>
                </View>
                <View style={styles.metaWrap}>
                  {item.unreadCount ? <View style={styles.unreadBadge}><Text style={styles.unreadText}>{item.unreadCount}</Text></View> : null}
                  <Ionicons name="chevron-forward" size={16} color={INTERN_SEMANTIC.textTertiary} />
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.md,
    gap: INTERN_SPACING.sm,
    ...INTERN_SHADOW.sm,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: INTERN_COLORS.navy[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: { flex: 1 },
  title: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary },
  message: { marginTop: 3, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, lineHeight: INTERN_FONT_SIZE.sm * 1.45 },
  metaWrap: { alignItems: 'flex-end', gap: INTERN_SPACING.sm },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_SEMANTIC.primary,
    paddingHorizontal: 6,
  },
  unreadText: { color: '#fff', fontSize: INTERN_FONT_SIZE.xs, fontWeight: INTERN_FONT_WEIGHT.bold },
});
