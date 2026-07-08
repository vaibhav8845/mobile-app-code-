/**
 * Interviewaxis App
 * AI-driven mock interview preparation platform
 *
 * @format
 */

import React from 'react';
import {StatusBar, ActivityIndicator, View} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {QueryClientProvider} from '@tanstack/react-query';
import {Provider} from 'react-redux';
import {PersistGate} from 'redux-persist/integration/react';
import Toast from 'react-native-toast-message';
import AppNavigator from './src/navigation/AppNavigator';
import {queryClient} from './src/utils/queryClient';
import {store, persistor} from './src/store';

function App() {
  return (
    <Provider store={store}>
      <PersistGate 
        loading={
          <View style={{flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#FFFFFF'}}>
            <ActivityIndicator size="large" color="#6C5DD3" />
          </View>
        } 
        persistor={persistor}
      >
        <SafeAreaProvider>
          <QueryClientProvider client={queryClient}>
            <StatusBar 
              barStyle="dark-content" 
              backgroundColor="transparent"
              translucent={true}
            />
            <AppNavigator />
            <Toast />
          </QueryClientProvider>
        </SafeAreaProvider>
      </PersistGate>
    </Provider>
  );
}

export default App;
