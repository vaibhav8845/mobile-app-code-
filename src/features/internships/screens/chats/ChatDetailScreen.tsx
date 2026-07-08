import React, { useEffect, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { internChatService } from '../../services/api/chat.service';
import { InternPageLoader } from '../../components/layout';
import { useInternAuthStore } from '../../store/auth.store';
import { useInternUIStore } from '../../store/ui.store';
import {
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternMessage } from '../../types/chat.types';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternChatDetail'>;

export default function ChatDetailScreen({ route }: Props) {
  const { chatId, companyName } = route.params;
  const user = useInternAuthStore(state => state.user);
  const addToast = useInternUIStore(state => state.addToast);
  const [messages, setMessages] = useState<InternMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    internChatService.getChatMessages(chatId, 1, 100)
      .then(response => setMessages((response as any)?.data ?? []))
      .catch(() => setMessages([]))
      .finally(() => setLoading(false));
  }, [chatId]);

  const sendMessage = async () => {
    const content = draft.trim();
    if (!content) return;

    setSending(true);
    try {
      const response = await internChatService.sendMessage({ chatId, content });
      const message = (response as any)?.data ?? response;
      setMessages(prev => [...prev, message]);
      setDraft('');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <Text style={styles.title}>{companyName}</Text>
        <Text style={styles.subtitle}>Candidate conversation</Text>
      </View>

      {loading ? (
        <InternPageLoader
          title="Loading conversation"
          subtitle="Syncing your candidate chat and recent messages."
        />
      ) : (
        <FlatList
          data={messages}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.messagesList}
          renderItem={({ item }) => {
            const isMine = item.senderId === user?.id;
            return (
              <View style={[styles.messageRow, isMine ? styles.mineRow : styles.otherRow]}>
                <View style={[styles.bubble, isMine ? styles.mineBubble : styles.otherBubble]}>
                  <Text style={[styles.messageText, isMine && styles.mineText]}>{item.content}</Text>
                  <Text style={[styles.messageTime, isMine && styles.mineTime]}>
                    {new Date(item.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={(
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>No messages yet. Start the conversation below.</Text>
            </View>
          )}
        />
      )}

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          placeholder="Type your message..."
          placeholderTextColor={INTERN_SEMANTIC.textTertiary}
          value={draft}
          onChangeText={setDraft}
          multiline
        />
        <TouchableOpacity
          style={[styles.sendButton, (!draft.trim() || sending) && styles.sendButtonDisabled]}
          onPress={sendMessage}
          disabled={!draft.trim() || sending}>
          <Ionicons name="send" size={16} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  header: {
    backgroundColor: INTERN_SEMANTIC.surface,
    paddingHorizontal: INTERN_SPACING.base,
    paddingVertical: INTERN_SPACING.base,
    borderBottomWidth: 1,
    borderBottomColor: INTERN_SEMANTIC.border,
    ...INTERN_SHADOW.sm,
  },
  title: { fontSize: INTERN_FONT_SIZE.lg, fontWeight: INTERN_FONT_WEIGHT.bold, color: INTERN_SEMANTIC.textPrimary },
  subtitle: { marginTop: 4, fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textTertiary },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  messagesList: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING.lg },
  messageRow: { marginBottom: INTERN_SPACING.sm, flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  otherRow: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '82%',
    borderRadius: INTERN_RADIUS.lg,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.sm,
  },
  mineBubble: { backgroundColor: INTERN_SEMANTIC.primary, borderBottomRightRadius: 6 },
  otherBubble: { backgroundColor: INTERN_SEMANTIC.surface, borderBottomLeftRadius: 6, ...INTERN_SHADOW.sm },
  messageText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textPrimary, lineHeight: INTERN_FONT_SIZE.sm * 1.45 },
  mineText: { color: '#fff' },
  messageTime: { marginTop: 4, fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary },
  mineTime: { color: 'rgba(255,255,255,0.78)' },
  emptyWrap: { paddingVertical: INTERN_SPACING['2xl'], alignItems: 'center' },
  emptyText: { fontSize: INTERN_FONT_SIZE.sm, color: INTERN_SEMANTIC.textSecondary, textAlign: 'center' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: INTERN_SPACING.sm,
    padding: INTERN_SPACING.base,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderTopWidth: 1,
    borderTopColor: INTERN_SEMANTIC.border,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderWidth: 1,
    borderColor: INTERN_SEMANTIC.border,
    borderRadius: INTERN_RADIUS.lg,
    paddingHorizontal: INTERN_SPACING.md,
    paddingVertical: INTERN_SPACING.sm,
    fontSize: INTERN_FONT_SIZE.sm,
    color: INTERN_SEMANTIC.textPrimary,
    backgroundColor: INTERN_SEMANTIC.background,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: INTERN_SEMANTIC.primary,
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});
