import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Platform, Dimensions, FlatList, Modal, TextInput, Alert } from 'react-native';
import { api } from '../services/api';
import { useUser } from '../context/UserContext';
import { colors, borderRadius, spacing } from '../theme/colors';
import { createOrGetRoom } from '../services/chatService';
import { NativeStorage } from '../services/storage.native';
import { WebStorage } from '../services/storage.web';

const storage = Platform.OS === 'web' ? new WebStorage() : new NativeStorage();

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PLACEHOLDER = 'https://via.placeholder.com/800x400/E5E7EB/9CA3AF?text=No+Photo';

interface Props {
  route: { params: { propertyId: string } };
  navigation: any;
}

export default function PropertyDetailsScreen({ route, navigation }: Props) {
  const { propertyId } = route.params;
  const { user } = useUser();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const galleryRef = useRef<FlatList>(null);
  const [property, setProperty] = useState<any | null>(null);
  const [agent, setAgent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingChat, setStartingChat] = useState(false);
  const [enquireVisible, setEnquireVisible] = useState(false);
  const [enquireMessage, setEnquireMessage] = useState('');
  const [sendingEnquiry, setSendingEnquiry] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savingToggle, setSavingToggle] = useState(false);

  useEffect(() => { loadPropertyDetails(); }, []);

  const loadPropertyDetails = async () => {
    try {
      const data = await api.get<any>(`/properties/${propertyId}`);
      setProperty(data);
      if (data.users) setAgent(data.users);
      const token = await storage.getItem('sessionToken');
      if (token) {
        try {
          const savedData = await api.get<any>('/properties/saved', token);
          setIsSaved((savedData.properties || []).some((p: any) => p.id === propertyId));
        } catch {}
      }
    } catch (error) {
      console.error('Error loading property details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSave = async () => {
    setSavingToggle(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      if (isSaved) {
        await api.delete(`/properties/${propertyId}/save`, token);
        setIsSaved(false);
      } else {
        await api.post(`/properties/${propertyId}/save`, {}, token);
        setIsSaved(true);
      }
    } catch (err: any) {
      console.error('[SAVE]', err.message);
    } finally {
      setSavingToggle(false);
    }
  };

  const handleSendEnquiry = async () => {
    if (!enquireMessage.trim()) return;
    setSendingEnquiry(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const { roomId } = await api.post<any>('/chat/enquire', { propertyId, message: enquireMessage.trim() }, token);
      setEnquireVisible(false);
      setEnquireMessage('');
      navigation.navigate('ChatRoom', {
        chatRoomId: roomId,
        chatType: 'direct',
        roomTitle: `${agent?.name} — ${property?.title}`,
        propertyId,
      });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send enquiry');
    } finally {
      setSendingEnquiry(false);
    }
  };

  const handleMessageAgent = async () => {
    if (!agent || !user) return;
    setStartingChat(true);
    try {
      const token = await storage.getItem('sessionToken');
      if (!token) return;
      const { roomId } = await createOrGetRoom(token, agent.id, property?.id);
      navigation.navigate('ChatRoom', {
        chatRoomId: roomId,
        chatType: 'direct',
        roomTitle: `${agent.name} — ${property?.title}`,
        propertyId: property?.id,
      });
    } catch (err: any) {
      console.error('[CHAT] Failed to start chat:', err.message);
    } finally {
      setStartingChat(false);
    }
  };

  const getTrustBadgeColor = (level: string) => {
    switch (level) {
      case 'Gold': return colors.trust.gold;
      case 'Silver': return colors.trust.silver;
      case 'Bronze': return colors.trust.bronze;
      default: return colors.gray[500];
    }
  };

  const images: string[] = (property?.images && property.images.length > 0)
    ? property.images
    : [PLACEHOLDER];

  const isOwner = user && property && user.id === property.agent_id;
  const isVerified = property?.verified_status === 'Verified';
  const isFullyVerified = isVerified && property?.property_verified_type === 'full';

  if (loading || !property) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading property details...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Image Gallery */}
      <View style={styles.imageCarousel}>
        <FlatList
          ref={galleryRef}
          data={images}
          keyExtractor={(_, i) => String(i)}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e => {
            const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            setActiveImageIndex(index);
          }}
          renderItem={({ item }) => (
            <Image source={{ uri: item }} style={styles.mainImage} />
          )}
        />
        {isFullyVerified && (
          <View style={[styles.verifiedBadge, { backgroundColor: colors.secondary }]}>
            <Text style={styles.verifiedText}>🏠 Fully Verified</Text>
          </View>
        )}
        {isVerified && !isFullyVerified && (
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>✓ Digitally Verified</Text>
          </View>
        )}
        {images.length > 1 && (
          <View style={styles.dotsRow}>
            {images.map((_, i) => (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  galleryRef.current?.scrollToIndex({ index: i, animated: true });
                  setActiveImageIndex(i);
                }}
              >
                <View style={[styles.dot, i === activeImageIndex && styles.dotActive]} />
              </TouchableOpacity>
            ))}
          </View>
        )}
        <View style={styles.imageIndicator}>
          <Text style={styles.imageCount}>{activeImageIndex + 1} / {images.length}</Text>
        </View>
      </View>

      {/* Property Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { flex: 1 }]}>{property.title}</Text>
          {user && (
            <TouchableOpacity onPress={handleToggleSave} disabled={savingToggle} style={styles.saveIconBtn}>
              <Text style={[styles.saveIcon, isSaved && styles.saveIconActive]}>
                {isSaved ? '♥' : '♡'}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <Text style={styles.price}>₦{Number(property.price).toLocaleString()}</Text>
        <Text style={styles.location}>{property.location}</Text>
      </View>

      {/* Property Information */}
      <View style={styles.infoSection}>
        <Text style={styles.sectionTitle}>Property Information</Text>
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Type</Text>
            <Text style={styles.infoValue}>{property.type === 'rent' ? 'For Rent' : 'For Sale'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Bedrooms</Text>
            <Text style={styles.infoValue}>{property.bedrooms ?? '—'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Bathrooms</Text>
            <Text style={styles.infoValue}>{property.bathrooms ?? '—'}</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Size</Text>
            <Text style={styles.infoValue}>{property.size ?? '—'}</Text>
          </View>
        </View>
        <View style={styles.addressSection}>
          <Text style={styles.infoLabel}>Full Address</Text>
          <Text style={styles.addressText}>{property.location}</Text>
        </View>
      </View>

      {/* Agent Information */}
      <View style={styles.agentSection}>
        <Text style={styles.sectionTitle}>Listed by Agent</Text>
        <TouchableOpacity
          style={styles.agentCard}
          onPress={() => agent && navigation.navigate('AgentProfile', { agentId: agent.id, agentName: agent.name })}
        >
          <View style={styles.agentInfo}>
            <View style={styles.agentAvatar}>
              <Text style={styles.agentInitial}>{agent ? agent.name.charAt(0) : '?'}</Text>
            </View>
            <View style={styles.agentDetails}>
              <Text style={styles.agentName}>{agent ? agent.name : 'Agent'}</Text>
              <Text style={styles.agentCompany}>{agent ? agent.role : ''}</Text>
              {agent?.verification_tier && agent.verification_tier !== 'None' && (
                <View style={styles.agentBadges}>
                  <View style={[styles.trustBadge, { backgroundColor: getTrustBadgeColor(agent.verification_tier) }]}>
                    <Text style={styles.trustText}>{agent.verification_tier} Agent</Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        </TouchableOpacity>
      </View>

      {/* Property Verification Section */}
      <View style={styles.verificationSection}>
        <Text style={styles.sectionTitle}>Property Verification</Text>
        {isVerified && (
          <View style={styles.verifiedInfoBox}>
            <Text style={styles.verifiedInfoTitle}>
              {isFullyVerified ? '🏠 Fully Verified Property' : '✓ Digitally Verified Property'}
            </Text>
            <Text style={styles.verifiedInfoDate}>
              Verified on {new Date(property.property_verified_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
            <Text style={styles.verifiedInfoBy}>
              Verified by: {property.property_verified_by === 'agent' ? 'Listing Agent' : 'Independent Buyer'}
            </Text>
          </View>
        )}
        {isOwner && !isVerified && (
          <View style={styles.verifyCTABox}>
            <Text style={styles.verifyCTATitle}>Verify This Property</Text>
            <Text style={styles.verifyCTADesc}>Add a verification badge to increase buyer trust and get more enquiries.</Text>
            <View style={styles.verifyCTAOptions}>
              <TouchableOpacity style={styles.verifyCTAButton} onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'agent' })}>
                <Text style={styles.verifyCTAButtonText}>Digital — ₦12,500</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.verifyCTAButton, styles.verifyCTAButtonFull]} onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'agent' })}>
                <Text style={styles.verifyCTAButtonText}>Full — ₦100,000</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        {!isOwner && user && (
          <View style={styles.verifyCTABox}>
            <Text style={styles.verifyCTADesc}>
              {isVerified
                ? 'The agent has verified this property. You can also run your own independent verification.'
                : 'This property has not been verified yet. Run your own independent verification before making a decision.'}
            </Text>
            <View style={styles.verifyCTAOptions}>
              <TouchableOpacity style={styles.verifyCTAButton} onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'buyer' })}>
                <Text style={styles.verifyCTAButtonText}>Digital — ₦25,000</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.verifyCTAButton, styles.verifyCTAButtonFull]} onPress={() => navigation.navigate('PropertyVerification', { propertyId: property.id, propertyAddress: property.location, verifierType: 'buyer' })}>
                <Text style={styles.verifyCTAButtonText}>Full — ₦120,000</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      {/* Enquire + Message Agent */}
      {!isOwner && agent && user && (
        <View style={styles.messageSection}>
          <TouchableOpacity style={styles.enquireButton} onPress={() => setEnquireVisible(true)}>
            <Text style={styles.enquireButtonText}>📩 Send Enquiry</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.messageButton} onPress={handleMessageAgent} disabled={startingChat}>
            <Text style={styles.messageButtonText}>
              {startingChat ? 'Opening chat...' : `💬 Message ${agent.name}`}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Enquiry Modal */}
      <Modal visible={enquireVisible} transparent animationType="slide" onRequestClose={() => setEnquireVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Send Enquiry</Text>
            <Text style={styles.modalSubtitle}>{property?.title}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Hi, I'm interested in this property. Is it still available?"
              value={enquireMessage}
              onChangeText={setEnquireMessage}
              multiline
              numberOfLines={4}
              autoFocus
            />
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.modalCancel} onPress={() => { setEnquireVisible(false); setEnquireMessage(''); }}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSend, (!enquireMessage.trim() || sendingEnquiry) && styles.modalSendDisabled]}
                onPress={handleSendEnquiry}
                disabled={!enquireMessage.trim() || sendingEnquiry}
              >
                <Text style={styles.modalSendText}>{sendingEnquiry ? 'Sending...' : 'Send'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Action Buttons */}
      <View style={styles.actionSection}>
        <TouchableOpacity
          style={styles.rentButton}
          onPress={() => navigation.navigate('RentVerification', { propertyId: property.id, propertyTitle: property.title, propertyAddress: property.location })}
        >
          <Text style={styles.rentButtonText}>Rent Now</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.buyButton}
          onPress={() => navigation.navigate('DealSelection', { propertyId: property.id, propertyTitle: property.title, propertyPrice: parseFloat(property.price), sellerId: property.agent_id })}
        >
          <Text style={styles.buyButtonText}>Buy Property</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  loadingText: { fontSize: 16, color: colors.text.secondary },
  imageCarousel: { position: 'relative', height: 300 },
  mainImage: { width: SCREEN_WIDTH, height: 300, backgroundColor: colors.gray[100] },
  verifiedBadge: { position: 'absolute', top: spacing.lg, left: spacing.lg, backgroundColor: colors.success, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  verifiedText: { color: colors.surface, fontSize: 14, fontWeight: '600' },
  dotsRow: { position: 'absolute', bottom: 36, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: colors.surface, width: 18 },
  imageIndicator: { position: 'absolute', bottom: spacing.lg, right: spacing.lg, backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: borderRadius.sm },
  imageCount: { color: colors.surface, fontSize: 12, fontWeight: '500' },
  header: { padding: spacing.xl, backgroundColor: colors.surface },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.sm },
  title: { fontSize: 22, fontWeight: '700', color: colors.text.primary },
  saveIconBtn: { padding: spacing.sm, marginLeft: spacing.sm },
  saveIcon: { fontSize: 26, color: colors.gray[400] },
  saveIconActive: { color: colors.error },
  price: { fontSize: 20, fontWeight: '700', color: colors.primary, marginBottom: spacing.xs },
  location: { fontSize: 15, color: colors.text.secondary },
  infoSection: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.lg },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.lg },
  infoItem: { width: '50%', marginBottom: spacing.md },
  infoLabel: { fontSize: 14, color: colors.text.secondary, marginBottom: spacing.xs },
  infoValue: { fontSize: 16, fontWeight: '600', color: colors.text.primary },
  addressSection: { borderTopWidth: 1, borderTopColor: colors.gray[200], paddingTop: spacing.lg },
  addressText: { fontSize: 16, color: colors.text.primary, lineHeight: 24 },
  agentSection: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl },
  agentCard: { backgroundColor: colors.gray[50], borderRadius: borderRadius.lg, padding: spacing.lg },
  agentInfo: { flexDirection: 'row', alignItems: 'center' },
  agentAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: spacing.md },
  agentInitial: { color: colors.surface, fontSize: 18, fontWeight: '600' },
  agentDetails: { flex: 1 },
  agentName: { fontSize: 16, fontWeight: '600', color: colors.text.primary, marginBottom: spacing.xs },
  agentCompany: { fontSize: 14, color: colors.text.secondary, marginBottom: spacing.sm },
  agentBadges: { flexDirection: 'row', gap: spacing.sm },
  trustBadge: { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: borderRadius.sm },
  trustText: { color: colors.surface, fontSize: 12, fontWeight: '600' },
  messageSection: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl, gap: spacing.md },
  enquireButton: { backgroundColor: colors.secondary, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  enquireButtonText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
  messageButton: { backgroundColor: colors.accent, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  messageButtonText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: spacing.xl, paddingBottom: 40 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text.primary, marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: colors.text.secondary, marginBottom: spacing.lg },
  modalInput: { borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, padding: spacing.md, fontSize: 15, minHeight: 100, textAlignVertical: 'top', backgroundColor: colors.background },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  modalCancel: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.border },
  modalCancelText: { color: colors.text.secondary, fontWeight: '600' },
  modalSend: { flex: 1, paddingVertical: spacing.md, borderRadius: borderRadius.sm, alignItems: 'center', backgroundColor: colors.primary },
  modalSendDisabled: { backgroundColor: colors.gray[400] },
  modalSendText: { color: colors.surface, fontWeight: '700' },
  actionSection: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl, gap: spacing.md },
  rentButton: { backgroundColor: colors.success, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  rentButtonText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
  buyButton: { backgroundColor: colors.primary, paddingVertical: spacing.lg, borderRadius: borderRadius.md, alignItems: 'center' },
  buyButtonText: { color: colors.surface, fontSize: 16, fontWeight: '600' },
  verificationSection: { backgroundColor: colors.surface, marginTop: spacing.sm, padding: spacing.xl },
  verifiedInfoBox: { backgroundColor: '#F0FDF4', borderRadius: borderRadius.md, padding: spacing.lg, marginBottom: spacing.lg, borderWidth: 1, borderColor: '#BBF7D0' },
  verifiedInfoTitle: { fontSize: 15, fontWeight: '700', color: colors.accent, marginBottom: spacing.xs },
  verifiedInfoDate: { fontSize: 13, color: colors.text.secondary, marginBottom: spacing.xs },
  verifiedInfoBy: { fontSize: 13, color: colors.text.secondary },
  verifyCTABox: { backgroundColor: colors.gray[50], borderRadius: borderRadius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  verifyCTATitle: { fontSize: 15, fontWeight: '700', color: colors.text.primary, marginBottom: spacing.sm },
  verifyCTADesc: { fontSize: 13, color: colors.text.secondary, lineHeight: 18, marginBottom: spacing.md },
  verifyCTAOptions: { flexDirection: 'row', gap: spacing.sm },
  verifyCTAButton: { flex: 1, backgroundColor: colors.primary, paddingVertical: spacing.md, borderRadius: borderRadius.sm, alignItems: 'center' },
  verifyCTAButtonFull: { backgroundColor: colors.secondary },
  verifyCTAButtonText: { color: colors.surface, fontSize: 13, fontWeight: '700' },
});
