import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { INTERN_UI } from '../../constants/ui.constants';

interface Props { children: React.ReactNode }
interface State { hasError: boolean; error: Error | null }

class InternErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[InternErrorBoundary]', error, errorInfo);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <View style={{
          flex: 1, justifyContent: 'center', alignItems: 'center',
          paddingHorizontal: INTERN_UI.SPACING.LARGE,
          backgroundColor: INTERN_UI.COLORS.BACKGROUND,
        }}>
          <Text style={{
            fontSize: INTERN_UI.FONT.SIZE.LARGE, fontWeight: 'bold',
            color: INTERN_UI.COLORS.ERROR, marginBottom: INTERN_UI.SPACING.MEDIUM,
          }}>
            Oops! Something went wrong
          </Text>
          <Text style={{
            fontSize: INTERN_UI.FONT.SIZE.SMALL, color: INTERN_UI.COLORS.TEXT_SECONDARY,
            marginBottom: INTERN_UI.SPACING.LARGE, textAlign: 'center',
          }}>
            {this.state.error?.message || 'An unexpected error occurred'}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false, error: null })}
            style={{
              backgroundColor: INTERN_UI.COLORS.PRIMARY,
              paddingHorizontal: INTERN_UI.SPACING.LARGE,
              paddingVertical: INTERN_UI.SPACING.MEDIUM,
              borderRadius: INTERN_UI.BORDER_RADIUS.LARGE,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: 'bold' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

export default InternErrorBoundary;
