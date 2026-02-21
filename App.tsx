/**
 * Sample React Native App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useState } from 'react';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import SplashScreen from './src/screens/SplashScreen';
import HomeScreen from './src/screens/HomeScreen';
import BottomTabs from './src/components/BottomTabs';
import SavedScreen from './src/screens/SavedScreen';
import ChatScreen from './src/screens/ChatScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import AboutScreen from './src/screens/AboutScreen';
import { SavedEventsProvider } from './src/context/SavedEventsContext';
import { Event } from './src/constants/Events';

type PlanningGroup = { id: string; name: string; code: string };

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <SavedEventsProvider>
        <AppContent />
      </SavedEventsProvider>
    </SafeAreaProvider>
  );
}

function AppContent() {
  const [showSplash, setShowSplash] = useState(true);
  const [screen, setScreen] = useState<'home' | 'saved' | 'chat' | 'settings' | 'about'>('home');
  const [showSearch, setShowSearch] = useState(false);
  const [filterActive, setFilterActive] = useState(false);
  const [homeView, setHomeView] = useState<'Feed' | 'Cards'>('Feed');
  const [pendingShare, setPendingShare] = useState<Event | null>(null);
  const [planningGroup, setPlanningGroup] = useState<PlanningGroup | null>(null);
  const [pendingPlannedEvents, setPendingPlannedEvents] = useState<Array<{ groupId: string; event: Event }>>([]);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <View style={styles.container}>
      {screen === 'home' && (
        <HomeScreen
          filterActive={filterActive}
          showSearch={showSearch}
          onHideSearch={() => setShowSearch(false)}
          onPressProfile={() => setScreen('settings')}
          onViewChange={(v) => setHomeView(v)}
          forceView={planningGroup ? 'Cards' : undefined}
          planningGroup={planningGroup || undefined}
          onPlanEventSelected={(event) => {
            if (planningGroup) {
              setPendingPlannedEvents((prev) => [...prev, { groupId: planningGroup.id, event }]);
            }
          }}
          onShareEvent={(ev) => {
            setPendingShare(ev);
            setScreen('chat');
            setShowSearch(false);
            setFilterActive(false);
          }}
        />
      )}
      {screen === 'saved' && (
        <SavedScreen
          onShareEvent={(ev) => {
            setPendingShare({
              id: ev.id,
              title: ev.title,
              date: ev.subtitle,
              location: ev.location,
              image: ev.image,
            });
            setScreen('chat');
            setShowSearch(false);
            setFilterActive(false);
          }}
        />
      )}
      {screen === 'chat' && (
        <ChatScreen
          sharedEvent={pendingShare || undefined}
          onConsumeShare={() => setPendingShare(null)}
          plannedEvents={pendingPlannedEvents}
          onConsumePlannedEvents={() => setPendingPlannedEvents([])}
          onStartPlanning={(group) => {
            setPlanningGroup(group);
            setScreen('home');
            setHomeView('Cards');
            setShowSearch(false);
            setFilterActive(false);
          }}
        />
      )}
      {screen === 'settings' && (
        <SettingsScreen
          onClose={() => setScreen('home')}
          onOpenAbout={() => setScreen('about')}
        />
      )}
      {screen === 'about' && <AboutScreen onClose={() => setScreen('settings')} />}

      {screen !== 'settings' && screen !== 'about' && (
        <BottomTabs
          activeTab={screen === 'settings' ? 'home' : screen}
          homeView={homeView}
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
          onPressHome={() => {
            setScreen('home');
            setHomeView('Feed');
            setPlanningGroup(null);
            setShowSearch(false);
            setFilterActive(false);
          }}
          onPressSaved={() => { setScreen('saved'); setShowSearch(false); setFilterActive(false); }}
          onPressChat={() => { setScreen('chat'); setShowSearch(false); setFilterActive(false); }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
