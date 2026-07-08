import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as DocumentPicker from '@react-native-documents/picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { InternScreenHeader } from '../../components/layout';
import { internResumesService } from '../../services/api/resumes.service';
import { internUploadService } from '../../services/api/upload.service';
import { useInternUIStore } from '../../store/ui.store';
import { InternButton, InternEmptyState } from '../../components/ui';
import {
  INTERN_COLORS,
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternResumeUpload'>;

export default function ResumeUploadScreen({ navigation }: Props) {
  const addToast = useInternUIStore(state => state.addToast);
  const [resumes, setResumes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [settingDefault, setSettingDefault] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const fetchResumes = useCallback(async () => {
    try {
      const res = await internResumesService.getMyResumes(1, 50);
      setResumes((res as any)?.data ?? []);
    } catch {
      setResumes([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchResumes();
  };

  const setDefault = async (id: string) => {
    setSettingDefault(id);
    try {
      await internResumesService.setDefaultResume(id);
      setResumes(prev => prev.map(item => ({ ...item, isDefault: item.id === id })));
      addToast('Default resume updated.', 'success');
    } catch {
      addToast('Could not set default resume.', 'error');
    } finally {
      setSettingDefault(null);
    }
  };

  const deleteResume = async (id: string) => {
    try {
      await internResumesService.deleteResume(id);
      setResumes(prev => prev.filter(item => item.id !== id));
      addToast('Resume deleted successfully.', 'success');
    } catch {
      addToast('Could not delete resume.', 'error');
    }
  };

  const uploadResume = async () => {
    try {
      const result = await DocumentPicker.pick({
        type: [DocumentPicker.types.pdf, DocumentPicker.types.doc, DocumentPicker.types.docx],
        copyTo: 'cachesDirectory',
      });

      const file = result?.[0];
      if (!file?.uri || !file?.name) return;

      setUploading(true);
      await internUploadService.uploadResume(
        file.uri,
        file.name,
        file.type || 'application/pdf',
      );
      await fetchResumes();
      addToast('Resume uploaded successfully.', 'success');
    } catch (error: any) {
      if (error?.code !== 'DOCUMENT_PICKER_CANCELED') {
        addToast('Could not upload resume.', 'error');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title="My Resume"
        subtitle={`${resumes.length} uploaded resume${resumes.length === 1 ? '' : 's'}`}
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <FlatList
        data={resumes}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={INTERN_SEMANTIC.primary} />
        }
        ListEmptyComponent={
          loading ? null : (
            <InternEmptyState
              icon="document-outline"
              title="No resumes yet"
              description="Upload your resume to apply for internships faster"
            />
          )
        }
        ListHeaderComponent={
          loading ? (
            <View style={styles.loader}>
              <ActivityIndicator color={INTERN_SEMANTIC.primary} />
            </View>
          ) : null
        }
        ListFooterComponent={
          <InternButton
            title={uploading ? 'Uploading...' : 'Upload New Resume'}
            onPress={uploadResume}
            variant="primary"
            size="lg"
            isLoading={uploading}
            disabled={uploading}
            fullWidth
            style={styles.uploadButton}
          />
        }
        renderItem={({ item }) => (
          <View style={[styles.card, item.isDefault && styles.cardDefault]}>
            <View style={styles.cardRow}>
              <View style={styles.fileIcon}>
                <Ionicons name="document-text" size={28} color={INTERN_SEMANTIC.primary} />
              </View>
              <View style={styles.fileText}>
                <View style={styles.fileTitleRow}>
                  <Text style={styles.fileName} numberOfLines={1}>{item.name ?? item.fileName ?? 'Resume'}</Text>
                  {item.isDefault && (
                    <View style={styles.defaultBadge}>
                      <Text style={styles.defaultBadgeText}>Default</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.fileMeta}>
                  {item.fileSize ? `${(item.fileSize / 1024).toFixed(0)} KB | ` : ''}
                  {item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}
                </Text>
              </View>
            </View>

            <View style={styles.actions}>
              {!item.isDefault && (
                <TouchableOpacity style={styles.actionBtn} onPress={() => setDefault(item.id)} disabled={settingDefault === item.id}>
                  {settingDefault === item.id ? (
                    <ActivityIndicator size="small" color={INTERN_SEMANTIC.primary} />
                  ) : (
                    <>
                      <Ionicons name="star-outline" size={16} color={INTERN_SEMANTIC.primary} />
                      <Text style={styles.actionBtnText}>Set Default</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.actionBtn, styles.actionBtnDanger]} onPress={() => deleteResume(item.id)}>
                <Ionicons name="trash-outline" size={16} color={INTERN_SEMANTIC.error} />
                <Text style={[styles.actionBtnText, styles.dangerText]}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  list: { padding: INTERN_SPACING.base, paddingBottom: INTERN_SPACING['3xl'] },
  loader: { padding: INTERN_SPACING.xl, alignItems: 'center' },
  uploadButton: { marginTop: INTERN_SPACING.md },
  card: { backgroundColor: INTERN_SEMANTIC.surface, borderRadius: INTERN_RADIUS.lg, padding: INTERN_SPACING.base, marginBottom: INTERN_SPACING.md, ...INTERN_SHADOW.sm },
  cardDefault: { borderWidth: 1.5, borderColor: INTERN_SEMANTIC.primary },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.md, marginBottom: INTERN_SPACING.md },
  fileIcon: { width: 52, height: 52, borderRadius: INTERN_RADIUS.md, backgroundColor: INTERN_COLORS.navy[50], alignItems: 'center', justifyContent: 'center' },
  fileText: { flex: 1 },
  fileTitleRow: { flexDirection: 'row', alignItems: 'center', gap: INTERN_SPACING.sm },
  fileName: { fontSize: INTERN_FONT_SIZE.base, fontWeight: INTERN_FONT_WEIGHT.semibold, color: INTERN_SEMANTIC.textPrimary, flex: 1 },
  defaultBadge: { backgroundColor: INTERN_SEMANTIC.primary, borderRadius: INTERN_RADIUS.full, paddingHorizontal: INTERN_SPACING.sm, paddingVertical: 2 },
  defaultBadgeText: { fontSize: INTERN_FONT_SIZE.xs, color: '#fff', fontWeight: INTERN_FONT_WEIGHT.semibold },
  fileMeta: { fontSize: INTERN_FONT_SIZE.xs, color: INTERN_SEMANTIC.textTertiary, marginTop: 3 },
  actions: { flexDirection: 'row', gap: INTERN_SPACING.sm },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: INTERN_SPACING.sm, backgroundColor: INTERN_COLORS.navy[50], borderRadius: INTERN_RADIUS.md },
  actionBtnDanger: { backgroundColor: INTERN_COLORS.crimson[50] },
  actionBtnText: { fontSize: INTERN_FONT_SIZE.sm, fontWeight: INTERN_FONT_WEIGHT.medium, color: INTERN_SEMANTIC.primary },
  dangerText: { color: INTERN_SEMANTIC.error },
});
