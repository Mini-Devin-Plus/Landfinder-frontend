// Mock PropertyService for MVP
const mockProperties = [
  {
    id: 'prop_001',
    title: '3 Bedroom Flat in Lekki Phase 1',
    price: 3500000,
    type: 'rent',
    location: 'Lekki Phase 1, Lagos',
    size: '150 sqm',
    bedrooms: 3,
    bathrooms: 2,
    description: 'Spacious 3 bedroom flat with modern finishes, 24hr light, security and parking.',
    agentId: 'agent_001',
    verifiedStatus: 'Verified',
    images: ['https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=400'],
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10')
  },
  {
    id: 'prop_002',
    title: '4 Bedroom Duplex for Sale — Abuja',
    price: 85000000,
    type: 'sale',
    location: 'Maitama, Abuja',
    size: '320 sqm',
    bedrooms: 4,
    bathrooms: 4,
    description: 'Luxury 4 bedroom duplex in the heart of Maitama. BQ, swimming pool, fully fenced.',
    agentId: 'agent_002',
    verifiedStatus: 'Verified',
    images: ['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=400'],
    createdAt: new Date('2024-01-12'),
    updatedAt: new Date('2024-01-12')
  },
  {
    id: 'prop_003',
    title: 'Self Contain — Yaba, Lagos',
    price: 450000,
    type: 'rent',
    location: 'Yaba, Lagos',
    size: '35 sqm',
    bedrooms: 1,
    bathrooms: 1,
    description: 'Clean self-contain with prepaid meter, running water, close to bus stop.',
    agentId: 'agent_001',
    verifiedStatus: 'Verified',
    images: ['https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400'],
    createdAt: new Date('2024-01-14'),
    updatedAt: new Date('2024-01-14')
  },
  {
    id: 'prop_004',
    title: '2 Bedroom Apartment — Port Harcourt',
    price: 1800000,
    type: 'rent',
    location: 'GRA Phase 2, Port Harcourt',
    size: '90 sqm',
    bedrooms: 2,
    bathrooms: 2,
    description: 'Modern 2 bedroom apartment in GRA. Tiled floors, fitted kitchen, 24hr security.',
    agentId: 'agent_003',
    verifiedStatus: 'Verified',
    images: ['https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=400'],
    createdAt: new Date('2024-01-16'),
    updatedAt: new Date('2024-01-16')
  },
  {
    id: 'prop_005',
    title: 'Land for Sale — Ibeju-Lekki',
    price: 12000000,
    type: 'sale',
    location: 'Ibeju-Lekki, Lagos',
    size: '600 sqm',
    bedrooms: 0,
    bathrooms: 0,
    description: 'Dry land with C of O. Close to Dangote Refinery axis. Good for investment.',
    agentId: 'agent_002',
    verifiedStatus: 'Verified',
    images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400'],
    createdAt: new Date('2024-01-18'),
    updatedAt: new Date('2024-01-18')
  },
  {
    id: 'prop_006',
    title: '5 Bedroom Mansion — Banana Island',
    price: 450000000,
    type: 'sale',
    location: 'Banana Island, Lagos',
    size: '800 sqm',
    bedrooms: 5,
    bathrooms: 6,
    description: 'Ultra-luxury mansion on Banana Island. Smart home, cinema room, indoor pool.',
    agentId: 'agent_003',
    verifiedStatus: 'Verified',
    images: ['https://images.unsplash.com/photo-1613977257363-707ba9348227?w=400'],
    createdAt: new Date('2024-01-20'),
    updatedAt: new Date('2024-01-20')
  }
];

const mockAgents = [
  { id: 'agent_001', name: 'Emeka Okafor', trustLevel: 'Gold', phone: '+2348011111111', email: 'emeka@landfinder.com', verificationStatus: 'Verified' },
  { id: 'agent_002', name: 'Amina Bello', trustLevel: 'Silver', phone: '+2348022222222', email: 'amina@landfinder.com', verificationStatus: 'Verified' },
  { id: 'agent_003', name: 'Chidi Nwosu', trustLevel: 'Bronze', phone: '+2348033333333', email: 'chidi@landfinder.com', verificationStatus: 'Verified' },
];

export class PropertyService {
  static async getProperties() { return [...mockProperties]; }
  static async getPropertyById(id: string) { return mockProperties.find(p => p.id === id) || null; }
  static async createProperty(data: any, role?: string, userId?: string) {
    const newProperty = { ...data, id: 'prop_' + Date.now(), createdAt: new Date(), updatedAt: new Date(), verifiedStatus: 'Pending', images: data.images || [] };
    mockProperties.push(newProperty);
    return { success: true, id: newProperty.id };
  }
  static async createListingFeePayment(userId: string, propertyId: string) { return { success: true }; }
}

// Mock AgentService for MVP
export class AgentService {
  static async getAgents() { return [...mockAgents]; }
  static async getAgentById(id: string) { return mockAgents.find(a => a.id === id) || null; }
}

// Mock SubscriptionService for MVP
export class SubscriptionService {
  static async getSubscriptionPlans() { return []; }
  static async getUserSubscription(userId: string) { return null; }
  static async isSubscriptionActive(userId: string) { return true; }
}

// Mock PaymentService for MVP
export class PaymentService {
  static async createPaymentIntent(data: any) { return { success: true, id: 'mock_payment_' + Date.now() }; }
  static getListingFeeAmount() { return 5000; }
}

// Mock EscrowService for MVP
export class EscrowService {
  static async createEscrowDeal(data: any) {
    return { success: true, id: 'mock_escrow_' + Date.now() };
  }
}

// Mock CommissionService for MVP
export class CommissionService {
  static calculateCommission(amount: number) {
    return {
      grossAmount: amount,
      platformCommission: amount * 0.05,
      sellerReceives: amount * 0.95,
      buyerPays: amount
    };
  }
}

// Mock ReviewService for MVP
export class ReviewService {
  static async getReviews(agentId: string) { return []; }
  static async getReviewsByAgent(agentId: string) { return []; }
}

// Mock RentNowService for MVP
export class RentNowService {
  static async getRentPlans(propertyId: string) {
    return [];
  }
}

// Mock BuyPropertyService for MVP
export class BuyPropertyService {
  static async createBuyOffer(data: any) {
    return { success: true, id: 'mock_offer_' + Date.now() };
  }
}

// Mock CallService for MVP
export class CallService {
  static async getCalls() { return []; }
  static async getUserActiveCalls(userId: string) { return []; }
  static async getCallSession(callSessionId: string) { return null; }
  static async scheduleCall(userId: string, scheduledAt: Date, participants: string[], title: string, propertyId?: string, dealId?: string, notifyAdmin?: boolean) { return { success: true, id: 'mock_call_' + Date.now() }; }
  static async joinCall(callSessionId: string, userId: string, role: string) { return { success: true, authToken: 'mock_token' }; }
  static async leaveCall(callSessionId: string, userId: string, role: string) { return { success: true }; }
  static async endCall(callSessionId: string, userId: string, role: string) { return { success: true }; }
  static async toggleMedia(callSessionId: string, userId: string, role: string, mediaType: string, enabled: boolean) { return { success: true }; }
  static async flagCall(callSessionId: string, userId: string, reason: string, description: string) { return { success: true }; }
  static getCallPermissions(role: string, isSubscribed: boolean) { return { canInitiate: true, canJoin: true }; }
}

// Mock ChatService for MVP
export class ChatService {
  static async getChats() { return []; }
  static async fetchUserChats(userId: string) { return []; }
  static async fetchMessages(chatRoomId: string, userId: string) { return []; }
  static async sendMessage(chatRoomId: string, userId: string, message: string) { return { success: true, id: 'mock_message_' + Date.now() }; }
  static async createGroupChat(userId: string, name: string, participants: string[], propertyId?: string, dealId?: string) { return { id: 'mock_chat_' + Date.now(), type: 'group' }; }
}

// Mock CallRealtimeService for MVP
export class CallRealtimeService {
  static initialize() {}
  static cleanup() {}
  static subscribeToUserCalls(userId: string, callbacks: any) { return 'mock_sub_' + Date.now(); }
  static subscribeToCallSession(callSessionId: string, userId: string, callbacks: any) { return 'mock_sub_' + Date.now(); }
  static unsubscribe(subscriptionId: string) {}
}

// Mock ChatRealtimeService for MVP
export class ChatRealtimeService {
  static initialize() {}
  static cleanup() {}
  static subscribeToUserChats(userId: string, callback: any) { return 'mock_sub_' + Date.now(); }
  static subscribeToChatRoom(chatRoomId: string, userId: string, callbacks: any) { return 'mock_sub_' + Date.now(); }
  static unsubscribe(subscriptionId: string) {}
}

// Mock CallEnhancementService for MVP
export class CallEnhancementService {
  static isScreenSharingEnabled() { return false; }
  static isRecordingEnabled() { return false; }
  static getFeatureFlags() { return { screenSharingEnabled: false, presentationModeEnabled: false, recordingMetadataEnabled: false, enhancedModerationEnabled: false }; }
  static async enablePresentationMode(callSessionId: string, userId: string, role: string, otp: string) { return { success: false, error: 'Coming soon' }; }
  static async requestRecordingMetadata(callSessionId: string, userId: string, reason: string, otp: string) { return { success: false, error: 'Coming soon' }; }
  static async createEnhancedModerationFlag(callSessionId: string, userId: string, category: any, severity: any, description: string) { return { success: true }; }
}

// Mock ChatEntryService for MVP
export class ChatEntryService {
  static createChatEntry(data: any) {
    return { success: true, id: 'mock_entry_' + Date.now() };
  }
}