/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useState } from 'react';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import HomeScreen from './src/screens/HomeScreen';
import BottomTabs from './src/components/BottomTabs';
import SavedScreen from './src/screens/SavedScreen';
import ChatScreen from './src/screens/ChatScreen';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AppContent />
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [screen, setScreen] = useState<'home' | 'saved' | 'chat'>('home');
  const [showSearch, setShowSearch] = useState(false);
  const [filterActive, setFilterActive] = useState(false);

  return (
    <View style={styles.container}>
      {screen === 'home' && (
        <HomeScreen
          filterActive={filterActive}
          showSearch={showSearch}
          onHideSearch={() => setShowSearch(false)}
        />
      )}
      {screen === 'saved' && <SavedScreen />}
      {screen === 'chat' && <ChatScreen />}

      <BottomTabs
        activeTab={screen}
        filterActive={filterActive}
        searchVisible={showSearch}
        onChangeSearchVisible={(visible) => {
          setShowSearch(visible);
          setScreen('home');
        }}
        onRequestFilter={() => {
          setScreen('home');
          setFilterActive((prev) => !prev);
        }}
        onPressHome={() => setScreen('home')}
        onPressSaved={() => { setScreen('saved'); setShowSearch(false); setFilterActive(false); }}
        onPressChat={() => { setScreen('chat'); setShowSearch(false); setFilterActive(false); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
