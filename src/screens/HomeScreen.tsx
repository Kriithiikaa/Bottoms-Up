import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import HomeFeed, { HomeFeedItem } from '../features/HomeFeed';
import SwipeableCard from '../features/SwipeableCard';
import { EVENTS, Event } from '../constants/Events';
import { saveEvent, removeSavedEvent, getSavedEvents, subscribeSavedEvents } from '../constants/storage';
import { formatEventDate, getDateBucket } from '../utils/date';

const planFilters = ['All', 'today', 'tomorrow', 'later'] as const;
type PlanFilter = (typeof planFilters)[number];
type ViewMode = 'Feed' | 'Cards';

type HomeScreenProps = {
  filterActive?: boolean;
  showSearch?: boolean;
  onHideSearch?: () => void;
  onPressProfile?: () => void;
  onViewChange?: (view: ViewMode) => void;
  onShareEvent?: (event: Event) => void;
  forceView?: ViewMode;
  planningGroup?: { id: string; name: string; code: string };
  onPlanEventSelected?: (event: Event) => void;
};

export default function HomeScreen({
  filterActive,
  showSearch = false,
  onHideSearch,
  onPressProfile,
  onViewChange,
  onShareEvent,
  forceView,
  planningGroup,
  onPlanEventSelected,
}: HomeScreenProps) {
  const [view, setView] = useState<ViewMode>('Feed');
  const [selectedPlanFilter, setSelectedPlanFilter] = useState<PlanFilter>('All');
  const [removedPlanIds, setRemovedPlanIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; key: number } | null>(null);
  const hideSearch = onHideSearch ?? (() => {});
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 1500);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    if (showSearch && view !== 'Feed') {
      setView('Feed');
      onViewChange?.('Feed');
    }
  }, [showSearch, view, onViewChange]);

  useEffect(() => {
    onViewChange?.(view);
  }, [view, onViewChange]);

  useEffect(() => {
    if (forceView && forceView !== view) {
      setView(forceView);
      onViewChange?.(forceView);
    }
  }, [forceView, view, onViewChange]);

  const removeEventFromPlan = useCallback((id?: string) => {
    if (!id) return;
    setRemovedPlanIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  // Helper to convert event.date to 'today' | 'tomorrow' | 'later'
  // map eventsStack into HomeFeed item shape
  const feedItems: HomeFeedItem[] = useMemo(
    () =>
      [...EVENTS].map((e) => ({
        id: e.id,
        title: e.title,
        subtitle: formatEventDate(e.date),
        location: e.location || 'Location TBD',
        image: e.image,
        when: getDateBucket(e.date),
        tags: e.category ? [e.category] : [],
        description: e.description,
        original: e,
      })),
    [],
  );

  const [filteredFeedItems, setFilteredFeedItems] = useState<HomeFeedItem[] | null>(null);
  const handleFilteredChange = useCallback((items: HomeFeedItem[]) => {
    setFilteredFeedItems(items);
  }, []);

  const buildFallbackEvent = (item: HomeFeedItem): Event => ({
    id: item.id,
    title: item.title,
    description: item.subtitle || 'Details coming soon',
    image: item.image || 'https://picsum.photos/600/400?blur=2',
    category: (item.tags && item.tags[0]) || 'general',
    location: item.location,
  });

  const cardsEvents: Event[] = useMemo(() => {
    const baseItems = filteredFeedItems && filteredFeedItems.length ? filteredFeedItems : feedItems;
    const filteredByWhen =
      selectedPlanFilter === 'All'
        ? baseItems
        : baseItems.filter((it) => (it.when || 'later') === selectedPlanFilter);
    const visible = filteredByWhen.filter((it) => !removedPlanIds.includes(it.id));
    return visible.map((it) => it.original || buildFallbackEvent(it));
  }, [filteredFeedItems, feedItems, removedPlanIds, selectedPlanFilter]);

  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;
    const unsubscribe = subscribeSavedEvents((list) => {
      if (mounted) setSavedIds(list.map((s) => s.id));
    });
    (async () => {
      try {
        const list = await getSavedEvents();
        if (!mounted) return;
        setSavedIds(list.map((s) => s.id));
      } catch (e) {
        // ignore
      }
    })();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const toggleSaveForEvent = async (ev: Event) => {
    if (!ev || !ev.id) return;
    const isSaved = savedIds.includes(ev.id);
    try {
      // eslint-disable-next-line no-console
      console.log('[HomeScreen] toggleSaveForEvent', ev.id, isSaved ? 'unsave' : 'save');
      if (isSaved) {
        await removeSavedEvent(ev.id);
      } else {
        await saveEvent({
          id: ev.id,
          title: ev.title,
          subtitle: formatEventDate(ev.date),
          location: ev.location,
          image: ev.image,
        });
      }
      // optimistically update local savedIds so Feed reflects heart state immediately
      setSavedIds((prev) => {
        if (isSaved) return prev.filter((id) => id !== ev.id);
        return prev.includes(ev.id) ? prev : [...prev, ev.id];
      });
    } catch (e) {
      // ignore
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Top segmented switch (fixed above feed) */}
      <View style={styles.switchWrap}>
        <View style={styles.switchRow}>
          <View style={styles.switchBg}>
            <TouchableOpacity
              style={[styles.switchBtn, styles.switchLeft, view === 'Feed' && styles.switchSelected]}
              onPress={() => { setView('Feed'); }}
              activeOpacity={0.85}
            >
              <Text style={[styles.switchText, view === 'Feed' && styles.switchTextSelected]}>For You</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.switchBtn, styles.switchRight, view === 'Cards' && styles.switchSelected]}
              onPress={() => { setView('Cards'); hideSearch(); }}
              activeOpacity={0.85}
            >
              <Text style={[styles.switchText, view === 'Cards' && styles.switchTextSelected]}>Plan</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={onPressProfile}
            activeOpacity={0.8}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=200&q=80' }}
              style={styles.profileAvatar}
            />
          </TouchableOpacity>
        </View>
      </View>
      {view === 'Feed' ? (
        // Render HomeFeed
        <HomeFeed
          events={feedItems}
          onFilteredChange={handleFilteredChange}
          filterActive={filterActive}
          showSearch={showSearch}
          onShareEvent={onShareEvent}
        />
      ) : (
        // Render cards view
        <>
          {/* Plan filter pills (match HomeFeed style) */}
          <View style={styles.planTagsWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.planTagsScroll}
            >
              {planFilters.map((flt) => {
                const active = selectedPlanFilter === flt;
                const label =
                  flt === 'today' ? 'Today' : flt === 'tomorrow' ? 'Tomorrow' : flt === 'later' ? 'Later' : 'All';
                return (
                  <TouchableOpacity
                    key={flt}
                    style={[styles.planPill, active && styles.planPillActive]}
                    onPress={() => setSelectedPlanFilter(flt)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.planPillText, active && styles.planPillTextActive]}>{label}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Swipeable Cards */}
          <View style={styles.planArea}>
            <View style={styles.swiperContainer}>
              {cardsEvents.length === 0 ? (
                <Text style={styles.noEventsText}>No events to show</Text>
              ) : (
                cardsEvents.map((event, index) => (
                  <SwipeableCard
                    key={event.id}
                    index={index}
                    total={cardsEvents.length}
                    event={event}
                    saved={savedIds.includes(event.id)}
                    onSwipeLeft={() => {
                      removeEventFromPlan(event.id);
                      setToast({ message: 'Skipped', key: Date.now() });
                    }}
                    onSwipeRight={() => {
                      toggleSaveForEvent(event);
                      removeEventFromPlan(event.id);
                      setToast({ message: 'Added', key: Date.now() });
                      if (planningGroup) {
                        onPlanEventSelected?.(event);
                      }
                    }}
                  />
                ))
              )}
            </View>
            {toast ? (
              <View style={styles.toastWrap} key={toast.key} pointerEvents="none">
                <Text style={styles.toastText}>{toast.message}</Text>
              </View>
            ) : null}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 10,
  },
  planTagsWrap: {
    paddingHorizontal: 12,
    paddingBottom: 8,
  },
  planTagsScroll: {
    paddingVertical: 8,
    justifyContent: 'space-between',
    flexDirection: 'row',
    gap: 10,
  },
  planPill: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#f1f3f5',
    minWidth: 70,
    alignItems: 'center',
  },
  planPillActive: {
    backgroundColor: '#ffb26b',
  },
  planPillText: {
    color: '#333',
    fontWeight: '600',
    fontSize: 14,
  },
  planPillTextActive: {
    color: '#8c3d00',
  },
  swiperContainer: { flex: 1, justifyContent: "center", alignItems: "center", position: 'relative' },
  noEventsText: {
    fontSize: 16,
    color: "#888",
    textAlign: "center",
    marginTop: 50,
  },
  switchWrap: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e3e3e7',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  profileAvatar: { width: '100%', height: '100%' },
  switchBg: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#f5f5f7',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: '#e3e3e7',
  },
  switchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  switchLeft: {
    marginRight: 6,
  },
  switchRight: {
    marginLeft: 6,
  },
  switchSelected: {
    backgroundColor: '#fff8f2',
    shadowColor: '#f59e42',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#ffd9b0',
  },
  switchText: {
    fontSize: 15,
    color: '#666',
    fontWeight: '600',
  },
  switchTextSelected: {
    color: '#8c3d00',
  },
  planArea: { flex: 1, position: 'relative', width: '100%' },
  toastWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 70,
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: 'rgba(17,24,39,0.92)',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 6,
  },
  toastText: { color: '#fff', fontWeight: '700' },
});
