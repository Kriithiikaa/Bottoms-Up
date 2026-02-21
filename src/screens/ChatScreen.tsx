import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ChatInput from '../groups/ChatInput';
import GroupCard from '../groups/GroupCard';
import MessageBubble, { ChatMessage } from '../groups/MessageBubble';
import { formatEventDate } from '../utils/date';

type SharedEvent = {
  id?: string;
  title?: string;
  subtitle?: string;
  date?: string;
  location?: string;
  description?: string;
};

type Group = {
  id: string;
  name: string;
  code: string;
};

type Contact = {
  id: string;
  name: string;
  handle: string;
};

const INITIAL_MESSAGES: Record<string, ChatMessage[]> = {};
const DEFAULT_GROUPS: Group[] = [
  { id: 'g-demo-1', name: 'Campus Crew', code: 'CREW1' },
  { id: 'g-demo-2', name: 'Study Buddies', code: 'STUDY' },
  { id: 'g-demo-3', name: 'Weekend Plans', code: 'WKEND' },
];

const DEFAULT_GROUP_MESSAGES: Record<string, ChatMessage[]> = {
  'g-demo-1': [
    { id: 'g-demo-1-1', sender: 'Maya', text: 'Meet at the quad?', timestamp: '9:00 AM', fromMe: false },
  ],
  'g-demo-2': [
    { id: 'g-demo-2-1', sender: 'Alex', text: 'Bio study sesh at 7?', timestamp: '8:45 AM', fromMe: false },
  ],
  'g-demo-3': [
    { id: 'g-demo-3-1', sender: 'Chris', text: 'Brunch Sunday?', timestamp: 'Yesterday', fromMe: false },
  ],
};

const DEFAULT_CONTACTS: Contact[] = [
  { id: 'c-1', name: 'Ava Patel', handle: '@ava' },
  { id: 'c-2', name: 'Leo Martinez', handle: '@leo' },
  { id: 'c-3', name: 'Sam Chen', handle: '@sam' },
];

const DEFAULT_DM_MESSAGES: Record<string, ChatMessage[]> = {
  'c-1': [
    { id: 'c-1-1', sender: 'Ava', text: 'Heading to the art show?', timestamp: '8:10 AM', fromMe: false },
  ],
  'c-2': [
    { id: 'c-2-1', sender: 'Leo', text: 'Let’s grab coffee later.', timestamp: 'Yesterday', fromMe: false },
  ],
  'c-3': [
    { id: 'c-3-1', sender: 'Sam', text: 'Can you share event details?', timestamp: 'Mon', fromMe: false },
  ],
};

type ChatScreenProps = {
  sharedEvent?: SharedEvent;
  onConsumeShare?: () => void;
  plannedEvents?: { groupId: string; event: SharedEvent }[];
  onConsumePlannedEvents?: () => void;
  onStartPlanning?: (group: Group) => void;
};

export default function ChatScreen({ sharedEvent, onConsumeShare, plannedEvents, onConsumePlannedEvents, onStartPlanning }: ChatScreenProps) {
  const [groups, setGroups] = useState<Group[]>(DEFAULT_GROUPS);
  const [joinCode, setJoinCode] = useState('');
  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  const [messagesByGroup, setMessagesByGroup] = useState<Record<string, ChatMessage[]>>({
    ...INITIAL_MESSAGES,
    ...DEFAULT_GROUP_MESSAGES,
  });
  const [activeTab, setActiveTab] = useState<'groups' | 'chats'>('groups');
  const [contacts] = useState<Contact[]>(DEFAULT_CONTACTS);
  const [activeChat, setActiveChat] = useState<Contact | null>(null);
  const [messagesByContact, setMessagesByContact] = useState<Record<string, ChatMessage[]>>({
    ...DEFAULT_DM_MESSAGES,
  });
  const [pendingShare, setPendingShare] = useState<SharedEvent | null>(null);
  const [shareVisible, setShareVisible] = useState(false);
  const [plannedCounts, setPlannedCounts] = useState<Record<string, Record<string, number>>>({});

  const formatSharedDate = useCallback((ev?: SharedEvent | null) => {
    if (!ev) return undefined;
    if (ev.date) return formatEventDate(ev.date);
    if (ev.subtitle) {
      const maybeFormatted = formatEventDate(ev.subtitle);
      return maybeFormatted !== 'Time TBD' ? maybeFormatted : ev.subtitle;
    }
    return undefined;
  }, []);

  const handleCreateGroup = useCallback(() => {
    const stamp = Date.now();
    const randomCode = Math.random().toString(36).slice(2, 7).toUpperCase();
    setGroups((prev) => [
      {
        id: `g-${stamp}`,
        name: `Group ${randomCode}`,
        code: randomCode,
      },
      ...prev,
    ]);
  }, []);

  const handleJoinGroup = useCallback(() => {
    const trimmed = joinCode.trim().toUpperCase();
    if (!trimmed) return;
    const exists = groups.some((g) => g.code.toUpperCase() === trimmed);
    if (!exists) {
      setGroups((prev) => [
        {
          id: `join-${Date.now()}`,
          name: `Group ${trimmed}`,
          code: trimmed,
        },
        ...prev,
      ]);
    }
    setJoinCode('');
  }, [joinCode, groups]);

  const handleSelectGroup = useCallback((group: Group) => {
    setActiveGroup(group);
    setActiveTab('groups');
  }, []);

  const handleSelectChat = useCallback((contact: Contact) => {
    setActiveChat(contact);
    setActiveTab('chats');
  }, []);

  const confirmLeaveGroup = useCallback((group: Group) => {
    Alert.alert('Leave Group', `Leave ${group.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          setGroups((prev) => prev.filter((g) => g.id !== group.id));
          setMessagesByGroup((prev) => {
            const next = { ...prev };
            delete next[group.id];
            return next;
          });
          setActiveGroup((current) => (current?.id === group.id ? null : current));
        },
      },
    ]);
  }, []);

  useEffect(() => {
    if (activeGroup && !groups.some((g) => g.id === activeGroup.id)) {
      setActiveGroup(null);
    }
  }, [groups, activeGroup]);

  useEffect(() => {
    if (sharedEvent) {
      setPendingShare(sharedEvent);
      setShareVisible(true);
      setActiveTab('chats');
      setActiveGroup(null);
    }
  }, [sharedEvent]);

  const currentMessages = activeGroup ? messagesByGroup[activeGroup.id] || [] : [];
  const currentDmMessages = activeChat ? messagesByContact[activeChat.id] || [] : [];
  const chatThreads = contacts.map((c) => {
    const history = messagesByContact[c.id] || [];
    const last = history[history.length - 1];
    return {
      ...c,
      lastText: last?.text,
      lastTime: last?.timestamp,
    };
  });

  const handleSend = useCallback(
    (text: string) => {
      if (!activeGroup) return;
      const stamp = Date.now();
      const timestamp = new Date(stamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      const nextMessage: ChatMessage = {
        id: `${activeGroup.id}-${stamp}`,
        sender: 'You',
        text,
        timestamp,
        fromMe: true,
      };

      setMessagesByGroup((prev) => {
        const history = prev[activeGroup.id] || [];
        return {
          ...prev,
          [activeGroup.id]: [...history, nextMessage],
        };
      });
    },
    [activeGroup],
  );

  const handleSendDm = useCallback(
    (text: string) => {
      if (!activeChat) return;
      const stamp = Date.now();
      const timestamp = new Date(stamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
      const nextMessage: ChatMessage = {
        id: `${activeChat.id}-${stamp}`,
        sender: 'You',
        text,
        timestamp,
        fromMe: true,
      };

      setMessagesByContact((prev) => {
        const history = prev[activeChat.id] || [];
        return {
          ...prev,
          [activeChat.id]: [...history, nextMessage],
        };
      });
    },
    [activeChat],
  );

  const handleSendSharedEvent = (contact: Contact) => {
    if (!pendingShare) return;
    const parts = [
      pendingShare.title || 'Event',
      formatSharedDate(pendingShare) || pendingShare.description,
      pendingShare.location,
    ]
      .filter(Boolean)
      .join(' • ');
    const text = `Shared an event: ${parts}`;
    const stamp = Date.now();
    const timestamp = new Date(stamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    setMessagesByContact((prev) => {
      const history = prev[contact.id] || [];
      const nextMessage: ChatMessage = {
        id: `${contact.id}-${stamp}`,
        sender: 'You',
        text,
        timestamp,
        fromMe: true,
      };
      return {
        ...prev,
        [contact.id]: [...history, nextMessage],
      };
    });
    setActiveChat(contact);
    setShareVisible(false);
    setPendingShare(null);
    onConsumeShare?.();
  };

  const cancelShare = () => {
    setShareVisible(false);
    setPendingShare(null);
    onConsumeShare?.();
  };

  useEffect(() => {
    if (plannedEvents && plannedEvents.length) {
      const stampBase = Date.now();
      const nextCounts: Record<string, Record<string, number>> = JSON.parse(JSON.stringify(plannedCounts || {}));
      plannedEvents.forEach((item, idx) => {
        const key = item.event.id || item.event.title || `event-${idx}`;
        const groupCounts = nextCounts[item.groupId] || {};
        groupCounts[key] = (groupCounts[key] || 0) + 1;
        nextCounts[item.groupId] = groupCounts;
      });
      setPlannedCounts(nextCounts);

      setMessagesByGroup((prev) => {
        const nextState = { ...prev };
        plannedEvents.forEach((item, idx) => {
          const { groupId, event } = item;
          const key = event.id || event.title || `event-${idx}`;
          const parts = [
            event.title || 'Event',
            formatSharedDate(event) || event.description,
            event.location,
          ]
            .filter(Boolean)
            .join(' • ');
          const stamp = stampBase + idx;
          const timestamp = new Date(stamp).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
          const history = nextState[groupId] || [];
          const countForEvent = nextCounts[groupId]?.[key] || 1;
          const nextMessage: ChatMessage = {
            id: `${groupId}-${stamp}`,
            sender: 'Planner',
            text: `Planned: ${parts} • ${countForEvent} swipe${countForEvent === 1 ? '' : 's'}`,
            timestamp,
            fromMe: true,
          };
          nextState[groupId] = [...history, nextMessage];
        });
        return nextState;
      });
      onConsumePlannedEvents?.();
    }
  }, [plannedEvents, onConsumePlannedEvents, formatSharedDate]);

  const renderGroupsPage = () => (
    <View style={styles.content}>
      <Text style={styles.screenTitle}>Groups</Text>
      <TouchableOpacity style={styles.primaryButton} onPress={handleCreateGroup} activeOpacity={0.85}>
        <Text style={styles.primaryButtonText}>Create New Group</Text>
      </TouchableOpacity>

      <View style={styles.joinBlock}>
        <Text style={styles.joinLabel}>Join a Group.</Text>
        <TextInput
          style={styles.codeInput}
          placeholder="Enter Group Code"
          placeholderTextColor="#b0b0b0"
          value={joinCode}
          onChangeText={setJoinCode}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <TouchableOpacity style={[styles.primaryButton, styles.joinButton]} onPress={handleJoinGroup} activeOpacity={0.85}>
          <Text style={styles.primaryButtonText}>Join Group</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>My Groups</Text>

      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <GroupCard
            id={item.id}
            name={item.name}
            code={item.code}
            onPress={() => handleSelectGroup(item)}
          />
        )}
        showsVerticalScrollIndicator={false}
        style={styles.groupsList}
        contentContainerStyle={styles.groupsListContent}
      />

      <View style={styles.listHint}>
        <Text style={styles.listHintText}>Tap a group to open the chat.</Text>
      </View>
    </View>
  );

  const renderChatPage = () => (
    <View style={styles.chatPage}>
      <View style={styles.chatTopBar}>
        <TouchableOpacity onPress={() => { setActiveGroup(null); setActiveTab('groups'); }} activeOpacity={0.7}>
          <Text style={styles.backLink}>Back to Groups</Text>
        </TouchableOpacity>
        <Text style={styles.chatTopTitle}>{activeGroup?.name ?? ''} Chat</Text>
        <TouchableOpacity onPress={() => activeGroup && confirmLeaveGroup(activeGroup)} activeOpacity={0.8}>
          <Text style={styles.leaveText}>Leave</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.chatTopCode}>Code: {activeGroup?.code}</Text>

      <TouchableOpacity
        style={styles.planBtn}
        activeOpacity={0.85}
        onPress={() => {
          if (activeGroup) onStartPlanning?.(activeGroup);
        }}
      >
        <Text style={styles.planBtnText}>Start Planning</Text>
      </TouchableOpacity>

      <View style={styles.chatMessagesWrap}>
        {currentMessages.length === 0 ? (
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatText}>Say hi to your group to start the conversation.</Text>
          </View>
        ) : (
          <FlatList
            data={currentMessages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>

      <ChatInput onSend={handleSend} />
    </View>
  );

  const renderDirectChatPage = () => (
    <View style={styles.chatPage}>
      <View style={styles.chatTopBar}>
        <TouchableOpacity onPress={() => setActiveChat(null)} activeOpacity={0.7}>
          <Text style={styles.backLink}>Back to Chats</Text>
        </TouchableOpacity>
        <Text style={styles.chatTopTitle}>{activeChat?.name ?? ''}</Text>
        <View style={{ width: 60 }} />
      </View>

      <Text style={styles.chatTopCode}>{activeChat?.handle}</Text>

      <View style={styles.chatMessagesWrap}>
        {currentDmMessages.length === 0 ? (
          <View style={styles.emptyChat}>
            <Text style={styles.emptyChatText}>Say hi to start the conversation.</Text>
          </View>
        ) : (
          <FlatList
            data={currentDmMessages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <MessageBubble message={item} />}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          />
        )}
      </View>

      <ChatInput onSend={handleSendDm} />
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        <View style={styles.switchWrap}>
          <View style={styles.switchRow}>
            <View style={styles.switchBg}>
              <TouchableOpacity
                style={[styles.switchBtn, styles.switchLeft, activeTab === 'groups' && styles.switchSelected]}
                onPress={() => { setActiveTab('groups'); setActiveGroup(null); setActiveChat(null); }}
                activeOpacity={0.85}
              >
                <Text style={[styles.switchText, activeTab === 'groups' && styles.switchTextSelected]}>Groups</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.switchBtn, styles.switchRight, activeTab === 'chats' && styles.switchSelected]}
                onPress={() => { setActiveTab('chats'); setActiveGroup(null); setActiveChat(null); }}
                activeOpacity={0.85}
              >
                <Text style={[styles.switchText, activeTab === 'chats' && styles.switchTextSelected]}>Chats</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {activeTab === 'groups'
          ? activeGroup
            ? renderChatPage()
            : renderGroupsPage()
          : (
            <View style={styles.content}>
              <Text style={styles.screenTitle}>Chats</Text>
              {activeChat ? (
                renderDirectChatPage()
              ) : chatThreads.length ? (
                <FlatList
                  data={chatThreads}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.chatThreadCard}
                      activeOpacity={0.85}
                      onPress={() => handleSelectChat(item)}
                    >
                      <View style={styles.chatThreadHeader}>
                        <Text style={styles.chatThreadTitle}>{item.name}</Text>
                        <Text style={styles.chatThreadCode}>{item.handle}</Text>
                      </View>
                      <Text style={styles.chatThreadPreview} numberOfLines={1}>
                        {item.lastText || 'No messages yet — open to start chatting.'}
                      </Text>
                      {item.lastTime ? <Text style={styles.chatThreadTime}>{item.lastTime}</Text> : null}
                    </TouchableOpacity>
                  )}
                  ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
                  contentContainerStyle={{ paddingBottom: 12 }}
                  showsVerticalScrollIndicator={false}
                />
              ) : (
                <View style={styles.emptyChatPrompt}>
                  <Text style={styles.emptyChatText}>No chats yet. Start a direct chat.</Text>
                </View>
              )}
            </View>
          )}

        {shareVisible && pendingShare ? (
          <View style={styles.shareOverlay} pointerEvents="box-none">
            <TouchableOpacity style={styles.shareBackdrop} activeOpacity={1} onPress={cancelShare} />
            <View style={styles.shareSheet}>
              <Text style={styles.shareTitle}>Send “{pendingShare.title || 'Event'}” to…</Text>
              <Text style={styles.shareSubtitle} numberOfLines={2}>
                {formatSharedDate(pendingShare) || pendingShare.description || pendingShare.location || 'Pick someone to share with'}
              </Text>
              <FlatList
                data={contacts}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.shareContact} activeOpacity={0.85} onPress={() => handleSendSharedEvent(item)}>
                    <View>
                      <Text style={styles.shareContactName}>{item.name}</Text>
                      <Text style={styles.shareContactHandle}>{item.handle}</Text>
                    </View>
                    <Text style={styles.shareContactAction}>Send</Text>
                  </TouchableOpacity>
                )}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                contentContainerStyle={{ paddingTop: 10, paddingBottom: 6 }}
                showsVerticalScrollIndicator={false}
              />
              <TouchableOpacity style={styles.shareCancel} activeOpacity={0.85} onPress={cancelShare}>
                <Text style={styles.shareCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  switchWrap: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchBg: {
    flexDirection: 'row',
    backgroundColor: '#f5f5f7',
    borderRadius: 999,
    padding: 6,
    borderWidth: 1,
    borderColor: '#e3e3e7',
  },
  switchBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
  },
  switchLeft: { marginRight: 6 },
  switchRight: { marginLeft: 6 },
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
    fontWeight: '600',
    color: '#666',
  },
  switchTextSelected: {
    color: '#8c3d00',
  },
  screenTitle: {
    fontSize: 30,
    fontWeight: '700',
    color: '#2a2a2a',
    marginBottom: 16,
  },
  primaryButton: {
    backgroundColor: '#ff8c42',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#ffb26b',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  joinBlock: {
    marginBottom: 10,
  },
  joinLabel: {
    fontSize: 14,
    color: '#4b5563',
    marginBottom: 8,
  },
  codeInput: {
    borderWidth: 1,
    borderColor: '#d4d4d4',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    color: '#111',
    fontSize: 16,
    marginBottom: 12,
  },
  joinButton: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 8,
  },
  groupsList: {
    flexGrow: 0,
    marginBottom: 20,
  },
  groupsListContent: {
    paddingBottom: 8,
  },
  listHint: {
    padding: 12,
    backgroundColor: '#fff',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  listHintText: {
    textAlign: 'center',
    color: '#6b7280',
  },
  chatPage: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  chatThreadCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  chatThreadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatThreadTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 8,
  },
  chatThreadCode: {
    color: '#4b5563',
    fontSize: 12,
    fontWeight: '600',
  },
  chatThreadPreview: {
    marginTop: 6,
    color: '#374151',
  },
  chatThreadTime: {
    marginTop: 4,
    color: '#6b7280',
    fontSize: 12,
  },
  shareOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 24,
    zIndex: 50,
  },
  shareBackdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  shareSheet: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  shareTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  shareSubtitle: {
    marginTop: 6,
    color: '#475569',
    fontSize: 13,
  },
  shareContact: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  shareContactName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
  },
  shareContactHandle: {
    color: '#6b7280',
    marginTop: 2,
  },
  shareContactAction: {
    color: '#ff8c42',
    fontWeight: '700',
  },
  shareCancel: {
    marginTop: 10,
    alignItems: 'center',
    paddingVertical: 10,
  },
  shareCancelText: {
    color: '#444',
    fontWeight: '700',
  },
  chatTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backLink: {
    color: '#ff8c42',
    fontWeight: '600',
  },
  chatTopTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
  },
  chatTopCode: {
    marginTop: 8,
    color: '#4b5563',
  },
  chatMessagesWrap: {
    flex: 1,
    marginBottom: 8,
  },
  messageList: {
    paddingBottom: 12,
  },
  emptyChat: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChatText: {
    color: '#94a3b8',
    textAlign: 'center',
  },
  emptyChatPrompt: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planBtn: {
    marginTop: 12,
    marginBottom: 8,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#ff8c42',
    shadowColor: '#ffb26b',
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  planBtnText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  leaveText: {
    color: '#dc2626',
    fontWeight: '600',
  },
});
