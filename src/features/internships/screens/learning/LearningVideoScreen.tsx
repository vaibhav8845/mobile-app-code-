import React, { useState } from 'react';
import { ActivityIndicator, StatusBar, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { InternScreenHeader } from '../../components/layout';
import { InternButton } from '../../components/ui';
import { useInternUIStore } from '../../store/ui.store';
import { internUserService } from '../../services/api/user.service';
import {
  INTERN_FONT_SIZE,
  INTERN_FONT_WEIGHT,
  INTERN_RADIUS,
  INTERN_SEMANTIC,
  INTERN_SHADOW,
  INTERN_SPACING,
} from '../../constants/ui.constants';
import type { InternAppScreenProps } from '../../navigation/types';

type Props = InternAppScreenProps<'InternLearningVideo'>;

export default function LearningVideoScreen({ navigation, route }: Props) {
  const { courseId, courseTitle, provider, category, lessonTitle, videoUrl } = route.params;
  const addToast = useInternUIStore(state => state.addToast);
  const [issuing, setIssuing] = useState(false);
  const [loadingVideo, setLoadingVideo] = useState(true);

  const handleIssueCertificate = async () => {
    setIssuing(true);
    try {
      await internUserService.issueLearningCertificate(courseId);
      addToast('Certificate issued successfully.', 'success');
    } catch (error: any) {
      addToast(error?.message ?? 'Could not issue certificate.', 'error');
    } finally {
      setIssuing(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <InternScreenHeader
        title={courseTitle}
        subtitle={`${lessonTitle}${provider ? ` | ${provider}` : ''}`}
        leftAction={{ icon: 'chevron-back', label: 'Back', onPress: () => navigation.goBack() }}
      />
      <View style={styles.metaCard}>
        <View style={styles.metaCopy}>
          <Text style={styles.metaTitle}>{lessonTitle}</Text>
          <Text style={styles.metaSubtitle}>{category ?? 'Learning path'}</Text>
        </View>
        <InternButton
          title="Get Certificate"
          onPress={handleIssueCertificate}
          isLoading={issuing}
          size="sm"
          variant="secondary"
        />
      </View>
      <View style={styles.playerWrap}>
        {loadingVideo ? (
          <View style={styles.loaderOverlay}>
            <ActivityIndicator color={INTERN_SEMANTIC.primary} />
            <Text style={styles.loaderText}>Opening learning video...</Text>
          </View>
        ) : null}
        <WebView
          source={{ uri: videoUrl }}
          onLoadEnd={() => setLoadingVideo(false)}
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          style={styles.webview}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: INTERN_SEMANTIC.background },
  metaCard: {
    margin: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.sm,
    backgroundColor: INTERN_SEMANTIC.surface,
    borderRadius: INTERN_RADIUS.lg,
    padding: INTERN_SPACING.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: INTERN_SPACING.base,
    ...INTERN_SHADOW.sm,
  },
  metaCopy: { flex: 1 },
  metaTitle: {
    fontSize: INTERN_FONT_SIZE.base,
    fontWeight: INTERN_FONT_WEIGHT.bold,
    color: INTERN_SEMANTIC.textPrimary,
  },
  metaSubtitle: {
    marginTop: 4,
    fontSize: INTERN_FONT_SIZE.xs,
    color: INTERN_SEMANTIC.textTertiary,
  },
  playerWrap: {
    flex: 1,
    marginHorizontal: INTERN_SPACING.base,
    marginBottom: INTERN_SPACING.base,
    borderRadius: INTERN_RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: '#000',
    ...INTERN_SHADOW.sm,
  },
  webview: { flex: 1, backgroundColor: '#000' },
  loaderOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.72)',
    gap: INTERN_SPACING.sm,
  },
  loaderText: {
    fontSize: INTERN_FONT_SIZE.sm,
    color: '#fff',
    fontWeight: INTERN_FONT_WEIGHT.medium,
  },
});
