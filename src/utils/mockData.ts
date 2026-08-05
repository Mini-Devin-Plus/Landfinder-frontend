export type TrustLevel = 'Bronze' | 'Silver' | 'Gold';

export interface Property {
  id: string;
  title: string;
  location: string;
  price: string;
  image: string;
  verified: boolean;
  agentTrustLevel: TrustLevel;
}

export const mockProperties: Property[] = [
  {
    id: '1',
    title: '3 Bedroom Duplex',
    location: 'Lekki Phase 1, Lagos',
    price: '₦2,500,000/year',
    image: 'https://via.placeholder.com/300x200',
    verified: true,
    agentTrustLevel: 'Gold',
  },
  {
    id: '2',
    title: '2 Bedroom Apartment',
    location: 'Victoria Island, Lagos',
    price: '₦1,800,000/year',
    image: 'https://via.placeholder.com/300x200',
    verified: true,
    agentTrustLevel: 'Silver',
  },
  {
    id: '3',
    title: '4 Bedroom Terrace',
    location: 'Ikeja GRA, Lagos',
    price: '₦3,200,000/year',
    image: 'https://via.placeholder.com/300x200',
    verified: true,
    agentTrustLevel: 'Gold',
  },
  {
    id: '4',
    title: 'Studio Apartment',
    location: 'Yaba, Lagos',
    price: '₦800,000/year',
    image: 'https://via.placeholder.com/300x200',
    verified: true,
    agentTrustLevel: 'Bronze',
  },
];