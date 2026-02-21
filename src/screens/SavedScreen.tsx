import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import EventCard from '../components/EventCard';
import EventDetailsModal from '../features/EventDetailsModal';
import { EVENTS } from '../constants/Events';
import {
  getSavedEvents,
  getRsvpedEvents,
  SavedEvent,
  subscribeSavedEvents,
  subscribeRsvpedEvents,
  removeSavedEvent,
  removeRsvpedEvent,
} from '../constants/storage';
import { useSavedEvents } from '../context/SavedEventsContext';
import { formatEventDate, isSameCalendarDay } from '../utils/date';

type SavedScreenProps = {
  onShareEvent?: (event: SavedEvent) => void;
};

export default function SavedScreen({ onShareEvent }: SavedScreenProps) {
  const { savedEvents, rsvpedEvents, hydrate, removeEvent } = useSavedEvents();
  const [activeTab, setActiveTab] = useState<'saved' | 'rsvped'>('saved');
  const [selected, setSelected] = useState<SavedEvent | null>(null);
  const savedRef = useRef(savedEvents);
  const rsvpedRef = useRef(rsvpedEvents);

  useEffect(() => {
    savedRef.current = savedEvents;
  }, [savedEvents]);

  useEffect(() => {
    rsvpedRef.current = rsvpedEvents;
  }, [rsvpedEvents]);

  const buildCardData = (item: SavedEvent) => {
    const base = EVENTS.find((e) => e.id === item.id);
    const formattedDate = formatEventDate(base?.date);
    return {
      title: item.title || base?.title || 'Saved event',
      time: formattedDate,
      location: item.location || base?.location || 'Location TBD',
      tags: base?.category ? [base.category] : [],
      description: base?.description || 'Details coming soon',
      image: item.image || base?.image,
      category: base?.category,
    };
  };

  const todayCount = (activeTab === 'saved' ? savedEvents : rsvpedEvents).filter((item) => {
    const base = EVENTS.find((e) => e.id === item.id);
    return isSameCalendarDay(base?.date);
  }).length;

  const handleSwipeRemove = (item: SavedEvent) => {
    if (!item.id) return;
    if (activeTab === 'saved') {
      removeSavedEvent(item.id);
    } else {
      removeRsvpedEvent(item.id);
    }
    removeEvent(item.id);
    if (selected?.id === item.id) {
      setSelected(null);
    }
  };

  const selectedFull = useMemo(() => {
    if (!selected) return null;
    const event = EVENTS.find((e) => e.id === selected.id);
    const formattedDate = formatEventDate(event?.date);
    return {
      ...selected,
      title: selected.title || event?.title,
      subtitle: selected.subtitle || formattedDate,
      location: selected.location || event?.location,
      image: selected.image || event?.image,
      description: event?.description,
      tags: event?.category ? [event.category] : undefined,
    };
  }, [selected]);

  useEffect(() => {
    let mounted = true;

    const loadSaved = async () => {
      const [savedList, rsvpedList] = await Promise.all([getSavedEvents(), getRsvpedEvents()]);
      if (!mounted) return;
      hydrate(savedList, rsvpedList);
    };

    loadSaved();
    const unsubSaved = subscribeSavedEvents((list) => {
      if (mounted) hydrate(list, rsvpedRef.current);
    });
    const unsubRsvped = subscribeRsvpedEvents((list) => {
      if (mounted) hydrate(savedRef.current, list);
    });

    return () => {
      mounted = false;
      unsubSaved();
      unsubRsvped();
    };
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.tabWrap}>
        <View style={styles.tabBg}>
          <TouchableOpacity
            style={[styles.tabBtn, styles.tabLeft, activeTab === 'saved' && styles.tabBtnActive]}
            onPress={() => setActiveTab('saved')}
            activeOpacity={0.9}
          >
            <Text style={[styles.tabText, activeTab === 'saved' && styles.tabTextActive]}>Saved</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, styles.tabRight, activeTab === 'rsvped' && styles.tabBtnActive]}
            onPress={() => setActiveTab('rsvped')}
            activeOpacity={0.9}
          >
            <Text style={[styles.tabText, activeTab === 'rsvped' && styles.tabTextActive]}>RSVP'd</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={styles.header}>{activeTab === 'saved' ? 'Saved Events' : "RSVP'd Events"}</Text>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{rsvpedEvents.length}</Text>
          <Text style={styles.statLabel}>RSVPed</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{savedEvents.length}</Text>
          <Text style={styles.statLabel}>Saved</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{todayCount}</Text>
          <Text style={styles.statLabel}>Today</Text>
        </View>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          (activeTab === 'saved' ? savedEvents.length : rsvpedEvents.length) === 0 ? styles.emptyWrap : styles.cardsWrap
        }
      >
        {(activeTab === 'saved' ? savedEvents : rsvpedEvents).map((item) => {
          const card = buildCardData(item);
          return (
            <TouchableOpacity key={item.id} activeOpacity={0.9} onPress={() => setSelected(item)} style={styles.cardTouch}>
              <View style={styles.savedCard}>
                <Image
                  source={{ uri: card.image || 'https://picsum.photos/200/120' }}
                  style={styles.cardImage}
                />
                <View style={styles.cardTextWrap}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{card.title}</Text>
                    {activeTab === 'saved' ? <Text style={styles.cardHeart}>♥</Text> : null}
                  </View>
                  <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {card.time || 'Time TBD'}
                  </Text>
                  <Text style={styles.cardLocation} numberOfLines={1}>{card.location}</Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
        {(activeTab === 'saved' ? savedEvents.length : rsvpedEvents.length) === 0 ? (
          <Text style={styles.empty}>
            {activeTab === 'saved' ? 'No saved events yet.' : "No RSVP'd events yet."}
          </Text>
        ) : null}
      </ScrollView>
      <EventDetailsModal
        visible={!!selectedFull}
        onClose={() => setSelected(null)}
        id={selectedFull?.id}
        title={selectedFull?.title}
        subtitle={selectedFull?.subtitle}
        description={selectedFull?.description}
        location={selectedFull?.location}
        image={selectedFull?.image}
        tags={selectedFull?.tags}
        onShareToChat={(ev) => {
          if (!ev?.id) return;
          onShareEvent?.({
            id: ev.id,
            title: ev.title,
            subtitle: formatEventDate(ev.date),
            location: ev.location,
            image: ev.image,
            date: ev.date,
          });
        }}
        onRelatedSelect={(ev) => {
          setSelected({
            id: ev.id,
            title: ev.title,
            subtitle: formatEventDate(ev.date),
            location: ev.location,
            image: ev.image,
          });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 80, backgroundColor: '#f6f7f9' },
  tabWrap: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },
  tabBg: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f7',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: '#e3e3e7',
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  tabLeft: { marginRight: 6 },
  tabRight: { marginLeft: 6 },
  tabBtnActive: {
    backgroundColor: '#fff8f2',
    shadowColor: '#f59e42',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#ffd9b0',
  },
  tabText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#666',
  },
  tabTextActive: {
    color: '#8c3d00',
  },
  header: { fontSize: 20, fontWeight: '700', paddingHorizontal: 16, marginBottom: 8 },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 14,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#f5f5f7',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ececf0',
  },
  statNumber: { fontSize: 18, fontWeight: '700', color: '#1f1f24' },
  statLabel: { fontSize: 12, color: '#6d6f76', marginTop: 4 },
  empty: { textAlign: 'center', marginTop: 40, color: '#666' },
  emptyWrap: { flex: 1, justifyContent: 'center', paddingTop: 40 },
  cardsWrap: { paddingBottom: 80, paddingHorizontal: 14, gap: 14, alignItems: 'center' },
  cardTouch: { width: '92%', maxWidth: 440, alignSelf: 'center' },
  savedCard: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#ececf0',
  },
  cardImage: {
    width: 90,
    height: 90,
    borderRadius: 12,
    marginRight: 12,
  },
  cardTextWrap: { flex: 1, gap: 6 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: '#1f1f24' },
  cardHeart: { marginLeft: 8, fontSize: 18, color: '#ff8c42', fontWeight: '800' },
  cardSubtitle: { fontSize: 14, color: '#4a4c52' },
  cardLocation: { fontSize: 14, color: '#6d6f76' },
});
